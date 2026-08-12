import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import api from '../api/axios'
import ProgramNav from '../components/ProgramNav'
import StatCard from '../components/StatCard'
import toast from 'react-hot-toast'
import {
  PlayCircle, Users, Trophy, TrendingUp, DollarSign,
  Lightbulb, AlertTriangle, CheckCircle, Info, RefreshCw,
  ChevronDown, ChevronUp, Zap
} from 'lucide-react'
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend, PieChart, Pie, Cell
} from 'recharts'
import clsx from 'clsx'

const PRIORITY_COLORS = { high: 'red', medium: 'yellow', low: 'green' }
const PRIORITY_BG = { high: 'bg-red-50 border-red-200 text-red-800', medium: 'bg-yellow-50 border-yellow-200 text-yellow-800', low: 'bg-green-50 border-green-200 text-green-800' }
const TIER_CHART_COLORS = ['#6b7280', '#f59e0b', '#a855f7', '#3b82f6', '#10b981', '#ef4444']

export default function SimulationPage() {
  const { programId } = useParams()
  const [program, setProgram] = useState(null)
  const [running, setRunning] = useState(false)
  const [results, setResults] = useState(null)
  const [params, setParams] = useState({
    simulation_months: 12,
    avg_transactions_per_customer: 4,
    avg_transaction_value: 2500,
    redemption_rate: '',
    point_value_inr: 0.5
  })
  const [customerTest, setCustomerTest] = useState({ spend_amount: 5000, category: 'all', include_birthday: false })
  const [customerResult, setCustomerResult] = useState(null)
  const [showSnapshots, setShowSnapshots] = useState(false)

  useEffect(() => {
    api.get(`/programs/${programId}`).then(r => setProgram(r.data))
  }, [programId])

  const runSim = async () => {
    setRunning(true)
    try {
      const { data } = await api.post(`/programs/${programId}/simulation/run`, {
        ...params,
        redemption_rate: params.redemption_rate === '' ? undefined : parseFloat(params.redemption_rate)
      })
      setResults(data)
      toast.success('Simulation complete!')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Simulation failed')
    } finally {
      setRunning(false)
    }
  }

  const testCustomer = async () => {
    try {
      const { data } = await api.post(`/programs/${programId}/simulation/customer`, customerTest)
      setCustomerResult(data)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Test failed')
    }
  }

  const tierData = results ? Object.entries(results.tier_breakdown || {}).map(([name, d]) => ({ name, count: d.count, avg_spend: d.avg_spend })) : []
  const segData = results ? Object.entries(results.segment_breakdown || {}).filter(([, d]) => d.count > 0).map(([name, d]) => ({ name, count: d.count, avg_spend: d.avg_spend })) : []
  const monthlyData = results?.monthly_points?.map(m => ({ month: `M${m.month}`, issued: m.points_issued, redeemed: m.points_redeemed, active: m.active_customers })) || []

  const fmt = (n) => n >= 10000000 ? `₹${(n/10000000).toFixed(1)}Cr` : n >= 100000 ? `₹${(n/100000).toFixed(1)}L` : `₹${n?.toLocaleString()}`

  return (
    <div>
      <ProgramNav program={program} />
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div>
          <h2 className="page-title">Simulation Engine ⚡</h2>
          <p className="text-sm text-gray-500 mt-1">Test your program before launch — forecast costs, retention, and ROI</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Parameters Panel */}
          <div className="space-y-4">
            <div className="card">
              <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <Zap className="w-4 h-4 text-blue-500" />Simulation Parameters
              </h3>
              <div className="space-y-3">
                {[
                  { key: 'simulation_months', label: 'Simulation Period (months)', min: 1, max: 60 },
                  { key: 'avg_transactions_per_customer', label: 'Avg Transactions/Customer/Year', min: 1 },
                  { key: 'avg_transaction_value', label: 'Avg Transaction Value (₹)', min: 1 },
                  { key: 'point_value_inr', label: 'Point Value (₹)', min: 0.01, step: 0.01 },
                ].map(({ key, label, min, max, step }) => (
                  <div key={key}>
                    <label className="label text-xs">{label}</label>
                    <input className="input" type="number" min={min} max={max} step={step || 1}
                      value={params[key]} onChange={e => setParams(p => ({ ...p, [key]: parseFloat(e.target.value) }))} />
                  </div>
                ))}
                <div>
                  <label className="label text-xs">Redemption Rate Override % <span className="text-gray-400">(blank = auto)</span></label>
                  <input className="input" type="number" min="0" max="100" placeholder="Auto"
                    value={params.redemption_rate} onChange={e => setParams(p => ({ ...p, redemption_rate: e.target.value }))} />
                </div>
              </div>
              <button onClick={runSim} disabled={running}
                className="btn-primary w-full mt-4 py-2.5 flex items-center justify-center gap-2">
                {running ? (
                  <><RefreshCw className="w-4 h-4 animate-spin" />Running Simulation...</>
                ) : (
                  <><PlayCircle className="w-5 h-5" />Run Simulation</>
                )}
              </button>
            </div>

            {/* Single Customer Test */}
            <div className="card">
              <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <Users className="w-4 h-4 text-purple-500" />Customer What-If Test
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="label text-xs">Spend Amount (₹)</label>
                  <input className="input" type="number" min="0" value={customerTest.spend_amount}
                    onChange={e => setCustomerTest(p => ({ ...p, spend_amount: parseFloat(e.target.value) }))} />
                </div>
                <div>
                  <label className="label text-xs">Category</label>
                  <select className="input" value={customerTest.category}
                    onChange={e => setCustomerTest(p => ({ ...p, category: e.target.value }))}>
                    {['all','electronics','fashion','grocery','food','travel','entertainment'].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <label className="flex items-center gap-2 cursor-pointer text-sm">
                  <input type="checkbox" className="w-4 h-4" checked={customerTest.include_birthday}
                    onChange={e => setCustomerTest(p => ({ ...p, include_birthday: e.target.checked }))} />
                  Include birthday bonus
                </label>
                <button onClick={testCustomer} className="btn-secondary w-full text-sm">Calculate Points</button>
              </div>

              {customerResult && (
                <div className="mt-4 p-3 bg-blue-50 rounded-xl border border-blue-100 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Points Earned</span>
                    <span className="font-bold text-blue-700">{customerResult.points_earned}</span>
                  </div>
                  {customerResult.birthday_bonus > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Birthday Bonus</span>
                      <span className="font-bold text-pink-600">+{customerResult.birthday_bonus}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-blue-100 pt-2">
                    <span className="font-semibold text-gray-700">Total Points</span>
                    <span className="font-bold text-xl text-blue-700">{customerResult.total_points}</span>
                  </div>
                  {customerResult.assigned_tier && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Tier</span>
                      <span className="font-semibold" style={{ color: customerResult.assigned_tier.color }}>
                        {customerResult.assigned_tier.tier_name} ({customerResult.assigned_tier.discount_pct}% off)
                      </span>
                    </div>
                  )}
                  {customerResult.next_tier && (
                    <div className="text-xs text-gray-400 pt-1">
                      Next: {customerResult.next_tier.tier_name} at ₹{customerResult.next_tier.minimum_spend.toLocaleString()} spend
                    </div>
                  )}
                  {customerResult.redeemable_rewards?.length > 0 && (
                    <div className="pt-1">
                      <div className="text-xs text-gray-500 mb-1">Redeemable rewards:</div>
                      {customerResult.redeemable_rewards.map(r => (
                        <div key={r.reward_id} className="text-xs text-gray-700">• {r.reward_name} ({r.points_cost} pts)</div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Results Panel */}
          <div className="lg:col-span-2 space-y-5">
            {!results ? (
              <div className="card flex flex-col items-center justify-center py-24 text-center">
                <PlayCircle className="w-16 h-16 text-gray-200 mb-4" />
                <h3 className="text-lg font-semibold text-gray-500 mb-2">Ready to Simulate</h3>
                <p className="text-sm text-gray-400 max-w-sm">
                  Configure your parameters and click Run Simulation to forecast program performance, costs, and ROI.
                </p>
              </div>
            ) : (
              <>
                {/* KPI Row */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <StatCard title="Customers Simulated" value={results.total_customers.toLocaleString()} icon={Users} color="blue" />
                  <StatCard title="Points Issued" value={results.total_points_issued.toLocaleString()} icon={Trophy} color="orange" />
                  <StatCard title="Reward Cost" value={fmt(results.total_reward_cost)} icon={DollarSign} color="red" />
                  <StatCard title="Retention Lift" value={`+${results.estimated_retention_lift}%`} icon={TrendingUp} color="green" />
                </div>

                {/* Cost Breakdown */}
                <div className="card">
                  <h3 className="section-title mb-4">💰 Cost Simulator</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                    {[
                      { label: 'Total Reward Liability', value: fmt(results.cost_breakdown.total_reward_liability), sub: 'All points × point value', color: 'text-red-600' },
                      { label: 'Actual Redemption Cost', value: fmt(results.cost_breakdown.actual_redemption_cost), sub: 'Based on redemption rate', color: 'text-orange-600' },
                      { label: 'Cost per Customer', value: `₹${results.cost_breakdown.avg_cost_per_customer}`, sub: 'Average', color: 'text-blue-600' },
                      { label: 'Estimated ROI', value: fmt(Math.abs(results.roi_estimate)), sub: results.roi_estimate >= 0 ? '✅ Positive' : '⚠️ Negative', color: results.roi_estimate >= 0 ? 'text-green-600' : 'text-red-600' },
                    ].map(({ label, value, sub, color }) => (
                      <div key={label} className="p-3 bg-gray-50 rounded-xl">
                        <div className="text-xs text-gray-500 mb-1">{label}</div>
                        <div className={clsx('text-xl font-bold', color)}>{value}</div>
                        <div className="text-xs text-gray-400 mt-0.5">{sub}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Monthly Points Chart */}
                {monthlyData.length > 0 && (
                  <div className="card">
                    <h3 className="section-title mb-4">📈 Monthly Points Flow</h3>
                    <ResponsiveContainer width="100%" height={220}>
                      <LineChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip formatter={v => v.toLocaleString()} />
                        <Legend />
                        <Line type="monotone" dataKey="issued" stroke="#3b82f6" name="Issued" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="redeemed" stroke="#10b981" name="Redeemed" strokeWidth={2} dot={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Tier Breakdown */}
                  {tierData.length > 0 && (
                    <div className="card">
                      <h3 className="section-title mb-4">🏆 Tier Distribution</h3>
                      <ResponsiveContainer width="100%" height={180}>
                        <PieChart>
                          <Pie data={tierData} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({ name, value }) => value > 0 ? `${name}: ${value}` : ''} labelLine={false}>
                            {tierData.map((_, i) => <Cell key={i} fill={TIER_CHART_COLORS[i % TIER_CHART_COLORS.length]} />)}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}

                  {/* Segment Breakdown */}
                  {segData.length > 0 && (
                    <div className="card">
                      <h3 className="section-title mb-4">👥 Customer Segments</h3>
                      <ResponsiveContainer width="100%" height={180}>
                        <BarChart data={segData} layout="vertical">
                          <XAxis type="number" tick={{ fontSize: 10 }} />
                          <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={65} />
                          <Tooltip />
                          <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* What-if Scenarios */}
                {results.what_if_scenarios?.length > 0 && (
                  <div className="card">
                    <h3 className="section-title mb-4">🔄 What-If Scenarios</h3>
                    <div className="space-y-3">
                      {results.what_if_scenarios.map((s, i) => (
                        <div key={i} className="p-4 bg-indigo-50 rounded-xl border border-indigo-100">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="font-semibold text-indigo-900 text-sm">{s.name}</div>
                              <div className="text-xs text-indigo-600 mt-0.5">{s.description}</div>
                            </div>
                            <span className="badge bg-indigo-100 text-indigo-700 flex-shrink-0">+{s.retention_lift}% retention</span>
                          </div>
                          <div className="text-xs text-gray-500 mt-2 italic">{s.verdict}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recommendations */}
                {results.recommendations?.length > 0 && (
                  <div className="card">
                    <h3 className="section-title mb-4 flex items-center gap-2">
                      <Lightbulb className="w-5 h-5 text-yellow-500" />AI Recommendations
                    </h3>
                    <div className="space-y-3">
                      {results.recommendations.map((rec, i) => (
                        <div key={i} className={clsx('p-4 rounded-xl border', PRIORITY_BG[rec.priority])}>
                          <div className="flex items-start gap-2">
                            {rec.priority === 'high' ? <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" /> :
                             rec.priority === 'low' ? <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" /> :
                             <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />}
                            <div>
                              <div className="font-semibold text-sm">{rec.title}</div>
                              <div className="text-xs mt-1 opacity-80">{rec.description}</div>
                            </div>
                            <span className={clsx('badge ml-auto flex-shrink-0 capitalize', `bg-${PRIORITY_COLORS[rec.priority]}-200`)}>
                              {rec.priority}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Top Rewards */}
                {results.top_rewards?.length > 0 && (
                  <div className="card">
                    <h3 className="section-title mb-3">🎁 Top Redeemed Rewards</h3>
                    <div className="space-y-2">
                      {results.top_rewards.map((r, i) => (
                        <div key={i} className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 text-xs flex items-center justify-center font-bold flex-shrink-0">{i+1}</span>
                          <span className="flex-1 text-sm text-gray-700">{r.reward_name}</span>
                          <span className="text-xs text-gray-400">{r.points_cost.toLocaleString()} pts</span>
                          <span className="text-sm font-semibold text-blue-600">{r.redemptions} redemptions</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Customer Snapshots */}
                {results.customer_snapshots?.length > 0 && (
                  <div className="card">
                    <button className="flex items-center justify-between w-full"
                      onClick={() => setShowSnapshots(v => !v)}>
                      <h3 className="section-title">👤 Customer Simulation Snapshots (first 100)</h3>
                      {showSnapshots ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                    </button>
                    {showSnapshots && (
                      <div className="mt-4 overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="bg-gray-50 text-gray-600">
                              {['Name','Spend','Pts Earned','Pts Redeemed','Balance','Tier','Segment','Next Purchase'].map(h => (
                                <th key={h} className="text-left py-2 px-3 font-medium">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {results.customer_snapshots.map((c, i) => (
                              <tr key={i} className="hover:bg-gray-50">
                                <td className="py-1.5 px-3 font-medium text-gray-800">{c.name}</td>
                                <td className="py-1.5 px-3">₹{c.annual_spend.toLocaleString()}</td>
                                <td className="py-1.5 px-3 text-blue-600">{c.points_earned.toLocaleString()}</td>
                                <td className="py-1.5 px-3 text-green-600">{c.points_redeemed.toLocaleString()}</td>
                                <td className="py-1.5 px-3 font-semibold">{c.points_balance.toLocaleString()}</td>
                                <td className="py-1.5 px-3">
                                  <span className="badge" style={{ backgroundColor: (c.tier_color || '#6b7280') + '20', color: c.tier_color || '#6b7280' }}>
                                    {c.tier}
                                  </span>
                                </td>
                                <td className="py-1.5 px-3 capitalize text-gray-500">{c.segment}</td>
                                <td className="py-1.5 px-3 text-gray-500">₹{c.next_purchase_prediction?.toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
