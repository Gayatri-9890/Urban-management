import React, { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
    Activity,
    BarChart3,
    Bell,
    ChevronDown,
    ClipboardList,
    LogOut,
    MapPin,
    Menu,
    Moon,
    Search,
    Settings,
    Sparkles,
    Sun,
    UploadCloud,
    Users,
    X,
    type LucideIcon,
} from 'lucide-react'
import { toast } from 'react-toastify'
import { api, clearTokens, getStoredUser, setStoredUser } from '../../lib/auth'

type Status = 'completed' | 'pending' | 'assigned' | 'in_progress' | 'escalated' | 'accepted' | 'skipped' | 'active' | 'offline' | 'warning' | 'resolved'

const sidebarItems = [
    { label: 'Worker', href: '/dashboard/worker', icon: ClipboardList },
    { label: 'Supervisor', href: '/dashboard/supervisor', icon: Activity },
    { label: 'Admin', href: '/dashboard/admin', icon: BarChart3 },
    { label: 'Citizen', href: '/dashboard/citizen', icon: MapPin },
    { label: 'Profile', href: '/profile', icon: Users },
]

const statusStyles: Record<Status, string> = {
    completed: 'bg-emerald-100 text-emerald-800 ring-emerald-200 dark:bg-emerald-900 dark:text-emerald-100 dark:ring-emerald-700',
    pending: 'bg-yellow-100 text-yellow-800 ring-yellow-200 dark:bg-yellow-900 dark:text-yellow-100 dark:ring-yellow-700',
    assigned: 'bg-blue-100 text-blue-800 ring-blue-200 dark:bg-blue-900 dark:text-blue-100 dark:ring-blue-700',
    accepted: 'bg-blue-100 text-blue-800 ring-blue-200 dark:bg-blue-900 dark:text-blue-100 dark:ring-blue-700',
    in_progress: 'bg-orange-100 text-orange-800 ring-orange-200 dark:bg-orange-900 dark:text-orange-100 dark:ring-orange-700',
    escalated: 'bg-red-100 text-red-800 ring-red-200 dark:bg-red-900 dark:text-red-100 dark:ring-red-700',
    skipped: 'bg-red-100 text-red-800 ring-red-200 dark:bg-red-900 dark:text-red-100 dark:ring-red-700',
    active: 'bg-blue-100 text-blue-800 ring-blue-200 dark:bg-blue-900 dark:text-blue-100 dark:ring-blue-700',
    offline: 'bg-gray-100 text-gray-800 ring-gray-200 dark:bg-gray-700 dark:text-gray-100 dark:ring-gray-600',
    warning: 'bg-orange-100 text-orange-800 ring-orange-200 dark:bg-orange-900 dark:text-orange-100 dark:ring-orange-700',
    resolved: 'bg-teal-100 text-teal-800 ring-teal-200 dark:bg-teal-900 dark:text-teal-100 dark:ring-teal-700',
}

const mapColors: Record<Status, string> = {
    completed: 'bg-emerald-400 shadow-emerald-500/40',
    pending: 'bg-amber-300 shadow-amber-500/40',
    assigned: 'bg-sky-400 shadow-sky-500/40',
    accepted: 'bg-sky-400 shadow-sky-500/40',
    in_progress: 'bg-orange-300 shadow-orange-500/40',
    escalated: 'bg-rose-500 shadow-rose-500/40',
    skipped: 'bg-rose-400 shadow-rose-500/40',
    active: 'bg-cyan-300 shadow-cyan-500/40',
    offline: 'bg-gray-400 shadow-gray-500/30',
    warning: 'bg-orange-300 shadow-orange-500/40',
    resolved: 'bg-teal-400 shadow-teal-500/40',
}

