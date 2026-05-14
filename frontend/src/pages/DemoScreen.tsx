import React, { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
    AlertTriangle,
    BadgeCheck,
    BellRing,
    CalendarDays,
    CheckCircle2,
    Clock3,
    FileText,
    Gauge,
    MapPinned,
    QrCode,
    Radio,
    ShieldAlert,
    ShieldCheck,
    Siren,
    Sparkles,
    TrendingDown,
    Trophy,
    UserCog,
    Zap,
} from 'lucide-react'
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts'

type BinStatus = 'cleaned' | 'pending' | 'missed'

const bins: Array<{ id: string; status: BinStatus; position: [number, number]; location: string }> = [
    { id: 'BIN-102', status: 'cleaned', position: [28.6139, 77.209], location: 'Civic Center Gate' },
    { id: 'BIN-210', status: 'missed', position: [28.6185, 77.2162], location: 'Market Road' },
    { id: 'BIN-144', status: 'pending', position: [28.6086, 77.218], location: 'Hospital Lane' },
    { id: 'BIN-301', status: 'cleaned', position: [28.606, 77.2042], location: 'School Junction' },
    { id: 'BIN-412', status: 'pending', position: [28.6215, 77.2025], location: 'Bus Depot' },
    { id: 'BIN-509', status: 'cleaned', position: [28.615, 77.195], location: 'Ward Office' },
]

const feedBase = [
    { icon: CheckCircle2, title: 'Worker Ravi scanned BIN-102', time: '2 min ago', color: 'text-emerald-300', bg: 'bg-emerald-400/10' },
    { icon: AlertTriangle, title: 'BIN-210 skipped · Auto-flagged', time: '4 min ago', color: 'text-yellow-300', bg: 'bg-yellow-400/10' },
    { icon: Siren, title: 'Fake attempt detected · GPS mismatch', time: '6 min ago', color: 'text-red-300', bg: 'bg-red-400/10' },
    { icon: BadgeCheck, title: 'Image verified successfully', time: '8 min ago', color: 'text-emerald-300', bg: 'bg-emerald-400/10' },
    { icon: Radio, title: 'Worker Anita entered Zone B', time: '11 min ago', color: 'text-cyan-300', bg: 'bg-cyan-400/10' },
]

const workers = [
    { rank: 1, name: 'Ravi', cleaned: 32, score: 96, reward: '₹64' },
    { rank: 2, name: 'Anita', cleaned: 28, score: 91, reward: '₹56' },
    { rank: 3, name: 'Farhan', cleaned: 24, score: 88, reward: '₹48' },
    { rank: 4, name: 'Meera', cleaned: 21, score: 84, reward: '₹42' },
]

const trend = [
    { hour: '08:00', cleaned: 140, alerts: 14 },
    { hour: '10:00', cleaned: 318, alerts: 12 },
    { hour: '12:00', cleaned: 572, alerts: 9 },
    { hour: '14:00', cleaned: 821, alerts: 7 },
    { hour: '16:00', cleaned: 1102, alerts: 5 },
]

const impact = [
    { name: 'Resolved', value: 86, color: '#22c55e' },
    { name: 'Pending', value: 14, color: '#eab308' },
]

const markerMeta: Record<BinStatus, { className: string; label: string }> = {
    cleaned: { className: 'uwi-marker uwi-marker-cleaned', label: 'Cleaned' },
    pending: { className: 'uwi-marker uwi-marker-pending', label: 'Pending' },
    missed: { className: 'uwi-marker uwi-marker-missed', label: 'Missed' },
}

function useClock() {
    const [now, setNow] = useState(new Date())
    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), 1000)
        return () => window.clearInterval(timer)
    }, [])
    return now
}

function useAnimatedNumber(target: number) {
    const [value, setValue] = useState(0)
    useEffect(() => {
        let frame = 0
        const total = 42
        const tick = () => {
            frame += 1
            const eased = 1 - Math.pow(1 - frame / total, 3)
            setValue(Math.round(target * Math.min(eased, 1)))
            if (frame < total) window.requestAnimationFrame(tick)
        }
        tick()
    }, [target])
    return value
}

function Counter({ value, suffix = '' }: { value: number; suffix?: string }) {
    const animated = useAnimatedNumber(value)
    return <>{animated.toLocaleString('en-IN')}{suffix}</>
}

