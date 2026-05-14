import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { toast } from 'react-toastify'
import { api } from '../lib/auth'

export default function ForgotPassword() {
    const [email, setEmail] = useState('')
    const [loading, setLoading] = useState(false)

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        try {
            setLoading(true)
            // Placeholder: backend endpoint not implemented in scaffold
            await api.post('/auth/forgot', { email }).catch(() => { })
            toast.info('If an account exists, a reset link was sent')
        } catch (err) {
            toast.error('Request failed')
        } finally { setLoading(false) }
    }

    return (
        <motion.div initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="max-w-md mx-auto p-6">
            <h2 className="text-xl font-semibold mb-4">Forgot password</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
                <input required className="w-full p-2 border rounded" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email" />
                <button disabled={loading} className="w-full bg-yellow-600 text-white p-2 rounded">{loading ? 'Sending...' : 'Send reset link'}</button>
            </form>
        </motion.div>
    )
}
