import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import api from '../api/axios'
import ProgramNav from '../components/ProgramNav'
import StatCard from '../components/StatCard'
import { BarChart3, Users, TrendingUp, DollarSign, Trophy, Download, RefreshCw, Target, Activity } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Legend, PieChart, Pie, Cell, LineChart, Line
} from 'recharts'
import clsx from 'clsx'
import toast from 'react-hot-toast'

const COLORS = ['#f59e0b', '#94a3b8', '#a855f7', '#3b82f6', '#10b981']
const SEGMENT_COLORS = { vip: '#a855f7', frequent: '#3b82f6', occasional: '#0ea5e9', inactive: '#6b7280', new: '#10b981', lost: '#ef4444' }

export default function AnalyticsPage() {
  const { programId } = useParams()
  const [program, setProgram] = useState(null)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)

  const fetchData = () => {
    setLoading(true)
    Promise.all([
      api.get(`/programs/${programId}`),
      api.get(`/programs/${programId}/analytics/dashboard`)
    ]).then(([p, a]) => { setProgram(p.data); setData(a.data) })
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [programId])

  const exportExcel = async () => {
    setExporting(true)
    try {
      const resp = await api.get(`/programs/${programId}/reports/excel`, { responseType: 'blob' })
      const url = URL.createObjectURL(resp.data)
      const a = document.createElement('a')
      a.href = url; a.download = `loyalty_report.xlsx`; a.click()
      toast.success('Report downloaded!')
    } catch {
      toast.error('Export failed')
    } finally {
      setExporting(false)
    }
  }

  if (loading) return (
    <div>
      <ProgramNav program={program} />
      <div className="p-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse" />)}
        </div>
      </div>
    </div>
  )

  const kpis = data?.kpis || {}
  const tierDist = data?.tier_distribution || []
  const segDist = data?.segment_distribution || []

  return (
    <div>
      <ProgramNav program={program} />
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="page-title">Analytics Engine</h2>
            <p className="text-sm text-gray-500 mt-1">Real-time insights and KPIs for your loyalty program</p>
          </div>
          <div className="flex gap-2">
            <button onClick={fetchData} className="btn-secondary flex items-center gap-2 text-sm">
              <RefreshCw className="w-4 h-4" />Refresh
            </button>
            <button onClick={exportExcel} disabled={exporting} className="btn-primary flex items-center gap-2 text-sm">
              <Download className="w-4 h-4" />{exporting ? 'Exporting...' : 'Export Excel'}
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Total Customers" value={kpis.total_customers?.toLocaleString() || '0'} icon={Users} color="blue" />
          <StatCard title="Total Revenue" value={`₹${(kpis.total_revenue || 0).toLocaleString()}`} icon={DollarSign} color="green" />
          <StatCard title="Avg Annual Spend" value={`₹${(kpis.avg_spend || 0).toLocaleString()}`} icon={TrendingUp} color="purple" />
          <StatCard title="Points Issued" value={(kpis.total_points_issued || 0).toLocaleString()} icon={Trophy} color="orange" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Active Customers" value={kpis.active_customers?.toLocaleString() || '0'} icon={Activity} color="green"
            subtitle={`${kpis.repeat_purchase_rate || 0}% repeat rate`} />
          <StatCard title="Redemption Rate" value={`${kpis.redemption_rate || 0}%`} icon={Target} color="blue" />
          <StatCard title="Churn Rate" value={`${kpis.churn_rate || 0}%`} icon={TrendingUp} color="red" />
          <StatCard title="Customer Lifetime Value" value={`₹${(kpis.customer_lifetime_value || 0).toLocaleString()}`} icon={DollarSign} color="purple" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Tier Distribution */}
          {tierDist.length > 0 && (
            <div className="card">
              <h3 className="section-title mb-4">🏆 Tier Distribution</h3>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={tierDist}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="tier_name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {tierDist.map((entry, i) => (
                      <Cell key={i} fill={entry.color || COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Segment Distribution */}
          {segDist.length > 0 && (
            <div className="card">
              <h3 className="section-title mb-4">👥 Customer Segments</h3>
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie data={segDist} dataKey="count" nameKey="segment" cx="50%" cy="50%" outerRadius={90}
                    label={({ segment, count }) => count > 0 ? `${segment}: ${count}` : ''}>
                    {segDist.map((entry, i) => (
                      <Cell key={i} fill={SEGMENT_COLORS[entry.segment] || '#6b7280'} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Latest Simulation */}
        {data?.latest_simulation && (
          <div className="card">
            <h3 className="section-title mb-4">📊 Latest Simulation Results</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              {[
                { label: 'Customers', value: data.latest_simulation.total_customers?.toLocaleString() },
                { label: 'Points Issued', value: data.latest_simulation.total_points_issued?.toLocaleString() },
                { label: 'Reward Cost', value: `₹${data.latest_simulation.total_reward_cost?.toLocaleString()}` },
                { label: 'Retention Lift', value: `+${data.latest_simulation.estimated_retention_lift}%` },
                { label: 'ROI Estimate', value: `₹${data.latest_simulation.roi_estimate?.toLocaleString()}` },
                { label: 'Avg Points/Customer', value: data.latest_simulation.avg_points_per_customer?.toLocaleString() },
                { label: 'Run Date', value: new Date(data.latest_simulation.run_date).toLocaleDateString() },
              ].map(({ label, value }) => (
                <div key={label} className="p-3 bg-gray-50 rounded-xl">
                  <div className="text-xs text-gray-500">{label}</div>
                  <div className="text-lg font-bold text-gray-800 mt-0.5">{value || '—'}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Redemptions */}
        {data?.recent_redemptions?.length > 0 && (
          <div className="card">
            <h3 className="section-title mb-4">🎁 Recent Redemptions</h3>
            <div className="space-y-2">
              {data.recent_redemptions.map(r => (
                <div key={r.redemption_id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div>
                    <span className="font-medium text-gray-800 text-sm">{r.customer_name}</span>
                    <span className="text-gray-400 text-sm mx-2">redeemed</span>
                    <span className="text-blue-600 text-sm">{r.reward_name}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-orange-600">{r.points_used} pts</div>
                    <div className="text-xs text-gray-400">{new Date(r.redeemed_date).toLocaleDateString()}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recommendations */}
        {data?.recommendations?.length > 0 && (
          <div className="card">
            <h3 className="section-title mb-4">💡 Program Recommendations</h3>
            <div className="space-y-3">
              {data.recommendations.map(rec => (
                <div key={rec.rec_id} className={clsx('p-4 rounded-xl border',
                  rec.priority === 'high' ? 'bg-red-50 border-red-200' :
                  rec.priority === 'medium' ? 'bg-yellow-50 border-yellow-200' :
                  'bg-green-50 border-green-200')}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-sm text-gray-800">{rec.title}</span>
                    <span className={clsx('badge capitalize',
                      rec.priority === 'high' ? 'bg-red-200 text-red-800' :
                      rec.priority === 'medium' ? 'bg-yellow-200 text-yellow-800' :
                      'bg-green-200 text-green-800')}>{rec.priority}</span>
                  </div>
                  <p className="text-xs text-gray-600">{rec.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {!data?.kpis?.total_customers && (
          <div className="card text-center py-16">
            <BarChart3 className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <h3 className="font-semibold text-gray-600 mb-2">No data yet</h3>
            <p className="text-sm text-gray-400">Import customers and run a simulation to see analytics</p>
          </div>
        )}
      </div>
    </div>
  )
}
