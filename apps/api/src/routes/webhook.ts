import { Router } from 'express'
import prisma from '../lib/prisma'

const router = Router()

router.post('/:projectId', async (req, res) => {
  try {
    const project = await prisma.project.findUnique({
      where: { id: req.params.projectId }
    })
    
    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' })
    }

    const { ref } = req.body
    const branch = ref?.replace('refs/heads/', '') || project.branch
    
    const { pipelineService } = await import('../services/pipeline.service')
    const pipeline = await pipelineService.createPipeline(project.id, branch)
    
    res.json({ success: true, data: pipeline })
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message })
  }
})

export default router
