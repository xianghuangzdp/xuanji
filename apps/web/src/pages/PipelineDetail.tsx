import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { io, Socket } from 'socket.io-client'
import { 
  ArrowLeft, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Loader2,
  GitBranch,
  Download,
  Hammer,
  TestTube,
  Package,
  Rocket,
  Play,
  Circle
} from 'lucide-react'
import { format } from 'date-fns'
import api from '../lib/api'
import { useStore } from '../lib/store'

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

interface LogEntry {
  stage: string
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG'
  message: string
  timestamp: string
}

const STAGE_CONFIG: Record<string, { 
  icon: any
  label: string 
  description: string
  color: string
}> = {
  CLONE: { 
    icon: GitBranch, 
    label: '拉取代码', 
    description: '从 Git 仓库拉取代码',
    color: 'blue'
  },
  INSTALL: { 
    icon: Download, 
    label: '安装依赖', 
    description: '安装项目依赖包',
    color: 'indigo'
  },
  BUILD: { 
    icon: Hammer, 
    label: '编译构建', 
    description: '编译源代码',
    color: 'amber'
  },
  TEST: { 
    icon: TestTube, 
    label: '运行测试', 
    description: '执行自动化测试',
    color: 'purple'
  },
  PACKAGE: { 
    icon: Package, 
    label: '打包产物', 
    description: '打包构建产物',
    color: 'orange'
  },
  DEPLOY: { 
    icon: Rocket, 
    label: '部署上线', 
    description: '部署到目标服务器',
    color: 'green'
  },
  START: { 
    icon: Play, 
    label: '启动服务', 
    description: '启动应用服务',
    color: 'cyan'
  }
}

