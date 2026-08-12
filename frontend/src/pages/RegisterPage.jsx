import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Trophy } from 'lucide-react'
import toast from 'react-hot-toast'

const INDUSTRIES = ['Retail', 'E-Commerce', 'Hospitality', 'Restaurant', 'Healthcare', 'Banking', 'Telecom', 'Fashion', 'Electronics', 'Grocery', 'Travel', 'Other']
const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD']

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    company_name: '', industry: 'Retail', country: 'India', currency: 'INR',
    branches: 1, employees: 0, email: '', password: ''
  })

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await register(form)
      toast.success('Company registered successfully!')
      navigate('/programs')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-950 to-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-xl">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl">
            <Trophy className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-white">Register Your Business</h1>
          <p className="text-blue-300 text-sm mt-1">Start designing your loyalty program in minutes</p>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="label">Business Name *</label>
                <input className="input" placeholder="ABC Supermarket" value={form.company_name}
                  onChange={e => set('company_name', e.target.value)} required />
              </div>
              <div>
                <label className="label">Industry</label>
                <select className="input" value={form.industry} onChange={e => set('industry', e.target.value)}>
                  {INDUSTRIES.map(i => <option key={i}>{i}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Country</label>
                <input className="input" placeholder="India" value={form.country}
                  onChange={e => set('country', e.target.value)} />
              </div>
              <div>
                <label className="label">Currency</label>
                <select className="input" value={form.currency} onChange={e => set('currency', e.target.value)}>
                  {CURRENCIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Branches</label>
                <input className="input" type="number" min="1" value={form.branches}
                  onChange={e => set('branches', e.target.value)} />
              </div>
              <div>
                <label className="label">Employees</label>
                <input className="input" type="number" min="0" value={form.employees}
                  onChange={e => set('employees', e.target.value)} />
              </div>
              <div className="col-span-2">
                <label className="label">Work Email *</label>
                <input className="input" type="email" placeholder="owner@company.com" value={form.email}
                  onChange={e => set('email', e.target.value)} required />
              </div>
              <div className="col-span-2">
                <label className="label">Password *</label>
                <input className="input" type="password" placeholder="Min. 6 characters" value={form.password}
                  onChange={e => set('password', e.target.value)} required minLength={6} />
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5 mt-2">
              {loading ? 'Registering...' : 'Create Account & Start'}
            </button>
          </form>
          <p className="text-center text-sm text-gray-500 mt-5">
            Already registered?{' '}
            <Link to="/login" className="text-blue-600 font-medium hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
