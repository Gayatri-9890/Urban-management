import React, { useMemo } from 'react'
import { AlertTriangle, BellRing, Radio, ShieldAlert, Users } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DashboardShell, EmptyState, GlassPanel, NetworkError, ProgressBar, StatCard, StatusPill } from '../../ui/dashboard/components'
import ProfileLayout from '../../components/Profile/ProfileLayout'
import RealtimeMap from '../../components/RealtimeMap'
import { Complaint, assignComplaint, useComplaints, useWorkerLocations, useWorkers } from '../../hooks/useMunicipalData'

export default function SupervisorDashboard() {
    const { complaints, active, history, error, refresh } = useComplaints('all')
    const { locations } = useWorkerLocations(true)
    const { workers } = useWorkers(true)

    const workerRows = useMemo(() => {
        return locations.map(worker => {
            const assigned = complaints.filter(c => c.assignedTo === worker.workerId || c.assigned_to === worker.workerId)
            const done = assigned.filter(c => c.status === 'completed').length
            const completion = assigned.length ? Math.round((done / assigned.length) * 100) : 0
            return { ...worker, assigned: assigned.length, completion, compliance: completion, status: worker.status || 'active' }
        })
    }, [complaints, locations])

    const trend = useMemo(() => buildTrend(complaints), [complaints])
    const workerChart = workerRows.map(w => ({ zone: w.name || `Worker ${w.workerId}`, score: w.completion }))
    const alerts = active.filter(c => c.status === 'pending' || c.status === 'assigned' || c.status === 'escalated')

    async function reassign(complaintId: number, workerId: string) {
        await assignComplaint(complaintId, workerId ? Number(workerId) : null)
        await refresh()
    }

    return (
        <DashboardShell title="Supervisor Dashboard" subtitle="Field accountability, alerts, and worker performance">
            <div className="space-y-6 lg:space-y-8">
                <ProfileLayout role="Supervisor" />
                {error && <NetworkError />}
                <div className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard label="Total Workers" value={String(workerRows.length)} delta="live" icon={Users} />
                    <StatCard label="Active Workers" value={String(workerRows.filter(w => w.gps?.lat || w.lat).length)} delta="GPS" icon={Radio} />
                    <StatCard label="Active Complaints" value={String(active.length)} delta="open" icon={AlertTriangle} />
                    <StatCard label="Completed" value={String(history.length)} delta="history" icon={BellRing} />
                </div>

                <div className="grid items-stretch gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,.9fr)]">
                    <GlassPanel>
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-semibold">Live Worker Map</h2>
                                <p className="text-sm text-gray-500 dark:text-gray-300">Real browser GPS updates from workers</p>
                            </div>
                            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100">Live</span>
                        </div>
                        <div className="mt-4"><RealtimeMap complaints={active} workers={locations} height="20rem" /></div>
                    </GlassPanel>

                    <GlassPanel>
                        <h2 className="text-lg font-semibold">Live Activity Feed</h2>
                        <div className="mt-4 space-y-3">
                            {complaints.length ? complaints.slice(0, 6).map(item => (
                                <div key={item.id} className="flex gap-3 rounded-xl border border-gray-200 bg-white p-4 text-gray-900 shadow-md dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                                    <span className={`mt-1 h-2.5 w-2.5 rounded-full ${item.status === 'completed' ? 'bg-emerald-500' : item.status === 'pending' ? 'bg-amber-400' : 'bg-blue-500'}`} />
                                    <div>
                                        <p className="text-sm font-semibold">Complaint #{item.id}: {item.title || item.description || 'No title'}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-300">{item.status} · {item.updatedAt || item.createdAt || item.created_at}</p>
                                    </div>
                                </div>
                            )) : <EmptyState title="No live events" action="Complaint events will appear after citizens submit reports." />}
                        </div>
                    </GlassPanel>
                </div>

                <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,.8fr)]">
                    <GlassPanel>
                        <h2 className="text-lg font-semibold">Worker Table</h2>
                        <div className="mt-4 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-md dark:border-gray-700 dark:bg-gray-900">
                            {workerRows.length ? workerRows.map(worker => (
                                <div key={worker.workerId} className="grid gap-4 border-t border-gray-200 p-4 first:border-t-0 dark:border-gray-700 md:grid-cols-[minmax(160px,1fr)_minmax(150px,1fr)_minmax(150px,1fr)_minmax(110px,.7fr)] md:items-center">
                                    <div>
                                        <p className="font-semibold">{worker.name}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-300">{worker.lastUpdated ? new Date(worker.lastUpdated).toLocaleString() : 'No GPS update'}</p>
                                    </div>
                                    <div>
                                        <div className="flex justify-between text-xs"><span>Completion</span><span>{worker.completion}%</span></div>
                                        <ProgressBar value={worker.completion} tone="sky" />
                                    </div>
                                    <div>
                                        <div className="flex justify-between text-xs"><span>Assigned</span><span>{worker.assigned}</span></div>
                                        <ProgressBar value={Math.min(100, worker.assigned * 10)} />
                                    </div>
                                    <StatusPill status={worker.status as any} />
                                </div>
                            )) : <div className="p-4"><EmptyState title="No worker GPS yet" action="Workers appear after logging in and granting location permission." /></div>}
                        </div>
                    </GlassPanel>

                    <GlassPanel>
                        <h2 className="text-lg font-semibold">Alerts Panel</h2>
                        <div className="mt-4 space-y-3">
                            {alerts.length ? alerts.slice(0, 5).map(alert => (
                                <div key={alert.id} className="rounded-xl border border-gray-200 bg-white p-4 text-gray-900 shadow-md dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                                    <div className="flex items-center gap-2">
                                        <ShieldAlert className="text-rose-500" />
                                        <p className="font-semibold">Complaint #{alert.id}</p>
                                    </div>
                                    <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">{alert.description || alert.title || 'No description'}</p>
                                </div>
                            )) : <EmptyState title="No active alerts" action="Pending and accepted complaints will appear here." />}
                        </div>
                    </GlassPanel>
                </div>

                <ComplaintSections active={active} history={history} workers={workers} onAssign={reassign} />

                <div className="grid items-stretch gap-6 xl:grid-cols-2">
                    <GlassPanel>
                        <h2 className="text-lg font-semibold">Daily Completion</h2>
                        <div className="mt-4 h-72">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={trend}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.25)" />
                                    <XAxis dataKey="day" stroke="currentColor" />
                                    <YAxis stroke="currentColor" />
                                    <Tooltip />
                                    <Line type="monotone" dataKey="completed" stroke="#14b8a6" strokeWidth={3} dot={false} />
                                    <Line type="monotone" dataKey="active" stroke="#f43f5e" strokeWidth={3} dot={false} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </GlassPanel>

                    <GlassPanel>
                        <h2 className="text-lg font-semibold">Worker Performance</h2>
                        <div className="mt-4 h-72">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={workerChart}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.25)" />
                                    <XAxis dataKey="zone" stroke="currentColor" />
                                    <YAxis stroke="currentColor" />
                                    <Tooltip />
                                    <Bar dataKey="score" fill="#38bdf8" radius={[10, 10, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </GlassPanel>
                </div>
            </div>
        </DashboardShell>
    )
}

