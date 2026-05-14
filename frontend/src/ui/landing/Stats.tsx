import React from 'react'
import { motion } from 'framer-motion'

const statItems = [
    { label: 'Collections / day', value: '1,248' },
    { label: 'Active workers', value: '412' },
    { label: 'AI events/day', value: '3,890' },
    { label: 'Zones monitored', value: '84' },
]

export default function Stats() {
    return (
        <section id="stats">
            <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-4">
                {statItems.map((s, i) => (
                    <motion.div key={s.label} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.12 }} className="p-6 bg-gradient-to-br from-slate-800/60 to-indigo-900/40 rounded-xl text-center">
                        <div className="text-3xl font-bold">{s.value}</div>
                        <div className="mt-2 text-slate-300 text-sm">{s.label}</div>
                    </motion.div>
                ))}
            </div>
        </section>
    )
}
