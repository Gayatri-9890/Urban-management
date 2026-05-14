import React, { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { getAccessToken, api } from '../lib/auth'

type Props = { children: React.ReactElement, allowedRoles?: string[] }

export default function ProtectedRoute({ children, allowedRoles }: Props) {
    const [loading, setLoading] = useState(true)
    const [authorized, setAuthorized] = useState(false)

    useEffect(() => {
        const token = getAccessToken()
        if (!token) {
            setAuthorized(false)
            setLoading(false)
            return
        }
        api.get('/auth/me').then(res => {
            const role = res.data.role
            if (allowedRoles && allowedRoles.length > 0) {
                setAuthorized(allowedRoles.includes(role))
            } else {
                setAuthorized(true)
            }
        }).catch(() => setAuthorized(false)).finally(() => setLoading(false))
    }, [allowedRoles])

    if (loading) return (
        <div className="grid min-h-screen place-items-center bg-slate-950 text-white">
            <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-white/7 p-6 shadow-2xl">
                <div className="h-3 w-32 animate-pulse rounded-full bg-white/20" />
                <div className="mt-4 h-20 animate-pulse rounded-2xl bg-white/10" />
                <p className="mt-4 text-sm text-slate-300">Checking authentication...</p>
            </div>
        </div>
    )
    if (!authorized) return <Navigate to="/login" replace />
    return children
}
