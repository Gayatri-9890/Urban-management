import React from 'react'
import { Users, Radio, AlertTriangle, ShieldAlert, Eye, Flag } from 'lucide-react'
import { DashboardShell, GlassPanel, StatCard, ProgressBar } from '../../ui/dashboard/components'
import { ResponsiveContainer, LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, BarChart, Bar } from 'recharts'

const completionTrend = [
    { day: 'Mon', completed: 82 },
    { day: 'Tue', completed: 88 },
    { day: 'Wed', completed: 74 },
    { day: 'Thu', completed: 91 },
    { day: 'Fri', completed: 86 },
    { day: 'Sat', completed: 68 },
    { day: 'Sun', completed: 72 },
]

const zoneScores = [
    { zone: 'North', score: 92 },
    { zone: 'Central', score: 81 },
    { zone: 'East', score: 76 },
    { zone: 'West', score: 64 },
    { zone: 'South', score: 88 },
]

const alerts = [
    { id: 'al1', title: 'Skipped Bins · Zone West', tone: 'danger', detail: '7 skipped bins reported in last 2h' },
    { id: 'al2', title: 'Suspected fake scans', tone: 'warning', detail: '3 rapid scans flagged' },
]

export default function SupervisorProfile() {
    const team = { total: 48, active: 41, lowPerformers: 4 }
    const zoneScore = 81

    return (
        <DashboardShell title="Supervisor Profile" subtitle="Control center for zone operations">
            <div className="space-y-6">
                <div className="grid gap-6 md:grid-cols-3">
                    <GlassPanel>
                        <div className="flex items-start gap-4">
                            <div className="h-20 w-20 rounded-xl bg-slate-100 text-2xl font-semibold grid place-items-center dark:bg-white/6">S</div>
                            <div className="flex-1">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-lg font-semibold">Arjun Sharma</p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">Zone: Central · Team: {team.total}</p>
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        <button className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold shadow-sm dark:bg-white/10"><Users size={14} /> View Workers</button>
                                        <button className="inline-flex items-center gap-2 rounded-xl bg-rose-500 px-3 py-2 text-sm font-semibold text-white"><Flag size={14} /> Escalate Issue</button>
                                    </div>
                                </div>
                                <div className="mt-4 grid grid-cols-3 gap-3">
                                    <div className="rounded-2xl bg-white/60 p-4 text-center shadow-sm dark:bg-white/7">
                                        <p className="text-2xl font-semibold">{team.total}</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Total workers</p>
                                    </div>
                                    <div className="rounded-2xl bg-white/60 p-4 text-center shadow-sm dark:bg-white/7">
                                        <p className="text-2xl font-semibold text-emerald-700">{team.active}</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Active</p>
                                    </div>
                                    <div className="rounded-2xl bg-white/60 p-4 text-center shadow-sm dark:bg-white/7">
                                        <p className="text-2xl font-semibold text-rose-600">{team.lowPerformers}</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Low performers</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </GlassPanel>

                    <GlassPanel>
                        <div className="text-center">
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Zone Cleanliness Score</p>
                            <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{zoneScore}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">Average across sector sensors</p>
                        </div>
                        <div className="mt-4">
                            <ResponsiveContainer width="100%" height={120}>
                                <LineChart data={completionTrend}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.12)" />
                                    <XAxis dataKey="day" stroke="currentColor" />
                                    <YAxis stroke="currentColor" />
                                    <Tooltip />
                                    <Line type="monotone" dataKey="completed" stroke="#f59e0b" strokeWidth={3} dot={false} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </GlassPanel>

                    <GlassPanel>
                        <div>
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Completion Rate</p>
                            <div className="mt-3"><ProgressBar value={86} tone="emerald" /></div>
                            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Overall completion vs assigned</p>
                            <div className="mt-4">
                                <p className="text-sm font-semibold">Zone breakdown</p>
                                <div className="mt-2 h-28">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={zoneScores} layout="vertical">
                                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.12)" />
                                            <XAxis type="number" hide />
                                            <YAxis type="category" dataKey="zone" width={80} stroke="currentColor" />
                                            <Tooltip />
                                            <Bar dataKey="score" fill="#ef4444" radius={[10, 10, 10, 10]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>
                    </GlassPanel>
                </div>

                <div className="grid gap-6 md:grid-cols-3">
                    <div className="md:col-span-2 space-y-4">
                        <GlassPanel>
                            <div className="flex items-center justify-between">
                                <h3 className="text-lg font-semibold">Alerts</h3>
                                <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">Recent · <span className="font-medium">2</span></div>
                            </div>
                            <div className="mt-4 space-y-3">
                                {alerts.map(a => (
                                    <div key={a.id} className={`rounded-2xl p-4 ${a.tone === 'danger' ? 'bg-rose-50 dark:bg-rose-900/20' : 'bg-amber-50 dark:bg-amber-900/20'}`}>
                                        <div className="flex items-start justify-between">
                                            <div>
                                                <p className="font-semibold text-slate-900 dark:text-white">{a.title}</p>
                                                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{a.detail}</p>
                                            </div>
                                            <div className="flex flex-col items-end gap-2">
                                                <button className="rounded-xl bg-white px-3 py-2 text-sm font-semibold shadow-sm dark:bg-white/10"><Eye size={14} /> View</button>
                                                <button className="rounded-xl bg-rose-500 px-3 py-2 text-sm font-semibold text-white"><Flag size={14} /> Escalate</button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </GlassPanel>

                        <GlassPanel>
                            <h3 className="text-lg font-semibold">Team Activity</h3>
                            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Realtime worker checks and route progress</p>
                            <div className="mt-4 grid grid-cols-3 gap-3">
                                <div className="rounded-xl bg-white/60 p-4 text-center shadow-sm dark:bg-white/7">
                                    <p className="text-2xl font-semibold">342</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Scans today</p>
                                </div>
                                <div className="rounded-xl bg-white/60 p-4 text-center shadow-sm dark:bg-white/7">
                                    <p className="text-2xl font-semibold text-emerald-700">298</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Valid</p>
                                </div>
                                <div className="rounded-xl bg-white/60 p-4 text-center shadow-sm dark:bg-white/7">
                                    <p className="text-2xl font-semibold text-rose-600">44</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Flagged</p>
                                </div>
                            </div>
                        </GlassPanel>
                    </div>

                    <GlassPanel>
                        <h3 className="text-lg font-semibold">Quick Actions</h3>
                        <div className="mt-4 space-y-3">
                            <button className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-teal-500 px-4 py-3 text-sm font-semibold text-white"><Users size={16} /> View Workers</button>
                            <button className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-500 px-4 py-3 text-sm font-semibold text-white"><AlertTriangle size={16} /> Escalate Issue</button>
                            <button className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold shadow-sm dark:bg-white/10"><Radio size={16} /> Notify Team</button>
                        </div>
                    </GlassPanel>
                </div>
            </div>
        </DashboardShell>
    )
}
