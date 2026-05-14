import React from 'react'
import { AreaChart, Area, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { MapPin, QrCode, Eye } from 'lucide-react'
import { DashboardShell, GlassPanel, ProgressBar } from '../../ui/dashboard/components'
import CircularProgress from '../../components/Profile/CircularProgress'
import ActivityTimeline from '../../components/Profile/ActivityTimeline'
import { getStoredUser } from '../../lib/auth'

const weeklyEarnings = [
    { day: 'Mon', earn: 45 },
    { day: 'Tue', earn: 52 },
    { day: 'Wed', earn: 38 },
    { day: 'Thu', earn: 60 },
    { day: 'Fri', earn: 72 },
    { day: 'Sat', earn: 22 },
    { day: 'Sun', earn: 10 },
]

const activities = [
    { id: 'a1', type: 'scan', title: 'Scanned BIN-1187', time: '08:12' },
    { id: 'a2', type: 'upload', title: 'Uploaded proof image', time: '08:15' },
    { id: 'a3', type: 'complete', title: 'Completed BIN-1189', time: '08:23' },
    { id: 'a4', type: 'scan', title: 'Scanned BIN-1190', time: '09:10' },
]

export default function WorkerProfile() {
    const user = getStoredUser() || {}
    const stats = { assigned: 48, completed: 42, skipped: 3 }
    const completionPct = (stats.completed / stats.assigned) * 100

    return (
        <DashboardShell title="Worker Profile" subtitle="Productivity and performance overview">
            <div className="space-y-6">
                <div className="grid gap-6 md:grid-cols-3">
                    <GlassPanel>
                        <div className="flex items-start gap-4">
                            <div className="h-20 w-20 rounded-xl bg-slate-100 text-2xl font-semibold grid place-items-center dark:bg-white/6">{(user.name || user.email || 'U').slice(0, 1).toUpperCase()}</div>
                            <div className="flex-1">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-lg font-semibold">{user.name || user.email || 'Worker'}</p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">Worker · ID: {user.id || '-'}</p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-1"><MapPin size={14} /> Zone: {user.zoneName || user.assignedZone || '-'}</p>
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        <button className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-3 py-2 text-sm font-semibold text-white"><QrCode size={16} /> Scan QR</button>
                                        <button className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold shadow-sm dark:bg-white/10"><Eye size={16} /> View Route</button>
                                    </div>
                                </div>
                                <div className="mt-4 grid grid-cols-3 gap-3">
                                    <div className="rounded-2xl bg-white/60 p-4 text-center shadow-sm dark:bg-white/7">
                                        <p className="text-2xl font-semibold text-slate-900 dark:text-white">{stats.assigned}</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Bins assigned</p>
                                    </div>
                                    <div className="rounded-2xl bg-white/60 p-4 text-center shadow-sm dark:bg-white/7">
                                        <p className="text-2xl font-semibold text-emerald-700">{stats.completed}</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Bins completed</p>
                                    </div>
                                    <div className="rounded-2xl bg-white/60 p-4 text-center shadow-sm dark:bg-white/7">
                                        <p className="text-2xl font-semibold text-rose-600">{stats.skipped}</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Skipped</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </GlassPanel>

                    <GlassPanel>
                        <div className="flex flex-col items-center justify-center gap-4">
                            <CircularProgress progress={Math.min(100, Math.round(completionPct))} />
                            <p className="text-sm text-slate-600 dark:text-slate-300">Compliance vs assigned tasks</p>
                        </div>
                    </GlassPanel>

                    <GlassPanel>
                        <div>
                            <h3 className="text-lg font-semibold">Earnings</h3>
                            <div className="mt-4 grid gap-3">
                                <div className="flex items-center justify-between rounded-xl bg-white/60 p-4 shadow-sm dark:bg-white/7">
                                    <div>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">Today</p>
                                        <p className="text-xl font-semibold">₹42.80</p>
                                    </div>
                                    <div className="text-sm text-slate-600 dark:text-slate-300">+12% vs yesterday</div>
                                </div>
                                <div className="rounded-xl bg-white/60 p-3 shadow-sm dark:bg-white/7">
                                    <p className="text-sm text-slate-500 dark:text-slate-400">This week</p>
                                    <div className="mt-2 h-28">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <AreaChart data={weeklyEarnings}>
                                                <defs>
                                                    <linearGradient id="earn" x1="0" x2="0" y1="0" y2="1">
                                                        <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.6} />
                                                        <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                                                    </linearGradient>
                                                </defs>
                                                <XAxis dataKey="day" stroke="currentColor" />
                                                <YAxis stroke="currentColor" />
                                                <Tooltip />
                                                <Area dataKey="earn" stroke="#06b6d4" fill="url(#earn)" strokeWidth={2} />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </GlassPanel>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                    <GlassPanel>
                        <h3 className="text-lg font-semibold">Performance Details</h3>
                        <div className="mt-4 space-y-4">
                            <div>
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-medium">Completion</p>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">{Math.round(completionPct)}%</p>
                                </div>
                                <div className="mt-2"><ProgressBar value={Math.round(completionPct)} tone="emerald" /></div>
                            </div>

                            <div>
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-medium">On-time rate</p>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">88%</p>
                                </div>
                                <div className="mt-2"><ProgressBar value={88} tone="sky" /></div>
                            </div>

                            <div>
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-medium">Proof acceptance</p>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">95%</p>
                                </div>
                                <div className="mt-2"><ProgressBar value={95} tone="emerald" /></div>
                            </div>
                        </div>
                    </GlassPanel>

                    <GlassPanel>
                        <h3 className="text-lg font-semibold">Activity Timeline</h3>
                        <div className="mt-4">
                            <ActivityTimeline items={activities as any} />
                        </div>
                    </GlassPanel>
                </div>
            </div>
        </DashboardShell>
    )
}
