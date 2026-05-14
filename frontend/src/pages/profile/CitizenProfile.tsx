import React from 'react'
import { MapPin, Camera, FileText, CheckCircle2 } from 'lucide-react'
import { DashboardShell, GlassPanel } from '../../ui/dashboard/components'
import ProfileCard from '../../components/Profile/ProfileCard'
import ActivityTimeline from '../../components/Profile/ActivityTimeline'

const complaints = [
    { id: 'C-1001', status: 'Pending', title: 'Overflowing bin at 5th Ave', time: '2026-05-12 09:14' },
    { id: 'C-1002', status: 'Resolved', title: 'Damaged bin lid', time: '2026-05-10 14:02' },
    { id: 'C-1003', status: 'Pending', title: 'Frequent littering near park', time: '2026-05-11 17:45' },
]

const uploads = [
    { id: 'U1', type: 'upload', title: 'Photo · BIN-1187', time: '08:15' },
    { id: 'U2', type: 'upload', title: 'Photo · BIN-1190', time: '13:02' },
]

function StatusBadge({ status }: { status: 'Pending' | 'Resolved' }) {
    return (
        <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${status === 'Resolved' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'}`}>
            {status === 'Resolved' ? <CheckCircle2 size={12} /> : <FileText size={12} />} {status}
        </span>
    )
}

export default function CitizenProfile() {
    const user = { name: 'Meera Kapoor', area: 'Sector 7' }

    return (
        <DashboardShell title="My Profile" subtitle="Your reports and complaint tracking">
            <div className="space-y-6">
                <div className="grid gap-6 md:grid-cols-3">
                    <GlassPanel>
                        <ProfileCard name={user.name} role="Citizen" id="CIT-7732" avatarUrl={undefined} status="Active" lastLogin="2026-05-12 18:23" />
                        <div className="mt-4 flex flex-col gap-3">
                            <div className="rounded-2xl bg-white/60 p-3 shadow-sm dark:bg-white/7">
                                <p className="text-sm text-slate-600 dark:text-slate-300">Area</p>
                                <p className="mt-1 font-semibold">{user.area} <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">(Auto-detected)</span></p>
                            </div>
                            <button className="rounded-2xl bg-teal-500 px-4 py-2 text-sm font-semibold text-white">Report Issue</button>
                        </div>
                    </GlassPanel>

                    <GlassPanel>
                        <h3 className="text-lg font-semibold">Reports submitted</h3>
                        <div className="mt-3 space-y-3">
                            <div className="flex items-center justify-between rounded-xl bg-white/60 p-3 shadow-sm dark:bg-white/7">
                                <div>
                                    <p className="font-semibold">{complaints.length}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Total reports</p>
                                </div>
                                <div>
                                    <p className="font-semibold">{complaints.filter(c => c.status === 'Resolved').length}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Resolved</p>
                                </div>
                                <div>
                                    <p className="font-semibold">{complaints.filter(c => c.status === 'Pending').length}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Pending</p>
                                </div>
                            </div>
                        </div>
                    </GlassPanel>

                    <GlassPanel>
                        <h3 className="text-lg font-semibold">Upload history</h3>
                        <div className="mt-3 grid gap-2">
                            {uploads.map(u => (
                                <div key={u.id} className="flex items-center justify-between rounded-xl bg-white/60 p-3 shadow-sm dark:bg-white/7">
                                    <div className="flex items-center gap-3">
                                        <div className="h-10 w-10 rounded-md bg-slate-100 dark:bg-white/6 grid place-items-center"><Camera /></div>
                                        <div>
                                            <p className="font-semibold">{u.title}</p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">{u.time}</p>
                                        </div>
                                    </div>
                                    <button className="rounded-md bg-white px-3 py-1 text-xs font-semibold shadow-sm dark:bg-white/10">View</button>
                                </div>
                            ))}
                        </div>
                    </GlassPanel>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                    <GlassPanel>
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-semibold">Complaint status</h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400">Track updates</p>
                        </div>
                        <div className="mt-4 space-y-3">
                            {complaints.map(c => (
                                <div key={c.id} className="flex items-center justify-between rounded-xl bg-white/60 p-3 shadow-sm dark:bg-white/7">
                                    <div>
                                        <p className="font-semibold">{c.title}</p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">{c.time} · {c.id}</p>
                                    </div>
                                    <div className="flex flex-col items-end gap-2">
                                        <StatusBadge status={c.status as any} />
                                        <button className="text-xs text-slate-600 dark:text-slate-300">Track Complaint</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </GlassPanel>

                    <GlassPanel>
                        <h3 className="text-lg font-semibold">Timeline</h3>
                        <div className="mt-4"><ActivityTimeline items={uploads.concat(complaints.map(c => ({ id: c.id, type: c.status === 'Resolved' ? 'complete' as const : 'scan' as const, title: c.title, time: c.time.substr(11, 5) } as any)) as any)} /></div>
                    </GlassPanel>
                </div>
            </div>
        </DashboardShell>
    )
}
