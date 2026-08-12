import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import { Plus, Trash2, Settings, BarChart3, Trophy, PlayCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const STATUS_COLORS = {
  active: 'bg-green-100 text-green-700',
  draft: 'bg-yellow-100 text-yellow-700',
  paused: 'bg-gray-100 text-gray-600',
  archived: 'bg-red-100 text-red-600'
}
const TYPE_LABELS = {
  points_based: 'Points Based',
  cashback: 'Cashback',
  tiered: 'Tiered',
  subscription: 'Subscription'
}

export default function ProgramsPage() {
  const [programs, setPrograms] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/programs').then(r => setPrograms(r.data)).finally(() => setLoading(false))
  }, [])

  const deleteProgram = async (id, name) => {
    if (!confirm(`Delete "${name}"? This will delete all rules, tiers, rewards and customer data.`)) return
    await api.delete(`/programs/${id}`)
    setPrograms(p => p.filter(x => x.program_id !== id))
    toast.success('Program deleted')
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Loyalty Programs</h1>
          <p className="text-gray-500 text-sm mt-1">Manage all your loyalty program configurations</p>
        </div>
        <Link to="/programs/new" className="btn-primary flex items-center gap-2">
          <Plus className="w-4 h-4" />New Program
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse" />)}
        </div>
      ) : programs.length === 0 ? (
        <div className="card text-center py-20">
          <Trophy className="w-16 h-16 text-gray-200 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">No loyalty programs yet</h3>
          <p className="text-gray-400 mb-6 max-w-sm mx-auto">
            Design your first loyalty program. Configure points, tiers, rewards and simulate performance.
          </p>
          <Link to="/programs/new" className="btn-primary inline-flex items-center gap-2">
            <Plus className="w-4 h-4" />Create Your First Program
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {programs.map(p => (
            <div key={p.program_id} className="card flex items-center gap-4 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
                <Trophy className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-gray-900">{p.program_name}</h3>
                  <span className={clsx('badge', STATUS_COLORS[p.status] || STATUS_COLORS.draft)}>{p.status}</span>
                </div>
                <p className="text-sm text-gray-400 mt-0.5">
                  {TYPE_LABELS[p.program_type] || p.program_type} • Created {new Date(p.created_date).toLocaleDateString()}
                </p>
                {p.description && <p className="text-xs text-gray-400 truncate mt-0.5">{p.description}</p>}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button onClick={() => navigate(`/programs/${p.program_id}/rules`)}
                  className="btn-secondary text-xs flex items-center gap-1.5">
                  <Settings className="w-3.5 h-3.5" />Configure
                </button>
                <button onClick={() => navigate(`/programs/${p.program_id}/simulation`)}
                  className="btn-primary text-xs flex items-center gap-1.5">
                  <PlayCircle className="w-3.5 h-3.5" />Simulate
                </button>
                <button onClick={() => navigate(`/programs/${p.program_id}/analytics`)}
                  className="btn-secondary text-xs flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5" />Analytics
                </button>
                <button onClick={() => deleteProgram(p.program_id, p.program_name)}
                  className="btn-danger text-xs p-2">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