function DemoCard({ label, value, suffix, icon: Icon, accent }: { label: string; value: number; suffix?: string; icon: React.ElementType; accent: string }) {
    return (
        <motion.div whileHover={{ y: -6, scale: 1.01 }} className={`group relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.07] p-5 shadow-2xl shadow-black/30 backdrop-blur-2xl ${accent}`}>
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
            <div className="flex items-center justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-white shadow-lg ring-1 ring-white/10 transition group-hover:shadow-emerald-400/20">
                    <Icon size={22} />
                </span>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-200">Live</span>
            </div>
            <p className="mt-5 text-sm text-slate-400">{label}</p>
            <p className="mt-1 text-4xl font-black tracking-tight text-white"><Counter value={value} suffix={suffix} /></p>
        </motion.div>
    )
}

function ComplianceRing() {
    const score = useAnimatedNumber(91)
    const circumference = 2 * Math.PI * 46
    const offset = circumference - (score / 100) * circumference
    return (
        <div className="relative grid place-items-center">
            <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-90">
                <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(255,255,255,.10)" strokeWidth="12" />
                <motion.circle
                    cx="60"
                    cy="60"
                    r="46"
                    fill="none"
                    stroke="url(#ringGradient)"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    animate={{ strokeDashoffset: offset }}
                    initial={{ strokeDashoffset: circumference }}
                    transition={{ duration: 1.2, ease: 'easeOut' }}
                />
                <defs>
                    <linearGradient id="ringGradient" x1="0" x2="1">
                        <stop offset="0%" stopColor="#22c55e" />
                        <stop offset="100%" stopColor="#a3e635" />
                    </linearGradient>
                </defs>
            </svg>
            <div className="absolute text-center">
                <p className="text-3xl font-black text-white">{score}%</p>
                <p className="text-xs text-slate-400">Compliance</p>
            </div>
        </div>
    )
}

function DemoQr() {
    return (
        <div className="grid h-44 w-44 grid-cols-9 gap-1 rounded-3xl bg-white p-4 shadow-2xl shadow-emerald-400/20">
            {Array.from({ length: 81 }).map((_, index) => {
                const active = index % 2 === 0 || index % 7 === 0 || [0, 1, 2, 9, 18, 6, 7, 8, 17, 26, 54, 63, 72, 73, 74, 60, 69, 78, 80].includes(index)
                return <span key={index} className={`rounded-sm ${active ? 'bg-slate-950' : 'bg-slate-200'}`} />
            })}
        </div>
    )
}

