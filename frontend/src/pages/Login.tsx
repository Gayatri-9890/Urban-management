import React, { useState } from 'react'
import { api, setStoredUser, setTokens } from '../lib/auth'
import { motion } from 'framer-motion'
import { toast } from 'react-toastify'
import { useNavigate } from 'react-router-dom'


export default function Login() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const navigate = useNavigate()

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        try {
            setLoading(true)
            const res = await api.post('/auth/login', { username: email, password })
            setTokens(res.data.access_token, res.data.refresh_token)
            const user = res.data.user || (await api.get('/me')).data
            setStoredUser(user)
            const role = user.role
            if (role === 'admin') navigate('/dashboard/admin')
            else if (role === 'supervisor') navigate('/dashboard/supervisor')
            else if (role === 'worker') navigate('/dashboard/worker')
            else navigate('/dashboard/citizen')
        } catch (err) {
            console.error(err)
            toast.error('Login failed — check credentials')
        } finally {
            setLoading(false)
        }
    }

    return (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="max-w-md mx-auto p-6">
            <div className="bg-white/5 backdrop-blur-sm p-6 rounded-lg shadow-lg">
                <h2 className="text-2xl font-semibold mb-2">Sign in</h2>
                <p className="text-sm text-slate-400 mb-4">Access your Urban Waste Intelligence account</p>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <label className="block text-sm">
                        <span className="text-slate-300">Email</span>
                        <input aria-label="Email" type="email" required className="w-full mt-1 p-2 border rounded bg-transparent" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@domain.com" />
                    </label>

                    <label className="block text-sm relative">
                        <span className="text-slate-300">Password</span>
                        <input aria-label="Password" required className="w-full mt-1 p-2 border rounded bg-transparent" type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
                        <button type="button" onClick={() => setShowPassword(s => !s)} className="absolute right-3 top-8 text-sm text-slate-400">{showPassword ? 'Hide' : 'Show'}</button>
                    </label>

                    <div className="flex items-center justify-between">
                        <a href="/forgot" className="text-sm text-blue-400">Forgot password?</a>
                        <button aria-live="polite" disabled={!email || !password || loading} className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50">
                            {loading ? (
                                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="10" stroke="rgba(255,255,255,0.25)" strokeWidth="4" /><path d="M22 12a10 10 0 00-10-10" stroke="white" strokeWidth="4" strokeLinecap="round" /></svg>
                            ) : null}
                            <span>{loading ? 'Signing...' : 'Sign in'}</span>
                        </button>
                    </div>
                </form>
            </div>
        </motion.div>
    )
}
