import React from 'react'
import { motion } from 'framer-motion'

const steps = [
    { title: 'Deploy sensors', desc: 'Install smart bins and ESP32 sensors across zones.' },
    { title: 'Collect data', desc: 'Sensors and mobile apps stream telemetry and images.' },
    { title: 'AI analysis', desc: 'ML models flag incidents and prioritize responses.' },
    { title: 'Act & improve', desc: 'Dispatch workers and track performance with dashboards.' }
]

export default function HowItWorks() {
    return (
        <section id="how" className="py-8">
            <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-4">
                {steps.map((s, i) => (
                    <motion.div key={s.title} initial={{ y: 10, opacity: 0 }} whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }} className="p-4 bg-slate-800/50 rounded-lg text-center">
                        <div className="text-indigo-400 font-semibold">Step {i + 1}</div>
                        <div className="mt-2 font-medium">{s.title}</div>
                        <div className="mt-1 text-slate-300 text-sm">{s.desc}</div>
                    </motion.div>
                ))}
            </div>
        </section>
    )
}