function ComplaintSections({ active, history, workers, onAssign }: { active: Complaint[]; history: Complaint[]; workers: any[]; onAssign: (complaintId: number, workerId: string) => void }) {
    return (
        <div className="grid gap-6 xl:grid-cols-2">
            <GlassPanel>
                <h2 className="text-lg font-semibold">Active Complaints</h2>
                <ComplaintList complaints={active} workers={workers} onAssign={onAssign} />
            </GlassPanel>
            <GlassPanel>
                <h2 className="text-lg font-semibold">Completed History</h2>
                <ComplaintList complaints={history} />
            </GlassPanel>
        </div>
    )
}

function ComplaintList({ complaints, workers = [], onAssign }: { complaints: Complaint[]; workers?: any[]; onAssign?: (complaintId: number, workerId: string) => void }) {
    if (!complaints.length) return <div className="mt-4"><EmptyState title="No records" action="Data comes directly from the backend." /></div>
    return (
        <div className="mt-4 space-y-3">
            {complaints.map(c => (
                <div key={c.id} className="rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex items-start gap-3">
                            {(c.imageUrl || c.image || c.image_path) && <img src={c.imageUrl || c.image || c.image_path} alt={`Complaint ${c.id}`} className="h-16 w-16 rounded-xl object-cover shadow-sm" />}
                            <div>
                                <p className="font-semibold">#{c.id} {c.title || c.description}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-300">Bin {c.binId || c.bin_id || '-'} · {c.location || 'Location pending'}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-300">Assigned worker: {c.assignedTo || c.assigned_to || 'Unassigned'}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-300">Deadline: {c.deadline ? new Date(c.deadline).toLocaleString() : 'Not set'}</p>
                            </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <StatusPill status={c.status as any} />
                            {onAssign && (
                                <select value={c.assignedTo || c.assigned_to || ''} onChange={event => onAssign(c.id, event.target.value)} className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white" aria-label={`Reassign complaint ${c.id}`}>
                                    <option value="">Unassigned</option>
                                    {workers.map(worker => <option key={worker.id} value={worker.id}>{worker.name || worker.email}</option>)}
                                </select>
                            )}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    )
}

function buildTrend(complaints: Complaint[]) {
    const days = Array.from({ length: 7 }).map((_, index) => {
        const date = new Date()
        date.setDate(date.getDate() - (6 - index))
        const key = date.toISOString().slice(0, 10)
        return { key, day: date.toLocaleDateString(undefined, { weekday: 'short' }), completed: 0, active: 0 }
    })
    complaints.forEach(c => {
        const dateValue = c.updatedAt || c.updated_at || c.createdAt || c.created_at
        if (!dateValue) return
        const key = new Date(dateValue).toISOString().slice(0, 10)
        const row = days.find(d => d.key === key)
        if (!row) return
        if (c.status === 'completed') row.completed += 1
        else row.active += 1
    })
    return days
}
