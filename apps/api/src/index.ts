import express from 'express'
import cors from 'cors'
import { createServer } from 'http'
import path from 'path'
import fs from 'fs'

import { initSocket } from './lib/socket'
import projectsRouter from './routes/projects'
import pipelinesRouter from './routes/pipelines'
import webhookRouter from './routes/webhook'

const app = express()
const server = createServer(app)

initSocket(server)

app.use(cors())
app.use(express.json())

app.use('/api/projects', projectsRouter)
app.use('/api/pipelines', pipelinesRouter)
app.use('/api/webhook', webhookRouter)

const PORT = process.env.PORT || 3000

const reposDir = path.join(process.cwd(), '../../repos')
const deploysDir = path.join(process.cwd(), '../../deploys')
const dataDir = path.join(process.cwd(), '../../data')

async function ensureDirectories() {
  for (const dir of [reposDir, deploysDir, dataDir]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
  }
}

ensureDirectories().then(() => {
  server.listen(PORT, () => {
    console.log(`🚀 Deploy Platform API running on port ${PORT}`)
    console.log(`📁 Repos directory: ${reposDir}`)
    console.log(`📁 Deploys directory: ${deploysDir}`)
  })
})
