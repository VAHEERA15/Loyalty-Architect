import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import api from '../api/axios'
import ProgramNav from '../components/ProgramNav'
import Modal from '../components/Modal'
import toast from 'react-hot-toast'
import { Plus, Trash2, Edit2, Gift } from 'lucide-react'
import clsx from 'clsx'

const CATEGORIES = ['voucher', 'product', 'experience', 'travel', 'food', 'entertainment', 'cashback', 'charity']
const defaultForm = { reward_name: '', description: '', points_cost: 100, stock: -1, cost_to_business: 0, category: 'voucher' }

const PRESETS = [
  { reward_name: 'Free Coffee', description: 'Enjoy a free beverage', points_cost: 100, cost_to_business: 50, category: 'food' },
  { reward_name: 'Movie Ticket', description: 'One movie ticket at partner cinemas', points_cost: 500, cost_to_business: 200, category: 'entertainment' },
  { reward_name: '₹500 Voucher', description: 'Shopping voucher', points_cost: 1000, cost_to_business: 500, category: 'voucher' },
  { reward_name: '₹1000 Amazon Voucher', description: 'Amazon gift card', points_cost: 2000, cost_to_business: 1000, category: 'voucher' },
  { reward_name: 'Weekend Getaway', description: '1-night hotel stay', points_cost: 10000, cost_to_business: 5000, category: 'travel' },
  { reward_name: 'Laptop', description: 'Premium laptop', points_cost: 25000, cost_to_business: 40000, category: 'product' },
]

export default function RewardsPage() {
  const { programId } = useParams()
  const [program, setProgram] = useState(null)
  const [rewards, setRewards] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(defaultForm)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([api.get(`/programs/${programId}`), api.get(`/programs/${programId}/rewards`)])
      .then(([p, r]) => { setProgram(p.data); setRewards(r.data) })
      .finally(() => setLoading(false))
  }, [programId])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const openNew = () => { setEditing(null); setForm(defaultForm); setModal(true) }
  const openEdit = (r) => { setEditing(r); setForm({ ...defaultForm, ...r }); setModal(true) }

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      if (editing) {
        const { data } = await api.put(`/programs/${programId}/rewards/${editing.reward_id}`, form)
        setRewards(r => r.map(x => x.reward_id === editing.reward_id ? data : x))
        toast.success('Reward updated')
      } else {
        const { data } = await api.post(`/programs/${programId}/rewards`, form)
        setRewards(r => [...r, data])
        toast.success('Reward added')
      }
      setModal(false)
    } catch (err) { toast.error('Failed to save') }
    finally { setSaving(false) }
  }

  const deleteReward = async (id) => {
    if (!confirm('Delete this reward?')) return
    await api.delete(`/programs/${programId}/rewards/${id}`)
    setRewards(r => r.filter(x => x.reward_id !== id))
    toast.success('Deleted')
  }

  const addPresets = async () => {
    for (const p of PRESETS) {
      const { data } = await api.post(`/programs/${programId}/rewards`, { ...p, stock: -1 })
      setRewards(prev => [...prev, data])
    }
    toast.success('6 sample rewards added!')
  }

  const catColor = { voucher: 'blue', product: 'purple', experience: 'pink', travel: 'cyan', food: 'orange', entertainment: 'yellow', cashback: 'green', charity: 'red' }
  const catBg = { voucher: 'bg-blue-50 text-blue-700', product: 'bg-purple-50 text-purple-700', experience: 'bg-pink-50 text-pink-700', travel: 'bg-cyan-50 text-cyan-700', food: 'bg-orange-50 text-orange-700', entertainment: 'bg-yellow-50 text-yellow-700', cashback: 'bg-green-50 text-green-700', charity: 'bg-red-50 text-red-700' }

  return (
    <div>
      <ProgramNav program={program} />
      <div className="p-6 max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="page-title">Rewards Catalog</h2>
            <p className="text-sm text-gray-500 mt-1">Define what customers can redeem their points for</p>
          </div>
          <div className="flex gap-2">
            {rewards.length === 0 && (
              <button onClick={addPresets} className="btn-secondary text-sm flex items-center gap-2">
                <Gift className="w-4 h-4" />Add Sample Rewards
              </button>
            )}
            <button onClick={openNew} className="btn-primary flex items-center gap-2">
              <Plus className="w-4 h-4" />Add Reward
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {[1,2,3,4,5,6].map(i => <div key={i} className="h-40 bg-gray-100 rounded-xl animate-pulse" />)}
          </div>
        ) : rewards.length === 0 ? (
          <div className="card text-center py-16">
            <Gift className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <h3 className="font-semibold text-gray-600 mb-2">No rewards yet</h3>
            <p className="text-sm text-gray-400 mb-4">Add rewards that customers can redeem with their points</p>
            <button onClick={addPresets} className="btn-primary">Add Sample Rewards</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rewards.map(reward => (
              <div key={reward.reward_id} className={clsx('card hover:shadow-md transition-shadow', reward.status !== 'active' && 'opacity-60')}>
                <div className="flex items-start justify-between mb-2">
                  <span className={clsx('badge', catBg[reward.category] || 'bg-gray-100 text-gray-600')}>{reward.category}</span>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(reward)} className="text-gray-400 hover:text-gray-600 p-1"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button onClick={() => deleteReward(reward.reward_id)} className="text-red-400 hover:text-red-600 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
                <h3 className="font-semibold text-gray-900 mb-1">{reward.reward_name}</h3>
                {reward.description && <p className="text-xs text-gray-400 mb-3 line-clamp-2">{reward.description}</p>}
                <div className="flex items-center justify-between mt-auto pt-2 border-t border-gray-50">
                  <div className="text-lg font-bold text-blue-600">{reward.points_cost.toLocaleString()} <span className="text-xs font-normal text-gray-400">pts</span></div>
                  <div className="text-xs text-gray-400">
                    Cost: ₹{reward.cost_to_business} • {reward.stock === -1 ? '∞ stock' : `${reward.stock} left`}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit Reward' : 'Add Reward'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">Reward Name *</label>
            <input className="input" placeholder="e.g. Free Coffee, ₹500 Voucher" value={form.reward_name}
              onChange={e => set('reward_name', e.target.value)} required />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input" rows={2} value={form.description}
              onChange={e => set('description', e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Points Cost *</label>
              <input className="input" type="number" min="1" value={form.points_cost}
                onChange={e => set('points_cost', parseInt(e.target.value))} required />
            </div>
            <div>
              <label className="label">Category</label>
              <select className="input" value={form.category} onChange={e => set('category', e.target.value)}>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Cost to Business (₹)</label>
              <input className="input" type="number" min="0" value={form.cost_to_business}
                onChange={e => set('cost_to_business', parseFloat(e.target.value))} />
            </div>
            <div>
              <label className="label">Stock (-1 = unlimited)</label>
              <input className="input" type="number" min="-1" value={form.stock}
                onChange={e => set('stock', parseInt(e.target.value))} />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? 'Saving...' : editing ? 'Update' : 'Add Reward'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
