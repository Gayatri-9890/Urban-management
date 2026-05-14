import React from 'react'
import { motion } from 'framer-motion'

export default function SocialImpact() {
    return (
        <section id="impact" className="py-8">
            <motion.div initial={{ y: 10, opacity: 0 }} whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true }} className="max-w-5xl mx-auto text-center">
                <h3 className="text-2xl font-semibold">Social Impact</h3>
                <p className="mt-4 text-slate-300">Reduce landfill overflow, lower operational costs, and increase citizen satisfaction through transparent municipal operations.</p>
            </motion.div>
        </section>
    )
}
