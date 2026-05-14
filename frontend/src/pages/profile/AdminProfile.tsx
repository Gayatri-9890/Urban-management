import React from 'react'
import { Download, Users, Database, ServerCog, ShieldCheck, FileReport, Settings } from 'lucide-react'
import { DashboardShell, GlassPanel, StatCard, ProgressBar } from '../../ui/dashboard/components'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'

const complianceTrend = [
    { day: 'Jan', value: 78 },
    { day: 'Feb', value: 81 },
    { day: 'Mar', value: 85 },
    { day: 'Apr', value: 82 },
    { day: 'May', value: 88 },
]

export default function AdminProfile() {
    const stats = { bins: 1284, workers: 214, collections: 8941 }
    const health = { apiUp: true, activeUsers: 312 }

    return (
        <DashboardShell title="Admin Profile" subtitle="Citywide analytics and system health">
            <div className="space-y-6">
                <div className="grid gap-6 md:grid-cols-3">
                    <GlassPanel>
                        <div className="flex items-start gap-4">
                            <div className="h-20 w-20 rounded-xl bg-slate-100 text-2xl font-semibold grid place-items-center dark:bg-white/6">A</div>
                            <div className="flex-1">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-lg font-semibold">City Admin</p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">Admin ID: ADM-001 · City: Metropolis</p>
                                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Authority: Level 3</p>
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        <button className="inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold shadow-sm dark:bg-white/10"><Settings size={14} /> Manage Users</button>
                                        <button className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-3 py-2 text-sm font-semibold text-white"><Download size={14} /> Download Reports</button>
                                    </div>
                                </div>
                                <div className="mt-4 grid grid-cols-3 gap-3">
                                    <div className="rounded-2xl bg-white/60 p-4 text-center shadow-sm dark:bg-white/7">
                                        <p className="text-2xl font-semibold">{stats.bins.toLocaleString()}</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Total bins</p>
                                    </div>
                                    <div className="rounded-2xl bg-white/60 p-4 text-center shadow-sm dark:bg-white/7">
                                        <p className="text-2xl font-semibold">{stats.workers.toLocaleString()}</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Total workers</p>
                                    </div>
                                    <div className="rounded-2xl bg-white/60 p-4 text-center shadow-sm dark:bg-white/7">
                                        <p className="text-2xl font-semibold">{stats.collections.toLocaleString()}</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Collections today</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </GlassPanel>

                    <GlassPanel>
                        <div className="text-center">
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">System Health</p>
                            <div className="mt-3 grid gap-3 md:grid-cols-2">
                                <div className="rounded-xl bg-white/60 p-4 shadow-sm dark:bg-white/7">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className={`text-sm font-medium ${health.apiUp ? 'text-emerald-700' : 'text-rose-600'}`}>{health.apiUp ? 'API: Operational' : 'API: Down'}</p>
                                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Latency stable · 120ms</p>
                                        </div>
                                        <ServerCog size={28} />
                                    </div>
                                </div>
                                <div className="rounded-xl bg-white/60 p-4 shadow-sm dark:bg-white/7">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium">Active users</p>
                                            <p className="mt-1 text-xl font-semibold">{health.activeUsers}</p>
                                        </div>
                                        <Users size={28} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </GlassPanel>

                    <GlassPanel>
                        <div>
                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Reports</p>
                            <div className="mt-3 space-y-3">
                                <div className="rounded-xl bg-white/60 p-4 shadow-sm dark:bg-white/7">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium">Compliance trends</p>
                                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Last 6 months</p>
                                        </div>
                                        <FileReport size={28} />
                                    </div>
                                    <div className="mt-3 h-28">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <AreaChart data={complianceTrend}>
                                                <defs>
                                                    <linearGradient id="comp" x1="0" x2="0" y1="0" y2="1">
                                                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.6} />
                                                        <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                                                    </linearGradient>
                                                </defs>
                                                <XAxis dataKey="day" stroke="currentColor" />
                                                <YAxis stroke="currentColor" />
                                                <Tooltip />
                                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.12)" />
                                                <Area dataKey="value" stroke="#10B981" fill="url(#comp)" strokeWidth={2} />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                <div className="rounded-xl bg-white/60 p-4 shadow-sm dark:bg-white/7">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium">Negligence reports</p>
                                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">New · 6</p>
                                        </div>
                                        <Database size={28} />
                                    </div>
                                    <div className="mt-3">
                                        <p className="text-sm text-slate-600 dark:text-slate-300">Top issues: missed pickups, improper disposal</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </GlassPanel>
                </div>

                <div className="grid gap-6 md:grid-cols-3">
                    <GlassPanel className="md:col-span-2">
                        <h3 className="text-lg font-semibold">Executive Summary</h3>
                        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Key KPIs and recent system activity across the city.</p>
                        <div className="mt-4 grid gap-3 md:grid-cols-3">
                            <div className="rounded-xl bg-white/60 p-4 shadow-sm dark:bg-white/7">
                                <p className="text-xs text-slate-500 dark:text-slate-400">Collections / hr</p>
                                <p className="mt-2 text-2xl font-semibold">372</p>
                            </div>
                            <div className="rounded-xl bg-white/60 p-4 shadow-sm dark:bg-white/7">
                                <p className="text-xs text-slate-500 dark:text-slate-400">Avg. completion</p>
                                <p className="mt-2 text-2xl font-semibold">88%</p>
                            </div>
                            <div className="rounded-xl bg-white/60 p-4 shadow-sm dark:bg-white/7">
                                <p className="text-xs text-slate-500 dark:text-slate-400">Incidents flagged</p>
                                <p className="mt-2 text-2xl font-semibold text-rose-600">24</p>
                            </div>
                        </div>
                    </GlassPanel>

                    <GlassPanel>
                        <h3 className="text-lg font-semibold">Quick Admin</h3>
                        <div className="mt-4 space-y-3">
                            <button className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-white"><Download size={16} /> Download Reports</button>
                            <button className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold shadow-sm dark:bg-white/10"><Users size={16} /> Manage Users</button>
                            <button className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-rose-500 px-4 py-3 text-sm font-semibold text-white"><ShieldCheck size={16} /> Force Compliance Check</button>
                        </div>
                    </GlassPanel>
                </div>
            </div>
        </DashboardShell>
    )
}
