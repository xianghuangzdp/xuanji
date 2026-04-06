import { exec, spawn } from 'child_process'
import { promisify } from 'util'
import path from 'path'
import fs from 'fs/promises'
import { emitToPipeline } from './socket'

const execAsync = promisify(exec)

export interface CommandResult {
  stdout: string
  stderr: string
  exitCode: number
}

export async function runCommand(
  command: string,
  cwd: string,
  pipelineId: string,
  stage: string,
  env?: Record<string, string>
): Promise<CommandResult> {
  return new Promise((resolve) => {
    let stdout = ''
    let stderr = ''

    const child = spawn(command, {
      cwd,
      shell: true,
      env: { ...process.env, ...env }
    })

    child.stdout.on('data', (data) => {
      const chunk = data.toString()
      stdout += chunk
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage,
        level: 'INFO',
        message: chunk,
        timestamp: new Date().toISOString()
      })
    })

    child.stderr.on('data', (data) => {
      const chunk = data.toString()
      stderr += chunk
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage,
        level: 'ERROR',
        message: chunk,
        timestamp: new Date().toISOString()
      })
    })

    child.on('close', (code) => {
      resolve({
        stdout,
        stderr,
        exitCode: code || 0
      })
    })

    child.on('error', (error) => {
      stderr += error.message
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage,
        level: 'ERROR',
        message: error.message,
        timestamp: new Date().toISOString()
      })
      resolve({
        stdout,
        stderr,
        exitCode: 1
      })
    })
  })
}

export async function ensureDir(dir: string) {
  try {
    await fs.access(dir)
  } catch {
    await fs.mkdir(dir, { recursive: true })
  }
}

const HOME_DIR = process.env.HOME || process.env.USERPROFILE || '/tmp'
const BASE_DIR = path.join(HOME_DIR, '.deploy-platform')

export function getRepoPath(projectId: string) {
  return path.join(BASE_DIR, 'repos', projectId)
}

export function getDeployPath(projectId: string) {
  return path.join(BASE_DIR, 'deploys', projectId)
}

export function getBaseDir() {
  return BASE_DIR
}
