import { create } from 'zustand'

interface Project {
  id: string
  name: string
  description?: string
  repoUrl: string
  branch: string
  buildCmd?: string
  installCmd?: string
  outputDir: string
  deployType: 'LOCAL' | 'DOCKER'
  deployPath?: string
  createdAt: string
  updatedAt: string
}

interface Pipeline {
  id: string
  projectId: string
  branch: string
  status: 'PENDING' | 'RUNNING' | 'SUCCESS' | 'FAILED' | 'CANCELLED'
  trigger: 'MANUAL' | 'WEBHOOK' | 'SCHEDULED'
  startedAt: string
  completedAt?: string
  duration?: number
  commitHash?: string
  commitMessage?: string
  project?: { name: string }
  stages?: Stage[]
}

interface Stage {
  id: string
  name: string
  order: number
  status: 'PENDING' | 'RUNNING' | 'SUCCESS' | 'FAILED'
  startedAt?: string
  completedAt?: string
  duration?: number
  errorMessage?: string
}

interface AppState {
  projects: Project[]
  pipelines: Pipeline[]
  currentPipeline: Pipeline | null
  logs: LogEntry[]
  setProjects: (projects: Project[]) => void
  setPipelines: (pipelines: Pipeline[]) => void
  setCurrentPipeline: (pipeline: Pipeline | null) => void
  addLog: (log: LogEntry) => void
  clearLogs: () => void
}

interface LogEntry {
  stage: string
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG'
  message: string
  timestamp: string
}

export const useStore = create<AppState>((set) => ({
  projects: [],
  pipelines: [],
  currentPipeline: null,
  logs: [],
  setProjects: (projects) => set({ projects }),
  setPipelines: (pipelines) => set({ pipelines }),
  setCurrentPipeline: (pipeline) => set({ currentPipeline: pipeline }),
  addLog: (log) => set((state) => ({ logs: [...state.logs, log] })),
  clearLogs: () => set({ logs: [] })
}))
