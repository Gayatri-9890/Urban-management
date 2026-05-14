import React, { useEffect, useState } from 'react'
import { api } from '../lib/auth'

type Props = { bin: any | null, onClose: () => void, onSaved: (b: any) => void }

export default function BinFormModal({ bin, onClose, onSaved }: Props) {
    const editing = Boolean(bin)
    const [binId, setBinId] = useState('')
    const [location, setLocation] = useState('')
    const [latitude, setLatitude] = useState<number | ''>('')
    const [longitude, setLongitude] = useState<number | ''>('')
    const [zone, setZone] = useState('')
    const [assignedWorker, setAssignedWorker] = useState<number | ''>('')
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        if (bin) {
            setBinId(bin.bin_id)
            setLocation(bin.location || '')
            setLatitude(bin.latitude ?? '')
            setLongitude(bin.longitude ?? '')
            setZone(bin.zone || '')
            setAssignedWorker(bin.assigned_worker ?? '')
        } else {
            setBinId('')
            setLocation('')
            setLatitude('')
            setLongitude('')
            setZone('')
            setAssignedWorker('')
        }
    }, [bin])

    async function handleSave(e: React.FormEvent) {
        e.preventDefault()
        setSaving(true)
        try {
            if (editing) {
                const res = await api.put(`/bins/${bin.id}`, { location, latitude: latitude || null, longitude: longitude || null, zone, assigned_worker: assignedWorker || null })
                onSaved(res.data)
            } else {
                const res = await api.post('/bins', { bin_id: binId, location, latitude: latitude || null, longitude: longitude || null, zone, assigned_worker: assignedWorker || null })
                onSaved(res.data)
            }
        } catch (e) { console.error(e) }
        finally { setSaving(false); onClose() }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
            <form onSubmit={handleSave} className="bg-slate-900 rounded-lg p-6 w-full max-w-lg">
                <div className="flex justify-between items-center">
                    <h3 className="font-semibold">{editing ? 'Edit bin' : 'Create bin'}</h3>
                    <button type="button" onClick={onClose} className="text-slate-400">Close</button>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3">
                    {!editing && <input required value={binId} onChange={e => setBinId(e.target.value)} placeholder="Bin ID" className="p-2 rounded bg-slate-800/40" />}
                    <input value={location} onChange={e => setLocation(e.target.value)} placeholder="Location" className="p-2 rounded bg-slate-800/40" />
                    <div className="grid grid-cols-2 gap-2">
                        <input value={latitude as any} onChange={e => setLatitude(e.target.value === '' ? '' : Number(e.target.value))} placeholder="Latitude" className="p-2 rounded bg-slate-800/40" />
                        <input value={longitude as any} onChange={e => setLongitude(e.target.value === '' ? '' : Number(e.target.value))} placeholder="Longitude" className="p-2 rounded bg-slate-800/40" />
                    </div>
                    <input value={zone} onChange={e => setZone(e.target.value)} placeholder="Zone" className="p-2 rounded bg-slate-800/40" />
                    <input value={assignedWorker as any} onChange={e => setAssignedWorker(e.target.value === '' ? '' : Number(e.target.value))} placeholder="Assigned Worker ID" className="p-2 rounded bg-slate-800/40" />
                    <div className="flex justify-end">
                        <button type="submit" disabled={saving} className="bg-indigo-600 px-4 py-2 rounded">{saving ? 'Saving...' : editing ? 'Save changes' : 'Create bin'}</button>
                    </div>
                </div>
            </form>
        </div>
    )
}
