import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import api from '../api/axios'
import ProgramNav from '../components/ProgramNav'
import Modal from '../components/Modal'
import toast from 'react-hot-toast'
import { Plus, Trash2, Edit2, Star, Crown } from 'lucide-react'

const COLORS = ['#6b7280','#f59e0b','#94a3b8','#a855f7','#3b82f6','#ef4444','#10b981']
const defaultForm = {
  tier_name: '', tier_order: 0, minimum_spend: 0, discount_pct: 0,
  birthday_bonus: 0, priority_support: false, exclusive_events: false,
  extra_benefits: '', color: '#6b7280'
}

export default function TiersPage() {
  const { programId } = useParams()
  const [program, setProgram] = useState(null)
  const [tiers, setTiers] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(defaultForm)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([api.get(`/programs/${programId}`), api.get(`/programs/${programId}/tiers`)])
      .then(([p, t]) => { setProgram(p.data); setTiers(t.data) })
      .finally(() => setLoading(false))
  }, [programId])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const openNew = () => {
    setEditing(null)
    setForm({ ...defaultForm, tier_order: tiers.length })
    setModal(true)
  }
  const openEdit = (t) => { setEditing(t); setForm({ ...defaultForm, ...t, priority_support: !!t.priority_support, exclusive_events: !!t.exclusive_events }); setModal(true) }

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      if (editing) {
        const { data } = await api.put(`/programs/${programId}/tiers/${editing.tier_id}`, form)
        setTiers(t => t.map(x => x.tier_id === editing.tier_id ? data : x))
        toast.success('Tier updated')
      } else {
        const { data } = await api.post(`/programs/${programId}/tiers`, form)
        setTiers(t => [...t, data])
        toast.success('Tier added')
      }
      setModal(false)
    } catch (err) { toast.error(err.response?.data?.error || 'Failed') }
    finally { setSaving(false) }
  }

  const deleteTier = async (id) => {
    if (!confirm('Delete this tier?')) return
    await api.delete(`/programs/${programId}/tiers/${id}`)
    setTiers(t => t.filter(x => x.tier_id !== id))
    toast.success('Tier deleted')
  }

  const PRESET_TIERS = [
    { tier_name: 'Silver', tier_order: 0, minimum_spend: 0, discount_pct: 5, birthday_bonus: 0, color: '#94a3b8' },
    { tier_name: 'Gold', tier_order: 1, minimum_spend: 20000, discount_pct: 10, birthday_bonus: 500, color: '#f59e0b' },
    { tier_name: 'Platinum', tier_order: 2, minimum_spend: 50000, discount_pct: 15, birthday_bonus: 1000, color: '#a855f7' },
    { tier_name: 'Diamond', tier_order: 3, minimum_spend: 100000, discount_pct: 20, birthday_bonus: 2000, color: '#3b82f6' },
  ]

  const addPresets = async () => {
    if (!confirm('This will add Silver, Gold, Platinum & Diamond tiers. Continue?')) return
    for (const t of PRESET_TIERS) {
      const { data } = await api.post(`/programs/${programId}/tiers`, { ...t, priority_support: t.tier_order >= 2, exclusive_events: t.tier_order >= 3, extra_benefits: '' })
      setTiers(prev => [...prev, data])
    }
    toast.success('4 preset tiers added!')
  }

  return (
    <div>
      <ProgramNav program={program} />
      <div className="p-6 max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="page-title">Membership Tier Builder</h2>
            <p className="text-sm text-gray-500 mt-1">Define spending thresholds and benefits for each tier</p>
          </div>
          <div className="flex gap-2">
            {tiers.length === 0 && (
              <button onClick={addPresets} className="btn-secondary flex items-center gap-2 text-sm">
                <Star className="w-4 h-4" />Add Presets (S/G/P/D)
              </button>
            )}
            <button onClick={openNew} className="btn-primary flex items-center gap-2">
              <Plus className="w-4 h-4" />Add Tier
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-4">{[1,2,3,4].map(i => <div key={i} className="h-48 bg-gray-100 rounded-xl animate-pulse" />)}</div>
        ) : tiers.length === 0 ? (
          <div className="card text-center py-16">
            <Crown className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <h3 className="font-semibold text-gray-600 mb-2">No tiers configured</h3>
            <p className="text-sm text-gray-400 mb-4">Add tiers to motivate customers to spend more</p>
            <button onClick={addPresets} className="btn-primary">Add Silver/Gold/Platinum/Diamond</button>
          </div>
        ) : (
          <>
            {/* Visual tier ladder */}
            <div className="card mb-6 bg-gradient-to-r from-gray-50 to-blue-50 border-blue-100">
              <div className="text-sm font-semibold text-gray-700 mb-3">Tier Ladder</div>
              <div className="flex items-end gap-3">
                {[...tiers].sort((a,b) => a.tier_order - b.tier_order).map((t, i) => (
                  <div key={t.tier_id} className="flex-1 text-center">
                    <div className="rounded-t-lg" style={{ height: `${40 + i * 20}px`, backgroundColor: t.color + '30', border: `2px solid ${t.color}` }} />
                    <div className="text-xs font-semibold mt-1" style={{ color: t.color }}>{t.tier_name}</div>
                    <div className="text-xs text-gray-400">₹{t.minimum_spend.toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[...tiers].sort((a, b) => a.tier_order - b.tier_order).map(tier => (
                <div key={tier.tier_id} className="card border-2 hover:shadow-md transition-shadow" style={{ borderColor: tier.color + '40' }}>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: tier.color + '20' }}>
                        <Crown className="w-4 h-4" style={{ color: tier.color }} />
                      </div>
                      <span className="font-bold text-gray-900">{tier.tier_name}</span>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => openEdit(tier)} className="btn-secondary p-1.5"><Edit2 className="w-3.5 h-3.5" /></button>
                      <button onClick={() => deleteTier(tier.tier_id)} className="btn-danger p-1.5"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Min. Annual Spend</span>
                      <span className="font-semibold text-gray-800">₹{tier.minimum_spend.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Discount</span>
                      <span className="font-semibold text-green-600">{tier.discount_pct}%</span>
                    </div>
                    {tier.birthday_bonus > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-500">Birthday Bonus</span>
                        <span className="font-semibold text-purple-600">{tier.birthday_bonus} pts</span>
                      </div>
                    )}
                    <div className="flex gap-2 pt-1 flex-wrap">
                      {!!tier.priority_support && <span className="badge bg-blue-100 text-blue-700">Priority Support</span>}
                      {!!tier.exclusive_events && <span className="badge bg-purple-100 text-purple-700">Exclusive Events</span>}
                    </div>
                    {tier.extra_benefits && <p className="text-xs text-gray-400 italic">{tier.extra_benefits}</p>}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit Tier' : 'Add Membership Tier'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Tier Name *</label>
              <input className="input" placeholder="e.g. Gold, Platinum" value={form.tier_name}
                onChange={e => set('tier_name', e.target.value)} required />
            </div>
            <div>
              <label className="label">Display Order</label>
              <input className="input" type="number" min="0" value={form.tier_order}
                onChange={e => set('tier_order', parseInt(e.target.value))} />
            </div>
            <div>
              <label className="label">Min. Annual Spend (₹)</label>
              <input className="input" type="number" min="0" value={form.minimum_spend}
                onChange={e => set('minimum_spend', parseFloat(e.target.value))} />
            </div>
            <div>
              <label className="label">Discount (%)</label>
              <input className="input" type="number" min="0" max="100" step="0.5" value={form.discount_pct}
                onChange={e => set('discount_pct', parseFloat(e.target.value))} />
            </div>
            <div>
              <label className="label">Birthday Bonus (pts)</label>
              <input className="input" type="number" min="0" value={form.birthday_bonus}
                onChange={e => set('birthday_bonus', parseInt(e.target.value))} />
            </div>
            <div>
              <label className="label">Tier Color</label>
              <div className="flex gap-2 flex-wrap mt-1">
                {COLORS.map(c => (
                  <button key={c} type="button" onClick={() => set('color', c)}
                    className="w-7 h-7 rounded-full border-2 transition-transform hover:scale-110"
                    style={{ backgroundColor: c, borderColor: form.color === c ? '#1d4ed8' : 'transparent' }} />
                ))}
                <input type="color" className="w-7 h-7 rounded cursor-pointer" value={form.color}
                  onChange={e => set('color', e.target.value)} />
              </div>
            </div>
          </div>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="w-4 h-4 text-blue-600 rounded" checked={form.priority_support}
                onChange={e => set('priority_support', e.target.checked)} />
              <span className="text-sm text-gray-700">Priority Support</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="w-4 h-4 text-blue-600 rounded" checked={form.exclusive_events}
                onChange={e => set('exclusive_events', e.target.checked)} />
              <span className="text-sm text-gray-700">Exclusive Events</span>
            </label>
          </div>
          <div>
            <label className="label">Extra Benefits</label>
            <input className="input" placeholder="e.g. Free shipping, Lounge access"
              value={form.extra_benefits} onChange={e => set('extra_benefits', e.target.value)} />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? 'Saving...' : editing ? 'Update' : 'Add Tier'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
