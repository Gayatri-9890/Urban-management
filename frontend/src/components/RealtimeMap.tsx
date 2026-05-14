import React, { useMemo } from 'react'
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Complaint, WorkerLocation } from '../hooks/useMunicipalData'

type Props = {
    complaints?: Complaint[]
    workers?: WorkerLocation[]
    height?: string
}

const complaintIcon = L.divIcon({
    className: 'uwi-marker uwi-marker-pending',
    html: '<span></span>',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
})

const completedIcon = L.divIcon({
    className: 'uwi-marker uwi-marker-cleaned',
    html: '<span></span>',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
})

const workerIcon = L.divIcon({
    className: 'uwi-worker-marker',
    html: '<span></span>',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
})

export default function RealtimeMap({ complaints = [], workers = [], height = '20rem' }: Props) {
    const center = useMemo<[number, number]>(() => {
        const complaint = complaints.find(c => c.latitude && c.longitude)
        if (complaint?.latitude && complaint.longitude) return [complaint.latitude, complaint.longitude]
        const worker = workers.find(w => (w.gps?.lat || w.lat) && (w.gps?.lng || w.lng))
        const lat = worker?.gps?.lat ?? worker?.lat
        const lng = worker?.gps?.lng ?? worker?.lng
        if (lat && lng) return [lat, lng]
        return [20.5937, 78.9629]
    }, [complaints, workers])

    return (
        <div className="overflow-hidden rounded-xl border border-gray-200 shadow-inner dark:border-gray-700" style={{ height }}>
            <MapContainer center={center} zoom={complaints.length || workers.length ? 14 : 5} style={{ height: '100%', width: '100%' }}>
                <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                {complaints.filter(c => c.latitude && c.longitude).map(c => (
                    <Marker key={`c-${c.id}`} position={[c.latitude!, c.longitude!]} icon={c.status === 'completed' ? completedIcon : complaintIcon}>
                        <Popup>
                            <strong>{c.title || `Complaint #${c.id}`}</strong>
                            <div>{c.description || 'No description'}</div>
                            <div>Status: {c.status}</div>
                        </Popup>
                    </Marker>
                ))}
                {workers.map(worker => {
                    const lat = worker.gps?.lat ?? worker.lat
                    const lng = worker.gps?.lng ?? worker.lng
                    if (!lat || !lng) return null
                    return (
                        <Marker key={`w-${worker.workerId || worker.id}`} position={[lat, lng]} icon={workerIcon}>
                            <Popup>
                                <strong>{worker.name}</strong>
                                <div>{worker.status || 'active'}</div>
                                <div>{worker.lastUpdated ? new Date(worker.lastUpdated).toLocaleString() : 'No timestamp'}</div>
                            </Popup>
                        </Marker>
                    )
                })}
            </MapContainer>
        </div>
    )
}