export default function DemoScreen() {
    const now = useClock()
    const [feed, setFeed] = useState(feedBase)
    const [workerStep, setWorkerStep] = useState(0)

    useEffect(() => {
        const timer = window.setInterval(() => {
            setWorkerStep(current => (current + 1) % 4)
            setFeed(current => [current[current.length - 1], ...current.slice(0, current.length - 1)])
        }, 3200)
        return () => window.clearInterval(timer)
    }, [])

    const workerPath: Array<[number, number]> = [
        [28.6122, 77.206],
        [28.6142, 77.2105],
        [28.6168, 77.2138],
        [28.6184, 77.216],
    ]

    const icons = useMemo(() => {
        const binIcons = Object.fromEntries(
            Object.entries(markerMeta).map(([status, meta]) => [
                status,
                L.divIcon({
                    className: meta.className,
                    html: '<span></span>',
                    iconSize: [28, 28],
                    iconAnchor: [14, 14],
                }),
            ]),
        ) as Record<BinStatus, L.DivIcon>

        return {
            bins: binIcons,
            worker: L.divIcon({
                className: 'uwi-worker-marker',
                html: '<span></span>',
                iconSize: [34, 34],
                iconAnchor: [17, 17],
            }),
        }
    }, [])

    return (
        <main className="min-h-screen overflow-hidden bg-[#0f172a] font-sans text-white">
            <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(34,197,94,.20),transparent_28%),radial-gradient(circle_at_82%_18%,rgba(14,165,233,.18),transparent_24%),radial-gradient(circle_at_50%_100%,rgba(239,68,68,.10),transparent_28%)]" />
            <div className="pointer-events-none fixed inset-0 opacity-25 [background-image:linear-gradient(to_right,rgba(255,255,255,.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,.08)_1px,transparent_1px)] [background-size:46px_46px]" />

            <div className="relative mx-auto flex min-h-screen max-w-[1800px] flex-col gap-4 p-4 lg:p-6">
                <header className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-[#111827]/80 p-4 shadow-2xl shadow-black/40 backdrop-blur-2xl lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-center gap-4">
                        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-400 text-slate-950 shadow-lg shadow-emerald-400/20">
                            <Sparkles size={28} />
                        </div>
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-emerald-300">Final Demo Screen</p>
                            <h1 className="text-2xl font-black tracking-tight sm:text-3xl">Urban Waste Intelligence</h1>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
                            <Clock3 size={17} className="text-cyan-300" />
                            {now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </div>
                        <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
                            <CalendarDays size={17} className="text-yellow-300" />
                            {now.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </div>
                        <div className="flex items-center gap-2 rounded-full border border-emerald-300/30 bg-emerald-400/10 px-4 py-3 text-sm font-bold text-emerald-200 shadow-lg shadow-emerald-400/10">
                            <span className="relative flex h-2.5 w-2.5"><span className="absolute h-full w-full animate-ping rounded-full bg-emerald-300" /><span className="relative h-2.5 w-2.5 rounded-full bg-emerald-300" /></span>
                            System Active
                        </div>
                        <div className="flex items-center gap-2 rounded-full border border-cyan-300/25 bg-cyan-400/10 px-4 py-3 text-sm font-bold text-cyan-100">
                            <UserCog size={17} /> Admin View
                        </div>
                    </div>
                </header>

                <section className="grid gap-4 xl:grid-cols-[1fr_170px]">
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                        <DemoCard label="Total Bins" value={1240} icon={MapPinned} accent="hover:shadow-emerald-400/20" />
                        <DemoCard label="Cleaned Today" value={1102} icon={CheckCircle2} accent="hover:shadow-emerald-400/20" />
                        <DemoCard label="Pending" value={138} icon={AlertTriangle} accent="hover:shadow-yellow-400/20" />
                        <DemoCard label="Compliance Score" value={91} suffix="%" icon={Gauge} accent="hover:shadow-cyan-400/20" />
                    </div>
                    <motion.div whileHover={{ y: -6 }} className="rounded-3xl border border-white/10 bg-white/[0.07] p-4 shadow-2xl shadow-black/30 backdrop-blur-2xl">
                        <ComplianceRing />
                    </motion.div>
                </section>

                <section className="grid flex-1 gap-4 xl:grid-cols-[1.25fr_.75fr]">
                    <div className="grid gap-4">
                        <div className="grid gap-4 2xl:grid-cols-[1.25fr_.75fr]">
                            <motion.section whileHover={{ y: -3 }} className="overflow-hidden rounded-3xl border border-white/10 bg-[#111827]/80 shadow-2xl shadow-black/40 backdrop-blur-2xl">
                                <div className="flex items-center justify-between border-b border-white/10 p-4">
                                    <div>
                                        <h2 className="text-lg font-black">Live Accountability Map</h2>
                                        <p className="text-sm text-slate-400">Bins, missed pickups, and worker movement</p>
                                    </div>
                                    <span className="rounded-full bg-cyan-400/10 px-3 py-1 text-xs font-bold text-cyan-200">GPS Live</span>
                                </div>
                                <div className="relative h-[420px]">
                                    <MapContainer center={[28.6139, 77.209]} zoom={14} zoomControl={false} style={{ height: '100%', width: '100%', background: '#0f172a' }}>
                                        <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" attribution="&copy; OpenStreetMap &copy; CARTO" />
                                        {bins.map(bin => (
                                            <Marker key={bin.id} position={bin.position} icon={icons.bins[bin.status]}>
                                                <Popup>
                                                    <strong>{bin.id}</strong>
                                                    <div>{bin.location}</div>
                                                    <div>Status: {markerMeta[bin.status].label}</div>
                                                </Popup>
                                            </Marker>
                                        ))}
                                        <Marker position={workerPath[workerStep]} icon={icons.worker}>
                                            <Popup>Worker Ravi · moving to BIN-210</Popup>
                                        </Marker>
                                    </MapContainer>
                                    <div className="absolute bottom-4 left-4 z-[500] flex flex-wrap gap-2 rounded-2xl border border-white/10 bg-slate-950/75 p-3 text-xs backdrop-blur-xl">
                                        <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Cleaned</span>
                                        <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-yellow-300" /> Pending</span>
                                        <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-red-400" /> Missed</span>
                                    </div>
                                </div>
                            </motion.section>

                            <motion.section whileHover={{ y: -3 }} className="rounded-3xl border border-white/10 bg-white/[0.07] p-4 shadow-2xl shadow-black/30 backdrop-blur-2xl">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-lg font-black">Live Activity Feed</h2>
                                    <BellRing className="text-yellow-300" />
                                </div>
                                <div className="mt-4 max-h-[396px] space-y-3 overflow-auto pr-1">
                                    {feed.map((item, index) => (
                                        <motion.div key={`${item.title}-${index}`} layout initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} className={`rounded-2xl border border-white/10 ${item.bg} p-3`}>
                                            <div className="flex gap-3">
                                                <span className={`grid h-10 w-10 place-items-center rounded-2xl bg-white/10 ${item.color}`}><item.icon size={20} /></span>
                                                <div>
                                                    <p className="text-sm font-bold text-white">{item.title}</p>
                                                    <p className="mt-1 text-xs text-slate-400">{item.time}</p>
                                                </div>
                                            </div>
                                        </motion.div>
                                    ))}
                                </div>
                            </motion.section>
                        </div>

                        <div className="grid gap-4 2xl:grid-cols-3">
                            <section className="rounded-3xl border border-white/10 bg-white/[0.07] p-4 shadow-2xl shadow-black/30 backdrop-blur-2xl 2xl:col-span-2">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-lg font-black">Worker Performance</h2>
                                    <Trophy className="text-yellow-300" />
                                </div>
                                <div className="mt-4 space-y-3">
                                    {workers.map(worker => (
                                        <div key={worker.name} className={`grid gap-3 rounded-2xl border border-white/10 p-3 md:grid-cols-[80px_1fr_1fr_80px] md:items-center ${worker.rank === 1 ? 'bg-emerald-400/12 shadow-lg shadow-emerald-400/10' : 'bg-white/5'}`}>
                                            <div className="flex items-center gap-3">
                                                <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-sm font-black">#{worker.rank}</span>
                                                <span className="font-bold">{worker.name}</span>
                                            </div>
                                            <div>
                                                <div className="mb-1 flex justify-between text-xs text-slate-400"><span>Bins Cleaned</span><span>{worker.cleaned}</span></div>
                                                <div className="h-2 overflow-hidden rounded-full bg-white/10"><motion.div initial={{ width: 0 }} animate={{ width: `${worker.cleaned * 3}%` }} className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-300" /></div>
                                            </div>
                                            <div>
                                                <div className="mb-1 flex justify-between text-xs text-slate-400"><span>Score</span><span>{worker.score}%</span></div>
                                                <div className="h-2 overflow-hidden rounded-full bg-white/10"><motion.div initial={{ width: 0 }} animate={{ width: `${worker.score}%` }} className="h-full rounded-full bg-gradient-to-r from-yellow-300 to-emerald-400" /></div>
                                            </div>
                                            <span className="font-black text-emerald-300">{worker.reward}</span>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <section className="rounded-3xl border border-red-400/20 bg-red-500/[0.08] p-4 shadow-2xl shadow-red-950/30 backdrop-blur-2xl">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-lg font-black">Alerts & Escalation</h2>
                                    <ShieldAlert className="text-red-300" />
                                </div>
                                <div className="mt-4 grid gap-3">
                                    {[
                                        ['Skipped Bins', 12],
                                        ['Repeat Offenders', 3],
                                        ['Fake Scans', 2],
                                    ].map(([label, value]) => (
                                        <div key={label} className="flex items-center justify-between rounded-2xl bg-red-400/10 p-3">
                                            <span className="flex items-center gap-2 text-sm font-bold"><Siren size={17} className="text-red-300" /> {label}</span>
                                            <span className="text-2xl font-black text-red-200">{value}</span>
                                        </div>
                                    ))}
                                </div>
                                <div className="mt-4 grid gap-3 sm:grid-cols-2 2xl:grid-cols-1">
                                    <button className="rounded-2xl bg-red-500 px-4 py-3 text-sm font-black text-white shadow-lg shadow-red-500/20 transition hover:-translate-y-0.5 hover:bg-red-400">Escalate to Supervisor</button>
                                    <button className="rounded-2xl border border-white/10 bg-white/10 px-4 py-3 text-sm font-black text-white transition hover:-translate-y-0.5 hover:bg-white/15">Generate Report</button>
                                </div>
                            </section>
                        </div>
                    </div>

                    <div className="grid gap-4">
                        <section className="rounded-3xl border border-white/10 bg-white/[0.07] p-4 shadow-2xl shadow-black/30 backdrop-blur-2xl">
                            <h2 className="text-lg font-black">AI Verification</h2>
                            <div className="mt-4 grid gap-3">
                                {[
                                    ['Image Verification', 'Verified', CheckCircle2, 'text-emerald-300'],
                                    ['GPS Match', 'Matched', CheckCircle2, 'text-emerald-300'],
                                    ['Route Validity', 'Review', AlertTriangle, 'text-yellow-300'],
                                    ['Fraud Detection Score', '8%', ShieldCheck, 'text-cyan-300'],
                                ].map(([label, value, Icon, color]) => (
                                    <motion.div key={String(label)} whileHover={{ x: 4 }} className="flex items-center justify-between rounded-2xl bg-white/5 p-3">
                                        <span className="flex items-center gap-3 text-sm font-bold"><Icon className={String(color)} size={20} /> {label}</span>
                                        <span className="font-black">{String(value)}</span>
                                    </motion.div>
                                ))}
                            </div>
                        </section>

                        <section className="rounded-3xl border border-white/10 bg-white/[0.07] p-4 shadow-2xl shadow-black/30 backdrop-blur-2xl">
                            <div className="flex items-center justify-between">
                                <h2 className="text-lg font-black">Demo QR Scan</h2>
                                <QrCode className="text-cyan-300" />
                            </div>
                            <div className="mt-4 grid place-items-center">
                                <DemoQr />
                                <p className="mt-3 text-center text-sm font-bold text-cyan-100">Scan to verify worker check-in</p>
                            </div>
                            <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                                {['Worker ID: WRK-044', 'Bin ID: BIN-102', 'GPS: 28.6139, 77.2090', 'Timestamp: Live', 'Image Upload: Required'].map(item => (
                                    <div key={item} className="rounded-xl bg-white/5 px-3 py-2 text-slate-300">{item}</div>
                                ))}
                            </div>
                        </section>

                        <section className="rounded-3xl border border-white/10 bg-white/[0.07] p-4 shadow-2xl shadow-black/30 backdrop-blur-2xl">
                            <div className="flex items-center justify-between">
                                <h2 className="text-lg font-black">Citizen Impact</h2>
                                <TrendingDown className="text-emerald-300" />
                            </div>
                            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                                <div className="rounded-2xl bg-white/5 p-3"><p className="text-2xl font-black text-emerald-300">86</p><p className="text-[11px] text-slate-400">Complaints resolved</p></div>
                                <div className="rounded-2xl bg-white/5 p-3"><p className="text-2xl font-black text-yellow-300">42%</p><p className="text-[11px] text-slate-400">Overflow reduced</p></div>
                                <div className="rounded-2xl bg-white/5 p-3"><p className="text-2xl font-black text-cyan-300">31%</p><p className="text-[11px] text-slate-400">Cleanliness gain</p></div>
                            </div>
                            <div className="mt-4 h-44">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={impact} innerRadius={44} outerRadius={70} dataKey="value" paddingAngle={4}>
                                            {impact.map(entry => <Cell key={entry.name} fill={entry.color} />)}
                                        </Pie>
                                        <Tooltip />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </section>

                        <section className="rounded-3xl border border-white/10 bg-white/[0.07] p-4 shadow-2xl shadow-black/30 backdrop-blur-2xl">
                            <div className="flex items-center justify-between">
                                <h2 className="text-lg font-black">Governance Analytics</h2>
                                <Zap className="text-yellow-300" />
                            </div>
                            <div className="mt-4 h-44">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={trend}>
                                        <defs>
                                            <linearGradient id="cleanedGradient" x1="0" x2="0" y1="0" y2="1">
                                                <stop offset="0%" stopColor="#22c55e" stopOpacity={0.65} />
                                                <stop offset="100%" stopColor="#22c55e" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.08)" />
                                        <XAxis dataKey="hour" stroke="#94a3b8" tick={{ fontSize: 10 }} />
                                        <YAxis hide />
                                        <Tooltip contentStyle={{ background: '#111827', border: '1px solid rgba(255,255,255,.12)', borderRadius: 16 }} />
                                        <Area dataKey="cleaned" stroke="#22c55e" fill="url(#cleanedGradient)" strokeWidth={3} />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </section>
                    </div>
                </section>

                <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }} className="fixed bottom-5 left-1/2 z-[600] w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 rounded-full border border-emerald-300/30 bg-emerald-400/15 px-5 py-3 text-center text-sm font-black text-emerald-100 shadow-2xl shadow-emerald-500/20 backdrop-blur-2xl sm:text-base">
                    AI-driven accountability ensuring transparent urban sanitation
                </motion.div>
            </div>
        </main>
    )
}
