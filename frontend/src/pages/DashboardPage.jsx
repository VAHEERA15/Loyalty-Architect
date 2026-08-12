import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import StatCard from '../components/StatCard'
import { Layers, Users, Trophy, TrendingUp, Plus, ArrowRight, Lightbulb } from 'lucide-react'
import clsx from 'clsx'

export default function DashboardPage() {
  const { user } = useAuth()
  const [programs, setPrograms] = useState([])
  const [stats, setStats] = useState({ totalCustomers: 0, totalPrograms: 0, totalPoints: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/programs'),
      api.get('/admin/stats')
    ]).then(([pRes, sRes]) => {
      setPrograms(pRes.data)
      setStats(sRes.data)
    }).finally(() => setLoading(false))
  }, [])

  const statusColor = {
    active: 'bg-green-100 text-green-700',
    draft: 'bg-yellow-100 text-yellow-700',
    paused: 'bg-gray-100 text-gray-600'
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="page-title">Welcome back, {user?.company_name} 👋</h1>
        <p className="text-gray-500 mt-1">Here's an overview of your loyalty programs</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Total Programs" value={programs.length} icon={Layers} color="blue" />
        <StatCard title="Total Customers" value={stats.totalCustomers.toLocaleString()} icon={Users} color="purple" />
        <StatCard title="Points Issued" value={stats.totalPoints.toLocaleString()} icon={Trophy} color="orange" />
        <StatCard title="Active Programs" value={programs.filter(p => p.status === 'active').length} icon={TrendingUp} color="green" />
      </div>

      {/* Programs */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="section-title">Your Loyalty Programs</h2>
        <Link to="/programs/new" className="btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" />New Program
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3].map(i => <div key={i} className="h-40 bg-gray-100 rounded-xl animate-pulse" />)}
        </div>
      ) : programs.length === 0 ? (
        <div className="card text-center py-16">
          <Trophy className="w-14 h-14 text-gray-200 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-700 mb-2">No programs yet</h3>
          <p className="text-gray-400 mb-6">Create your first loyalty program to get started</p>
          <Link to="/programs/new" className="btn-primary inline-flex items-center gap-2">
            <Plus className="w-4 h-4" />Create Loyalty Program
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {programs.map(p => (
            <div key={p.program_id} className="card hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-white" />
                </div>
                <span className={clsx('badge', statusColor[p.status] || statusColor.draft)}>{p.status}</span>
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{p.program_name}</h3>
              <p className="text-xs text-gray-400 mb-4 capitalize">{p.program_type?.replace(/_/g, ' ')}</p>
              <div className="flex gap-2">
                <Link to={`/programs/${p.program_id}/simulation`}
                  className="btn-primary text-xs flex items-center gap-1 flex-1 justify-center">
                  <ArrowRight className="w-3.5 h-3.5" />Manage
                </Link>
                <Link to={`/programs/${p.program_id}/analytics`}
                  className="btn-secondary text-xs flex items-center gap-1">
                  Analytics
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Quick Tips */}
      <div className="mt-8 card bg-gradient-to-r from-blue-50 to-purple-50 border-blue-100">
        <div className="flex items-start gap-3">
          <Lightbulb className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-gray-800 mb-2">Quick Start Guide</h3>
            <ol className="text-sm text-gray-600 space-y-1 list-decimal list-inside">
              <li>Create a loyalty program with a name and type</li>
              <li>Add points rules (e.g. ₹100 spend = 10 points)</li>
              <li>Define membership tiers (Silver, Gold, Platinum)</li>
              <li>Build a rewards catalog</li>
              <li>Import customer data (CSV)</li>
              <li>Run the simulation engine to forecast costs & ROI</li>
              <li>Review AI recommendations and launch!</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  )
}