export function DashboardShell({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle: string }) {
    const [open, setOpen] = useState(false)
    const [dark, setDark] = useState(() => localStorage.getItem('uwi_theme') !== 'light')
    const [user, setUser] = useState<any>(() => getStoredUser())
    const navigate = useNavigate()
    const location = useLocation()

    useEffect(() => {
        document.documentElement.classList.toggle('dark', dark)
        localStorage.setItem('uwi_theme', dark ? 'dark' : 'light')
    }, [dark])

    useEffect(() => {
        api.get('/auth/me').then(res => {
            setUser(res.data)
            setStoredUser(res.data)
        }).catch(() => undefined)
    }, [])

    function logout() {
        clearTokens()
        toast.info('Signed out')
        navigate('/login')
    }

    return (
        <div className="min-h-screen bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-white">
            <div className="flex min-h-screen">
                <aside className={`fixed inset-y-0 left-0 z-40 w-72 border-r border-gray-200 bg-white p-4 shadow-lg transition-transform duration-300 dark:border-gray-700 dark:bg-gray-900 lg:sticky lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
                    <div className="flex items-center justify-between">
                        <Link to="/" className="flex items-center gap-3" aria-label="Urban Waste Intelligence home">
                            <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-600 text-white shadow-md">
                                <Sparkles size={20} />
                            </span>
                            <span>
                                <span className="block text-sm font-semibold">UWI Command</span>
                                <span className="block text-xs text-gray-500 dark:text-gray-300">Municipal accountability</span>
                            </span>
                        </Link>
                        <button onClick={() => setOpen(false)} className="rounded-xl p-2 text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800 lg:hidden" aria-label="Close navigation">
                            <X size={20} />
                        </button>
                    </div>

                    <nav className="mt-8 space-y-2" aria-label="Dashboard navigation">
                        {sidebarItems.map(item => (
                            <NavLink
                                key={item.href}
                                to={item.href}
                                className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${isActive ? 'bg-blue-600 text-white shadow-md' : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white'}`}
                            >
                                <item.icon size={18} />
                                {item.label}
                            </NavLink>
                        ))}
                    </nav>

                    <div className="mt-8 rounded-xl border border-gray-200 bg-gray-50 p-4 shadow-md dark:border-gray-700 dark:bg-gray-800">
                        <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-300">Live Sync</p>
                        <div className="mt-3 flex items-center gap-2">
                            <span className="relative flex h-3 w-3">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                                <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
                            </span>
                            <span className="text-sm font-semibold">All services online</span>
                        </div>
                    </div>
                </aside>

                {open && <button className="fixed inset-0 z-30 bg-gray-950/40 lg:hidden" onClick={() => setOpen(false)} aria-label="Close navigation overlay" />}

                <div className="flex min-w-0 flex-1 flex-col">
                    <header className="sticky top-0 z-20 border-b border-gray-200 bg-white px-4 py-3 shadow-sm dark:border-gray-700 dark:bg-gray-900 sm:px-6">
                        <div className="flex items-center gap-3">
                            <button onClick={() => setOpen(true)} className="rounded-xl bg-gray-100 p-2 text-gray-900 shadow-sm dark:bg-gray-800 dark:text-white lg:hidden" aria-label="Open navigation">
                                <Menu size={21} />
                            </button>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs text-gray-500 dark:text-gray-300">{location.pathname.replaceAll('/', ' / ')}</p>
                                <h1 className="truncate text-xl font-semibold sm:text-2xl">{title}</h1>
                                <p className="hidden text-sm text-gray-500 dark:text-gray-300 sm:block">{subtitle}</p>
                            </div>
                            <div className="hidden items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 shadow-sm dark:border-gray-700 dark:bg-gray-800 md:flex">
                                <Search size={17} className="text-gray-500 dark:text-gray-300" />
                                <input className="w-36 bg-transparent text-sm text-gray-900 outline-none placeholder:text-gray-500 dark:text-white dark:placeholder:text-gray-300" placeholder="Search" aria-label="Search dashboard" />
                            </div>
                            <button className="relative rounded-xl bg-gray-100 p-2 text-gray-900 shadow-sm transition hover:bg-gray-200 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700" aria-label="Notifications">
                                <Bell size={20} />
                                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500" />
                            </button>
                            <button onClick={() => setDark(d => !d)} className="rounded-xl bg-gray-100 p-2 text-gray-900 shadow-sm transition hover:bg-gray-200 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700" aria-label="Toggle color theme">
                                {dark ? <Sun size={20} /> : <Moon size={20} />}
                            </button>
                            <div className="group relative">
                                <button className="flex items-center gap-2 rounded-xl bg-gray-100 px-2 py-2 text-gray-900 shadow-sm dark:bg-gray-800 dark:text-white" aria-label="Open profile menu">
                                    <span className="grid h-8 w-8 place-items-center rounded-xl bg-blue-600 text-sm font-bold text-white">{(user?.name || 'UW').slice(0, 2).toUpperCase()}</span>
                                    <span className="hidden text-left text-xs leading-tight sm:block">
                                        <span className="block font-semibold capitalize">{user?.role || 'User'} | {user?.zoneName || 'Zone pending'} Zone</span>
                                        <span className="block text-gray-500 dark:text-gray-300">{user?.name || user?.email || ''}</span>
                                    </span>
                                    <ChevronDown size={16} className="hidden sm:block" />
                                </button>
                                <div className="invisible absolute right-0 mt-2 w-48 translate-y-2 rounded-xl border border-gray-200 bg-white p-2 opacity-0 shadow-lg transition group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 dark:border-gray-700 dark:bg-gray-900">
                                    <Link to="/profile" className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-gray-800 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-800"><Settings size={16} /> Profile</Link>
                                    <button onClick={logout} className="flex w-full items-center gap-2 rounded-xl bg-red-500 px-3 py-2 text-left text-sm text-white hover:bg-red-600"><LogOut size={16} /> Logout</button>
                                </div>
                            </div>
                        </div>
                    </header>

                    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
                        <motion.div key={location.pathname} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.35 }}>
                            {children}
                        </motion.div>
                    </main>
                </div>
            </div>
        </div>
    )
}

