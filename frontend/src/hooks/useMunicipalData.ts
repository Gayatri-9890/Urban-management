import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, getWebSocketUrl, setStoredUser } from '../lib/auth'

export type ComplaintStatus = 'pending' | 'assigned' | 'in_progress' | 'completed' | 'escalated'

export type Complaint = {
    id: number
    title?: string
    description?: string
    location?: string
    image?: string
    image_path?: string
    imageUrl?: string
    latitude?: number
    longitude?: number
    lat?: number
    lng?: number
    bin_id?: number
    binId?: number
    reported_by?: number
    createdBy?: number
    assigned_to?: number
    assignedTo?: number
    assignedWorker?: number
    assignedWorkerId?: number
    deadline?: string
    accepted_at?: string
    in_progress_at?: string
    completed_at?: string
    escalated_at?: string
    qr_verified_at?: string
    status: ComplaintStatus
    created_at?: string
    createdAt?: string
    updated_at?: string
    updatedAt?: string
}

export type WorkerLocation = {
    workerId: number
    id: number
    name: string
    role: string
    zoneId?: number
    zoneName?: string
    assignedZone?: string
    gps: { lat?: number; lng?: number }
    lat?: number
    lng?: number
    lastUpdated?: string
    status?: string
}

export type User = {
    id: number
    name?: string
    email: string
    role: string
    totalCollections?: number
    salaryBonus?: number
    walletBalance?: number
    totalEarnings?: number
    complianceScore?: number
}

export function splitComplaints(complaints: Complaint[]) {
    return {
        active: complaints.filter(c => c.status !== 'completed'),
        history: complaints.filter(c => c.status === 'completed'),
    }
}

export function nextStatus(status: ComplaintStatus): ComplaintStatus | null {
    if (status === 'pending') return 'in_progress'
    if (status === 'assigned') return 'in_progress'
    if (status === 'in_progress') return 'completed'
    if (status === 'escalated') return 'in_progress'
    return null
}

export function statusLabel(status: ComplaintStatus) {
    return status.replace('_', ' ')
}

export function useMe() {
    const [me, setMe] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)

    const refresh = useCallback(async () => {
        const res = await api.get('/auth/me')
        setMe(res.data)
        setStoredUser(res.data)
        setLoading(false)
        return res.data as User
    }, [])

    useEffect(() => {
        refresh().catch(() => setLoading(false))
    }, [refresh])

    return { me, loading, refresh }
}

export function useComplaints(scope: 'all' | 'worker' | 'user', id?: number) {
    const [complaints, setComplaints] = useState<Complaint[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const endpoint = useMemo(() => {
        if (scope === 'worker') return id ? `/complaints?workerId=${id}` : null
        if (scope === 'user') return id ? `/complaints/user/${id}` : null
        return '/complaints'
    }, [scope, id])

    const refresh = useCallback(async () => {
        if (!endpoint) return
        try {
            const res = await api.get(endpoint)
            console.log("Complaints API response:", res.data)
            setComplaints(res.data || [])
            setError(null)
        } catch (err: any) {
            setError(err?.response?.data?.detail || err?.message || 'Unable to load complaints')
        } finally {
            setLoading(false)
        }
    }, [endpoint])

    useEffect(() => {
        refresh()
        const interval = window.setInterval(refresh, 10000)
        return () => window.clearInterval(interval)
    }, [refresh])

    useEffect(() => {
        let ws: WebSocket | null = null
        try {
            ws = new WebSocket(getWebSocketUrl('/analytics/ws/supervisor'))
            ws.onmessage = () => refresh()
        } catch {
            ws = null
        }
        return () => ws?.close()
    }, [refresh])

    return { complaints, loading, error, refresh, ...splitComplaints(complaints) }
}

export function useWorkerLocations(enabled: boolean) {
    const [locations, setLocations] = useState<WorkerLocation[]>([])

    const refresh = useCallback(async () => {
        if (!enabled) return
        const res = await api.get('/workers/locations')
        setLocations(res.data || [])
    }, [enabled])

    useEffect(() => {
        refresh().catch(() => undefined)
        const interval = window.setInterval(() => refresh().catch(() => undefined), 5000)
        return () => window.clearInterval(interval)
    }, [refresh])

    useEffect(() => {
        if (!enabled) return
        let ws: WebSocket | null = null
        try {
            ws = new WebSocket(getWebSocketUrl('/analytics/ws/supervisor'))
            ws.onmessage = event => {
                try {
                    const data = JSON.parse(event.data)
                    if (data.type === 'worker_location') refresh()
                } catch {
                    // ignore malformed websocket payloads
                }
            }
        } catch {
            ws = null
        }
        return () => ws?.close()
    }, [enabled, refresh])

    return { locations, refresh }
}

export function useWorkers(enabled = true) {
    const [workers, setWorkers] = useState<User[]>([])
    const [loading, setLoading] = useState(true)

    const refresh = useCallback(async () => {
        if (!enabled) return
        try {
            const res = await api.get('/users?role=worker')
            setWorkers(res.data || [])
        } finally {
            setLoading(false)
        }
    }, [enabled])

    useEffect(() => {
        refresh().catch(() => setLoading(false))
    }, [refresh])

    return { workers, loading, refresh }
}

export function useWorkerGps(workerId?: number) {
    const [gps, setGps] = useState<{ lat?: number; lng?: number; error?: string }>({})

    useEffect(() => {
        if (!workerId || !navigator.geolocation) {
            if (!navigator.geolocation) setGps({ error: 'Geolocation is not supported' })
            return
        }

        let stopped = false
        async function sendPosition(pos: GeolocationPosition) {
            const lat = pos.coords.latitude
            const lng = pos.coords.longitude
            setGps({ lat, lng })
            await api.post('/workers/location', { workerId, lat, lng })
        }

        function capture() {
            navigator.geolocation.getCurrentPosition(
                pos => {
                    if (!stopped) sendPosition(pos).catch(err => setGps(current => ({ ...current, error: err?.message || 'GPS update failed' })))
                },
                err => setGps(current => ({ ...current, error: err.message })),
                { enableHighAccuracy: true, maximumAge: 4000, timeout: 8000 },
            )
        }

        capture()
        const interval = window.setInterval(capture, 10000)
        return () => {
            stopped = true
            window.clearInterval(interval)
        }
    }, [workerId])

    return gps
}

export async function updateComplaintStatus(id: number, status: ComplaintStatus) {
    const res = await api.patch(`/complaints/${id}/status`, { status })
    return res.data as Complaint
}

export async function assignComplaint(id: number, assignedTo: number | null) {
    const res = await api.patch(`/complaints/${id}/assign`, { assignedWorkerId: assignedTo })
    return res.data as Complaint
}

export async function verifyComplaintQr(id: number, payload: { binId: string; lat: number; lng: number; location?: string; workerLat?: number; workerLng?: number }) {
    const res = await api.post(`/complaints/${id}/qr-verify`, payload)
    return res.data as Complaint
}

export async function verifyIndependentQr(payload: { binId: string; lat: number; lng: number; location?: string; workerLat?: number; workerLng?: number }) {
    const res = await api.post('/qr/verify', payload)
    return res.data
}
