import React from 'react'
import { motion } from 'framer-motion'

export default function Problem() {
    return (
        <section id="problem" className="py-8">
            <motion.div initial={{ y: 10, opacity: 0 }} whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true }} className="max-w-4xl mx-auto text-center">
                <h3 className="text-2xl font-semibold">The problem</h3>
                <p className="mt-4 text-slate-300">Municipal waste systems are inefficient: overflowing bins, missed collections, and lack of oversight lead to public health and budget issues. Operations lack real-time insight and worker accountability.</p>
            </motion.div>
        </section>
    )
}