type CardProps = {
    title?: string
    value?: React.ReactNode
    icon?: React.ReactNode
    children?: React.ReactNode
    className?: string
}

export function Card({ title, value, icon, children, className = '' }: CardProps) {
    return (
        <section className={`flex h-full min-w-0 flex-col justify-between rounded-xl border border-gray-200 bg-white p-5 text-gray-900 shadow-md transition-transform duration-200 hover:-translate-y-1 hover:shadow-lg dark:border-gray-700 dark:bg-gray-900 dark:text-white ${className}`}>
            {(title || icon) && (
                <div className="mb-3 flex items-center justify-between gap-3">
                    {title && <h3 className="text-sm font-medium text-gray-500 dark:text-gray-300">{title}</h3>}
                    {icon && <div className="shrink-0 text-gray-400 dark:text-gray-300">{icon}</div>}
                </div>
            )}

            {value && (
                <div className="mb-2 text-2xl font-semibold text-gray-900 dark:text-white">
                    {value}
                </div>
            )}

            {children && (
                <div className="min-w-0 text-sm text-gray-600 dark:text-gray-300">
                    {children}
                </div>
            )}
        </section>
    )
}

export const GlassPanel = Card

export function StatCard({ label, value, delta, icon: Icon }: { label: string; value: string; delta: string; icon: LucideIcon }) {
    return (
        <motion.div whileHover={{ y: -4 }} className="h-full rounded-xl border border-gray-200 bg-white p-5 text-gray-900 shadow-md dark:border-gray-700 dark:bg-gray-900 dark:text-white">
            <div className="flex items-center justify-between gap-4">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-600 text-white"><Icon size={20} /></span>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100">{delta}</span>
            </div>
            <p className="mt-4 text-sm text-gray-500 dark:text-gray-300">{label}</p>
            <p className="mt-1 text-3xl font-semibold">{value}</p>
        </motion.div>
    )
}

