import path from 'path'
import fs from 'fs/promises'
import { runCommand, getRepoPath } from '../lib/utils'
import { emitToPipeline } from '../lib/socket'

interface InstallOptions {
  pipelineId: string
  repoPath: string
  installCmd: string
  envVars?: Array<{ key: string; value: string }>
}

interface BuildOptions {
  pipelineId: string
  repoPath: string
  buildCmd: string
  outputDir: string
  envVars?: Array<{ key: string; value: string }>
}

interface TestOptions {
  pipelineId: string
  repoPath: string
  testCmd: string
  envVars?: Array<{ key: string; value: string }>
}

interface PackageOptions {
  pipelineId: string
  repoPath: string
  packageCmd: string
  outputDir: string
  envVars?: Array<{ key: string; value: string }>
}

interface StartOptions {
  pipelineId: string
  repoPath: string
  startCmd: string
  envVars?: Array<{ key: string; value: string }>
}

export class BuildEngine {
  private getEnv(envVars?: Array<{ key: string; value: string }>): Record<string, string> {
    const env: Record<string, string> = {}
    if (envVars) {
      envVars.forEach(({ key, value }) => {
        env[key] = value
      })
    }
    return env
  }

  async runInstall(options: InstallOptions): Promise<{ success: boolean; error?: string }> {
    const { pipelineId, repoPath, installCmd, envVars } = options
    const env = this.getEnv(envVars)

    try {
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'INSTALL',
        level: 'INFO',
        message: `Running install command: ${installCmd}\n`,
        timestamp: new Date().toISOString()
      })

      const result = await runCommand(installCmd, repoPath, pipelineId, 'INSTALL', env)

