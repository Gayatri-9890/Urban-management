import React, { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Award, Camera, CheckCircle2, QrCode, ScanLine, Upload, Wallet } from 'lucide-react'
import { toast } from 'react-toastify'
import { DashboardShell, EmptyState, GlassPanel, ProgressBar, StatCard, StatusPill, UploadDropzone } from '../../ui/dashboard/components'
import ProfileLayout from '../../components/Profile/ProfileLayout'
import RealtimeMap from '../../components/RealtimeMap'
import {
    Complaint,
    nextStatus,
    statusLabel,
    updateComplaintStatus,
    useComplaints,
    useMe,
    useWorkerGps,
    verifyIndependentQr,
    verifyComplaintQr,
} from '../../hooks/useMunicipalData'
import { api } from '../../lib/auth'
import { AlertTriangle, Boxes, ShieldCheck } from 'lucide-react'

function parseQrPayload(raw: string) {
    try {
        return normalizeQrPayload(JSON.parse(raw))
    } catch {
        try {
            return normalizeQrPayload(JSON.parse(atob(raw)))
        } catch {
            const normalized = { binId: raw.startsWith('bin:') ? raw.slice(4) : raw, lat: undefined, lng: undefined, location: undefined }
            console.log("QR parsed:", normalized)
            return normalized
        }
    }
}

function normalizeQrPayload(value: any) {
    const payload = typeof value === 'string' ? parseQrPayload(value) : (value?.data || value)
    if (payload?.raw && typeof payload.raw === 'string') return parseQrPayload(payload.raw)
    const normalized = {
        binId: payload?.binId || payload?.bin_id,
        lat: payload?.lat ?? payload?.latitude,
        lng: payload?.lng ?? payload?.longitude,
        location: payload?.location,
    }
    console.log("QR parsed:", normalized)
    return normalized
}

