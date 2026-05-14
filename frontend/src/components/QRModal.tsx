import React from 'react'

type Props = { bin: any | null, onClose: () => void }

export default function QRModal({ bin, onClose }: Props) {
    if (!bin) return null
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
            <div className="bg-slate-900 rounded-lg p-6 max-w-md w-full">
                <div className="flex justify-between items-center">
                    <h3 className="font-semibold">QR Preview — {bin.bin_id}</h3>
                    <button onClick={onClose} className="text-slate-400">Close</button>
                </div>
                <div className="mt-4 flex flex-col items-center">
                    {bin.qr_code ? <img src={bin.qr_code} alt="qr" className="w-48 h-48 object-contain" /> : <div className="w-48 h-48 bg-slate-800 flex items-center justify-center">No QR</div>}
                    <div className="mt-4 text-sm text-slate-300">Location: {bin.location}</div>
                </div>
            </div>
        </div>
    )
}
