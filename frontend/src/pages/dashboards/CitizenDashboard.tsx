import React, { FormEvent, useEffect, useMemo, useState } from 'react'
import { Camera, CheckCircle2, LocateFixed, MapPin, MessageSquare, Send, Star } from 'lucide-react'
import { toast } from 'react-toastify'
import { DashboardShell, EmptyState, GlassPanel, StatusPill } from '../../ui/dashboard/components'
import ProfileLayout from '../../components/Profile/ProfileLayout'
import BinMap from '../../components/BinMap'
import { api } from '../../lib/auth'
import { Complaint, statusLabel, useComplaints, useMe } from '../../hooks/useMunicipalData'

const timelineSteps = ['Filed', 'Accepted', 'In progress', 'Completed']

function stepFor(status: Complaint['status']) {
    if (status === 'pending') return 1
    if (status === 'assigned') return 2
    if (status === 'in_progress') return 3
    return 4
}

export default function CitizenDashboard() {
    const [rating, setRating] = useState(4)
    const [bins, setBins] = useState<any[]>([])
    const [title, setTitle] = useState('Overflowing bin')
    const [description, setDescription] = useState('')
    const [image, setImage] = useState<File | null>(null)
    const [location, setLocation] = useState<{ lat?: number; lng?: number }>({})
    const [submitting, setSubmitting] = useState(false)
    const { me } = useMe()
    const { complaints, active, history, loading, error, refresh } = useComplaints('user', me?.id)

    useEffect(() => {
        api.get('/bins')
            .then(res => setBins(res.data || []))
            .catch(() => setBins([]))
    }, [])

    const latestHistory = useMemo(() => history.slice(0, 6), [history])

    function detectLocation() {
        if (!navigator.geolocation) {
            toast.error('Geolocation is not supported in this browser')
            return
        }

        navigator.geolocation.getCurrentPosition(
            pos => {
                setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude })
                toast.success('Location captured')
            },
            err => toast.error(err.message || 'Unable to capture location'),
            { enableHighAccuracy: true, timeout: 8000 },
        )
    }

    async function submitReport(event: FormEvent) {
        event.preventDefault()
        if (!description.trim()) {
            toast.error('Please describe the issue')
            return
        }
        if (!location.lat || !location.lng) {
            toast.error('Please auto-detect the location first')
            return
        }

        const form = new FormData()
        form.append('title', title)
        form.append('description', description)
        form.append('latitude', String(location.lat))
        form.append('longitude', String(location.lng))
        if (image) form.append('image', image)

        setSubmitting(true)
        try {
            await api.post('/complaints', form)
            toast.success('Issue submitted')
            setDescription('')
            setImage(null)
            await refresh()
        } catch (err: any) {
            toast.error(err?.response?.data?.detail || err?.message || 'Unable to submit issue')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <DashboardShell title="Citizen Dashboard" subtitle="Report issues, track complaints, and rate cleanliness">
            <div className="space-y-6 lg:space-y-8">
                <ProfileLayout role="Citizen" />
                <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]">
                    <div className="space-y-6">
                        <GlassPanel>
                            <h2 className="text-lg font-semibold">Report Issue</h2>
                            <form onSubmit={submitReport} className="mt-4 space-y-4">
                                <label className="grid min-h-36 cursor-pointer place-items-center rounded-xl border border-dashed border-gray-300 bg-white p-4 text-center text-gray-700 shadow-md transition hover:border-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200">
                                    <input type="file" accept="image/*" className="sr-only" onChange={event => setImage(event.target.files?.[0] || null)} />
                                    <span className="text-sm font-semibold">{image ? image.name : 'Upload issue image'}</span>
                                </label>
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <button type="button" onClick={detectLocation} className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-200 px-4 py-3 text-sm font-semibold text-gray-800 shadow-md hover:bg-gray-300 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600">
                                        <LocateFixed size={18} /> {location.lat ? 'Location detected' : 'Auto-detect location'}
                                    </button>
                                    <select value={title} onChange={event => setTitle(event.target.value)} className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white" aria-label="Issue type">
                                        <option>Overflowing bin</option>
                                        <option>Missed pickup</option>
                                        <option>Street litter</option>
                                        <option>Damaged bin</option>
                                    </select>
                                </div>
                                <textarea value={description} onChange={event => setDescription(event.target.value)} className="min-h-28 w-full rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-900 outline-none placeholder:text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder:text-gray-300" placeholder="Describe the issue" aria-label="Issue description" />
                                <button disabled={submitting} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-md hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
                                    <Send size={18} /> {submitting ? 'Submitting...' : 'Submit Report'}
                                </button>
                            </form>
                        </GlassPanel>

                        <GlassPanel>
                            <h2 className="text-lg font-semibold">Feedback</h2>
                            <div className="mt-4 rounded-xl border border-gray-200 bg-white p-4 text-gray-900 shadow-md dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                                <p className="text-sm text-gray-500 dark:text-gray-300">Rate cleanliness in your area</p>
                                <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Cleanliness rating">
                                    {[1, 2, 3, 4, 5].map(value => (
                                        <button key={value} onClick={() => setRating(value)} className={`rounded-xl p-2 transition ${value <= rating ? 'bg-yellow-400 text-gray-950' : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200'}`} aria-label={`${value} stars`}>
                                            <Star size={22} fill="currentColor" />
                                        </button>
                                    ))}
                                </div>
                                <button onClick={() => toast.success('Feedback saved')} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"><MessageSquare size={17} /> Submit feedback</button>
                            </div>
                        </GlassPanel>
                    </div>

                    <div className="space-y-6">
                        <GlassPanel>
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <h2 className="text-lg font-semibold">Nearby Bins</h2>
                                <span className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-300"><MapPin size={16} /> Live backend map</span>
                            </div>
                            <div className="mt-4 h-72 overflow-hidden rounded-xl border border-gray-200 shadow-md dark:border-gray-700">
                                {bins.length ? <BinMap bins={bins} onSelect={() => undefined} /> : <EmptyState title="No bins available" action="Bins created by admins will appear here." />}
                            </div>
                        </GlassPanel>

                        <GlassPanel>
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <h2 className="text-lg font-semibold">Active Complaints</h2>
                                <span className="text-sm text-gray-500 dark:text-gray-300">{active.length} active</span>
                            </div>
                            <div className="mt-4 space-y-4">
                                {error && <EmptyState title="Unable to load complaints" action={error} />}
                                {loading && <EmptyState title="Loading complaints" action="Fetching live records from the backend." />}
                                {!loading && !active.length && !error && <EmptyState title="No active complaints" action="Submitted issues will appear here immediately." />}
                                {active.map(complaint => <ComplaintCard key={complaint.id} complaint={complaint} />)}
                            </div>
                        </GlassPanel>

                        <GlassPanel>
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <h2 className="text-lg font-semibold">Completed History</h2>
                                <span className="text-sm text-gray-500 dark:text-gray-300">{history.length} resolved</span>
                            </div>
                            <div className="mt-4 space-y-4">
                                {!history.length ? <EmptyState title="No completed complaints" action="Resolved complaints move here automatically." /> : latestHistory.map(complaint => <ComplaintCard key={complaint.id} complaint={complaint} />)}
                            </div>
                        </GlassPanel>

                        <GlassPanel>
                            <h2 className="text-lg font-semibold">Camera Ready</h2>
                            <div className="mt-4 grid h-44 place-items-center rounded-xl bg-gray-900 text-white shadow-inner dark:bg-gray-800">
                                <div className="text-center">
                                    <Camera className="mx-auto opacity-70" size={42} />
                                    <p className="mt-3 text-sm font-semibold">Attach evidence from mobile</p>
                                </div>
                            </div>
                        </GlassPanel>
                    </div>
                </div>
            </div>
        </DashboardShell>
    )
}

