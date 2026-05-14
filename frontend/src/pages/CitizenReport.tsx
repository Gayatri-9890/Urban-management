import React, { useEffect, useState } from 'react'
import { api } from '../lib/auth'

export default function CitizenReport() {
    const [image, setImage] = useState<File | null>(null)
    const [lat, setLat] = useState<number | null>(null)
    const [lon, setLon] = useState<number | null>(null)
    const [binCode, setBinCode] = useState('')
    const [desc, setDesc] = useState('')
    const [loading, setLoading] = useState(false)
    const [result, setResult] = useState<any>(null)

    useEffect(() => { if (navigator.geolocation) navigator.geolocation.getCurrentPosition(p => { setLat(p.coords.latitude); setLon(p.coords.longitude) }, () => { }) }, [])

    function onFile(e: React.ChangeEvent<HTMLInputElement>) { if (e.target.files && e.target.files[0]) setImage(e.target.files[0]) }

    async function submit() {
        setLoading(true)
        try {
            const fd = new FormData()
            if (image) fd.append('image', image)
            if (binCode) fd.append('bin_code', binCode)
            if (lat) fd.append('latitude', String(lat))
            if (lon) fd.append('longitude', String(lon))
            if (desc) fd.append('description', desc)
            const res = await api.post('/complaints', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
            setResult(res.data)
        } catch (e) { console.error(e); setResult({ error: 'failed' }) }
        finally { setLoading(false) }
    }

    return (
        <div className="p-4 max-w-md mx-auto">
            <h2 className="text-lg font-semibold">Report an overflowing bin</h2>
            <p className="text-sm text-slate-500">Quickly report a problem — we capture your location and photo.</p>

            <div className="mt-4 space-y-3">
                <input className="w-full p-2 rounded bg-slate-900/40" placeholder="Bin code (optional)" value={binCode} onChange={e => setBinCode(e.target.value)} />
                <textarea className="w-full p-2 rounded bg-slate-900/40" placeholder="Description (optional)" value={desc} onChange={e => setDesc(e.target.value)} />
                <div>
                    <label className="block text-sm mb-1">Photo</label>
                    <input type="file" accept="image/*" capture="environment" onChange={onFile} />
                    {image && <img src={URL.createObjectURL(image)} className="mt-2 w-40 h-40 object-cover rounded" alt="preview" />}
                </div>
                <div className="text-sm text-slate-400">Location: {lat ? `${lat.toFixed(5)}, ${lon?.toFixed(5)}` : 'Not available'}</div>
                <div className="flex gap-2 mt-3">
                    <button onClick={submit} disabled={loading} className="px-4 py-2 bg-emerald-600 rounded">{loading ? 'Sending...' : 'Send report'}</button>
                    <button onClick={() => { setImage(null); setDesc(''); setBinCode('') }} className="px-4 py-2 bg-slate-700 rounded">Clear</button>
                </div>
                {result && <div className="mt-3 p-3 rounded bg-slate-900/40">{result.id ? <div className="text-green-400">Report sent — ref #{result.id}</div> : <div className="text-red-400">{JSON.stringify(result)}</div>}</div>}
            </div>
        </div>
    )
}