export default function WorkerDashboard() {
    const { me, refresh: refreshMe } = useMe()
    const gps = useWorkerGps(me?.id)
    const { active, history, refresh } = useComplaints('worker', me?.id)
    const videoRef = useRef<HTMLVideoElement | null>(null)
    const canvasRef = useRef<HTMLCanvasElement | null>(null)
    const streamRef = useRef<MediaStream | null>(null)
    const [scanSuccess, setScanSuccess] = useState(false)
    const [qrPayload, setQrPayload] = useState<any>(null)
    const [selectedComplaintId, setSelectedComplaintId] = useState<number | null>(null)
    const [qrError, setQrError] = useState<string | null>(null)
    const [activeTab, setActiveTab] = useState<'active' | 'in_progress' | 'completed'>('active')

    const inProgress = active.filter(c => c.status === 'in_progress')
    const activeQueue = active.filter(c => c.status !== 'in_progress')
    const visibleComplaints = activeTab === 'completed' ? history : activeTab === 'in_progress' ? inProgress : activeQueue
    const completedToday = history.length
    const compliance = me?.complianceScore ?? 0
    const earnings = me?.totalEarnings ?? me?.walletBalance ?? me?.salaryBonus ?? 0

    const stats = [
        { label: 'Active Complaints', value: String(active.length), delta: 'live', icon: Boxes },
        { label: 'Completed', value: String(history.length), delta: 'history', icon: CheckCircle2 },
        { label: 'Pending', value: String(active.filter(c => c.status === 'pending').length), delta: 'needs action', icon: AlertTriangle },
        { label: 'Compliance', value: `${compliance}%`, delta: 'real score', icon: ShieldCheck },
    ]

    useEffect(() => {
        return () => streamRef.current?.getTracks().forEach(track => track.stop())
    }, [])

    async function changeStatus(complaint: Complaint) {
        const next = nextStatus(complaint.status)
        if (!next) return
        await updateComplaintStatus(complaint.id, next)
        toast.success(`Complaint #${complaint.id} moved to ${statusLabel(next)}`)
        await refresh()
    }

    async function captureCurrentGps() {
        if (!me?.id || !navigator.geolocation) throw new Error('Browser GPS is not available')
        const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 })
        })
        const location = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        console.log("Worker location:", location)
        await api.post('/worker/location', { workerId: me.id, lat: pos.coords.latitude, lng: pos.coords.longitude })
        return location
    }

    async function decodeFrameWithBackend() {
        const video = videoRef.current
        const canvas = canvasRef.current
        if (!video || !canvas || !video.videoWidth) return null
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        canvas.getContext('2d')?.drawImage(video, 0, 0)
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9))
        if (!blob) return null
        const fd = new FormData()
        fd.append('image', blob, 'qr-frame.jpg')
        const res = await api.post('/qr/decode', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
        return res.data?.data
    }

    async function startCamera() {
        setQrError(null)
        setScanSuccess(false)
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
            streamRef.current = stream
            if (videoRef.current) {
                videoRef.current.srcObject = stream
                await videoRef.current.play()
            }

            const Detector = (window as any).BarcodeDetector
            const detector = Detector ? new Detector({ formats: ['qr_code'] }) : null
            let stopped = false
            const loop = async () => {
                if (stopped || !videoRef.current) return
                try {
                    let data: any = null
                    if (detector) {
                        const codes = await detector.detect(videoRef.current)
                        if (codes?.length) data = parseQrPayload(codes[0].rawValue)
                    } else {
                        data = await decodeFrameWithBackend()
                    }
                    const normalized = normalizeQrPayload(data)
                    if (normalized.binId) {
                        setQrPayload(normalized)
                        setScanSuccess(true)
                        streamRef.current?.getTracks().forEach(track => track.stop())
                        stopped = true
                        toast.success('QR decoded')
                        return
                    }
                } catch (err: any) {
                    if (!detector) setQrError(err?.response?.data?.detail || 'QR not detected yet')
                }
                window.setTimeout(loop, detector ? 250 : 1200)
            }
            loop()
        } catch (err: any) {
            setQrError(err?.message || 'Unable to access camera')
        }
    }

    async function verifyQr() {
        if (!qrPayload) {
            toast.error('Scan a QR first')
            return
        }
        if (!qrPayload.binId || qrPayload.lat == null || qrPayload.lng == null) {
            toast.error('QR must contain binId, lat, and lng')
            return
        }
        const workerLocation = await captureCurrentGps()
        const verifyPayload = {
            binId: qrPayload.binId,
            lat: Number(qrPayload.lat),
            lng: Number(qrPayload.lng),
            location: qrPayload.location,
            workerLat: workerLocation.lat,
            workerLng: workerLocation.lng,
        }
        if (selectedComplaintId) {
            await verifyComplaintQr(selectedComplaintId, verifyPayload)
        } else {
            await verifyIndependentQr(verifyPayload)
        }
        toast.success('QR + GPS verification passed. ₹2 awarded.')
        setQrPayload(null)
        setScanSuccess(false)
        await refresh()
        await refreshMe()
    }

    return (
        <DashboardShell title="Worker Dashboard" subtitle="Route execution, proof capture, and daily compliance">
            <div className="space-y-6 lg:space-y-8">
                <ProfileLayout role="Worker" />
                <div className="grid items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {stats.map(stat => <StatCard key={stat.label} {...stat} />)}
                </div>

                <div className="grid items-stretch gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,.9fr)]">
                    <GlassPanel>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h2 className="text-lg font-semibold">Live Complaint Map</h2>
                                <p className="text-sm text-gray-500 dark:text-gray-300">GPS: {gps.lat ? `${gps.lat.toFixed(5)}, ${gps.lng?.toFixed(5)}` : gps.error || 'Waiting for browser GPS permission'}</p>
                            </div>
                            <div className="flex gap-2 text-xs">
                                <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100">Completed</span>
                                <span className="rounded-full bg-yellow-100 px-3 py-1 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100">Active</span>
                            </div>
                        </div>
                        <div className="mt-4">
                            <RealtimeMap complaints={active.concat(history)} height="20rem" />
                        </div>
                    </GlassPanel>

                    <GlassPanel>
                        <h2 className="text-lg font-semibold">Rewards</h2>
                        <div className="mt-5 grid gap-4">
                            <div className="rounded-xl bg-gray-900 p-5 text-white shadow-lg dark:bg-gray-800">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm opacity-80">Total earnings</p>
                                        <p className="mt-1 text-3xl font-semibold">₹{earnings}</p>
                                    </div>
                                    <Wallet size={32} />
                                </div>
                                <div className="mt-5">
                                    <ProgressBar value={Math.min(100, completedToday * 10)} tone="amber" />
                                    <p className="mt-2 text-xs opacity-80">₹2 awarded per verified collection</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                                {['Assigned', 'Verified', 'Rewarded'].map((badge, index) => (
                                    <motion.div whileHover={{ scale: 1.04 }} key={badge} className="rounded-xl border border-gray-200 bg-white p-3 text-center text-gray-900 shadow-md dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                                        <Award className="mx-auto text-amber-500" size={24 + index * 2} />
                                        <p className="mt-2 text-xs font-semibold">{badge}</p>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    </GlassPanel>
                </div>

                <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,.8fr)]">
                    <GlassPanel>
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-semibold">Complaints</h2>
                            <div className="flex flex-wrap gap-2">
                                {[
                                    ['active', `Active (${activeQueue.length})`],
                                    ['in_progress', `In Progress (${inProgress.length})`],
                                    ['completed', `Completed (${history.length})`],
                                ].map(([key, label]) => (
                                    <button key={key} onClick={() => setActiveTab(key as any)} className={`rounded-xl px-3 py-2 text-sm font-semibold ${activeTab === key ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-white'}`}>{label}</button>
                                ))}
                            </div>
                        </div>
                        <ComplaintRows complaints={visibleComplaints} onNext={activeTab === 'completed' ? undefined : changeStatus} selectable={activeTab !== 'completed'} selectedId={selectedComplaintId} onSelect={setSelectedComplaintId} />
                    </GlassPanel>

                    <div className="space-y-6">
                        <GlassPanel>
                            <h2 className="text-lg font-semibold">QR Scan & Verification</h2>
                            <div className="relative mt-4 grid h-64 place-items-center overflow-hidden rounded-xl bg-gray-900 text-white shadow-inner dark:bg-gray-800">
                                <Camera className="absolute left-4 top-4 opacity-50" />
                                <video ref={videoRef} className="absolute inset-0 h-full w-full object-cover" muted playsInline />
                                <canvas ref={canvasRef} className="hidden" />
                                {!scanSuccess && <div className="h-40 w-40 rounded-xl border-2 border-white" />}
                                {!scanSuccess && <motion.div animate={{ y: [42, -42, 42] }} transition={{ repeat: Infinity, duration: 2.2 }} className="absolute h-0.5 w-44 bg-emerald-300 shadow-lg shadow-emerald-300" />}
                                {scanSuccess ? (
                                    <div className="absolute inset-0 grid place-items-center bg-emerald-600/90">
                                        <div className="text-center"><CheckCircle2 className="mx-auto" size={46} /><p className="mt-2 font-semibold">QR decoded</p></div>
                                    </div>
                                ) : (
                                    <ScanLine className="absolute bottom-5 opacity-70" />
                                )}
                            </div>
                            <div className="mt-4 space-y-3 text-sm">
                                <button onClick={startCamera} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white shadow-md hover:bg-blue-700"><QrCode size={16} /> Start camera scanner</button>
                                <button onClick={verifyQr} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white shadow-md hover:bg-blue-700">{selectedComplaintId ? 'Verify Complaint QR + GPS' : 'Verify Independent Bin'}</button>
                                {qrPayload && <QrDataCard payload={qrPayload} />}
                                {qrError && <div className="rounded-xl bg-red-50 p-3 text-red-800 dark:bg-red-900 dark:text-red-100">{qrError}</div>}
                            </div>
                        </GlassPanel>

                        <GlassPanel>
                            <h2 className="text-lg font-semibold">Proof Upload</h2>
                            <div className="mt-4"><UploadDropzone /></div>
                        </GlassPanel>
                    </div>
                </div>

                <GlassPanel>
                    <h2 className="text-lg font-semibold">Completed History</h2>
                    <ComplaintRows complaints={history} />
                </GlassPanel>
            </div>
        </DashboardShell>
    )
}

