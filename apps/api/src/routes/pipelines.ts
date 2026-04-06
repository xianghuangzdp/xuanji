import { Router } from 'express'
import prisma from '../lib/prisma'

const router = Router()

router.get('/', async (req, res) => {
  try {
    const pipelines = await prisma.pipeline.findMany({
      orderBy: { startedAt: 'desc' },
      take: 50,
      include: {
        project: {
          select: { name: true }
        },
        stages: {
          orderBy: { order: 'asc' }
        }
      }
    })
    
    res.json({ success: true, data: pipelines })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/:id', async (req, res) => {
  try {
    const pipeline = await prisma.pipeline.findUnique({
      where: { id: req.params.id },
      include: {
        project: true,
        stages: {
          orderBy: { order: 'asc' }
        },
        logs: {
          orderBy: { timestamp: 'asc' }
        }
      }
    })
    
    if (!pipeline) {
      return res.status(404).json({ success: false, error: 'Pipeline not found' })
    }
    
    res.json({ success: true, data: pipeline })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

router.get('/:id/logs', async (req, res) => {
  try {
    const logs = await prisma.log.findMany({
      where: { pipelineId: req.params.id },
      orderBy: { timestamp: 'asc' }
    })
    
    res.json({ success: true, data: logs })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

export default router