      if (result.exitCode !== 0) {
        const errorMsg = result.stderr || 'Install command failed'
        emitToPipeline(pipelineId, 'pipeline:log', {
          stage: 'INSTALL',
          level: 'ERROR',
          message: `\n❌ Install failed with exit code ${result.exitCode}\nError: ${errorMsg}\n`,
          timestamp: new Date().toISOString()
        })
        return { success: false, error: errorMsg }
      }

      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'INSTALL',
        level: 'INFO',
        message: `Install completed successfully\n`,
        timestamp: new Date().toISOString()
      })

      return { success: true }
    } catch (error: any) {
      const message = error.message || 'Unknown error during install'
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'INSTALL',
        level: 'ERROR',
        message: `Install error: ${message}\n`,
        timestamp: new Date().toISOString()
      })
      return { success: false, error: message }
    }
  }

  async runBuild(options: BuildOptions): Promise<{ success: boolean; error?: string }> {
    const { pipelineId, repoPath, buildCmd, envVars } = options
    const env = this.getEnv(envVars)

    try {
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'BUILD',
        level: 'INFO',
        message: `Running build command: ${buildCmd}\n`,
        timestamp: new Date().toISOString()
      })

      const result = await runCommand(buildCmd, repoPath, pipelineId, 'BUILD', env)

      if (result.exitCode !== 0) {
        const errorMsg = result.stderr || 'Build command failed'
        emitToPipeline(pipelineId, 'pipeline:log', {
          stage: 'BUILD',
          level: 'ERROR',
          message: `\n❌ Build failed with exit code ${result.exitCode}\nError: ${errorMsg}\n`,
          timestamp: new Date().toISOString()
        })
        return { success: false, error: errorMsg }
      }

      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'BUILD',
        level: 'INFO',
        message: `Build completed successfully\n`,
        timestamp: new Date().toISOString()
      })

      return { success: true }
    } catch (error: any) {
      const message = error.message || 'Unknown error during build'
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'BUILD',
        level: 'ERROR',
        message: `Build error: ${message}\n`,
        timestamp: new Date().toISOString()
      })
      return { success: false, error: message }
    }
  }

  async runTest(options: TestOptions): Promise<{ success: boolean; error?: string }> {
    const { pipelineId, repoPath, testCmd, envVars } = options
    const env = this.getEnv(envVars)

    try {
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'TEST',
        level: 'INFO',
        message: `Running test command: ${testCmd}\n`,
        timestamp: new Date().toISOString()
      })

      const result = await runCommand(testCmd, repoPath, pipelineId, 'TEST', env)

      if (result.exitCode !== 0) {
        const errorMsg = result.stderr || 'Test command failed'
        emitToPipeline(pipelineId, 'pipeline:log', {
          stage: 'TEST',
          level: 'ERROR',
          message: `\n❌ Tests failed with exit code ${result.exitCode}\nError: ${errorMsg}\n`,
          timestamp: new Date().toISOString()
        })
        return { success: false, error: errorMsg }
      }

      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'TEST',
        level: 'INFO',
        message: `All tests passed\n`,
        timestamp: new Date().toISOString()
      })

      return { success: true }
    } catch (error: any) {
      const message = error.message || 'Unknown error during test'
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'TEST',
        level: 'ERROR',
        message: `Test error: ${message}\n`,
        timestamp: new Date().toISOString()
      })
      return { success: false, error: message }
    }
  }

  async runPackage(options: PackageOptions): Promise<{ success: boolean; error?: string; outputPath?: string }> {
    const { pipelineId, repoPath, packageCmd, outputDir, envVars } = options
    const env = this.getEnv(envVars)

    try {
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'PACKAGE',
        level: 'INFO',
        message: `Running package command: ${packageCmd}\n`,
        timestamp: new Date().toISOString()
      })

      const result = await runCommand(packageCmd, repoPath, pipelineId, 'PACKAGE', env)

      if (result.exitCode !== 0) {
        const errorMsg = result.stderr || 'Package command failed'
        emitToPipeline(pipelineId, 'pipeline:log', {
          stage: 'PACKAGE',
          level: 'ERROR',
          message: `\n❌ Package failed with exit code ${result.exitCode}\nError: ${errorMsg}\n`,
          timestamp: new Date().toISOString()
        })
        return { success: false, error: errorMsg }
      }

      const outputPath = path.join(repoPath, outputDir)

      try {
        await fs.access(outputPath)
      } catch {
        emitToPipeline(pipelineId, 'pipeline:log', {
          stage: 'PACKAGE',
          level: 'WARN',
          message: `Output directory ${outputDir} not found, using repo root\n`,
          timestamp: new Date().toISOString()
        })
        return { success: true, outputPath: repoPath }
      }

      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'PACKAGE',
        level: 'INFO',
        message: `Package completed successfully\n`,
        timestamp: new Date().toISOString()
      })

      return { success: true, outputPath }
    } catch (error: any) {
      const message = error.message || 'Unknown error during package'
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'PACKAGE',
        level: 'ERROR',
        message: `Package error: ${message}\n`,
        timestamp: new Date().toISOString()
      })
      return { success: false, error: message }
    }
  }

  async runStart(options: StartOptions): Promise<{ success: boolean; error?: string }> {
    const { pipelineId, repoPath, startCmd, envVars } = options
    const env = this.getEnv(envVars)

    try {
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'START',
        level: 'INFO',
        message: `Running start command: ${startCmd}\n`,
        timestamp: new Date().toISOString()
      })

      const result = await runCommand(startCmd, repoPath, pipelineId, 'START', env)

      if (result.exitCode !== 0) {
        const errorMsg = result.stderr || 'Start command failed'
        emitToPipeline(pipelineId, 'pipeline:log', {
          stage: 'START',
          level: 'ERROR',
          message: `\n❌ Start failed with exit code ${result.exitCode}\nError: ${errorMsg}\n`,
          timestamp: new Date().toISOString()
        })
        return { success: false, error: errorMsg }
      }

      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'START',
        level: 'INFO',
        message: `Service started successfully\n`,
        timestamp: new Date().toISOString()
      })

      return { success: true }
    } catch (error: any) {
      const message = error.message || 'Unknown error during start'
      emitToPipeline(pipelineId, 'pipeline:log', {
        stage: 'START',
        level: 'ERROR',
        message: `Start error: ${message}\n`,
        timestamp: new Date().toISOString()
      })
      return { success: false, error: message }
    }
  }
}

export const buildEngine = new BuildEngine()
