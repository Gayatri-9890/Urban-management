import React, { useEffect, useState } from 'react'
import { api } from '../lib/auth'
import { motion } from 'framer-motion'
import { toast } from 'react-toastify'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

export default function Register() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [name, setName] = useState('')
    const [phone, setPhone] = useState('')
    const [role, setRole] = useState('citizen')
    const [workerId, setWorkerId] = useState('')
    const [zoneId, setZoneId] = useState('')
    const [zones, setZones] = useState<any[]>([])
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()

    useEffect(() => {
        api.get('/zones').then(res => setZones(res.data || [])).catch(() => setZones([]))
    }, [])

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        if (!zoneId) {
            toast.error('Please select your zone')
            return
        }
        try {
            setLoading(true)
            const payload = { email, password, name, phone, role, worker_id: workerId, zoneId: Number(zoneId) }
            console.debug('Register payload', payload)
            const res = await api.post('/auth/register', payload)
            console.debug('Register response', res.data)
            toast.success('Account created — please sign in')
            navigate('/login')
        } catch (err: unknown) {
            const msg = axios.isAxiosError(err)
                ? err.response?.data?.detail || err.message
                : err instanceof Error
                    ? err.message
                    : 'Registration failed'
            console.error('Registration error', msg)
            toast.error(String(msg))
        } finally {
            setLoading(false)
        }
    }

    return (
        <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="max-w-md mx-auto p-6">
            <h2 className="text-xl font-semibold mb-4">Create account</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
                <input required className="w-full p-2 border rounded" value={name} onChange={e => setName(e.target.value)} placeholder="Full name" />
                <input required className="w-full p-2 border rounded" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" />
                <input className="w-full p-2 border rounded" value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone" />
                <select className="w-full p-2 border rounded" value={role} onChange={e => setRole(e.target.value)}>
                    <option value="citizen">Citizen</option>
                    <option value="worker">Worker</option>
                    <option value="supervisor">Supervisor</option>
                    <option value="admin">Admin</option>
                </select>
                <select required className="w-full p-2 border rounded" value={zoneId} onChange={e => setZoneId(e.target.value)}>
                    <option value="">Select zone</option>
                    {zones.map(zone => <option key={zone.id} value={zone.id}>{zone.name}{zone.state ? `, ${zone.state}` : ''}</option>)}
                </select>
                {role === 'worker' && (
                    <>
                        <input className="w-full p-2 border rounded" value={workerId} onChange={e => setWorkerId(e.target.value)} placeholder="Worker ID" />
                    </>
                )}
                <input required className="w-full p-2 border rounded" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Password" />
                <button disabled={loading} className="w-full bg-green-600 text-white p-2 rounded disabled:opacity-50">{loading ? 'Creating...' : 'Create account'}</button>
            </form>
        </motion.div>
    )
}
