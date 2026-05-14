import React from 'react'
import { motion } from 'framer-motion'

export default function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: React.ReactNode }) {
    if (!open) return null

    return (
        <div className="fixed inset-0 z-50 grid place-items-center">
            <div className="absolute inset-0 bg-black/40" onClick={onClose} />
            <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.96, opacity: 0 }} transition={{ duration: 0.18 }} className="relative z-10 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
                {title && <h3 className="text-lg font-semibold">{title}</h3>}
                <div className="mt-4">{children}</div>
                <div className="mt-6 flex justify-end">
                    <button onClick={onClose} className="rounded-xl bg-white/60 px-4 py-2 text-sm font-semibold shadow-sm dark:bg-white/10">Close</button>
                </div>
            </motion.div>
        </div>
    )
}