export function StatusPill({ status }: { status: Status }) {
    return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ${statusStyles[status]}`}>{status}</span>
}

export function ProgressBar({ value, tone = 'emerald' }: { value: number; tone?: 'emerald' | 'sky' | 'rose' | 'amber' }) {
    const colors = { emerald: 'from-emerald-400 to-teal-500', sky: 'from-sky-400 to-indigo-500', rose: 'from-rose-400 to-orange-400', amber: 'from-amber-300 to-lime-400' }
    return (
        <div className="h-2.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
            <motion.div initial={{ width: 0 }} animate={{ width: `${value}%` }} className={`h-full rounded-full bg-gradient-to-r ${colors[tone]}`} />
        </div>
    )
}

export function MiniMap({ points, workers = false }: { points: Array<{ id?: string; name?: string; status: Status; x: number; y: number; nearest?: boolean }>; workers?: boolean }) {
    return (
        <div className="relative min-h-80 overflow-hidden rounded-xl border border-gray-200 bg-gray-100 shadow-inner dark:border-gray-700 dark:bg-gray-800">
            <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(to_right,rgba(100,116,139,.28)_1px,transparent_1px),linear-gradient(to_bottom,rgba(100,116,139,.28)_1px,transparent_1px)] [background-size:44px_44px]" />
            <div className="absolute left-[8%] top-[18%] h-[68%] w-[84%] rounded-[42px] border-2 border-dashed border-gray-400 dark:border-gray-500" />
            <div className="absolute left-[18%] top-[32%] h-2 w-[64%] rounded-full bg-gray-300 dark:bg-gray-600" />
            <div className="absolute left-[38%] top-[12%] h-[72%] w-2 rounded-full bg-gray-300 dark:bg-gray-600" />
            {points.map((point, index) => (
                <motion.div
                    key={point.id || point.name || index}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: index * 0.08 }}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                    style={{ left: `${point.x}%`, top: `${point.y}%` }}
                >
                    <span className={`grid h-8 w-8 place-items-center rounded-full shadow-lg ${mapColors[point.status]} ${point.nearest ? 'ring-4 ring-white ring-offset-4 ring-offset-transparent' : ''}`}>
                        <span className="h-2.5 w-2.5 rounded-full bg-white" />
                    </span>
                    <span className="mt-2 block whitespace-nowrap rounded-xl bg-white px-2 py-1 text-xs font-semibold text-gray-900 shadow-sm dark:bg-gray-900 dark:text-white">{workers ? point.name : point.id}</span>
                </motion.div>
            ))}
        </div>
    )
}

export function UploadDropzone({ label = 'Drop proof image here' }: { label?: string }) {
    const [preview, setPreview] = useState<string | null>(null)

    function handleFile(file?: File) {
        if (!file) return
        setPreview(URL.createObjectURL(file))
        toast.success('Image ready for review')
    }

    return (
        <label className="block cursor-pointer rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 p-4 text-center text-gray-900 transition hover:border-blue-500 hover:bg-blue-50 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700">
            <input className="sr-only" type="file" accept="image/*" onChange={event => handleFile(event.target.files?.[0])} aria-label="Upload proof image" />
            {preview ? (
                <img src={preview} alt="Proof preview" className="mx-auto h-40 w-full rounded-2xl object-cover" />
            ) : (
                <div className="grid place-items-center py-8">
                    <UploadCloud className="text-teal-500" size={34} />
                    <p className="mt-3 text-sm font-semibold">{label}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-300">PNG, JPG, HEIC</p>
                </div>
            )}
        </label>
    )
}

export function LoadingSkeleton() {
    return <div className="animate-pulse rounded-xl border border-gray-200 bg-white p-6 shadow-md dark:border-gray-700 dark:bg-gray-900"><div className="h-4 w-32 rounded bg-gray-200 dark:bg-gray-700" /><div className="mt-4 h-24 rounded-xl bg-gray-200 dark:bg-gray-700" /></div>
}

export function EmptyState({ title, action }: { title: string; action?: string }) {
    return <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-gray-700 shadow-md dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300"><p className="font-medium text-gray-900 dark:text-white">{title}</p>{action && <p className="mt-1 text-sm">{action}</p>}</div>
}

export function NetworkError() {
    return <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800 shadow-md dark:border-red-700 dark:bg-red-900 dark:text-red-100">Network connection lost. Showing cached operations.</div>
}

export function useLiveTicker(items: string[]) {
    const [index, setIndex] = useState(0)
    useEffect(() => {
        const timer = window.setInterval(() => setIndex(current => (current + 1) % items.length), 2600)
        return () => window.clearInterval(timer)
    }, [items.length])
    return useMemo(() => items[index], [index, items])
}
