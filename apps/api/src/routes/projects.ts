import { Router } from 'express'
import { body, param } from 'express-validator'
import prisma from '../lib/prisma'
import { pipelineService } from '../services/pipeline.service'
import { gitEngine } from '../engines/git-engine'

const router = Router()

router.get('/', async (req, res) => {
  try {
    const projects = await prisma.project.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { pipelines: true }
        }
      }
    })
    res.json({ success: true, data: projects })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/:id', async (req, res) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: {
        envVars: true,
        pipelines: {
          orderBy: { startedAt: 'desc' },
          take: 10
        }
      }
    })
    
    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' })
    }
    
    res.json({ success: true, data: project })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.post('/',
  [
    body('name').notEmpty().trim(),
    body('repoUrl').notEmpty().trim().isURL(),
    body('branch').optional().trim(),
    body('buildCmd').optional().trim(),
    body('installCmd').optional().trim(),
    body('outputDir').optional().trim(),
    body('deployType').optional().isIn(['LOCAL', 'DOCKER']),
    body('deployPath').optional().trim()
  ],
  async (req: any, res: any) => {
    try {
      const project = await prisma.project.create({
        data: {
          name: req.body.name,
          description: req.body.description,
          repoUrl: req.body.repoUrl,
          branch: req.body.branch || 'main',
          buildCmd: req.body.buildCmd,
          installCmd: req.body.installCmd,
          outputDir: req.body.outputDir || 'dist',
          deployType: req.body.deployType || 'LOCAL',
          deployPath: req.body.deployPath
        }
      })

      gitEngine.initProject(project.repoUrl, project.id, project.branch)
        .then(result => {
          if (result.success) {
            console.log(`[Project] Initial clone completed for ${project.name}`)
          } else {
            console.error(`[Project] Initial clone failed for ${project.name}:`, result.error)
          }
        })
        .catch(err => {
          console.error(`[Project] Unexpected error during initial clone:`, err)
        })

      res.status(201).json({ success: true, data: project })
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message })
    }
  }
)

router.put('/:id', async (req, res) => {
  try {
    const project = await prisma.project.update({
      where: { id: req.params.id },
      data: req.body
    })
    
    res.json({ success: true, data: project })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.delete('/:id', async (req, res) => {
  try {
    await prisma.project.delete({
      where: { id: req.params.id }
    })
    
    res.json({ success: true })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.post('/:id/deploy', async (req, res) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id }
    })
    
    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' })
    }

    const branch = req.body.branch || project.branch
    const pipeline = await pipelineService.createPipeline(project.id, branch, 'user')
    
    res.json({ success: true, data: pipeline })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

// 环境变量管理
router.post('/:id/env', async (req, res) => {
  try {
    const { key, value, isSecret } = req.body
    
    const envVar = await prisma.envVar.create({
      data: {
        key,
        value,
        isSecret: isSecret || false,
        projectId: req.params.id
      }
    })
    
    res.status(201).json({ success: true, data: envVar })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.delete('/:id/env/:envId', async (req, res) => {
  try {
    await prisma.envVar.delete({
      where: { id: req.params.envId }
    })
    
    res.json({ success: true })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

// 获取项目统计信息
import { exec } from 'child_process'
import { promisify } from 'util'
import path from 'path'

const execAsync = promisify(exec)

router.get('/:id/branches', async (req: any, res: any) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id }
    })

    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' })
    }

    const repoPath = path.join(process.cwd(), '..', '..', 'repos', project.id)

    let branches: string[] = []

    if (!require('fs').existsSync(repoPath)) {
      const { stdout } = await execAsync(`git ls-remote --heads ${project.repoUrl} | awk '{print $2}' | sed 's/refs\\/heads\\///'`)
      branches = stdout.trim().split('\n').filter(Boolean)
    } else {
      await execAsync('git fetch --all', { cwd: repoPath })
      const { stdout } = await execAsync('git branch -r | grep -v HEAD | sed "s/origin\\///"', { cwd: repoPath })
      branches = stdout.trim().split('\n').map(b => b.trim()).filter(Boolean)
    }

    res.json({ success: true, data: branches })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/:id/stats', async (req: any, res: any) => {
  try {
    const projectId = req.params.id

    const [total, success, failed, running] = await Promise.all([
      prisma.pipeline.count({ where: { projectId } }),
      prisma.pipeline.count({ where: { projectId, status: 'SUCCESS' } }),
      prisma.pipeline.count({ where: { projectId, status: 'FAILED' } }),
      prisma.pipeline.count({ where: { projectId, status: 'RUNNING' } })
    ])

    const latestPipeline = await prisma.pipeline.findFirst({
      where: { projectId },
      orderBy: { startedAt: 'desc' },
      include: { stages: true }
    })

    res.json({
      success: true,
      data: {
        total,
        success,
        failed,
        running,
        successRate: total > 0 ? Math.round((success / total) * 100) : 0,
        latestPipeline
      }
    })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.post('/:id/pull', async (req: any, res: any) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id }
    })

    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' })
    }

    const result = await gitEngine.initProject(
      project.repoUrl,
      project.id,
      project.branch
    )

    if (result.success) {
      res.json({
        success: true,
        data: {
          message: result.updated ? '代码拉取成功' : '本地代码已是最新',
          commitHash: result.commitHash,
          commitMessage: result.commitMessage,
          updated: result.updated
        }
      })
    } else {
      res.status(500).json({
        success: false,
        error: result.error || '拉取代码失败'
      })
    }
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/:id/repo-info', async (req: any, res: any) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id }
    })

    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' })
    }

    const repoInfo = await gitEngine.getRepoInfo(project.id, project.branch)

    res.json({
      success: true,
      data: repoInfo
    })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

export default router
