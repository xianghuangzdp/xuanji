import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { 
  ArrowLeft, 
  GitBranch, 
  Play, 
  Settings, 
  History, 
  Variable,
  Edit3,
  Trash2,
  Plus,
  ExternalLink,
  Terminal,
  Folder,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  Webhook,
  Copy,
  FileCode,
  AlertCircle,
  Download,
  HardDrive
} from 'lucide-react'
import { format } from 'date-fns'
import api from '../lib/api'

interface Project {
  id: string
  name: string
  description?: string
  repoUrl: string
  branch: string
  installCmd?: string
  buildCmd?: string
  testCmd?: string
  packageCmd?: string
  startCmd?: string
  outputDir: string
  deployType: string
  deployPath?: string
  createdAt: string
  updatedAt: string
  envVars?: EnvVar[]
}

interface EnvVar {
  id: string
  key: string
  value: string
  isSecret: boolean
}

interface Pipeline {
  id: string
  status: string
  branch: string
  trigger: string
  startedAt: string
  completedAt?: string
  duration?: number
  commitHash?: string
  commitMessage?: string
}

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [project, setProject] = useState<Project | null>(null)
  const [pipelines, setPipelines] = useState<Pipeline[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'overview' | 'pipelines' | 'env' | 'webhook' | 'settings' | 'local'>('overview')
  const [showDeployModal, setShowDeployModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showAddEnvModal, setShowAddEnvModal] = useState(false)
  const [pulling, setPulling] = useState(false)
  const [pullResult, setPullResult] = useState<{ success: boolean; message: string } | null>(null)
  
  useEffect(() => {
    if (id) {
      fetchProject()
      fetchPipelines()
    }
  }, [id])
  
  async function fetchProject() {
    try {
      const res = await api.get(`/projects/${id}`)
      if (res.data.success) {
        setProject(res.data.data)
      }
    } catch (err) {
      console.error('Failed to fetch project:', err)
    } finally {
      setLoading(false)
    }
  }
  
  async function fetchPipelines() {
    try {
      const res = await api.get(`/pipelines?projectId=${id}`)
      if (res.data.success) {
        setPipelines(res.data.data.filter((p: any) => p.projectId === id))
      }
    } catch (err) {
      console.error('Failed to fetch pipelines:', err)
    }
  }
  
  async function handleDelete() {
    if (!confirm('确定要删除这个项目吗？此操作不可恢复。')) return

    try {
      await api.delete(`/projects/${id}`)
      navigate('/projects')
    } catch (err: any) {
      alert('删除失败: ' + err.message)
    }
  }

  async function handlePull() {
    setPulling(true)
    setPullResult(null)

    try {
      const res = await api.post(`/projects/${id}/pull`)
      if (res.data.success) {
        setPullResult({
          success: true,
          message: res.data.data.message
        })
      } else {
        setPullResult({
          success: false,
          message: res.data.error || '拉取失败'
        })
      }
    } catch (err: any) {
      setPullResult({
        success: false,
        message: err.response?.data?.error || '拉取失败'
      })
    } finally {
      setPulling(false)
    }
  }
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">加载中...</div>
      </div>
    )
  }
  
  if (!project) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">项目不存在</div>
      </div>
    )
  }
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/projects')}
            className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
              <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded">
                {project.branch}
              </span>
            </div>
            <a 
              href={project.repoUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700 mt-1"
            >
              {project.repoUrl}
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={handlePull}
            disabled={pulling}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {pulling ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            拉取代码
          </button>

          <button
            onClick={() => setShowDeployModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Play className="w-4 h-4" />
            部署
          </button>
          
          <button
            onClick={() => setShowEditModal(true)}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Edit3 className="w-4 h-4" />
            编辑
          </button>
          
          <button
            onClick={handleDelete}
            className="flex items-center gap-2 px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {pullResult && (
        <div className={`p-4 rounded-lg ${pullResult.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
          <div className="flex items-center gap-2">
            {pullResult.success ? (
              <CheckCircle className="w-5 h-5 text-green-600" />
            ) : (
              <XCircle className="w-5 h-5 text-red-600" />
            )}
            <span className={pullResult.success ? 'text-green-800' : 'text-red-800'}>
              {pullResult.message}
            </span>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-8">
          {[
            { key: 'overview', label: '概览', icon: Terminal },
            { key: 'pipelines', label: '流水线', icon: History },
            { key: 'local', label: '本地代码', icon: HardDrive },
            { key: 'env', label: '环境变量', icon: Variable },
            { key: 'webhook', label: 'Webhook', icon: Webhook },
            { key: 'settings', label: '设置', icon: Settings },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key as any)}
              className={`flex items-center gap-2 py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === key
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </nav>
      </div>
      
      {/* Content */}
      {activeTab === 'overview' && (
        <OverviewTab project={project} pipelines={pipelines.slice(0, 5)} />
      )}
      
      {activeTab === 'pipelines' && (
        <PipelinesTab pipelines={pipelines} />
      )}

      {activeTab === 'local' && (
        <LocalRepoTab projectId={project.id} />
      )}

      {activeTab === 'env' && (
        <EnvVarsTab 
          project={project} 
          onAdd={() => setShowAddEnvModal(true)}
          onRefresh={fetchProject}
        />
      )}

      {activeTab === 'webhook' && (
        <WebhookTab projectId={project.id} />
      )}

      {activeTab === 'settings' && (
        <SettingsTab project={project} />
      )}
      
      {/* Modals */}
      {showDeployModal && (
        <DeployModal 
          project={project} 
          onClose={() => setShowDeployModal(false)}
          onDeploy={fetchPipelines}
        />
      )}
      
      {showEditModal && (
        <EditProjectModal
          project={project}
          onClose={() => { setShowEditModal(false); fetchProject() }}
        />
      )}
      
      {showAddEnvModal && (
        <AddEnvVarModal
          projectId={project.id}
          onClose={() => { setShowAddEnvModal(false); fetchProject() }}
        />
      )}
    </div>
  )
}

// 概览 Tab
function OverviewTab({ project, pipelines }: { project: Project; pipelines: Pipeline[] }) {
  const navigate = useNavigate()
  
  const stats = [
    { label: '总部署次数', value: pipelines.length },
    { label: '成功', value: pipelines.filter(p => p.status === 'SUCCESS').length, color: 'text-green-600' },
    { label: '失败', value: pipelines.filter(p => p.status === 'FAILED').length, color: 'text-red-600' },
  ]
  
  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {stats.map(({ label, value, color }) => (
          <div key={label} className="bg-white rounded-xl border border-gray-200 p-6">
            <p className="text-sm text-gray-500 mb-1">{label}</p>
            <p className={`text-3xl font-bold ${color || 'text-gray-900'}`}>{value}</p>
          </div>
        ))}
      </div>
      
      {/* Config */}
      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Terminal className="w-5 h-5 text-gray-400" />
            构建配置
          </h3>
          
          <div className="space-y-3">
            <ConfigItem label="安装命令" value={project.installCmd || '-'} />
            <ConfigItem label="构建命令" value={project.buildCmd || '-'} />
            <ConfigItem label="测试命令" value={project.testCmd || '-'} />
            <ConfigItem label="打包命令" value={project.packageCmd || '-'} />
            <ConfigItem label="启动命令" value={project.startCmd || '-'} />
            <ConfigItem label="输出目录" value={project.outputDir} />
          </div>
        </div>
        
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Folder className="w-5 h-5 text-gray-400" />
            部署配置
          </h3>
          
          <div className="space-y-3">
            <ConfigItem label="部署方式" value={project.deployType === 'LOCAL' ? '本地目录' : 'Docker'} />
            <ConfigItem label="部署路径" value={project.deployPath || '默认'} />
          </div>
        </div>
      </div>
      
      {/* Recent Pipelines */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">最近部署</h3>
        </div>
        
        {pipelines.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <History className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-gray-500 mb-2">暂无部署记录</p>
            <p className="text-sm text-gray-400">点击上方"部署"按钮开始第一次部署</p>
          </div>
        ) : (
          <div className="space-y-3">
            {pipelines.map((pipeline) => (
              <div
                key={pipeline.id}
                onClick={() => navigate(`/pipelines/${pipeline.id}`)}
                className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-primary-300 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-4">
                  <StatusIcon status={pipeline.status} />
                  <div>
                    <div className="flex items-center gap-2">
                      <GitBranch className="w-4 h-4 text-gray-400" />
                      <span className="font-medium">{pipeline.branch}</span>
                      {pipeline.commitHash && (
                        <span className="text-xs text-gray-500 font-mono">
                          {pipeline.commitHash.slice(0, 7)}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      {format(new Date(pipeline.startedAt), 'yyyy-MM-dd HH:mm:ss')}
                    </p>
                  </div>
                </div>
                
                <div className="text-right">
                  <StatusBadge status={pipeline.status} />
                  {pipeline.duration && (
                    <p className="text-sm text-gray-500 mt-1">
                      <Clock className="w-3 h-3 inline mr-1" />
                      {(pipeline.duration / 1000).toFixed(1)}s
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

// 流水线 Tab
function PipelinesTab({ pipelines }: { pipelines: Pipeline[] }) {
  const navigate = useNavigate()
  
  return (
    <div className="bg-white rounded-xl border border-gray-200">
      <div className="p-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">全部部署记录</h3>
      </div>
      
      {pipelines.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500">暂无部署记录</p>
        </div>
      ) : (
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">状态</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">分支</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">触发方式</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">开始时间</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">耗时</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {pipelines.map((pipeline) => (
              <tr
                key={pipeline.id}
                onClick={() => navigate(`/pipelines/${pipeline.id}`)}
                className="hover:bg-gray-50 cursor-pointer"
              >
                <td className="px-6 py-4">
                  <StatusBadge status={pipeline.status} />
                </td>
                <td className="px-6 py-4 text-sm text-gray-900">{pipeline.branch}</td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {pipeline.trigger === 'MANUAL' ? '手动' : 'Webhook'}
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {format(new Date(pipeline.startedAt), 'yyyy-MM-dd HH:mm:ss')}
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {pipeline.duration ? `${(pipeline.duration / 1000).toFixed(1)}s` : '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

// 环境变量 Tab
function EnvVarsTab({ project, onAdd, onRefresh }: { project: Project; onAdd: () => void; onRefresh: () => void }) {
  async function handleDelete(envVarId: string) {
    if (!confirm('确定要删除这个环境变量吗？')) return
    
    try {
      await api.delete(`/projects/${project.id}/env/${envVarId}`)
      onRefresh()
    } catch (err: any) {
      alert('删除失败: ' + err.message)
    }
  }
  
  return (
    <div className="bg-white rounded-xl border border-gray-200">
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">环境变量</h3>
        <button
          onClick={onAdd}
          className="flex items-center gap-2 px-3 py-2 bg-primary-600 text-white text-sm rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          添加变量
        </button>
      </div>
      
      {!project.envVars || project.envVars.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Variable className="w-8 h-8 text-gray-400" />
          </div>
          <p className="text-gray-500 mb-2">暂无环境变量</p>
          <p className="text-sm text-gray-400">环境变量将在构建时注入到项目中</p>
        </div>
      ) : (
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">变量名</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">值</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">类型</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {project.envVars.map((env) => (
              <tr key={env.id}>
                <td className="px-6 py-4 text-sm font-mono text-gray-900">{env.key}</td>
                <td className="px-6 py-4 text-sm text-gray-600">
                  {env.isSecret ? '••••••••' : env.value}
                </td>
                <td className="px-6 py-4">
                  {env.isSecret ? (
                    <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-700 rounded">
                      敏感
                    </span>
                  ) : (
                    <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded">
                      普通
                    </span>
                  )}
                </td>
                <td className="px-6 py-4 text-right">
                  <button
                    onClick={() => handleDelete(env.id)}
                    className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

// Webhook Tab
function WebhookTab({ projectId }: { projectId: string }) {
  const [webhookUrl, setWebhookUrl] = useState('')
  const [copied, setCopied] = useState(false)
  
  useEffect(() => {
    const baseUrl = window.location.origin.replace('5173', '3000')
    setWebhookUrl(`${baseUrl}/api/webhook/deploy/${projectId}`)
  }, [projectId])
  
  function handleCopy() {
    navigator.clipboard.writeText(webhookUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Webhook className="w-5 h-5 text-primary-500" />
          Webhook 配置
        </h3>
        
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-blue-500 mt-0.5" />
            <div className="text-sm text-blue-700">
              <p className="font-medium mb-1">如何配置 Webhook</p>
              <p>将此 URL 添加到 Git 仓库的 Webhook 设置中，当代码推送到指定分支时，将自动触发部署。</p>
            </div>
          </div>
        </div>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Webhook URL</label>
            <div className="flex gap-2">
              <code className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-mono break-all">
                {webhookUrl}
              </code>
              <button
                onClick={handleCopy}
                className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
              >
                {copied ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? '已复制' : '复制'}
              </button>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">请求方法</label>
            <code className="px-3 py-1 bg-gray-100 text-gray-700 rounded text-sm font-mono">POST</code>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Content-Type</label>
            <code className="px-3 py-1 bg-gray-100 text-gray-700 rounded text-sm font-mono">application/json</code>
          </div>
        </div>
      </div>
      
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <FileCode className="w-5 h-5 text-primary-500" />
          GitHub / GitLab 配置示例
        </h3>
        
        <div className="space-y-4 text-sm text-gray-600">
          <div>
            <p className="font-medium text-gray-900 mb-2">GitHub:</p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>进入仓库 Settings → Webhooks → Add webhook</li>
              <li>Payload URL: 填写上方 Webhook URL</li>
              <li>Content type: 选择 application/json</li>
              <li>Events: 选择 Push events</li>
              <li>点击 Add webhook</li>
            </ol>
          </div>
          
          <div>
            <p className="font-medium text-gray-900 mb-2">GitLab:</p>
            <ol className="list-decimal list-inside space-y-1 ml-2">
              <li>进入仓库 Settings → Webhooks</li>
              <li>URL: 填写上方 Webhook URL</li>
              <li>Trigger: 勾选 Push events</li>
              <li>点击 Add webhook</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  )
}

// 设置 Tab
function SettingsTab({ project }: { project: Project }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-6">
      <h3 className="text-lg font-semibold text-gray-900">项目信息</h3>
      
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">项目 ID</label>
          <input 
            type="text" 
            value={project.id} 
            readOnly 
            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-500 text-sm font-mono"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">创建时间</label>
          <input 
            type="text" 
            value={format(new Date(project.createdAt), 'yyyy-MM-dd HH:mm:ss')} 
            readOnly 
            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-500 text-sm"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">最后更新</label>
          <input 
            type="text" 
            value={format(new Date(project.updatedAt), 'yyyy-MM-dd HH:mm:ss')} 
            readOnly 
            className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-500 text-sm"
          />
        </div>
      </div>
      
      <div className="pt-6 border-t border-gray-200">
        <h3 className="text-lg font-semibold text-red-600 mb-4">危险操作</h3>
        <p className="text-sm text-gray-500 mb-4">删除项目将同时删除所有部署记录和配置，此操作不可恢复。</p>
      </div>
    </div>
  )
}

// 部署弹窗
function DeployModal({ project, onClose, onDeploy }: { project: Project; onClose: () => void; onDeploy: () => void }) {
  const [branch, setBranch] = useState(project.branch)
  const [branches, setBranches] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [fetchingBranches, setFetchingBranches] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    fetchBranches()
  }, [project.id])

  async function fetchBranches() {
    setFetchingBranches(true)
    try {
      const res = await api.get(`/projects/${project.id}/branches`)
      if (res.data.success) {
        setBranches(res.data.data)
        if (!branch && res.data.data.length > 0) {
          setBranch(res.data.data[0])
        }
      }
    } catch (err) {
      console.error('Failed to fetch branches:', err)
    } finally {
      setFetchingBranches(false)
    }
  }

  async function handleDeploy() {
    setLoading(true)
    try {
      const res = await api.post(`/projects/${project.id}/deploy`, { branch })
      if (res.data.success) {
        onDeploy()
        navigate(`/pipelines/${res.data.data.id}`)
      }
    } catch (err: any) {
      alert('部署失败: ' + err.message)
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl w-full max-w-md">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">开始部署</h3>
          <p className="text-sm text-gray-500 mt-1">选择要部署的分支</p>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-medium text-gray-700">分支</label>
              <button
                onClick={fetchBranches}
                disabled={fetchingBranches}
                className="text-xs text-primary-600 hover:text-primary-700 flex items-center gap-1"
              >
                {fetchingBranches ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  '刷新分支列表'
                )}
              </button>
            </div>

            {branches.length > 0 ? (
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
              >
                {branches.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="main"
              />
            )}
          </div>

          <div className="bg-gray-50 rounded-lg p-3 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-gray-400" />
              <span>将部署到: <code className="bg-gray-200 px-1 py-0.5 rounded">{branch || project.branch}</code></span>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 p-6 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleDeploy}
            disabled={loading || !branch}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            开始部署
          </button>
        </div>
      </div>
    </div>
  )
}

// 编辑项目弹窗
function EditProjectModal({ project, onClose }: { project: Project; onClose: () => void }) {
  const [formData, setFormData] = useState(project)
  const [loading, setLoading] = useState(false)
  
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    try {
      const { envVars, ...updateData } = formData
      const res = await api.put(`/projects/${project.id}`, updateData)
      if (res.data.success) {
        onClose()
      }
    } catch (err: any) {
      alert('更新失败: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">编辑项目</h3>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">项目名称</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
              <textarea
                value={formData.description || ''}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">默认分支</label>
              <input
                type="text"
                value={formData.branch}
                onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">输出目录</label>
              <input
                type="text"
                value={formData.outputDir}
                onChange={(e) => setFormData({ ...formData, outputDir: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">安装命令</label>
              <input
                type="text"
                value={formData.installCmd || ''}
                onChange={(e) => setFormData({ ...formData, installCmd: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">构建命令</label>
              <input
                type="text"
                value={formData.buildCmd || ''}
                onChange={(e) => setFormData({ ...formData, buildCmd: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                测试命令
                <span className="text-gray-400 font-normal ml-2">可选</span>
              </label>
              <input
                type="text"
                value={formData.testCmd || ''}
                onChange={(e) => setFormData({ ...formData, testCmd: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="npm run test"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                打包命令
                <span className="text-gray-400 font-normal ml-2">可选</span>
              </label>
              <input
                type="text"
                value={formData.packageCmd || ''}
                onChange={(e) => setFormData({ ...formData, packageCmd: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="npm run package"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                启动命令
                <span className="text-gray-400 font-normal ml-2">可选</span>
              </label>
              <input
                type="text"
                value={formData.startCmd || ''}
                onChange={(e) => setFormData({ ...formData, startCmd: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="npm start"
              />
            </div>
          </div>
          
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
            >
              {loading ? '保存中...' : '保存'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// 添加环境变量弹窗
function AddEnvVarModal({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  const [key, setKey] = useState('')
  const [value, setValue] = useState('')
  const [isSecret, setIsSecret] = useState(false)
  const [loading, setLoading] = useState(false)
  
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    
    try {
      const res = await api.post(`/projects/${projectId}/env`, { key, value, isSecret })
      if (res.data.success) {
        onClose()
      }
    } catch (err: any) {
      alert('添加失败: ' + err.message)
    } finally {
      setLoading(false)
    }
  }
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl w-full max-w-md">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">添加环境变量</h3>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">变量名</label>
            <input
              type="text"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              placeholder="API_KEY"
              required
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">值</label>
            <input
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              required
            />
          </div>
          
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isSecret"
              checked={isSecret}
              onChange={(e) => setIsSecret(e.target.checked)}
              className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
            />
            <label htmlFor="isSecret" className="text-sm text-gray-700">
              敏感信息（值将被隐藏）
            </label>
          </div>
          
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={loading || !key || !value}
              className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50"
            >
              {loading ? '添加中...' : '添加'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// 本地代码 Tab
function LocalRepoTab({ projectId }: { projectId: string }) {
  const [repoInfo, setRepoInfo] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchRepoInfo()
  }, [projectId])

  async function fetchRepoInfo() {
    try {
      const res = await api.get(`/projects/${projectId}/repo-info`)
      if (res.data.success) {
        setRepoInfo(res.data.data)
      }
    } catch (err) {
      console.error('Failed to fetch repo info:', err)
    } finally {
      setLoading(false)
    }
  }

  function formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  function formatDate(dateStr: string): string {
    if (!dateStr) return '-'
    return format(new Date(dateStr), 'yyyy-MM-dd HH:mm:ss')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 text-gray-400 animate-spin" />
      </div>
    )
  }

  if (!repoInfo?.exists) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Folder className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">本地代码不存在</h3>
        <p className="text-gray-500 mb-4">代码尚未拉取到本地，请先执行拉取操作</p>
        <p className="text-sm text-gray-400">{repoInfo?.path}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <HardDrive className="w-5 h-5 text-gray-400" />
          本地代码信息
        </h3>

        <div className="grid grid-cols-2 gap-6">
          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-500 mb-1">代码目录</label>
            <code className="block text-sm font-mono bg-gray-50 px-3 py-2 rounded break-all">
              {repoInfo.path}
            </code>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">当前分支</label>
            <div className="flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-gray-400" />
              <span className="text-gray-900">{repoInfo.branch || '-'}</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">最新 Commit</label>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                {repoInfo.commitHash?.slice(0, 8) || '-'}
              </span>
            </div>
          </div>

          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-500 mb-1">Commit 信息</label>
            <p className="text-sm text-gray-900">{repoInfo.commitMessage || '-'}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">作者</label>
            <p className="text-sm text-gray-900">{repoInfo.author || '-'}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">提交时间</label>
            <p className="text-sm text-gray-900">{formatDate(repoInfo.commitDate)}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">目录大小</label>
            <p className="text-sm text-gray-900">{formatBytes(repoInfo.size || 0)}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-500 mb-1">最后修改</label>
            <p className="text-sm text-gray-900">{formatDate(repoInfo.lastModified)}</p>
          </div>

          <div className="col-span-2">
            <label className="block text-sm font-medium text-gray-500 mb-1">远程地址</label>
            <code className="block text-sm font-mono bg-gray-50 px-3 py-2 rounded break-all">
              {repoInfo.remoteUrl || '-'}
            </code>
          </div>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-blue-500 mt-0.5" />
          <div className="text-sm text-blue-700">
            <p className="font-medium mb-1">提示</p>
            <p>本地代码用于部署时编译构建。部署前请确保代码已是最新版本。</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// 辅助组件
function ConfigItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
      <span className="text-sm text-gray-500">{label}</span>
      <code className="text-sm font-mono bg-gray-50 px-2 py-1 rounded">{value}</code>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    PENDING: 'bg-gray-100 text-gray-600',
    RUNNING: 'bg-blue-100 text-blue-600',
    SUCCESS: 'bg-green-100 text-green-600',
    FAILED: 'bg-red-100 text-red-600',
    CANCELLED: 'bg-yellow-100 text-yellow-600'
  }
  
  const labels: Record<string, string> = {
    PENDING: '等待中',
    RUNNING: '运行中',
    SUCCESS: '成功',
    FAILED: '失败',
    CANCELLED: '已取消'
  }
  
  return (
    <span className={`px-2 py-1 text-xs font-medium rounded ${colors[status] || colors.PENDING}`}>
      {labels[status] || status}
    </span>
  )
}

function StatusIcon({ status }: { status: string }) {
  const icons: Record<string, any> = {
    PENDING: Clock,
    RUNNING: Loader2,
    SUCCESS: CheckCircle,
    FAILED: XCircle,
    CANCELLED: XCircle
  }
  
  const colors: Record<string, string> = {
    PENDING: 'text-gray-400',
    RUNNING: 'text-blue-500',
    SUCCESS: 'text-green-500',
    FAILED: 'text-red-500',
    CANCELLED: 'text-yellow-500'
  }
  
  const Icon = icons[status] || Clock
  
  return (
    <Icon className={`w-5 h-5 ${colors[status]} ${status === 'RUNNING' ? 'animate-spin' : ''}`} />
  )
}
