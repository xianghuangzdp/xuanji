import prisma from '../lib/prisma'
import { emitToPipeline } from '../lib/socket'
import { gitEngine } from '../engines/git-engine'
import { buildEngine } from '../engines/build-engine'
import { deployEngine } from '../engines/deploy-engine'

export interface PipelineStage {
  name: string
  order: number
  icon: string
  description: string
}

export const PIPELINE_STAGES: PipelineStage[] = [
  { name: 'CLONE', order: 1, icon: 'GitBranch', description: '拉取代码' },
  { name: 'INSTALL', order: 2, icon: 'Download', description: '安装依赖' },
  { name: 'BUILD', order: 3, icon: 'Hammer', description: '编译构建' },
  { name: 'TEST', order: 4, icon: 'TestTube', description: '运行测试' },
  { name: 'PACKAGE', order: 5, icon: 'Package', description: '打包产物' },
  { name: 'DEPLOY', order: 6, icon: 'Rocket', description: '部署上线' },
  { name: 'START', order: 7, icon: 'Play', description: '启动服务' }
]

export class PipelineService {
  async createPipeline(projectId: string, branch: string, triggerBy?: string) {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: { envVars: true }
    })

    if (!project) {
      throw new Error('Project not found')
    }

    const stagesToCreate = PIPELINE_STAGES.map(stage => ({
      name: stage.name,
      order: stage.order,
      status: 'PENDING'
    }))

    const pipeline = await prisma.pipeline.create({
      data: {
        projectId,
        branch,
        trigger: triggerBy ? 'MANUAL' : 'WEBHOOK',
        triggerBy,
        stages: {
          create: stagesToCreate
        }
      },
      include: { stages: true }
    })

    this.runPipeline(pipeline.id, project)

    return pipeline
  }

  private async runPipeline(pipelineId: string, project: any) {
    const startTime = Date.now()

    try {
      const pipeline = await prisma.pipeline.findUnique({
        where: { id: pipelineId }
      })

      if (!pipeline) {
        throw new Error('Pipeline not found')
      }

      await prisma.pipeline.update({
        where: { id: pipelineId },
        data: { status: 'RUNNING' }
      })

      emitToPipeline(pipelineId, 'pipeline:start', {
        pipelineId,
        projectName: project.name,
        branch: pipeline.branch,
        stages: PIPELINE_STAGES,
        timestamp: new Date().toISOString()
      })

      const repoPath = await this.runCloneStage(pipelineId, project, pipeline.branch)
      if (!repoPath) return

      const installResult = await this.runInstallStage(pipelineId, project, repoPath)
      if (!installResult.success) return

      const buildResult = await this.runBuildStage(pipelineId, project, repoPath)
      if (!buildResult.success) return

      const testResult = await this.runTestStage(pipelineId, project, repoPath)
      if (!testResult.success) return

      const packageResult = await this.runPackageStage(pipelineId, project, repoPath)
      if (!packageResult.success) return

      const deployResult = await this.runDeployStage(pipelineId, project, packageResult.outputPath || repoPath)
      if (!deployResult.success) return

      if (project.startCmd) {
        const startResult = await this.runStartStage(pipelineId, project, repoPath)
        if (!startResult.success) return
      }

      await this.completePipeline(pipelineId, Date.now() - startTime)

    } catch (error: any) {
      await this.failPipeline(pipelineId, 'RUNNING', error.message)
    }
  }

  private async runCloneStage(pipelineId: string, project: any, branch: string): Promise<string | null> {
    await this.updateStageStatus(pipelineId, 'CLONE', 'RUNNING')

    const result = await gitEngine.sync(
      project.repoUrl,
      project.id,
      branch,
      pipelineId
    )

    if (result.success) {
      await this.updateStageStatus(pipelineId, 'CLONE', 'SUCCESS')
      await prisma.pipeline.update({
        where: { id: pipelineId },
        data: {
          commitHash: result.commitHash,
          commitMessage: result.commitMessage
        }
      })
      return result.repoPath!
    } else {
      await this.updateStageStatus(pipelineId, 'CLONE', 'FAILED', result.error)
      await this.failPipeline(pipelineId, 'CLONE', result.error)
      return null
    }
  }

  private async runInstallStage(pipelineId: string, project: any, repoPath: string) {
    await this.updateStageStatus(pipelineId, 'INSTALL', 'RUNNING')
    
    if (!project.installCmd) {
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'INSTALL',
        level: 'INFO',
        message: 'No install command configured, skipping...\n',
        timestamp: new Date().toISOString()
      })
      await this.updateStageStatus(pipelineId, 'INSTALL', 'SUCCESS')
      return { success: true }
    }

    const result = await buildEngine.runInstall({
      pipelineId,
      repoPath,
      installCmd: project.installCmd,
      envVars: project.envVars
    })

    if (result.success) {
      await this.updateStageStatus(pipelineId, 'INSTALL', 'SUCCESS')
    } else {
      await this.updateStageStatus(pipelineId, 'INSTALL', 'FAILED', result.error)
      await this.failPipeline(pipelineId, 'INSTALL', result.error)
    }

    return result
  }

  private async runBuildStage(pipelineId: string, project: any, repoPath: string) {
    await this.updateStageStatus(pipelineId, 'BUILD', 'RUNNING')
    
    if (!project.buildCmd) {
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'BUILD',
        level: 'INFO',
        message: 'No build command configured, skipping...\n',
        timestamp: new Date().toISOString()
      })
      await this.updateStageStatus(pipelineId, 'BUILD', 'SUCCESS')
      return { success: true }
    }

    const result = await buildEngine.runBuild({
      pipelineId,
      repoPath,
      buildCmd: project.buildCmd,
      outputDir: project.outputDir,
      envVars: project.envVars
    })

    if (result.success) {
      await this.updateStageStatus(pipelineId, 'BUILD', 'SUCCESS')
    } else {
      await this.updateStageStatus(pipelineId, 'BUILD', 'FAILED', result.error)
      await this.failPipeline(pipelineId, 'BUILD', result.error)
    }

    return result
  }

  private async runTestStage(pipelineId: string, project: any, repoPath: string) {
    await this.updateStageStatus(pipelineId, 'TEST', 'RUNNING')
    
    if (!project.testCmd) {
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'TEST',
        level: 'INFO',
        message: 'No test command configured, skipping...\n',
        timestamp: new Date().toISOString()
      })
      await this.updateStageStatus(pipelineId, 'TEST', 'SUCCESS')
      return { success: true }
    }

    const result = await buildEngine.runTest({
      pipelineId,
      repoPath,
      testCmd: project.testCmd,
      envVars: project.envVars
    })

    if (result.success) {
      await this.updateStageStatus(pipelineId, 'TEST', 'SUCCESS')
    } else {
      await this.updateStageStatus(pipelineId, 'TEST', 'FAILED', result.error)
      await this.failPipeline(pipelineId, 'TEST', result.error)
    }

    return result
  }

  private async runPackageStage(pipelineId: string, project: any, repoPath: string) {
    await this.updateStageStatus(pipelineId, 'PACKAGE', 'RUNNING')
    
    if (!project.packageCmd) {
      const outputPath = `${repoPath}/${project.outputDir}`
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'PACKAGE',
        level: 'INFO',
        message: `No package command configured, using output dir: ${project.outputDir}\n`,
        timestamp: new Date().toISOString()
      })
      await this.updateStageStatus(pipelineId, 'PACKAGE', 'SUCCESS')
      return { success: true, outputPath }
    }

    const result = await buildEngine.runPackage({
      pipelineId,
      repoPath,
      packageCmd: project.packageCmd,
      outputDir: project.outputDir,
      envVars: project.envVars
    })

    if (result.success) {
      await this.updateStageStatus(pipelineId, 'PACKAGE', 'SUCCESS')
    } else {
      await this.updateStageStatus(pipelineId, 'PACKAGE', 'FAILED', result.error)
      await this.failPipeline(pipelineId, 'PACKAGE', result.error)
    }

    return result
  }

  private async runDeployStage(pipelineId: string, project: any, sourcePath: string) {
    await this.updateStageStatus(pipelineId, 'DEPLOY', 'RUNNING')
    
    const result = await deployEngine.deploy({
      projectId: project.id,
      pipelineId,
      sourcePath,
      deployType: project.deployType,
      deployPath: project.deployPath || undefined
    })

    if (result.success) {
      await this.updateStageStatus(pipelineId, 'DEPLOY', 'SUCCESS')
    } else {
      await this.updateStageStatus(pipelineId, 'DEPLOY', 'FAILED', result.error)
      await this.failPipeline(pipelineId, 'DEPLOY', result.error)
    }

    return result
  }

  private async runStartStage(pipelineId: string, project: any, repoPath: string) {
    await this.updateStageStatus(pipelineId, 'START', 'RUNNING')
    
    const result = await buildEngine.runStart({
      pipelineId,
      repoPath,
      startCmd: project.startCmd,
      envVars: project.envVars
    })

    if (result.success) {
      await this.updateStageStatus(pipelineId, 'START', 'SUCCESS')
    } else {
      await this.updateStageStatus(pipelineId, 'START', 'FAILED', result.error)
      await this.failPipeline(pipelineId, 'START', result.error)
    }

    return result
  }

  private async updateStageStatus(
    pipelineId: string,
    stageName: string,
    status: 'RUNNING' | 'SUCCESS' | 'FAILED',
    errorMessage?: string
  ) {
    const stage = await prisma.stage.findFirst({
      where: { pipelineId, name: stageName }
    })

    if (stage) {
      const updateData: any = { status }
      
      if (status === 'RUNNING') {
        updateData.startedAt = new Date()
      } else {
        updateData.completedAt = new Date()
        if (stage.startedAt) {
          updateData.duration = Date.now() - stage.startedAt.getTime()
        }
      }
      
      if (errorMessage) {
        updateData.errorMessage = errorMessage
      }

      await prisma.stage.update({
        where: { id: stage.id },
        data: updateData
      })

      emitToPipeline(pipelineId, 'pipeline:stage', {
        stage: stageName,
        status,
        timestamp: new Date().toISOString()
      })
    }
  }

  private async completePipeline(pipelineId: string, duration: number) {
    await prisma.pipeline.update({
      where: { id: pipelineId },
      data: {
        status: 'SUCCESS',
        completedAt: new Date(),
        duration
      }
    })

    emitToPipeline(pipelineId, 'pipeline:end', {
      pipelineId,
      status: 'SUCCESS',
      duration,
      timestamp: new Date().toISOString()
    })
  }

  private async failPipeline(pipelineId: string, stage: string, error?: string) {
    const pipeline = await prisma.pipeline.update({
      where: { id: pipelineId },
      data: {
        status: 'FAILED',
        completedAt: new Date()
      }
    })

    if (error) {
      await prisma.log.create({
        data: {
          pipelineId,
          stage,
          level: 'ERROR',
          message: error
        }
      })
    }

    emitToPipeline(pipelineId, 'pipeline:end', {
      pipelineId,
      status: 'FAILED',
      error,
      timestamp: new Date().toISOString()
    })
  }
}

export const pipelineService = new PipelineService()
