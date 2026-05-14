import React from 'react'
import { motion } from 'framer-motion'

const features = [
    { title: 'Task assignments', desc: 'Assign pickups with rich metadata and deadlines.' },
    { title: 'Mileage & routes', desc: 'Optimized routes reduce fuel and time.' },
    { title: 'Compliance tracking', desc: 'Track missed stops and compliance scores.' },
]

export default function WorkerFeatures() {
    return (
        <section id="workers" className="py-8">
            <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
                {features.map((f, i) => (
                    <motion.div key={f.title} initial={{ scale: 0.98, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.12 }} className="p-6 bg-slate-800/50 rounded-xl">
                        <h5 className="font-semibold">{f.title}</h5>
                        <p className="mt-2 text-slate-300 text-sm">{f.desc}</p>
                    </motion.div>
                ))}
            </div>
        </section>
    )
}
