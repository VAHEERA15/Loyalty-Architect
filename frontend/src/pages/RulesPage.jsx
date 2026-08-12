import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import api from '../api/axios'
import ProgramNav from '../components/ProgramNav'
import Modal from '../components/Modal'
import toast from 'react-hot-toast'
import { Plus, Trash2, Edit2, Zap, Info } from 'lucide-react'
import clsx from 'clsx'

const CONDITIONS = ['spend', 'transaction', 'category', 'weekend', 'festival', 'birthday']
const CATEGORIES = ['all', 'electronics', 'fashion', 'grocery', 'food', 'travel', 'entertainment', 'pharmacy', 'sports']

const defaultForm = {
  rule_name: '', category: 'all', condition: 'spend',
  spend_amount: 100, points_earned: 10, multiplier: 1, priority: 1,
  start_date: '', end_date: ''
}

export default function RulesPage() {
  const { programId } = useParams()
  const [program, setProgram] = useState(null)
  const [rules, setRules] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(defaultForm)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    Promise.all([
      api.get(`/programs/${programId}`),
      api.get(`/programs/${programId}/rules`)
    ]).then(([p, r]) => { setProgram(p.data); setRules(r.data) })
      .finally(() => setLoading(false))
  }, [programId])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const openNew = () => { setEditing(null); setForm(defaultForm); setModal(true) }
  const openEdit = (rule) => {
    setEditing(rule)
    setForm({ ...defaultForm, ...rule })
    setModal(true)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editing) {
        const { data } = await api.put(`/programs/${programId}/rules/${editing.rule_id}`, form)
        setRules(r => r.map(x => x.rule_id === editing.rule_id ? data : x))
        toast.success('Rule updated')
      } else {
        const { data } = await api.post(`/programs/${programId}/rules`, form)
        setRules(r => [...r, data])
        toast.success('Rule added')
      }
      setModal(false)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save rule')
    } finally {
      setSaving(false)
    }
  }

  const deleteRule = async (id) => {
    if (!confirm('Delete this rule?')) return
    await api.delete(`/programs/${programId}/rules/${id}`)
    setRules(r => r.filter(x => x.rule_id !== id))
    toast.success('Rule deleted')
  }

  const conditionColor = { spend: 'blue', category: 'purple', weekend: 'orange', festival: 'red', birthday: 'pink', transaction: 'green' }

  return (
    <div>
      <ProgramNav program={program} />
      <div className="p-6 max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="page-title">Points Rules Builder</h2>
            <p className="text-sm text-gray-500 mt-1">Define how customers earn points — no code required</p>
          </div>
          <button onClick={openNew} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" />Add Rule
          </button>
        </div>

        {/* Info banner */}
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-6 flex gap-3">
          <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-blue-700">
            <strong>Rule Priority:</strong> Lower number = higher priority. The first matching rule applies.
            Add a base rule (category: all) and override rules for specific categories.
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-gray-100 rounded-xl animate-pulse" />)}</div>
        ) : rules.length === 0 ? (
          <div className="card text-center py-16">
            <Zap className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <h3 className="font-semibold text-gray-600 mb-2">No rules yet</h3>
            <p className="text-sm text-gray-400 mb-4">Add your first rule to start earning points</p>
            <button onClick={openNew} className="btn-primary">Add Base Rule</button>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Quick preview */}
            <div className="card bg-gradient-to-r from-green-50 to-emerald-50 border-green-100 mb-2">
              <div className="text-sm font-medium text-green-800 mb-2">Live Preview — How points are calculated</div>
              <div className="flex flex-wrap gap-3">
                {rules.filter(r => r.status === 'active').slice(0, 3).map(r => (
                  <div key={r.rule_id} className="bg-white rounded-lg px-3 py-2 border border-green-100 text-xs">
                    <span className="font-semibold text-gray-800">{r.rule_name}</span>
                    <span className="text-gray-400 mx-1">•</span>
                    <span className="text-green-700">₹{r.spend_amount} → {r.points_earned} pts</span>
                    {r.multiplier > 1 && <span className="text-orange-600 ml-1">×{r.multiplier}</span>}
                  </div>
                ))}
              </div>
            </div>

            {rules.map(rule => (
              <div key={rule.rule_id} className={clsx('card flex items-center gap-4', rule.status !== 'active' && 'opacity-60')}>
                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Zap className="w-5 h-5 text-blue-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-gray-900">{rule.rule_name}</span>
                    <span className={clsx('badge', rule.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500')}>
                      {rule.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 mt-1 flex-wrap">
                    <span className="text-sm text-gray-600">
                      Every <strong>₹{rule.spend_amount}</strong> spent earns <strong className="text-blue-600">{rule.points_earned} points</strong>
                    </span>
                    {rule.multiplier > 1 && (
                      <span className="text-xs bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">{rule.multiplier}× multiplier</span>
                    )}
                    {rule.category !== 'all' && (
                      <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full capitalize">{rule.category}</span>
                    )}
                    <span className="text-xs text-gray-400">Priority: {rule.priority}</span>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button onClick={() => openEdit(rule)} className="btn-secondary p-2"><Edit2 className="w-4 h-4" /></button>
                  <button onClick={() => deleteRule(rule.rule_id)} className="btn-danger p-2"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit Rule' : 'Add Points Rule'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">Rule Name *</label>
            <input className="input" placeholder="e.g. Base Points, Electronics Bonus"
              value={form.rule_name} onChange={e => set('rule_name', e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Category</label>
              <select className="input" value={form.category} onChange={e => set('category', e.target.value)}>
                {CATEGORIES.map(c => <option key={c} value={c} className="capitalize">{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Condition</label>
              <select className="input" value={form.condition} onChange={e => set('condition', e.target.value)}>
                {CONDITIONS.map(c => <option key={c} value={c} className="capitalize">{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Spend Amount (₹)</label>
              <input className="input" type="number" min="1" value={form.spend_amount}
                onChange={e => set('spend_amount', parseFloat(e.target.value))} />
            </div>
            <div>
              <label className="label">Points Earned</label>
              <input className="input" type="number" min="1" value={form.points_earned}
                onChange={e => set('points_earned', parseFloat(e.target.value))} />
            </div>
            <div>
              <label className="label">Multiplier</label>
              <input className="input" type="number" min="1" step="0.5" value={form.multiplier}
                onChange={e => set('multiplier', parseFloat(e.target.value))} />
            </div>
            <div>
              <label className="label">Priority (1 = highest)</label>
              <input className="input" type="number" min="1" value={form.priority}
                onChange={e => set('priority', parseInt(e.target.value))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Valid From</label>
              <input className="input" type="date" value={form.start_date}
                onChange={e => set('start_date', e.target.value)} />
            </div>
            <div>
              <label className="label">Valid Until</label>
              <input className="input" type="date" value={form.end_date}
                onChange={e => set('end_date', e.target.value)} />
            </div>
          </div>

          {/* Preview */}
          <div className="bg-blue-50 rounded-lg p-3 text-sm text-blue-800">
            <strong>Preview:</strong> Customer spends ₹{form.spend_amount * 5} → earns{' '}
            <strong>{(form.points_earned * 5 * form.multiplier).toFixed(0)} points</strong>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">
              {saving ? 'Saving...' : editing ? 'Update Rule' : 'Add Rule'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
