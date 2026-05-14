import React from 'react'
import { motion } from 'framer-motion'

const previews = ['Citizen view', 'Worker tasks', 'Supervisor overview', 'Admin console']

export default function DashboardPreviews() {
    return (
        <section id="previews" className="py-8">
            <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-4">
                {previews.map((p, i) => (
                    <motion.div key={p} initial={{ scale: 0.98, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="p-4 bg-slate-800/40 rounded-xl">
                        <div className="h-36 rounded-md bg-gradient-to-br from-[#021024] to-[#04132a] flex items-center justify-center text-slate-400">{p}</div>
                        <div className="mt-3 text-sm text-slate-300">Preview of {p} showcasing KPIs and maps.</div>
                    </motion.div>
                ))}
            </div>
        </section>
    )
}
