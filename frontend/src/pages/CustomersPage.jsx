import { useEffect, useState, useRef } from 'react'
import { useParams } from 'react-router-dom'
import api from '../api/axios'
import ProgramNav from '../components/ProgramNav'
import Modal from '../components/Modal'
import toast from 'react-hot-toast'
import { Users, Upload, Plus, Search, Filter, Download } from 'lucide-react'
import clsx from 'clsx'

const SEGMENTS = ['all', 'vip', 'frequent', 'occasional', 'inactive', 'new', 'lost']
const SEGMENT_COLORS = {
  vip: 'bg-purple-100 text-purple-700',
  frequent: 'bg-blue-100 text-blue-700',
  occasional: 'bg-cyan-100 text-cyan-700',
  inactive: 'bg-gray-100 text-gray-600',
  new: 'bg-green-100 text-green-700',
  lost: 'bg-red-100 text-red-600'
}

const defaultForm = { name: '', email: '', age: '', gender: 'F', city: '', annual_spend: 0, visits: 0, last_purchase: '', birthday: '', preferred_category: 'all' }

export default function CustomersPage() {
  const { programId } = useParams()
  const [program, setProgram] = useState(null)
  const [customers, setCustomers] = useState([])
  const [total, setTotal] = useState(0)
  const [segments, setSegments] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState(defaultForm)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [segFilter, setSegFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef()

  const fetchCustomers = () => {
    const params = new URLSearchParams({ page, limit: 50 })
    if (segFilter !== 'all') params.set('segment', segFilter)
    api.get(`/programs/${programId}/customers?${params}`).then(r => {
      setCustomers(r.data.customers); setTotal(r.data.total)
    })
  }

  useEffect(() => {
    Promise.all([
      api.get(`/programs/${programId}`),
      api.get(`/programs/${programId}/customers/segments/summary`)
    ]).then(([p, s]) => { setProgram(p.data); setSegments(s.data) })
      .finally(() => setLoading(false))
  }, [programId])

  useEffect(() => { fetchCustomers() }, [programId, segFilter, page])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = async (e) => {
    e.preventDefault(); setSaving(true)
    try {
      const { data } = await api.post(`/programs/${programId}/customers`, form)
      setCustomers(c => [data, ...c])
      setTotal(t => t + 1)
      toast.success('Customer added')
      setModal(false); setForm(defaultForm)
    } catch (err) { toast.error('Failed to add customer') }
    finally { setSaving(false) }
  }

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    try {
      const { data } = await api.post(`/programs/${programId}/customers/import`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })
      toast.success(`✅ Imported ${data.imported} customers!`)
      fetchCustomers()
      api.get(`/programs/${programId}/customers/segments/summary`).then(r => setSegments(r.data))
    } catch (err) { toast.error(err.response?.data?.error || 'Import failed') }
    finally { setUploading(false); if (fileRef.current) fileRef.current.value = '' }
  }

  const downloadTemplate = () => {
    const csv = 'customer_id,name,email,age,gender,city,annual_spend,visits,last_purchase,birthday,preferred_category\n1,John Doe,john@example.com,32,M,Mumbai,25000,8,2024-10-15,1992-03-15,electronics\n2,Priya Sharma,priya@example.com,27,F,Delhi,45000,12,2024-11-20,1997-07-22,fashion'
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = 'customer_template.csv'; a.click()
  }

  const filtered = customers.filter(c =>
    !search || c.name?.toLowerCase().includes(search.toLowerCase()) || c.email?.toLowerCase().includes(search.toLowerCase()) || c.city?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div>
      <ProgramNav program={program} />
      <div className="p-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="page-title">Customer Data</h2>
            <p className="text-sm text-gray-500 mt-1">{total.toLocaleString()} customers imported</p>
          </div>
          <div className="flex gap-2">
            <button onClick={downloadTemplate} className="btn-secondary text-sm flex items-center gap-1.5">
              <Download className="w-4 h-4" />CSV Template
            </button>
            <label className={clsx('btn-secondary text-sm flex items-center gap-1.5 cursor-pointer', uploading && 'opacity-50')}>
              <Upload className="w-4 h-4" />{uploading ? 'Importing...' : 'Import CSV'}
              <input type="file" ref={fileRef} accept=".csv" className="hidden" onChange={handleFileUpload} disabled={uploading} />
            </label>
            <button onClick={() => setModal(true)} className="btn-primary flex items-center gap-2 text-sm">
              <Plus className="w-4 h-4" />Add Customer
            </button>
          </div>
        </div>

        {/* Segment Cards */}
        {segments.length > 0 && (
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-6">
            {SEGMENTS.filter(s => s !== 'all').map(seg => {
              const data = segments.find(s => s.segment === seg) || { count: 0 }
              return (
                <button key={seg} onClick={() => setSegFilter(seg === segFilter ? 'all' : seg)}
                  className={clsx('card p-3 text-center cursor-pointer transition-all hover:shadow-md',
                    segFilter === seg ? 'ring-2 ring-blue-500' : '')}>
                  <div className={clsx('badge mx-auto mb-1', SEGMENT_COLORS[seg])}>{seg}</div>
                  <div className="text-xl font-bold text-gray-900">{data.count}</div>
                  <div className="text-xs text-gray-400">₹{Math.round(data.avg_spend || 0).toLocaleString()} avg</div>
                </button>
              )
            })}
          </div>
        )}

        {/* Search + Filter */}
        <div className="flex gap-3 mb-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" />
            <input className="input pl-9" placeholder="Search by name, email or city..."
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="input w-40" value={segFilter} onChange={e => setSegFilter(e.target.value)}>
            {SEGMENTS.map(s => <option key={s} value={s} className="capitalize">{s === 'all' ? 'All Segments' : s}</option>)}
          </select>
        </div>

        {/* Table */}
        {loading ? (
          <div className="card"><div className="h-64 flex items-center justify-center text-gray-400">Loading...</div></div>
        ) : filtered.length === 0 ? (
          <div className="card text-center py-16">
            <Users className="w-12 h-12 text-gray-200 mx-auto mb-3" />
            <h3 className="font-semibold text-gray-600 mb-2">No customers found</h3>
            <p className="text-sm text-gray-400 mb-4">Import a CSV file or add customers manually</p>
          </div>
        ) : (
          <div className="card p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50">
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Customer</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Location</th>
                    <th className="text-right py-3 px-4 font-medium text-gray-600">Annual Spend</th>
                    <th className="text-right py-3 px-4 font-medium text-gray-600">Points</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Tier</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-600">Segment</th>
                    <th className="text-center py-3 px-4 font-medium text-gray-600">Visits</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map(c => (
                    <tr key={c.customer_id} className="hover:bg-gray-50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-gray-900">{c.name}</div>
                        {c.email && <div className="text-xs text-gray-400">{c.email}</div>}
                      </td>
                      <td className="py-3 px-4 text-gray-500">{c.city || '—'}</td>
                      <td className="py-3 px-4 text-right font-medium text-gray-800">₹{(c.annual_spend || 0).toLocaleString()}</td>
                      <td className="py-3 px-4 text-right text-blue-600 font-semibold">{(c.total_points || 0).toLocaleString()}</td>
                      <td className="py-3 px-4">
                        {c.tier_name ? (
                          <span className="badge" style={{ backgroundColor: (c.tier_color || '#6b7280') + '20', color: c.tier_color || '#6b7280' }}>
                            {c.tier_name}
                          </span>
                        ) : <span className="text-gray-300">—</span>}
                      </td>
                      <td className="py-3 px-4">
                        <span className={clsx('badge capitalize', SEGMENT_COLORS[c.segment] || 'bg-gray-100 text-gray-600')}>
                          {c.segment}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center text-gray-500">{c.visits || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {total > 50 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 text-sm text-gray-500">
                <span>Showing {Math.min(filtered.length, 50)} of {total}</span>
                <div className="flex gap-2">
                  <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="btn-secondary py-1 px-3 text-xs disabled:opacity-40">Prev</button>
                  <button disabled={page * 50 >= total} onClick={() => setPage(p => p + 1)} className="btn-secondary py-1 px-3 text-xs disabled:opacity-40">Next</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title="Add Customer">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Full Name *</label>
              <input className="input" value={form.name} onChange={e => set('name', e.target.value)} required />
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input" type="email" value={form.email} onChange={e => set('email', e.target.value)} />
            </div>
            <div>
              <label className="label">City</label>
              <input className="input" value={form.city} onChange={e => set('city', e.target.value)} />
            </div>
            <div>
              <label className="label">Age</label>
              <input className="input" type="number" value={form.age} onChange={e => set('age', e.target.value)} />
            </div>
            <div>
              <label className="label">Gender</label>
              <select className="input" value={form.gender} onChange={e => set('gender', e.target.value)}>
                <option value="F">Female</option><option value="M">Male</option><option value="O">Other</option>
              </select>
            </div>
            <div>
              <label className="label">Annual Spend (₹)</label>
              <input className="input" type="number" min="0" value={form.annual_spend} onChange={e => set('annual_spend', parseFloat(e.target.value))} />
            </div>
            <div>
              <label className="label">Visits</label>
              <input className="input" type="number" min="0" value={form.visits} onChange={e => set('visits', parseInt(e.target.value))} />
            </div>
            <div>
              <label className="label">Last Purchase</label>
              <input className="input" type="date" value={form.last_purchase} onChange={e => set('last_purchase', e.target.value)} />
            </div>
            <div>
              <label className="label">Birthday</label>
              <input className="input" type="date" value={form.birthday} onChange={e => set('birthday', e.target.value)} />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">{saving ? 'Saving...' : 'Add Customer'}</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
