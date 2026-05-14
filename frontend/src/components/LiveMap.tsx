import React, { useEffect, useMemo, useState, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, LayersControl, LayerGroup } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { api, getWebSocketUrl } from '../lib/auth'

const { BaseLayer, Overlay } = LayersControl

export default function LiveMap() {
    const [bins, setBins] = useState<any[]>([])
    const [workers, setWorkers] = useState<Record<string, any>>({})
    const [pendingBins, setPendingBins] = useState<any[]>([])
    const mapRef = useRef<any>(null)

    useEffect(() => { fetchData(); connectWS(); }, [])

    async function fetchData() {
        try { const res = await api.get('/bins'); setBins(res.data) } catch (e) { console.error(e) }
        try { const p = await api.get('/analytics/collections/skipped'); setPendingBins(p.data) } catch (e) { console.error(e) }
        try { const locs = await api.get('/locations'); const m: any = {}; (locs.data || []).forEach((l: any, i: number) => { m['w' + i] = { lat: l.latitude, lon: l.longitude } }); setWorkers(m) } catch (e) { /* ignore */ }
    }

    function connectWS() {
        const url = getWebSocketUrl('/analytics/ws/supervisor')
        try {
            const ws = new WebSocket(url)
            ws.onmessage = (ev) => {
                try {
                    const d = JSON.parse(ev.data)
                    if (d.type === 'worker_location') {
                        setWorkers(w => ({ ...w, ['u' + d.user_id]: { lat: d.lat, lon: d.lon, ts: d.ts } }))
                    }
                    if (d.type === 'collection_verified') {
                        // update bin fill/status quickly by refetching
                        fetchData()
                    }
                    if (d.type === 'anomaly' || d.type === 'complaint_escalated') {
                        fetchData()
                    }
                } catch (e) { console.warn(e) }
            }
            ws.onopen = () => console.log('live map ws open')
            ws.onclose = () => setTimeout(connectWS, 3000)
        } catch (e) { console.error(e) }
    }

    const center = useMemo(() => {
        if (bins && bins.length > 0 && bins[0].latitude && bins[0].longitude) return [bins[0].latitude, bins[0].longitude]
        return [0, 0]
    }, [bins])

    function binColor(b: any) {
        if (b.fill_status >= 90) return 'red'
        if (b.fill_status >= 75) return 'orange'
        if (b.fill_status >= 50) return 'yellow'
        return 'green'
    }

    return (
        <div className="relative h-96 rounded overflow-hidden bg-slate-800/30">
            <div className="absolute z-20 left-3 top-3 bg-white/5 text-sm text-slate-200 p-2 rounded shadow-sm">
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-green-400 block" /> Low</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-yellow-400 block" /> Medium</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-orange-400 block" /> High</div>
                <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-red-500 block" /> Critical</div>
            </div>
            <MapContainer center={center as any} zoom={13} style={{ height: '100%', width: '100%' }} whenCreated={m => mapRef.current = m}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                <LayersControl position="topright">
                    <BaseLayer checked name="Bins">
                        <LayerGroup>
                            {bins.map(b => b.latitude && b.longitude ? (
                                <CircleMarker key={b.id} center={[b.latitude, b.longitude]} radius={8} pathOptions={{ color: binColor(b), fillOpacity: 0.9 }}>
                                    <Popup><div className="text-sm"><strong>{b.bin_id}</strong><div>{b.location}</div><div>Fill: {b.fill_status}%</div></div></Popup>
                                </CircleMarker>
                            ) : null)}
                        </LayerGroup>
                    </BaseLayer>

                    <Overlay checked name="Pending / Skipped">
                        <LayerGroup>
                            {pendingBins.map(p => p.latitude && p.longitude ? (
                                <Marker key={`p-${p.id}`} position={[p.latitude, p.longitude] as any}>
                                    <Popup><div className="text-sm">Pending: {p.bin_id}</div></Popup>
                                </Marker>
                            ) : null)}
                        </LayerGroup>
                    </Overlay>

                    <Overlay checked name="Workers">
                        <LayerGroup>
                            {Object.keys(workers).map(k => {
                                const w = workers[k]
                                if (!w || !w.lat) return null
                                const icon = L.divIcon({ className: 'worker-marker', html: `<div style="background:#0ea5a4;color:white;padding:6px;border-radius:12px;font-size:12px;transform:translate(-50%,-50%)">${k}</div>` })
                                return <Marker key={k} position={[w.lat, w.lon] as any} icon={icon as any}></Marker>
                            })}
                        </LayerGroup>
                    </Overlay>

                </LayersControl>
            </MapContainer>
        </div>
    )
}
