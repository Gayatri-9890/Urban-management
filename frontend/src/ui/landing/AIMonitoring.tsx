import React from 'react'
import { motion } from 'framer-motion'

export default function AIMonitoring() {
    return (
        <section id="ai" className="py-8">
            <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <motion.div initial={{ x: -20, opacity: 0 }} whileInView={{ x: 0, opacity: 1 }} viewport={{ once: true }}>
                    <h3 className="text-2xl font-semibold">AI-Powered Monitoring</h3>
                    <p className="mt-3 text-slate-300">Computer vision flags overflowing bins, illegal dumping, and contamination. Alerts are prioritized and routed to operators with evidence packages.</p>
                </motion.div>
                <motion.div initial={{ x: 20, opacity: 0 }} whileInView={{ x: 0, opacity: 1 }} viewport={{ once: true }} className="p-6 bg-slate-800/40 rounded-xl">
                    <div className="aspect-video rounded-lg bg-gradient-to-br from-[#031124] to-[#082033] flex items-center justify-center text-slate-400">Model inference visual</div>
                </motion.div>
            </div>
        </section>
    )
}
