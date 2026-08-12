import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/axios'
import toast from 'react-hot-toast'
import { Trophy, ArrowLeft } from 'lucide-react'

const TYPES = [
  { value: 'points_based', label: 'Points Based', desc: 'Earn points per spend, redeem for rewards' },
  { value: 'cashback', label: 'Cashback', desc: 'Earn cashback percentage on purchases' },
  { value: 'tiered', label: 'Tiered', desc: 'Unlock benefits as you reach spending milestones' },
  { value: 'subscription', label: 'Subscription', desc: 'Members pay for premium benefits' },
]

export default function ProgramBuilderPage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    program_name: '', program_type: 'points_based',
    description: '', start_date: '', end_date: ''
  })

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { data } = await api.post('/programs', form)
      toast.success('Program created! Now configure your points rules.')
      navigate(`/programs/${data.program_id}/rules`)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create program')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <button onClick={() => navigate('/programs')}
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6">
        <ArrowLeft className="w-4 h-4" />Back to Programs
      </button>

      <div className="mb-6">
        <h1 className="page-title">Create Loyalty Program</h1>
        <p className="text-gray-500 text-sm mt-1">Design your program — configure rules, tiers and rewards next</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Program Name */}
        <div className="card">
          <h2 className="section-title mb-4">Basic Information</h2>
          <div className="space-y-4">
            <div>
              <label className="label">Program Name *</label>
              <input className="input" placeholder="e.g. Super Rewards, Star Points"
                value={form.program_name} onChange={e => set('program_name', e.target.value)} required />
            </div>
            <div>
              <label className="label">Description</label>
              <textarea className="input" rows={3}
                placeholder="Describe your loyalty program..."
                value={form.description} onChange={e => set('description', e.target.value)} />
            </div>
          </div>
        </div>

        {/* Type */}
        <div className="card">
          <h2 className="section-title mb-4">Program Type</h2>
          <div className="grid grid-cols-2 gap-3">
            {TYPES.map(t => (
              <button key={t.value} type="button"
                onClick={() => set('program_type', t.value)}
                className={`p-4 rounded-xl border-2 text-left transition-all ${
                  form.program_type === t.value
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}>
                <div className="font-semibold text-sm text-gray-900">{t.label}</div>
                <div className="text-xs text-gray-500 mt-1">{t.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Duration */}
        <div className="card">
          <h2 className="section-title mb-4">Program Duration</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Start Date</label>
              <input className="input" type="date" value={form.start_date}
                onChange={e => set('start_date', e.target.value)} />
            </div>
            <div>
              <label className="label">End Date <span className="text-gray-400">(leave blank for unlimited)</span></label>
              <input className="input" type="date" value={form.end_date}
                onChange={e => set('end_date', e.target.value)} />
            </div>
          </div>
        </div>

        <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
          {loading ? 'Creating...' : 'Create Program & Configure Rules →'}
        </button>
      </form>
    </div>
  )
}
