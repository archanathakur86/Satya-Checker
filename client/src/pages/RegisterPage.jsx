import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { apiPost } from '../lib/api'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function onSubmit(e) {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      const res = await apiPost('/api/users/register', { name, email, password }, { headers: { 'Content-Type': 'application/json' } })
      const token = res.data?.token
      if (token) {
        localStorage.setItem('token', token)
        localStorage.setItem('user', JSON.stringify({ _id: res.data._id, name: res.data.name, email: res.data.email }))
        navigate('/check')
      } else {
        setError('Invalid response from server')
      }
    } catch (e) {
      setError(e.response?.data?.message || e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto grid gap-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Create your account</h1>
        <p className="text-gray-600">Sign up to verify claims and save your checks.</p>
      </div>
      <form onSubmit={onSubmit} className="bg-white border rounded-xl shadow p-5 grid gap-4">
        <div className="grid gap-2">
          <label className="text-sm font-medium">Name</label>
          <input value={name} onChange={e=>setName(e.target.value)} required className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div className="grid gap-2">
          <label className="text-sm font-medium">Email</label>
          <input type="email" value={email} onChange={e=>setEmail(e.target.value)} required className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div className="grid gap-2">
          <label className="text-sm font-medium">Password</label>
          <input type="password" value={password} onChange={e=>setPassword(e.target.value)} required className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        {error && <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded">{error}</div>}
  <button type="submit" disabled={loading} className="px-5 py-3 rounded-lg bg-blue-600 text-white font-semibold disabled:opacity-50">{loading ? 'Creating...' : 'Create Account'}</button>
        <div className="text-sm text-gray-600">Already have an account? <Link to="/login" className="text-blue-600 hover:underline">Login</Link></div>
      </form>
    </div>
  )
}
