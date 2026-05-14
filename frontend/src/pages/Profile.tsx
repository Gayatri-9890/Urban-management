import React, { useEffect, useState } from 'react'
import { api, clearTokens } from '../lib/auth'
import { motion } from 'framer-motion'
import { toast } from 'react-toastify'
import { useNavigate } from 'react-router-dom'

export default function Profile() {
    const [user, setUser] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const navigate = useNavigate()

    useEffect(() => {
        api.get('/auth/me').then(res => setUser(res.data)).catch(() => { toast.error('Unable to load profile'); clearTokens(); navigate('/login') }).finally(() => setLoading(false))
    }, [])

    function logout() {
        clearTokens()
        navigate('/login')
    }

    if (loading) return <div className="p-6">Loading profile...</div>
    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-lg mx-auto p-6">
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold">Profile</h2>
                <button onClick={logout} className="text-sm text-red-600">Logout</button>
            </div>
            <div className="mt-4 space-y-2">
                <div><strong>Name:</strong> {user.name || user.email}</div>
                <div><strong>Email:</strong> {user.email}</div>
                <div><strong>Role:</strong> {user.role}</div>
                <div><strong>Phone:</strong> {user.phone || '-'}</div>
                <div><strong>Worker ID:</strong> {user.workerId || '-'}</div>
                <div><strong>Assigned Zone:</strong> {user.assignedZone || '-'}</div>
            </div>
        </motion.div>
    )
}
