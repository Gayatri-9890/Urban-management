import React from 'react'
import { motion } from 'framer-motion'

export default function Architecture() {
    return (
        <section id="architecture">
            <motion.div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 items-start" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }}>
                <div className="p-6 bg-slate-800/60 rounded-xl">
                    <h4 className="font-semibold">Edge Sensors</h4>
                    <p className="mt-2 text-slate-300 text-sm">ESP32 devices and smart bins provide fill-levels and environment data.</p>
                </div>
                <div className="p-6 bg-slate-800/60 rounded-xl">
                    <h4 className="font-semibold">AI Microservice</h4>
                    <p className="mt-2 text-slate-300 text-sm">Vision models detect improper disposal and overflowing bins, sent to the ML service for inference.</p>
                </div>
                <div className="p-6 bg-slate-800/60 rounded-xl">
                    <h4 className="font-semibold">Operations & Dashboards</h4>
                    <p className="mt-2 text-slate-300 text-sm">FastAPI backend routes, real-time dashboards, role-based access, and worker accountability features.</p>
                </div>
            </motion.div>
        </section>
    )
}
