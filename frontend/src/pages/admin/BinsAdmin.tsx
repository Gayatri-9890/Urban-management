import React, { useEffect, useState } from 'react'
import { api } from '../../lib/auth'
import QRModal from '../../components/QRModal'
import BinMap from '../../components/BinMap'
import BinFormModal from '../../components/BinFormModal'
import HistoryModal from '../../components/HistoryModal'
import { motion } from 'framer-motion'

type Bin = any

export default function BinsAdmin() {
    const [bins, setBins] = useState<Bin[]>([])
    const [query, setQuery] = useState('')
    const [zoneFilter, setZoneFilter] = useState('')
    const [selected, setSelected] = useState<Bin | null>(null)
    const [editingBin, setEditingBin] = useState<Bin | null>(null)
    const [formOpen, setFormOpen] = useState(false)
    const [historyBin, setHistoryBin] = useState<Bin | null>(null)
    const [loading, setLoading] = useState(false)

    useEffect(() => { fetchBins() }, [])

    async function fetchBins() {
        setLoading(true)
        try {
            const res = await api.get('/bins')
            setBins(res.data)
        } catch (e) { console.error(e) }
        finally { setLoading(false) }
    }

    const zones = Array.from(new Set(bins.map(b => b.zone).filter(Boolean)))

    const filtered = bins.filter(b => {
        if (query && !(b.bin_id?.toLowerCase().includes(query.toLowerCase()) || (b.location || '').toLowerCase().includes(query.toLowerCase()))) return false
        if (zoneFilter && b.zone !== zoneFilter) return false
        return true
    })

    return (
        <div className="max-w-7xl mx-auto p-6">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-semibold">Smart Bins</h2>
                <div className="space-x-2">
                    <button onClick={fetchBins} className="px-3 py-1 bg-slate-700 rounded">Refresh</button>
                </div>
            </div>

            <div className="mb-4 flex flex-col md:flex-row gap-3">
                <input placeholder="Search by bin id or location" value={query} onChange={e => setQuery(e.target.value)} className="p-2 rounded bg-slate-900/50 flex-1" />
                <select value={zoneFilter} onChange={e => setZoneFilter(e.target.value)} className="p-2 rounded bg-slate-900/50">
                    <option value="">All zones</option>
                    {zones.map(z => <option key={z} value={z}>{z}</option>)}
                </select>
                <button onClick={() => { setEditingBin(null); setFormOpen(true) }} className="px-3 py-2 bg-indigo-600 rounded">Create bin</button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    <div className="bg-slate-800/40 rounded-lg overflow-hidden">
                        <table className="w-full text-left">
                            <thead className="text-slate-300 text-sm bg-slate-900/30">
                                <tr>
                                    <th className="p-3">Bin ID</th>
                                    <th className="p-3">Location</th>
                                    <th className="p-3">Zone</th>
                                    <th className="p-3">Fill</th>
                                    <th className="p-3">Assigned</th>
                                    <th className="p-3">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading && <tr><td colSpan={6} className="p-4 text-center">Loading...</td></tr>}
                                {!loading && filtered.map(b => (
                                    <tr key={b.id} className="border-t border-slate-900/30 hover:bg-slate-900/20">
                                        <td className="p-3 font-mono text-sm">{b.bin_id}</td>
                                        <td className="p-3 text-sm">{b.location}</td>
                                        <td className="p-3 text-sm">{b.zone}</td>
                                        <td className="p-3 text-sm"><span className={`px-2 py-1 rounded text-xs ${b.fill_status > 80 ? 'bg-red-600' : 'bg-green-600'}`}>{b.fill_status}%</span></td>
                                        <td className="p-3 text-sm">{b.assigned_worker || '-'}</td>
                                        <td className="p-3 text-sm space-x-2">
                                            <button onClick={() => setSelected(b)} className="px-2 py-1 bg-slate-700 rounded">QR</button>
                                            <button onClick={() => { setEditingBin(b); setFormOpen(true) }} className="px-2 py-1 bg-blue-600 rounded">Edit</button>
                                            <button onClick={async () => { if (!confirm('Delete bin?')) return; try { await api.delete(`/bins/${b.id}`); fetchBins() } catch (e) { console.error(e) } }} className="px-2 py-1 bg-red-600 rounded">Delete</button>
                                            <button onClick={() => setHistoryBin(b)} className="px-2 py-1 bg-slate-700 rounded">History</button>
                                            <button onClick={async () => { try { await api.post(`/bins/${b.id}/collect`, { collected_by: null, note: 'Manual collect' }); fetchBins() } catch (e) { console.error(e) } }} className="px-2 py-1 bg-emerald-600 rounded">Collect</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="h-96">
                    <div className="bg-slate-800/40 rounded-lg h-full p-2">
                        <BinMap bins={filtered} onSelect={setSelected} />
                    </div>
                </div>
            </div>

            <QRModal bin={selected} onClose={() => setSelected(null)} />
            {formOpen && <BinFormModal bin={editingBin} onClose={() => { setFormOpen(false); setEditingBin(null) }} onSaved={() => { setFormOpen(false); setEditingBin(null); fetchBins() }} />}
            {historyBin && <HistoryModal bin={historyBin} onClose={() => setHistoryBin(null)} />}
        </div>
    )
}
