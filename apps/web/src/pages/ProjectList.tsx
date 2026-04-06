import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, GitBranch, Play, Trash2 } from 'lucide-react'
import api from '../lib/api'
import { useStore } from '../lib/store'

export default function ProjectList() {
  const { projects, setProjects } = useStore()
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [deploying, setDeploying] = useState<string | null>(null)
  
  useEffect(() => {
    fetchProjects()
  }, [])
  
  async function fetchProjects() {
    try {
      const res = await api.get('/projects')
      if (res.data.success) {
        setProjects(res.data.data)
      }
    } catch (err) {
      console.error('Failed to fetch projects:', err)
    } finally {
      setLoading(false)
    }
  }
  
  async function handleDeploy(projectId: string, e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    
    setDeploying(projectId)
    try {
      const res = await api.post(`/projects/${projectId}/deploy`)
      if (res.data.success) {
        alert('部署已触发！')
      }
    } catch (err: any) {
      alert('部署失败: ' + err.message)
    } finally {
      setDeploying(null)
    }
  }
  
  async function handleDelete(projectId: string, e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    
    if (!confirm('确定要删除这个项目吗？')) return
    
    try {
      await api.delete(`/projects/${projectId}`)
      fetchProjects()
    } catch (err: any) {
      alert('删除失败: ' + err.message)
    }
  }
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500"
        >加载中...</div>
      </div>
    )
  }
  
  return (
    <div>
      <div className="flex items-center justify-between mb-8"
      >
        <div>
          <h2 className="text-2xl font-bold text-gray-900"
          >项目列表</h2>
          <p className="text-gray-500 mt-1"
          >管理你的部署项目</p>
        </div>
        
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          新建项目
        </button>
      </div>
      
      {projects.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center"
        >
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4"
          >
            <GitBranch className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2"
          >还没有项目</h3>
          <p className="text-gray-500 mb-4"
          >点击上方按钮创建你的第一个部署项目</p>
        </div>
      ) : (
        <div className="grid gap-4"
        >
          {projects.map((project) => (
            <Link
              key={project.id}
              to={`/projects/${project.id}`}
              className="bg-white rounded-xl border border-gray-200 p-6 hover:border-primary-300 hover:shadow-sm transition-all group"
            >
              <div className="flex items-start justify-between"
              >
                <div className="flex-1"
                >
                  <div className="flex items-center gap-3 mb-2"
                  >
                    <h3 className="text-lg font-semibold text-gray-900"
                    >{project.name}</h3>
                    <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded"
                    >
                      {project.branch}
                    </span>
                  </div>
                  
                  <p className="text-gray-500 text-sm mb-3"
                  >{project.repoUrl}</p>
                  
                  {project.description && (
                    <p className="text-gray-600 text-sm"
                    >{project.description}</p>
                  )}
                </div>
                
                <div className="flex items-center gap-2"
                >
                  <button
                    onClick={(e) => handleDeploy(project.id, e)}
                    disabled={deploying === project.id}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-primary-600 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors disabled:opacity-50"
                  >
                    <Play className="w-4 h-4" />
                    {deploying === project.id ? '部署中...' : '部署'}
                  </button>
                  
                  <button
                    onClick={(e) => handleDelete(project.id, e)}
                    className="p-1.5 text-gray-400 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
      
      {showModal && <CreateProjectModal onClose={() => { setShowModal(false); fetchProjects() }} />}
    </div>
  )
}

function CreateProjectModal({ onClose }: { onClose: () => void }) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    repoUrl: '',
    branch: 'main',
    installCmd: 'npm install',
    buildCmd: 'npm run build',
    outputDir: 'dist',
    deployType: 'LOCAL',
    deployPath: ''
  })
  const [loading, setLoading] = useState(false)
  
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    
    try {
      const res = await api.post('/projects', formData)
      if (res.data.success) {
        onClose()
      }
    } catch (err: any) {
      alert('创建失败: ' + (err.response?.data?.error || err.message))
    } finally {
      setLoading(false)
    }
  }
  
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
    >
      <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="p-6 border-b border-gray-200"
        >
          <h3 className="text-lg font-semibold text-gray-900"
          >新建项目</h3>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4"
        >
          <div className="grid grid-cols-2 gap-4"
          >
            <div className="col-span-2"
            >
              <label className="block text-sm font-medium text-gray-700 mb-1"
              >项目名称 *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="my-project"
              />
            </div>
            
            <div className="col-span-2"
            >
              <label className="block text-sm font-medium text-gray-700 mb-1"
              >Git 仓库地址 *</label>
              <input
                type="url"
                required
                value={formData.repoUrl}
                onChange={(e) => setFormData({ ...formData, repoUrl: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="https://github.com/user/repo.git"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1"
              >默认分支</label>
              <input
                type="text"
                value={formData.branch}
                onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1"
              >部署方式</label>
              <select
                value={formData.deployType}
                onChange={(e) => setFormData({ ...formData, deployType: e.target.value as 'LOCAL' | 'DOCKER' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="LOCAL"
                >本地目录</option>
                <option value="DOCKER"
                >Docker (MVP暂不支持)</option>
              </select>
            </div>
            
            <div className="col-span-2"
            >
              <label className="block text-sm font-medium text-gray-700 mb-1"
              >安装命令</label>
              <input
                type="text"
                value={formData.installCmd}
                onChange={(e) => setFormData({ ...formData, installCmd: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="npm install"
              />
            </div>
            
            <div className="col-span-2"
            >
              <label className="block text-sm font-medium text-gray-700 mb-1"
              >构建命令</label>
              <input
                type="text"
                value={formData.buildCmd}
                onChange={(e) => setFormData({ ...formData, buildCmd: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="npm run build"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1"
              >输出目录</label>
              <input
                type="text"
                value={formData.outputDir}
                onChange={(e) => setFormData({ ...formData, outputDir: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1"
              >部署路径 (可选)</label>
              <input
                type="text"
                value={formData.deployPath}
                onChange={(e) => setFormData({ ...formData, deployPath: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="/var/www/html"
              />
            </div>
          </div>
          
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200"
          >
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
              {loading ? '创建中...' : '创建项目'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