export default function PipelineDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { logs, addLog, clearLogs, currentPipeline, setCurrentPipeline } = useStore()
  const [loading, setLoading] = useState(true)
  const [activeStage, setActiveStage] = useState<string | null>(null)
  const logsEndRef = useRef<HTMLDivElement>(null)
  const socketRef = useRef<Socket | null>(null)
  
  useEffect(() => {
    if (id) {
      fetchPipeline()
      clearLogs()
      connectSocket()
    }
    
    return () => {
      socketRef.current?.disconnect()
    }
  }, [id])
  
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])
  
  async function fetchPipeline() {
    try {
      const res = await api.get(`/pipelines/${id}`)
      if (res.data.success) {
        setCurrentPipeline(res.data.data)
        
        res.data.data.logs?.forEach((log: any) => {
          addLog({
            stage: log.stage,
            level: log.level,
            message: log.message,
            timestamp: log.timestamp
          })
        })
      }
    } catch (err) {
      console.error('Failed to fetch pipeline:', err)
    } finally {
      setLoading(false)
    }
  }
  
  function connectSocket() {
    const socket = io()
    socketRef.current = socket
    
    socket.on('connect', () => {
      console.log('Socket connected')
      socket.emit('subscribe', id)
    })
    
    socket.on('pipeline:start', (data) => {
      console.log('Pipeline started:', data)
    })
    
    socket.on('pipeline:stage', (data) => {
      console.log('Stage update:', data)
      fetchPipeline()
    })
    
    socket.on('pipeline:log', (data) => {
      addLog(data)
    })
    
    socket.on('pipeline:end', (data) => {
      console.log('Pipeline ended:', data)
      fetchPipeline()
    })
  }

  const getStageLogs = (stageName: string) => {
    return logs.filter(log => log.stage === stageName)
  }

  const currentStages: Stage[] = currentPipeline?.stages || []
  const sortedStages = [...currentStages].sort((a, b) => a.order - b.order)
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">加载中...</div>
      </div>
    )
  }
  
  if (!currentPipeline) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">流水线不存在</div>
      </div>
    )
  }
  
  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => navigate('/pipelines')}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-4 h-4" />
          返回列表
        </button>
        
        <div className="flex items-center gap-3">
          <StatusBadge status={currentPipeline.status} />
          {currentPipeline.duration && (
            <span className="text-sm text-gray-500">
              总耗时: {(currentPipeline.duration / 1000).toFixed(1)}s
            </span>
          )}
        </div>
      </div>
      
      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-4">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-gray-900 mb-2">
              {currentPipeline.project?.name}
            </h1>
            
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <span className="flex items-center gap-1">
                <GitBranch className="w-4 h-4" />
                {currentPipeline.branch}
              </span>
              <span>|</span>
              <span>
                触发: {currentPipeline.trigger === 'MANUAL' ? '手动' : 'Webhook'}
              </span>
              <span>|</span>
              <span>
                开始: {format(new Date(currentPipeline.startedAt), 'yyyy-MM-dd HH:mm:ss')}
              </span>
            </div>
          </div>
          
          {currentPipeline.commitHash && (
            <div className="text-right text-sm">
              <div className="font-mono text-gray-600">
                {currentPipeline.commitHash.slice(0, 8)}
              </div>
              <div className="text-gray-400 truncate max-w-[200px]">
                {currentPipeline.commitMessage}
              </div>
            </div>
          )}
        </div>
      </div>
      
      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-4">
        <h3 className="text-sm font-medium text-gray-700 mb-4">执行流程</h3>
        
        <div className="relative">
          <div className="absolute top-[28px] left-[40px] right-[40px] h-0.5 bg-gray-200" />
          
          <div 
            className="absolute top-[28px] left-[40px] h-0.5 bg-gradient-to-r from-blue-500 to-green-500 transition-all duration-500"
            style={{ 
              width: calculateProgressWidth(sortedStages)
            }}
          />
          
          <div className="relative flex justify-between">
            {sortedStages.map((stage) => (
              <StageNode 
                key={stage.id} 
                stage={stage} 
                isActive={activeStage === stage.name}
                onClick={() => setActiveStage(activeStage === stage.name ? null : stage.name)}
              />
            ))}
          </div>
        </div>
      </div>
      
      {activeStage && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {(() => {
                const Icon = STAGE_CONFIG[activeStage]?.icon || Circle
                return <Icon className="w-5 h-5 text-gray-600" />
              })()}
              <span className="font-medium">{STAGE_CONFIG[activeStage]?.label || activeStage}</span>
              <StageStatusBadge status={sortedStages.find(s => s.name === activeStage)?.status || 'PENDING'} />
            </div>
            <button
              onClick={() => setActiveStage(null)}
              className="text-gray-400 hover:text-gray-600"
            >
              <XCircle className="w-5 h-5" />
            </button>
          </div>

          <div className="text-sm text-gray-500 mb-2">
            {STAGE_CONFIG[activeStage]?.description}
          </div>

          {(() => {
            const stage = sortedStages.find(s => s.name === activeStage)
            if (stage?.duration) {
              return (
                <div className="text-xs text-gray-400">
                  耗时: {(stage.duration / 1000).toFixed(2)}s
                </div>
              )
            }
            return null
          })()}
        </div>
      )}

      {currentPipeline.status === 'FAILED' && (
        <ErrorPanel stages={sortedStages} logs={logs} />
      )}
      
      <div className="flex-1 bg-gray-900 rounded-xl overflow-hidden flex flex-col">
        <div className="px-4 py-2 bg-gray-800 border-b border-gray-700 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-gray-300 text-sm font-medium">构建日志</span>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveStage(null)}
                className={`px-2 py-1 text-xs rounded transition-colors ${
                  !activeStage ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                全部
              </button>
              {sortedStages.map(stage => (
                <button
                  key={stage.name}
                  onClick={() => setActiveStage(activeStage === stage.name ? null : stage.name)}
                  className={`px-2 py-1 text-xs rounded transition-colors ${
                    activeStage === stage.name 
                      ? 'bg-blue-600 text-white' 
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {STAGE_CONFIG[stage.name]?.label || stage.name}
                </button>
              ))}
            </div>
          </div>
          
          <span className="text-gray-500 text-xs">
            {activeStage 
              ? `${getStageLogs(activeStage).length} 条记录`
              : `${logs.length} 条记录`
            }
          </span>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 font-mono text-sm">
          {(activeStage ? getStageLogs(activeStage) : logs).length === 0 ? (
            <div className="text-gray-500 text-center py-8">
              {activeStage ? '该阶段暂无日志' : '等待日志...'}
            </div>
          ) : (
            (activeStage ? getStageLogs(activeStage) : logs).map((log, index) => (
              <div key={index} className={`mb-1 ${getLogColor(log.level)}`}>
                <span className="text-gray-500 mr-2">
                  [{format(new Date(log.timestamp), 'HH:mm:ss')}]
                </span>
                <span className="text-gray-400 mr-2">
                  [{log.stage}]
                </span>
                <span className="whitespace-pre-wrap">{log.message}</span>
              </div>
            ))
          )}
          
          <div ref={logsEndRef} />
        </div>
      </div>
    </div>
  )
}

