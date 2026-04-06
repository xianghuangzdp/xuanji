import { FC } from 'react'
import { Routes, Route, Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, FolderGit2, Activity } from 'lucide-react'
import ProjectList from './pages/ProjectList'
import ProjectDetail from './pages/ProjectDetail'
import PipelineList from './pages/PipelineList'
import PipelineDetail from './pages/PipelineDetail'

function Navigation() {
  const location = useLocation()
  
  const isActive = (path: string) => {
    if (path === '/' && location.pathname === '/') return true
    if (path !== '/' && location.pathname.startsWith(path)) return true
    return false
  }
  
  const navItems = [
    { path: '/', icon: LayoutDashboard, label: '概览' },
    { path: '/projects', icon: FolderGit2, label: '项目' },
    { path: '/pipelines', icon: Activity, label: '流水线' },
  ]
  
  return (
    <nav className="w-64 bg-white border-r border-gray-200 min-h-screen">
      <div className="p-6 border-b border-gray-200">
        <h1 className="text-xl font-bold text-gray-900">Deploy Platform</h1>
        <p className="text-sm text-gray-500 mt-1">本地化部署平台</p>
      </div>
      
      <div className="p-4 space-y-1">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              isActive(item.path)
                ? 'bg-primary-50 text-primary-600'
                : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            <item.icon className="w-5 h-5" />
            <span className="font-medium">{item.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  )
}

const App: FC = () => {
  return (
    <div className="flex">
      <Navigation />
      
      <main className="flex-1 min-h-screen bg-gray-50">
        <div className="p-8">
          <Routes>
            <Route path="/" element={<ProjectList />} />
            <Route path="/projects" element={<ProjectList />} />
            <Route path="/projects/:id" element={<ProjectDetail />} />
            <Route path="/pipelines" element={<PipelineList />} />
            <Route path="/pipelines/:id" element={<PipelineDetail />} />
          </Routes>
        </div>
      </main>
    </div>
  )
}

export default App