function ComplaintRows({ complaints, onNext, selectable, selectedId, onSelect }: { complaints: Complaint[]; onNext?: (c: Complaint) => void; selectable?: boolean; selectedId?: number | null; onSelect?: (id: number) => void }) {
    if (!complaints.length) return <div className="mt-4"><EmptyState title="No complaints found" action="Records will appear here when available from the backend." /></div>
    return (
        <div className="mt-4 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-md dark:border-gray-700 dark:bg-gray-900">
            {complaints.map(c => {
                const next = nextStatus(c.status)
                return (
                    <div key={c.id} className="grid gap-4 border-t border-gray-200 p-4 first:border-t-0 dark:border-gray-700 md:grid-cols-[minmax(80px,.5fr)_minmax(220px,1.5fr)_minmax(120px,.7fr)_minmax(220px,1fr)] md:items-center">
                        <div className="font-semibold">#{c.id}</div>
                        <div className="flex items-start gap-3">
                            {(c.imageUrl || c.image || c.image_path) && <img src={c.imageUrl || c.image || c.image_path} alt={`Complaint ${c.id}`} className="h-16 w-16 rounded-xl object-cover shadow-sm" />}
                            <div>
                                <p className="font-medium">{c.title || c.description || 'Complaint'}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-300">Bin {c.binId || c.bin_id || '-'} · {c.location || 'Location pending'}</p>
                                <p className="text-sm text-gray-500 dark:text-gray-300">{c.latitude && c.longitude ? `${c.latitude.toFixed(5)}, ${c.longitude.toFixed(5)}` : 'No GPS attached'}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-300">Deadline: {c.deadline ? new Date(c.deadline).toLocaleString() : 'Not set'}</p>
                            </div>
                        </div>
                        <StatusPill status={c.status as any} />
                        <div className="flex flex-wrap gap-2 md:justify-end">
                            {selectable && <button onClick={() => onSelect?.(c.id)} className={`rounded-xl px-3 py-2 text-sm font-semibold shadow-md ${selectedId === c.id ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-800 dark:bg-gray-700 dark:text-white'}`}>Select</button>}
                            {next && onNext && <button onClick={() => onNext(c)} className="rounded-xl bg-blue-600 px-3 py-2 text-sm font-semibold text-white shadow-md hover:bg-blue-700">{statusLabel(next)}</button>}
                        </div>
                    </div>
                )
            })}
        </div>
    )
}

function QrDataCard({ payload }: { payload: any }) {
    return (
        <div className="rounded-xl border border-gray-200 bg-white p-4 text-gray-900 shadow-md dark:border-gray-700 dark:bg-gray-800 dark:text-white">
            <p className="text-sm font-semibold">Decoded QR Data</p>
            <div className="mt-3 grid gap-2 text-sm">
                <div className="flex justify-between gap-3"><span className="text-gray-500 dark:text-gray-300">Bin ID</span><span className="font-semibold">{payload.binId || '-'}</span></div>
                <div className="flex justify-between gap-3"><span className="text-gray-500 dark:text-gray-300">Location</span><span className="text-right font-semibold">{payload.location || '-'}</span></div>
                <div className="flex justify-between gap-3"><span className="text-gray-500 dark:text-gray-300">Coordinates</span><span className="font-semibold">{payload.lat}, {payload.lng}</span></div>
            </div>
        </div>
    )
}