function StageNode({ stage, isActive, onClick }: { 
  stage: Stage
  isActive: boolean
  onClick: () => void
}) {
  const config = STAGE_CONFIG[stage.name] || { 
    icon: Circle, 
    label: stage.name,
    color: 'gray'
  }
  const Icon = config.icon
  
  const statusColors = {
    PENDING: 'bg-gray-100 border-gray-300 text-gray-400',
    RUNNING: 'bg-blue-500 border-blue-600 text-white shadow-lg shadow-blue-200 animate-pulse',
    SUCCESS: 'bg-green-500 border-green-600 text-white shadow-lg shadow-green-200',
    FAILED: 'bg-red-500 border-red-600 text-white shadow-lg shadow-red-200'
  }
  
  const isClickable = stage.status !== 'PENDING'
  
  return (
    <div className="flex flex-col items-center gap-2 z-10">
      <button
        onClick={onClick}
        disabled={!isClickable}
        className={`
          w-14 h-14 rounded-full border-2 flex items-center justify-center
          transition-all duration-300
          ${statusColors[stage.status]}
          ${isActive ? 'ring-4 ring-blue-100 scale-110' : ''}
          ${isClickable ? 'cursor-pointer hover:scale-105' : 'cursor-default'}
        `}
      >
        <Icon className="w-6 h-6" />
      </button>
      
      <div className="text-center">
        <div className={`
          text-xs font-medium transition-colors
          ${stage.status === 'RUNNING' ? 'text-blue-600' : 'text-gray-600'}
          ${isActive ? 'text-blue-700' : ''}
        `}>
          {config.label}
        </div>
        
        {stage.duration && (
          <div className="text-[10px] text-gray-400 mt-0.5">
            {(stage.duration / 1000).toFixed(1)}s
          </div>
        )}
      </div>
    </div>
  )
}

function calculateProgressWidth(stages: Stage[]): string {
  if (stages.length === 0) return '0%'
  
  const completedStages = stages.filter(s => s.status === 'SUCCESS').length
  const runningStage = stages.find(s => s.status === 'RUNNING')
  
  if (runningStage) {
    const baseProgress = (completedStages / (stages.length - 1)) * 100
    return `${Math.min(baseProgress, 95)}%`
  }
  
  if (stages.some(s => s.status === 'FAILED')) {
    const failedIndex = stages.findIndex(s => s.status === 'FAILED')
    return `${(failedIndex / (stages.length - 1)) * 100}%`
  }
  
  return `${(completedStages / (stages.length - 1)) * 100}%`
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { icon: any; className: string; label: string }> = {
    PENDING: { icon: Clock, className: 'bg-gray-100 text-gray-600', label: '等待中' },
    RUNNING: { icon: Loader2, className: 'bg-blue-100 text-blue-600', label: '运行中' },
    SUCCESS: { icon: CheckCircle, className: 'bg-green-100 text-green-600', label: '成功' },
    FAILED: { icon: XCircle, className: 'bg-red-100 text-red-600', label: '失败' },
    CANCELLED: { icon: XCircle, className: 'bg-yellow-100 text-yellow-600', label: '已取消' }
  }
  
  const { icon: Icon, className, label } = config[status] || config.PENDING
  
  return (
    <span className={`flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-full ${className}`}>
      <Icon className={`w-4 h-4 ${status === 'RUNNING' ? 'animate-spin' : ''}`} />
      {label}
    </span>
  )
}

