import simpleGit, { SimpleGit } from 'simple-git'
import path from 'path'
import { ensureDir, getRepoPath, runCommand } from '../lib/utils'
import { emitToPipeline } from '../lib/socket'

export interface SyncResult {
  success: boolean
  error?: string
  commitHash?: string
  commitMessage?: string
  repoPath?: string
  updated?: boolean
}

export class GitEngine {
  async clone(
    repoUrl: string,
    projectId: string,
    branch: string,
    pipelineId: string
  ): Promise<{ success: boolean; error?: string; commitHash?: string; commitMessage?: string }> {
    const repoPath = getRepoPath(projectId)
    
    try {
      await ensureDir(path.dirname(repoPath))
      
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'CLONE',
        level: 'INFO',
        message: `Starting clone from ${repoUrl} (branch: ${branch})...\n`,
        timestamp: new Date().toISOString()
      })

      const git: SimpleGit = simpleGit()
      await git.clone(repoUrl, repoPath, ['--branch', branch, '--single-branch'])

      const projectGit = simpleGit(repoPath)
      const log = await projectGit.log({ maxCount: 1 })
      const latest = log.latest

      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'CLONE',
        level: 'INFO',
        message: `Clone completed successfully\n`,
        timestamp: new Date().toISOString()
      })

      return {
        success: true,
        commitHash: latest?.hash,
        commitMessage: latest?.message
      }
    } catch (error: any) {
      const message = error.message || 'Unknown error during clone'
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'CLONE',
        level: 'ERROR',
        message: `Clone failed: ${message}\n`,
        timestamp: new Date().toISOString()
      })
      return { success: false, error: message }
    }
  }

  async pull(
    projectId: string,
    branch: string,
    pipelineId: string
  ): Promise<{ success: boolean; error?: string; commitHash?: string; commitMessage?: string }> {
    const repoPath = getRepoPath(projectId)
    
    try {
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'CLONE',
        level: 'INFO',
        message: `Pulling latest changes for branch ${branch}...\n`,
        timestamp: new Date().toISOString()
      })

      const git: SimpleGit = simpleGit(repoPath)
      await git.fetch()
      await git.checkout(branch)
      await git.pull('origin', branch)

      const log = await git.log({ maxCount: 1 })
      const latest = log.latest

      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'CLONE',
        level: 'INFO',
        message: `Pull completed successfully\n`,
        timestamp: new Date().toISOString()
      })

      return {
        success: true,
        commitHash: latest?.hash,
        commitMessage: latest?.message
      }
    } catch (error: any) {
      const message = error.message || 'Unknown error during pull'
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'CLONE',
        level: 'ERROR',
        message: `Pull failed: ${message}\n`,
        timestamp: new Date().toISOString()
      })
      return { success: false, error: message }
    }
  }

  async checkRemoteUpdate(
    projectId: string,
    branch: string,
    emitLog?: (msg: string) => void
  ): Promise<{ hasUpdate: boolean; localCommit?: string; remoteCommit?: string; error?: string }> {
    const repoPath = getRepoPath(projectId)

    try {
      const git: SimpleGit = simpleGit(repoPath)
      const isRepo = await git.checkIsRepo()

      if (!isRepo) {
        return { hasUpdate: true, error: 'Repository not found' }
      }

      emitLog?.('Checking remote for updates...')
      
      await git.fetch('origin', branch)

      const localLog = await git.log({ maxCount: 1 })
      const localCommit = localLog.latest?.hash

      const remoteLog = await git.log([`origin/${branch}`, '-1'])
      const remoteCommit = remoteLog.latest?.hash

      if (!localCommit || !remoteCommit) {
        return { hasUpdate: true, error: 'Cannot get commit hash' }
      }

      const hasUpdate = localCommit !== remoteCommit
      if (hasUpdate) {
        emitLog?.(`Updates found: ${localCommit.slice(0, 8)} -> ${remoteCommit.slice(0, 8)}`)
      } else {
        emitLog?.(`No updates. Current: ${localCommit.slice(0, 8)}`)
      }

      return { hasUpdate, localCommit, remoteCommit }
    } catch (error: any) {
      emitLog?.(`Error checking updates: ${error.message}`)
      return { hasUpdate: true, error: error.message }
    }
  }

  async sync(
    repoUrl: string,
    projectId: string,
    branch: string,
    pipelineId: string
  ): Promise<SyncResult> {
    const repoPath = getRepoPath(projectId)

    try {
      await ensureDir(repoPath)
      const git: SimpleGit = simpleGit(repoPath)
      const isRepo = await git.checkIsRepo()

      let result: SyncResult

      if (isRepo) {
        const remotes = await git.getRemotes(true)
        const origin = remotes.find(r => r.name === 'origin')

        if (origin?.refs?.fetch) {
          const currentUrl = origin.refs.fetch
          const normalizeUrl = (url: string) => url.replace(/\.git$/, '').replace(/\/$/, '')

          if (normalizeUrl(currentUrl) !== normalizeUrl(repoUrl)) {
            emitToPipeline(pipelineId, 'pipeline:log', {
              stage: 'CLONE',
              level: 'WARN',
              message: `Origin URL mismatch. Removing and re-cloning...\n`,
              timestamp: new Date().toISOString()
            })

            const fs = require('fs')
            fs.rmSync(repoPath, { recursive: true, force: true })
            result = { ...await this.clone(repoUrl, projectId, branch, pipelineId), updated: true }
          } else {
            const updateCheck = await this.checkRemoteUpdate(projectId, branch, (msg) => {
              emitToPipeline(pipelineId, 'pipeline:log', {
                stage: 'CLONE',
                level: 'INFO',
                message: msg + '\n',
                timestamp: new Date().toISOString()
              })
            })

            if (updateCheck.hasUpdate) {
              emitToPipeline(pipelineId, 'pipeline:log', {
                stage: 'CLONE',
                level: 'INFO',
                message: `Pulling updates...\n`,
                timestamp: new Date().toISOString()
              })
              result = { ...await this.pull(projectId, branch, pipelineId), updated: true }
            } else {
              result = {
                success: true,
                repoPath,
                updated: false,
                commitHash: updateCheck.localCommit,
                commitMessage: undefined
              }
            }
          }
        } else {
          result = { ...await this.pull(projectId, branch, pipelineId), updated: true }
        }
      } else {
        emitToPipeline(pipelineId, 'pipeline:log', {
          stage: 'CLONE',
          level: 'INFO',
          message: `Local repository not found. Cloning from remote...\n`,
          timestamp: new Date().toISOString()
        })
        result = { ...await this.clone(repoUrl, projectId, branch, pipelineId), updated: true }
      }

      return result
    } catch (error: any) {
      const result = await this.clone(repoUrl, projectId, branch, pipelineId)
      return { ...result, updated: true, repoPath }
    }
  }

  async initProject(repoUrl: string, projectId: string, branch: string): Promise<SyncResult> {
    const repoPath = getRepoPath(projectId)

    try {
      await ensureDir(repoPath)
      const git: SimpleGit = simpleGit(repoPath)
      const isRepo = await git.checkIsRepo()

      if (isRepo) {
        const remotes = await git.getRemotes(true)
        const origin = remotes.find(r => r.name === 'origin')

        if (origin?.refs?.fetch) {
          const currentUrl = origin.refs.fetch
          const normalizeUrl = (url: string) => url.replace(/\.git$/, '').replace(/\/$/, '')

          if (normalizeUrl(currentUrl) !== normalizeUrl(repoUrl)) {
            console.log(`[Init] URL mismatch, removing old repo`)
            const fs = require('fs')
            fs.rmSync(repoPath, { recursive: true, force: true })
            const result = await this.cloneWithoutPipeline(repoUrl, projectId, branch)
            return { ...result, updated: true, repoPath }
          }
        }

        console.log(`[Init] Pulling latest for ${projectId}`)
        const result = await this.pullWithoutPipeline(projectId, branch)
        return { ...result, repoPath }
      }

      console.log(`[Init] Cloning ${repoUrl} for project ${projectId}`)
      const result = await this.cloneWithoutPipeline(repoUrl, projectId, branch)
      return { ...result, updated: true, repoPath }
    } catch (error: any) {
      console.error(`[Init] Failed:`, error.message)
      return { success: false, error: error.message, repoPath }
    }
  }

  private async pullWithoutPipeline(
    projectId: string,
    branch: string
  ): Promise<{ success: boolean; error?: string; commitHash?: string; commitMessage?: string; updated?: boolean }> {
    const repoPath = getRepoPath(projectId)

    try {
      const git: SimpleGit = simpleGit(repoPath)

      await git.fetch('origin', branch)

      const localLog = await git.log({ maxCount: 1 })
      const localCommit = localLog.latest?.hash

      const remoteLog = await git.log([`origin/${branch}`, '-1'])
      const remoteCommit = remoteLog.latest?.hash

      if (localCommit === remoteCommit) {
        console.log(`[Git] Already up to date: ${localCommit?.slice(0, 8)}`)
        return {
          success: true,
          updated: false,
          commitHash: localCommit,
          commitMessage: localLog.latest?.message
        }
      }

      console.log(`[Git] Pulling: ${localCommit?.slice(0, 8)} -> ${remoteCommit?.slice(0, 8)}`)
      await git.checkout(branch)
      await git.pull('origin', branch)

      const newLog = await git.log({ maxCount: 1 })
      return {
        success: true,
        updated: true,
        commitHash: newLog.latest?.hash,
        commitMessage: newLog.latest?.message
      }
    } catch (error: any) {
      const message = error.message || 'Unknown error during pull'
      console.error(`[Git] Pull failed:`, message)
      return { success: false, error: message }
    }
  }

  private async cloneWithoutPipeline(
    repoUrl: string,
    projectId: string,
    branch: string
  ): Promise<{ success: boolean; error?: string; commitHash?: string; commitMessage?: string }> {
    const repoPath = getRepoPath(projectId)

    try {
      await ensureDir(path.dirname(repoPath))

      console.log(`[Git] Starting clone from ${repoUrl} (branch: ${branch})...`)

      const git: SimpleGit = simpleGit()
      await git.clone(repoUrl, repoPath, ['--branch', branch, '--single-branch'])

      const projectGit = simpleGit(repoPath)
      const log = await projectGit.log({ maxCount: 1 })
      const latest = log.latest

      console.log(`[Git] Clone completed: ${latest?.hash?.slice(0, 8)}`)

      return {
        success: true,
        commitHash: latest?.hash,
        commitMessage: latest?.message
      }
    } catch (error: any) {
      const message = error.message || 'Unknown error during clone'
      console.error(`[Git] Clone failed:`, message)
      return { success: false, error: message }
    }
  }

  async getRepoInfo(
    projectId: string,
    branch: string
  ): Promise<{
    exists: boolean
    path: string
    branch?: string
    commitHash?: string
    commitMessage?: string
    commitDate?: string
    author?: string
    remoteUrl?: string
    size?: number
    lastModified?: string
  }> {
    const repoPath = getRepoPath(projectId)
    const fs = require('fs')
    const path = require('path')

    try {
      await fs.promises.access(repoPath)
    } catch {
      return { exists: false, path: repoPath }
    }

    try {
      const git: SimpleGit = simpleGit(repoPath)
      const isRepo = await git.checkIsRepo()

      if (!isRepo) {
        return { exists: true, path: repoPath, branch }
      }

      const log = await git.log({ maxCount: 1 })
      const latest = log.latest

      const status = await git.status()
      const remotes = await git.getRemotes(true)
      const origin = remotes.find((r: any) => r.name === 'origin')

      let size = 0
      try {
        const stats = await fs.promises.stat(repoPath)
        if (stats.isDirectory()) {
          const getDirSize = (dirPath: string): number => {
            let totalSize = 0
            const files = fs.readdirSync(dirPath)
            for (const file of files) {
              const filePath = path.join(dirPath, file)
              const stat = fs.statSync(filePath)
              if (stat.isDirectory()) {
                totalSize += getDirSize(filePath)
              } else {
                totalSize += stat.size
              }
            }
            return totalSize
          }
          size = getDirSize(repoPath)
        }
      } catch (e) {}

      let lastModified = ''
      try {
        const stats = await fs.promises.stat(repoPath)
        lastModified = stats.mtime.toISOString()
      } catch (e) {}

      return {
        exists: true,
        path: repoPath,
        branch: status.current || branch,
        commitHash: latest?.hash,
        commitMessage: latest?.message,
        commitDate: latest?.date,
        author: latest?.author_name,
        remoteUrl: origin?.refs?.fetch,
        size,
        lastModified
      }
    } catch (error: any) {
      console.error(`[Git] Failed to get repo info:`, error.message)
      return { exists: true, path: repoPath, branch }
    }
  }
}

export const gitEngine = new GitEngine()
