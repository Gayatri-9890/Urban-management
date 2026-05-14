import React from 'react'
import { motion } from 'framer-motion'

export default function Contact() {
    return (
        <section id="contact" className="py-12">
            <motion.div initial={{ y: 10, opacity: 0 }} whileInView={{ y: 0, opacity: 1 }} viewport={{ once: true }} className="max-w-4xl mx-auto bg-slate-800/40 rounded-xl p-6">
                <h4 className="text-xl font-semibold">Get in touch</h4>
                <p className="mt-2 text-slate-300 text-sm">Contact municipal partnerships, pilot programs, or request a demo.</p>
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input className="p-3 rounded bg-slate-900/50" placeholder="Your name" />
                    <input className="p-3 rounded bg-slate-900/50" placeholder="Email" />
                    <textarea className="col-span-1 md:col-span-2 p-3 rounded bg-slate-900/50" placeholder="Message" rows={4}></textarea>
                    <button className="col-span-1 md:col-span-2 bg-gradient-to-r from-indigo-500 to-cyan-400 text-black p-3 rounded">Send message</button>
                </div>
            </motion.div>
        </section>
    )
}
