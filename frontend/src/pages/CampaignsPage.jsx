import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import api from '../api/axios'
import ProgramNav from '../components/ProgramNav'
import Modal from '../components/Modal'
import toast from 'react-hot-toast'
import { Plus, Trash2, Edit2, Megaphone, Calendar } from 'lucide-react'
import clsx from 'clsx'

const TYPES = [
  { value: 'double_points', label: 'Double Points', desc: '2× points on all purchases' },
  { value: 'multiplier', label: 'Points Multiplier', desc: 'Custom points multiplier' },
  { value: 'bonus_points', label: 'Bonus Points', desc: 'Fixed bonus points on purchase' },
  { value: 'cashback', label: 'Cashback', desc: 'Percentage cashback' },
  { value: 'birthday', label: 'Birthday Bonus', desc: 'Extra points on birthday' },
  { value: 'referral', label: 'Referral Bonus', desc: 'Points for referring friends' },
]
const SEGMENTS = ['all', 'vip', 'frequent', 'occasional', 'inactive', 'new', 'lost']
const defaultForm = { campaign_name: '', campaign_type: 'double_points', multiplier: 2, bonus_points: 0, cashback_pct: 0, start_date: '', end_date: '', target_segment: 'all' }

export default function CampaignsPage() {
  const { programId } = useParams()
  const [program, setProgram] = useState(null)
  const [campaigns, setCampaigns] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(defaultForm)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([api.get(`/programs/${programId}`), api.get(`/programs/${programId}/campaigns`)])
      .then(([p, c]) => { setProgram(p.data); setCampaigns(c.data) })
      .finally(() => setLoading(false))
  }, [programId])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const openNew = () => { setEditing(null); setForm(defaultForm); setModal(true) }
  const openEdit = (c) => { setEditing(c); setForm({ ...defaultForm, ...c }); setModal(true) }

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      if (editing) {
        const { data } = await api.put(`/programs/${programId}/campaigns/${editing.campaign_id}`, form)
        setCampaigns(c => c.map(x => x.campaign_id === editing.campaign_id ? data : x))
        toast.success('Campaign updated')
      } else {
        const { data } = await api.post(`/programs/${programId}/campaigns`, form)
        setCampaigns(c => [...c, data])
        toast.success('Campaign created')
      }
      setModal(false)
    } catch (err) { toast.error(err.response?.data?.error || 'Failed') }
    finally { setSaving(false) }
  }

  const deleteCampaign = async (id) => {
    if (!confirm('Delete this campaign?')) return
    await api.delete(`/programs/${programId}/campaigns/${id}`)
    setCampaigns(c => c.filter(x => x.campaign_id !== id))
    toast.success('Deleted')
  }

  const typeLabel = (v) => TYPES.find(t => t.value === v)?.label || v
  const isActive = (c) => {
    const now = new Date()
    return new Date(c.start_date) <= now && new Date(c.end_date) >= now && c.status === 'active'
  }

  const typeColors = { double_points: 'bg-yellow-100 text-yellow-800', multiplier: 'bg-orange-100 text-orange-800', bonus_points: 'bg-blue-100 text-blue-800', cashback: 'bg-green-100 text-green-800', birthday: 'bg-pink-100 text-pink-800', referral: 'bg-purple-100 text-purple-800' }

  return (
    <div>
      <ProgramNav program={program} />
      <div className="p-6 max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="page-title">Campaign Manager</h2>
            <p className="text-sm text-gray-500 mt-1">Create limited-time promotions to boost customer engagement</p>
          </div>
          <button onClick={openNew} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" />New Campaign
          </button>
        </div>

        {loading ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse" />)}</div>
        ) : campaigns.length === 0 ? (
          <div className="card text-center py-16">
            <Megaphone className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <h3 className="font-semibold text-gray-600 mb-2">No campaigns yet</h3>
            <p className="text-sm text-gray-400 mb-4">Launch campaigns like Festival Double Points or Birthday Bonus</p>
            <button onClick={openNew} className="btn-primary">Create First Campaign</button>
          </div>
        ) : (
          <div className="space-y-3">
            {campaigns.map(camp => {
              const active = isActive(camp)
              return (
                <div key={camp.campaign_id} className={clsx('card flex items-center gap-4 hover:shadow-md transition-shadow', !active && 'opacity-70')}>
                  <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', active ? 'bg-orange-50' : 'bg-gray-50')}>
                    <Megaphone className={clsx('w-5 h-5', active ? 'text-orange-500' : 'text-gray-400')} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-gray-900">{camp.campaign_name}</span>
                      <span className={clsx('badge', typeColors[camp.campaign_type] || 'bg-gray-100 text-gray-600')}>
                        {typeLabel(camp.campaign_type)}
                      </span>
                      {active ? (
                        <span className="badge bg-green-100 text-green-700">🟢 Live</span>
                      ) : (
                        <span className="badge bg-gray-100 text-gray-500">Inactive</span>
                      )}
                      {camp.target_segment !== 'all' && (
                        <span className="badge bg-indigo-100 text-indigo-700 capitalize">{camp.target_segment}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                      <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{camp.start_date} → {camp.end_date}</span>
                      {camp.campaign_type === 'double_points' || camp.campaign_type === 'multiplier'
                        ? <span className="text-orange-600 font-medium">{camp.multiplier}× Points</span>
                        : camp.campaign_type === 'bonus_points'
                        ? <span className="text-blue-600 font-medium">+{camp.bonus_points} pts</span>
                        : <span className="text-green-600 font-medium">{camp.cashback_pct}% cashback</span>
                      }
                    </div>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <button onClick={() => openEdit(camp)} className="btn-secondary p-2"><Edit2 className="w-4 h-4" /></button>
                    <button onClick={() => deleteCampaign(camp.campaign_id)} className="btn-danger p-2"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit Campaign' : 'New Campaign'} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">Campaign Name *</label>
            <input className="input" placeholder="e.g. Diwali Double Points, Weekend Bonus" value={form.campaign_name}
              onChange={e => set('campaign_name', e.target.value)} required />
          </div>

          <div>
            <label className="label">Campaign Type</label>
            <div className="grid grid-cols-2 gap-2 mt-1">
              {TYPES.map(t => (
                <button key={t.value} type="button" onClick={() => set('campaign_type', t.value)}
                  className={clsx('p-3 rounded-xl border-2 text-left transition-all text-sm',
                    form.campaign_type === t.value ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300')}>
                  <div className="font-medium text-gray-900">{t.label}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{t.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {(form.campaign_type === 'double_points' || form.campaign_type === 'multiplier') && (
              <div>
                <label className="label">Points Multiplier</label>
                <input className="input" type="number" min="1.5" step="0.5" value={form.multiplier}
                  onChange={e => set('multiplier', parseFloat(e.target.value))} />
              </div>
            )}
            {form.campaign_type === 'bonus_points' && (
              <div>
                <label className="label">Bonus Points</label>
                <input className="input" type="number" min="1" value={form.bonus_points}
                  onChange={e => set('bonus_points', parseInt(e.target.value))} />
              </div>
            )}
            {form.campaign_type === 'cashback' && (
              <div>
                <label className="label">Cashback %</label>
                <input className="input" type="number" min="0.5" max="100" step="0.5" value={form.cashback_pct}
                  onChange={e => set('cashback_pct', parseFloat(e.target.value))} />
              </div>
            )}
            <div>
              <label className="label">Target Segment</label>
              <select className="input" value={form.target_segment} onChange={e => set('target_segment', e.target.value)}>
                {SEGMENTS.map(s => <option key={s} value={s} className="capitalize">{s}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Start Date *</label>
              <input className="input" type="date" value={form.start_date}
                onChange={e => set('start_date', e.target.value)} required />
            </div>
            <div>
              <label className="label">End Date *</label>
              <input className="input" type="date" value={form.end_date}
                onChange={e => set('end_date', e.target.value)} required />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? 'Saving...' : editing ? 'Update' : 'Create Campaign'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
