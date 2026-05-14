import React from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'

delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
    iconRetinaUrl: new URL('leaflet/dist/images/marker-icon-2x.png', import.meta.url).href,
    iconUrl: new URL('leaflet/dist/images/marker-icon.png', import.meta.url).href,
    shadowUrl: new URL('leaflet/dist/images/marker-shadow.png', import.meta.url).href,
})

type Props = { bins: any[], onSelect: (b: any) => void }

export default function BinMap({ bins, onSelect }: Props) {
    const center: [number, number] = bins && bins.length > 0 && bins[0].latitude && bins[0].longitude ? [bins[0].latitude, bins[0].longitude] : [0, 0]
    return (
        <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {bins.map(b => b.latitude && b.longitude ? (
                <Marker key={b.id} position={[b.latitude, b.longitude] as any}>
                    <Popup><div className="text-sm"><strong>{b.bin_id}</strong><div>{b.location}</div><button onClick={() => onSelect(b)} className="mt-2 px-2 py-1 bg-indigo-600 text-white rounded text-xs">View QR</button></div></Popup>
                </Marker>
            ) : null)}
        </MapContainer>
    )
}
