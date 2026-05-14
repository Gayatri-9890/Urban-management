import React, { useEffect, useMemo, useState } from 'react'
import { Download, FileWarning, Plus, QrCode, ShieldCheck, Trash2, UserCog, Users, Workflow } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DashboardShell, EmptyState, GlassPanel, ProgressBar, StatCard, StatusPill } from '../../ui/dashboard/components'
import ProfileLayout from '../../components/Profile/ProfileLayout'
import RealtimeMap from '../../components/RealtimeMap'
import { Complaint, assignComplaint, useComplaints, useWorkerLocations, useWorkers } from '../../hooks/useMunicipalData'
import { api } from '../../lib/auth'

export default function AdminDashboard() {
    const { complaints, active, history, refresh } = useComplaints('all')
    const { locations } = useWorkerLocations(true)
    const { workers } = useWorkers(true)
    const [bins, setBins] = useState<any[]>([])
    const [qrImage, setQrImage] = useState('')

    useEffect(() => {
        api.get('/bins').then(res => setBins(res.data || [])).catch(() => setBins([]))
    }, [])

    useEffect(() => {
        const firstBin = bins[0]
        if (!firstBin?.id) {
            setQrImage('')
            return
        }
        api.get(`/bins/${firstBin.id}/qrcode`)
            .then(res => setQrImage(res.data?.qr || firstBin.qr_code || ''))
            .catch(() => setQrImage(firstBin.qr_code || ''))
    }, [bins])

    const trend = useMemo(() => buildTrend(complaints), [complaints])
    const zonePerformance = useMemo(() => {
        const grouped = new Map<string, { zone: string; score: number; count: number }>()
        bins.forEach(bin => {
            const zone = bin.zone || 'Unassigned'
            const current = grouped.get(zone) || { zone, score: 0, count: 0 }
            current.score += Number(bin.fill_status || 0)
            current.count += 1
            grouped.set(zone, current)
        })
        return Array.from(grouped.values()).map(row => ({ zone: row.zone, score: row.count ? Math.round(100 - row.score / row.count) : 0 }))
    }, [bins])

    async function assign(id: number, value: string) {
        await assignComplaint(id, value ? Number(value) : null)
        await refresh()
    }

    return (
        <DashboardShell title="Admin Dashboard" subtitle="System controls, QR operations, analytics, and escalation">
            <div className="space-y-6 lg:space-y-8">
                <ProfileLayout role="Admin" />
                <div className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard label="Total Bins" value={String(bins.length)} delta="DB" icon={QrCode} />
                    <StatCard label="Tracked Workers" value={String(locations.length)} delta="GPS" icon={Users} />
                    <StatCard label="Completed Complaints" value={String(history.length)} delta="history" icon={Workflow} />
                    <StatCard label="System Efficiency" value={`${complaints.length ? Math.round((history.length / complaints.length) * 100) : 0}%`} delta="real" icon={ShieldCheck} />
                </div>

                <div className="grid items-stretch gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,.75fr)]">
                    <GlassPanel>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h2 className="text-lg font-semibold">Active Complaints</h2>
                                <p className="text-sm text-gray-500 dark:text-gray-300">Assign workers and monitor backend complaint records</p>
                            </div>
                            <button className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-md transition hover:bg-blue-700"><Plus size={17} /> Use Citizen Report</button>
                        </div>
                        <div className="mt-4 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-md dark:border-gray-700 dark:bg-gray-900">
                            {active.length ? active.map(c => (
                                <div key={c.id} className="grid gap-4 border-t border-gray-200 p-4 first:border-t-0 dark:border-gray-700 md:grid-cols-[minmax(80px,.5fr)_minmax(180px,1fr)_minmax(110px,.6fr)_minmax(180px,1fr)] md:items-center">
                                    <div className="font-semibold">#{c.id}</div>
                                    <div>
                                        <div className="flex items-start gap-3">
                                            {(c.imageUrl || c.image || c.image_path) && <img src={c.imageUrl || c.image || c.image_path} alt={`Complaint ${c.id}`} className="h-14 w-14 rounded-xl object-cover shadow-sm" />}
                                            <div>
                                                <p className="font-medium">{c.title || c.description || 'Complaint'}</p>
                                                <p className="text-sm text-gray-500 dark:text-gray-300">Bin {c.binId || c.bin_id || '-'} · {c.location || 'Location pending'}</p>
                                                <p className="text-xs text-gray-500 dark:text-gray-300">Deadline: {c.deadline ? new Date(c.deadline).toLocaleString() : 'Not set'}</p>
                                            </div>
                                        </div>
                                    </div>
                                    <StatusPill status={c.status as any} />
                                    <select value={c.assignedTo || c.assigned_to || ''} onChange={event => assign(c.id, event.target.value)} className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white" aria-label={`Assign complaint ${c.id}`}>
                                        <option value="">Unassigned</option>
                                        {workers.map(worker => <option key={worker.id} value={worker.id}>{worker.name || worker.email}</option>)}
                                    </select>
                                </div>
                            )) : <div className="p-4"><EmptyState title="No active complaints" action="Citizen reports will appear here after submission." /></div>}
                        </div>
                    </GlassPanel>

                    <GlassPanel>
                        <h2 className="text-lg font-semibold">QR Generator</h2>
                        <div className="mt-4 rounded-xl border border-gray-200 bg-white p-5 text-gray-900 shadow-md dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                            {qrImage ? <img src={qrImage} alt={`QR code for ${bins[0]?.bin_id}`} className="mx-auto h-44 w-44 rounded-2xl bg-white p-3 shadow-inner" /> : <EmptyState title="No QR available" action="Create a bin to generate a real QR code." />}
                            <p className="mt-4 text-center text-sm font-semibold">{bins[0]?.bin_id || 'No bin selected'}</p>
                            <a href={qrImage || undefined} download={`${bins[0]?.bin_id || 'bin'}-qr.png`} className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white ${qrImage ? 'bg-blue-600 hover:bg-blue-700' : 'pointer-events-none bg-gray-400'}`}><Download size={17} /> Download QR</a>
                        </div>
                    </GlassPanel>
                </div>

                <div className="grid items-stretch gap-6 xl:grid-cols-[minmax(0,.95fr)_minmax(0,1.05fr)]">
                    <GlassPanel>
                        <h2 className="text-lg font-semibold">Live GPS & Complaint Map</h2>
                        <div className="mt-4"><RealtimeMap complaints={active.concat(history)} workers={locations} height="20rem" /></div>
                    </GlassPanel>

                    <GlassPanel>
                        <h2 className="text-lg font-semibold">Completion Trends</h2>
                        <div className="mt-4 h-80">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={trend}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.25)" />
                                    <XAxis dataKey="day" stroke="currentColor" />
                                    <YAxis stroke="currentColor" />
                                    <Tooltip />
                                    <Area type="monotone" dataKey="completed" stroke="#14b8a6" fill="#14b8a633" strokeWidth={3} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </GlassPanel>
                </div>

                <div className="grid items-stretch gap-6 xl:grid-cols-3">
                    <GlassPanel>
                        <h2 className="text-lg font-semibold">Zone Performance</h2>
                        <div className="mt-4 h-64">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={zonePerformance} layout="vertical">
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.25)" />
                                    <XAxis type="number" hide />
                                    <YAxis type="category" dataKey="zone" width={90} stroke="currentColor" />
                                    <Tooltip />
                                    <Bar dataKey="score" fill="#f59e0b" radius={[0, 10, 10, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </GlassPanel>

                    <GlassPanel>
                        <h2 className="text-lg font-semibold">Escalation Panel</h2>
                        <div className="mt-4 space-y-3">
                            {active.length ? active.slice(0, 3).map(item => (
                                <div key={item.id} className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-red-800 shadow-md dark:border-red-700 dark:bg-red-900 dark:text-red-100"><FileWarning size={18} /><span className="text-sm font-semibold">Complaint #{item.id}: {item.status}</span></div>
                            )) : <EmptyState title="No escalations" />}
                        </div>
                    </GlassPanel>

                    <GlassPanel>
                        <h2 className="text-lg font-semibold">Role Management</h2>
                        <div className="mt-4 space-y-4">
                            {['Create Worker', 'Create Supervisor', 'Create Admin'].map((role, index) => (
                                <button key={role} className="flex w-full items-center justify-between rounded-xl border border-gray-200 bg-gray-200 px-4 py-3 text-left font-semibold text-gray-800 shadow-md transition hover:bg-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700">
                                    <span className="flex items-center gap-2"><UserCog size={18} /> {role}</span>
                                    <span className="text-xs text-gray-600 dark:text-gray-300">{index === 0 ? 'Field' : index === 1 ? 'Review' : 'Full'}</span>
                                </button>
                            ))}
                            <ProgressBar value={complaints.length ? Math.round((history.length / complaints.length) * 100) : 0} tone="sky" />
                        </div>
                    </GlassPanel>
                </div>

                <GlassPanel>
                    <h2 className="text-lg font-semibold">Completed History</h2>
                    <ComplaintHistory complaints={history} />
                </GlassPanel>
            </div>
        </DashboardShell>
    )
}

function ComplaintHistory({ complaints }: { complaints: Complaint[] }) {
    if (!complaints.length) return <div className="mt-4"><EmptyState title="No completed complaints" action="Completed complaints move here automatically." /></div>
    return <div className="mt-4 space-y-3">{complaints.map(c => <div key={c.id} className="rounded-xl border border-gray-200 p-4 dark:border-gray-700"><div className="flex items-center justify-between gap-3"><p className="font-semibold">#{c.id} {c.title || c.description}</p><StatusPill status={c.status as any} /></div></div>)}</div>
}

function buildTrend(complaints: Complaint[]) {
    const days = Array.from({ length: 7 }).map((_, index) => {
        const date = new Date()
        date.setDate(date.getDate() - (6 - index))
        const key = date.toISOString().slice(0, 10)
        return { key, day: date.toLocaleDateString(undefined, { weekday: 'short' }), completed: 0 }
    })
    complaints.forEach(c => {
        const value = c.updatedAt || c.updated_at || c.createdAt || c.created_at
        if (!value || c.status !== 'completed') return
        const row = days.find(d => d.key === new Date(value).toISOString().slice(0, 10))
        if (row) row.completed += 1
    })
    return days
}
