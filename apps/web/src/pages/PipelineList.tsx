import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import api from '../lib/api'
import { useStore } from '../lib/store'

export default function PipelineList() {
  const { pipelines, setPipelines } = useStore()
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()
  
  useEffect(() => {
    fetchPipelines()
  }, [])
  
  async function fetchPipelines() {
    try {
      const res = await api.get('/pipelines')
      if (res.data.success) {
        setPipelines(res.data.data)
      }
    } catch (err) {
      console.error('Failed to fetch pipelines:', err)
    } finally {
      setLoading(false)
    }
  }
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64"
      >
        <div className="text-gray-500"
        >加载中...</div>
      </div>
    )
  }
  
  return (
    <div>
      <div className="mb-8"
      >
        <h2 className="text-2xl font-bold text-gray-900"
        >流水线</h2>
        <p className="text-gray-500 mt-1"
        >查看所有部署记录</p>
      </div>
      
      {pipelines.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center"
        >
          <p className="text-gray-500"
        >暂无流水线记录</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden"
        >
          <table className="w-full"
        >
            <thead className="bg-gray-50 border-b border-gray-200"
        >
              <tr>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-700"
        >项目</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-700"
        >分支</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-700"
        >状态</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-700"
        >触发方式</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-700"
        >开始时间</th>
                <th className="px-6 py-4 text-left text-sm font-medium text-gray-700"
        >耗时</th>
              </tr>
            </thead>
            
            <tbody className="divide-y divide-gray-200"
        >
              {pipelines.map((pipeline) => (
                <tr
                  key={pipeline.id}
                  onClick={() => navigate(`/pipelines/${pipeline.id}`)}
                  className="hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  <td className="px-6 py-4 text-sm text-gray-900"
        >{pipeline.project?.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600"
        >{pipeline.branch}</td>
                  <td className="px-6 py-4"
        >
                    <StatusBadge status={pipeline.status} />
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600"
        >
                    {pipeline.trigger === 'MANUAL' ? '手动' : 'Webhook'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600"
        >
                    {format(new Date(pipeline.startedAt), 'yyyy-MM-dd HH:mm:ss')}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600"
        >
                    {pipeline.duration ? `${(pipeline.duration / 1000).toFixed(1)}s` : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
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
