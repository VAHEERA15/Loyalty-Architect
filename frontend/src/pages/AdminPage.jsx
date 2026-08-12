import { useEffect, useState } from 'react'
import api from '../api/axios'
import StatCard from '../components/StatCard'
import { Shield, Building2, Layers, Users, Trophy, RefreshCw } from 'lucide-react'
import clsx from 'clsx'

export default function AdminPage() {
  const [stats, setStats] = useState(null)
  const [companies, setCompanies] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.get('/admin/stats'), api.get('/admin/companies')])
      .then(([s, c]) => { setStats(s.data); setCompanies(c.data) })
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title flex items-center gap-2"><Shield className="w-6 h-6 text-blue-600" />Admin Dashboard</h1>
          <p className="text-gray-500 text-sm mt-1">Platform-wide management and monitoring</p>
        </div>
        <button onClick={() => window.location.reload()} className="btn-secondary flex items-center gap-2 text-sm">
          <RefreshCw className="w-4 h-4" />Refresh
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse" />)}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard title="Companies" value={stats?.totalCompanies || 0} icon={Building2} color="blue" />
            <StatCard title="Programs" value={stats?.totalPrograms || 0} icon={Layers} color="purple" />
            <StatCard title="Customers" value={(stats?.totalCustomers || 0).toLocaleString()} icon={Users} color="green" />
            <StatCard title="Total Points" value={(stats?.totalPoints || 0).toLocaleString()} icon={Trophy} color="orange" />
          </div>

          <div className="card">
            <h2 className="section-title mb-4">Registered Companies</h2>
            {companies.length === 0 ? (
              <div className="text-center py-8 text-gray-400">No companies registered yet</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50">
                      {['Company', 'Industry', 'Country', 'Programs', 'Status', 'Registered'].map(h => (
                        <th key={h} className="text-left py-3 px-4 font-medium text-gray-600">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {companies.map(c => (
                      <tr key={c.company_id} className="hover:bg-gray-50 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-medium text-gray-900">{c.company_name}</div>
                          <div className="text-xs text-gray-400">{c.email}</div>
                        </td>
                        <td className="py-3 px-4 text-gray-500">{c.industry}</td>
                        <td className="py-3 px-4 text-gray-500">{c.country}</td>
                        <td className="py-3 px-4 text-center font-semibold text-blue-600">{c.program_count}</td>
                        <td className="py-3 px-4">
                          <span className={clsx('badge', c.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600')}>
                            {c.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-gray-400 text-xs">
                          {new Date(c.created_date).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
