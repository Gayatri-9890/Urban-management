import React, { useEffect, useState } from 'react'
import { api } from '../lib/auth'

type Props = { bin: any | null, onClose: () => void }

export default function HistoryModal({ bin, onClose }: Props) {
    const [events, setEvents] = useState<any[]>([])
    const [loading, setLoading] = useState(false)

    useEffect(() => { if (bin) fetchHistory() }, [bin])

    async function fetchHistory() {
        setLoading(true)
        try {
            const res = await api.get(`/bins/${bin.id}/history`)
            setEvents(res.data)
        } catch (e) { console.error(e) }
        finally { setLoading(false) }
    }

    if (!bin) return null
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
            <div className="bg-slate-900 rounded-lg p-6 w-full max-w-xl">
                <div className="flex justify-between items-center">
                    <h3 className="font-semibold">Collection History — {bin.bin_id}</h3>
                    <button onClick={onClose} className="text-slate-400">Close</button>
                </div>
                <div className="mt-4">
                    {loading && <div>Loading...</div>}
                    {!loading && events.length === 0 && <div className="text-sm text-slate-400">No history yet</div>}
                    {!loading && events.map(ev => (
                        <div key={ev.id} className="p-3 border-t border-slate-800/40">
                            <div className="text-sm">By: {ev.collected_by || 'unknown'}</div>
                            <div className="text-xs text-slate-400">{new Date(ev.created_at).toLocaleString()}</div>
                            {ev.note && <div className="mt-1 text-sm">{ev.note}</div>}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