function ComplaintCard({ complaint }: { complaint: Complaint }) {
    const step = stepFor(complaint.status)
    return (
        <div className="rounded-xl border border-gray-200 bg-white p-4 text-gray-900 shadow-md dark:border-gray-700 dark:bg-gray-800 dark:text-white">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                    {(complaint.imageUrl || complaint.image || complaint.image_path) && <img src={complaint.imageUrl || complaint.image || complaint.image_path} alt={`Complaint ${complaint.id}`} className="h-16 w-16 rounded-xl object-cover shadow-sm" />}
                    <div>
                    <p className="text-sm font-semibold">COM-{complaint.id}</p>
                    <p className="text-gray-700 dark:text-gray-300">{complaint.title || complaint.description || 'Citizen report'}</p>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-300">
                        Bin {complaint.binId || complaint.bin_id || '-'} · {complaint.location || 'Location captured from GPS'}
                    </p>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-300">
                        {complaint.assignedTo || complaint.assigned_to ? `Assigned to worker #${complaint.assignedTo || complaint.assigned_to}` : 'Waiting for assignment'} · {statusLabel(complaint.status)} · Deadline: {complaint.deadline ? new Date(complaint.deadline).toLocaleString() : 'Not set'}
                    </p>
                    </div>
                </div>
                <StatusPill status={complaint.status} />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {timelineSteps.map((label, index) => (
                    <div key={label} className="text-center">
                        <span className={`mx-auto grid h-9 w-9 place-items-center rounded-full ${index < step ? 'bg-emerald-600 text-white' : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200'}`}>
                            {index < step ? <CheckCircle2 size={17} /> : index + 1}
                        </span>
                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-300">{label}</p>
                    </div>
                ))}
            </div>
        </div>
    )
}