function StageStatusBadge({ status }: { status: string }) {
  const colors = {
    PENDING: 'bg-gray-100 text-gray-500',
    RUNNING: 'bg-blue-100 text-blue-600',
    SUCCESS: 'bg-green-100 text-green-600',
    FAILED: 'bg-red-100 text-red-600'
  }
  
  const labels = {
    PENDING: '等待中',
    RUNNING: '运行中',
    SUCCESS: '成功',
    FAILED: '失败'
  }
  
  return (
    <span className={`px-2 py-0.5 text-xs rounded ${colors[status as keyof typeof colors] || colors.PENDING}`}>
      {labels[status as keyof typeof labels] || status}
    </span>
  )
}

function getLogColor(level: string) {
  const colors: Record<string, string> = {
    INFO: 'text-gray-300',
    WARN: 'text-yellow-400',
    ERROR: 'text-red-400',
    DEBUG: 'text-gray-500'
  }
  return colors[level] || colors.INFO
}

function ErrorPanel({ stages, logs }: { stages: Stage[]; logs: LogEntry[] }) {
  const failedStage = stages.find(s => s.status === 'FAILED')
  const [showDetails, setShowDetails] = useState(false)

  if (!failedStage) return null

  const stageConfig = STAGE_CONFIG[failedStage.name] || { icon: Circle, label: failedStage.name }
  const Icon = stageConfig.icon

  const errorLogs = logs.filter(log =>
    log.stage === failedStage.name && log.level === 'ERROR'
  )

  const lastErrorLog = errorLogs[errorLogs.length - 1]

  return (
    <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
          <Icon className="w-5 h-5 text-red-600" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-semibold text-red-900">构建失败</span>
            <span className="text-xs text-red-600 px-2 py-0.5 bg-red-100 rounded">
              {stageConfig.label}
            </span>
          </div>

          {failedStage.errorMessage && (
            <p className="text-sm text-red-700 mb-2 font-mono">
              {failedStage.errorMessage.slice(0, 200)}
              {failedStage.errorMessage.length > 200 && '...'}
            </p>
          )}

          {!failedStage.errorMessage && lastErrorLog && (
            <p className="text-sm text-red-700 mb-2 font-mono">
              {lastErrorLog.message.slice(0, 200)}
              {lastErrorLog.message.length > 200 && '...'}
            </p>
          )}

          <button
            onClick={() => setShowDetails(!showDetails)}
            className="text-xs text-red-600 hover:text-red-800 underline"
          >
            {showDetails ? '收起详情' : '查看完整错误日志'}
          </button>

          {showDetails && errorLogs.length > 0 && (
            <div className="mt-3 p-3 bg-red-900/10 rounded-lg max-h-48 overflow-y-auto">
              <pre className="text-xs text-red-800 font-mono whitespace-pre-wrap">
                {errorLogs.map(log => log.message).join('\n')}
              </pre>
            </div>
          )}

          {showDetails && errorLogs.length === 0 && lastErrorLog && (
            <div className="mt-3 p-3 bg-red-900/10 rounded-lg max-h-48 overflow-y-auto">
              <pre className="text-xs text-red-800 font-mono whitespace-pre-wrap">
                {lastErrorLog.message}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
