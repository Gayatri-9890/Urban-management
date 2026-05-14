import React, { useEffect, useRef, useState } from 'react'
import { api } from '../../lib/auth'

export default function WorkerScan() {
    const videoRef = useRef<HTMLVideoElement | null>(null)
    const [supported, setSupported] = useState(false)
    const [scanned, setScanned] = useState<string | null>(null)
    const [bins, setBins] = useState<any[]>([])
    const [foundBin, setFoundBin] = useState<any | null>(null)
    const [proof, setProof] = useState<File | null>(null)
    const [gps, setGps] = useState<{ lat?: number, lon?: number }>({})
    const [loading, setLoading] = useState(false)
    const [result, setResult] = useState<any>(null)

    useEffect(() => { if ((navigator as any).barcodeDetector || (window as any).BarcodeDetector) setSupported(true); fetchBins() }, [])

    async function fetchBins() {
        try { const res = await api.get('/bins'); setBins(res.data) } catch (e) { console.error(e) }
    }

    useEffect(() => {
        if (scanned) {
            // scanned payload may be JSON { binId, lat, lng } or legacy "bin:BINID" string
            let parsed: any = null
            try {
                parsed = JSON.parse(scanned)
                console.log('QR parsed:', parsed)
            } catch (e) {
                // not JSON
            }
            if (parsed && (parsed.binId || parsed.bin_id)) {
                const id = parsed.binId || parsed.bin_id
                const b = bins.find(x => x.bin_id === id)
                setFoundBin(b || { bin_id: id })
                // if QR includes lat/lng, capture them
                if (parsed.lat != null && parsed.lng != null) {
                    setGps({ lat: Number(parsed.lat), lon: Number(parsed.lng) })
                } else if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition(pos => {
                        console.log('Worker location:', pos.coords.latitude, pos.coords.longitude)
                        setGps({ lat: pos.coords.latitude, lon: pos.coords.longitude })
                    }, err => console.warn(err))
                }
            } else {
                // fallback to old format: "bin:BINID"
                const match = scanned.match(/bin:(.+)/)
                const id = match ? match[1] : scanned
                const b = bins.find(x => x.bin_id === id)
                setFoundBin(b || { bin_id: id })
                // attempt to get GPS
                if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition(pos => {
                        console.log('Worker location:', pos.coords.latitude, pos.coords.longitude)
                        setGps({ lat: pos.coords.latitude, lon: pos.coords.longitude })
                    }, err => console.warn(err))
                }
            }
        }
    }, [scanned, bins])

    async function startCamera() {
        if (!navigator.mediaDevices) return
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
            if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.play(); }
            // attempt BarcodeDetector
            const Detector = (window as any).BarcodeDetector || (window as any).barcodeDetector
            if (Detector) {
                const detector = new Detector({ formats: ['qr_code'] })
                const loop = async () => {
                    if (!videoRef.current) return
                    try {
                        const barcodes = await detector.detect(videoRef.current)
                        if (barcodes && barcodes.length) { setScanned(barcodes[0].rawValue); return }
                    } catch (e) { /* ignore */ }
                    requestAnimationFrame(loop)
                }
                requestAnimationFrame(loop)
            }
        } catch (e) { console.error(e) }
    }

    function handleProofChange(e: React.ChangeEvent<HTMLInputElement>) { if (e.target.files && e.target.files[0]) setProof(e.target.files[0]) }

    async function submit() {
        if (!foundBin) return alert('No bin selected')
        setLoading(true)
        try {
            const fd = new FormData()
            if (proof) fd.append('proof', proof)
            if (gps.lat) fd.append('latitude', String(gps.lat))
            if (gps.lon) fd.append('longitude', String(gps.lon))
            fd.append('note', 'scanned-collect')
            const url = `/bins/${foundBin.id || foundBin.bin_id}/verify-collect`
            const res = await api.post(url, fd, { headers: { 'Content-Type': 'multipart/form-data' } })
            setResult(res.data)
        } catch (err: any) {
            console.error(err)
            // offline fallback: save attempt to localStorage for later sync
            try {
                if (!navigator.onLine) {
                    const toStore: any = { bin_id: foundBin.bin_id, gps, note: 'offline-queued', created_at: Date.now() }
                    if (proof) {
                        const reader = new FileReader()
                        reader.onload = () => {
                            try {
                                toStore.image = reader.result
                                const q = JSON.parse(localStorage.getItem('uwi_offline_queue') || '[]')
                                q.push(toStore)
                                localStorage.setItem('uwi_offline_queue', JSON.stringify(q))
                                setResult({ queued: true })
                            } catch (e) { setResult({ error: 'queue-failed' }) }
                        }
                        reader.readAsDataURL(proof)
                    } else {
                        const q = JSON.parse(localStorage.getItem('uwi_offline_queue') || '[]')
                        q.push(toStore)
                        localStorage.setItem('uwi_offline_queue', JSON.stringify(q))
                        setResult({ queued: true })
                    }
                } else {
                    setResult({ error: err?.response?.data || 'Failed' })
                }
            } catch (e) { setResult({ error: 'Failed' }) }
        } finally { setLoading(false) }
    }

    return (
        <div className="p-6 max-w-3xl mx-auto">
            <h2 className="text-xl font-semibold">Worker — Scan & Collect</h2>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    {supported ? (
                        <div>
                            <video ref={videoRef} className="w-full h-64 bg-black" />
                            <div className="mt-2 flex gap-2">
                                <button onClick={startCamera} className="px-3 py-2 bg-indigo-600 rounded">Start scanner</button>
                                <button onClick={() => { setScanned(null); setFoundBin(null); setResult(null) }} className="px-3 py-2 bg-slate-700 rounded">Reset</button>
                            </div>
                        </div>
                    ) : (
                        <div className="p-4 bg-slate-800 rounded">
                            <div className="text-sm">QR scanning not supported in this browser.</div>
                            <div className="mt-2">Enter Bin ID manually:</div>
                            <input className="mt-2 p-2 rounded bg-slate-900/50" placeholder="BIN123" onChange={e => setScanned(e.target.value)} />
                        </div>
                    )}
                    <div className="mt-3 text-sm text-slate-400">Scanned: {scanned || '-'}</div>
                </div>

                <div>
                    <div className="p-4 bg-slate-800 rounded">
                        <div className="font-medium">Found Bin</div>
                        <div className="mt-2">ID: {foundBin?.bin_id || '-'}</div>
                        <div>Location: {foundBin?.location || '-'}</div>
                        <div>Zone: {foundBin?.zone || '-'}</div>
                        <div className="mt-2">GPS: {gps.lat ? `${gps.lat.toFixed(5)}, ${gps.lon?.toFixed(5)}` : 'not captured'}</div>
                        <div className="mt-2">
                            <label className="block text-sm mb-1">Proof photo (camera)</label>
                            <input type="file" accept="image/*" capture="environment" onChange={handleProofChange} />
                            {proof && <img src={URL.createObjectURL(proof)} className="mt-2 w-36 h-36 object-cover rounded" alt="preview" />}
                        </div>
                        <div className="mt-3 flex gap-2">
                            <button onClick={submit} disabled={loading} className="px-3 py-2 bg-emerald-600 rounded">{loading ? 'Submitting...' : 'Submit collection'}</button>
                            <button onClick={() => { setProof(null); setResult(null) }} className="px-3 py-2 bg-slate-700 rounded">Clear</button>
                        </div>
                        {result && <div className="mt-3 p-3 rounded bg-slate-900/40">{result.status ? <div className="text-green-400">{result.status}</div> : <div className="text-red-400">{JSON.stringify(result)}</div>}</div>}
                    </div>
                </div>
            </div>
            <div className="mt-6 text-sm text-slate-500">Notes: If automatic scanning isn't available, enter bin id manually and upload a photo of the bin's QR and the bin. GPS permissions required for automatic verification.</div>
        </div>
    )
}
