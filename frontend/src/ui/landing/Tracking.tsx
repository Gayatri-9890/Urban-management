import React from 'react'
import { motion } from 'framer-motion'

export default function Tracking() {
    return (
        <section id="tracking" className="py-8">
            <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <motion.div initial={{ x: -20, opacity: 0 }} whileInView={{ x: 0, opacity: 1 }} viewport={{ once: true }} className="p-6 bg-slate-800/40 rounded-xl">
                    <div className="aspect-video rounded-lg bg-gradient-to-br from-[#061022] to-[#071428] flex items-center justify-center text-slate-400">Real-time tracking map</div>
                </motion.div>
                <motion.div initial={{ x: 20, opacity: 0 }} whileInView={{ x: 0, opacity: 1 }} viewport={{ once: true }}>
                    <h3 className="text-2xl font-semibold">Real-time Tracking</h3>
                    <p className="mt-3 text-slate-300">Track vehicles and collections in real time, with route replay and compliance overlays for supervisors.</p>
                </motion.div>
            </div>
        </section>
    )
}
