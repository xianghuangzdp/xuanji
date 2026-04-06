import path from 'path'
import fs from 'fs/promises'
import { runCommand, ensureDir, getDeployPath } from '../lib/utils'
import { emitToPipeline } from '../lib/socket'

interface DeployOptions {
  projectId: string
  pipelineId: string
  sourcePath: string
  deployType: 'LOCAL' | 'DOCKER'
  deployPath?: string
}

export class DeployEngine {
  async deploy(options: DeployOptions): Promise<{ success: boolean; error?: string }> {
    const { projectId, pipelineId, sourcePath, deployType, deployPath: customDeployPath } = options

    if (deployType === 'LOCAL') {
      return this.deployLocal(projectId, pipelineId, sourcePath, customDeployPath)
    } else {
      return { success: false, error: 'Docker deployment not implemented in MVP' }
    }
  }

  private async deployLocal(
    projectId: string,
    pipelineId: string,
    sourcePath: string,
    customDeployPath?: string
  ): Promise<{ success: boolean; error?: string }> {
    const targetPath = customDeployPath || getDeployPath(projectId)

    try {
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'DEPLOY',
        level: 'INFO',
        message: `Deploying to ${targetPath}...\n`,
        timestamp: new Date().toISOString()
      })

      await ensureDir(targetPath)

      const entries = await fs.readdir(targetPath)
      if (entries.length > 0) {
        emitToPipeline(pipelineId, 'pipeline:log', {
          stage: 'DEPLOY',
          level: 'INFO',
          message: `Clearing existing deployment...\n`,
          timestamp: new Date().toISOString()
        })

        for (const entry of entries) {
          const entryPath = path.join(targetPath, entry)
          await fs.rm(entryPath, { recursive: true, force: true })
        }
      }

      const sourceEntries = await fs.readdir(sourcePath)
      for (const entry of sourceEntries) {
        const srcEntry = path.join(sourcePath, entry)
        const destEntry = path.join(targetPath, entry)
        
        const stat = await fs.stat(srcEntry)
        if (stat.isDirectory()) {
          await runCommand(`cp -r "${srcEntry}" "${destEntry}"`, '.', pipelineId, 'DEPLOY')
        } else {
          await fs.copyFile(srcEntry, destEntry)
        }
      }

      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'DEPLOY',
        level: 'INFO',
        message: `Deployment completed successfully\n`,
        timestamp: new Date().toISOString()
      })

      return { success: true }
    } catch (error: any) {
      const message = error.message || 'Unknown error during deployment'
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'DEPLOY',
        level: 'ERROR',
        message: `Deploy error: ${message}\n`,
        timestamp: new Date().toISOString()
      })
      return { success: false, error: message }
    }
  }
}

export const deployEngine = new DeployEngine()
