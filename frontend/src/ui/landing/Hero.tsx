import React from 'react'
import { motion } from 'framer-motion'

export default function Hero() {
    return (
        <section className="relative overflow-hidden pt-24 pb-12">
            <div className="max-w-7xl mx-auto px-6 flex flex-col lg:flex-row items-center gap-12">
                <motion.div initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.7 }} className="flex-1">
                    <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight">Urban Waste Intelligence — Smarter Cities, Cleaner Streets</h1>
                    <p className="mt-4 text-slate-300 max-w-xl">A unified platform combining edge sensors, AI vision, and operational workflows to optimize waste collection, improve compliance, and maximize social impact.</p>
                    <div className="mt-8 flex flex-wrap gap-3">
                        <a href="/register" className="bg-gradient-to-r from-indigo-500 to-cyan-400 text-black px-5 py-3 rounded-lg font-semibold shadow-lg">Get Started</a>
                        <a href="/login" className="border border-slate-700 px-5 py-3 rounded-lg text-slate-200">Login</a>
                        <a href="/dashboard/citizen" className="text-slate-300 px-5 py-3 rounded-lg">View Dashboard</a>
                    </div>
                </motion.div>

                <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.9 }} className="flex-1 w-full">
                    <div className="bg-gradient-to-tr from-indigo-800 to-slate-800 p-6 rounded-2xl shadow-2xl ring-1 ring-white/5">
                        <div className="aspect-video rounded-lg bg-gradient-to-br from-[#0f172a] to-[#071029] overflow-hidden flex items-center justify-center text-slate-400">
                            <svg width="80%" height="80%" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
                                <rect width="100%" height="100%" fill="url(#g)" />
                                <defs>
                                    <linearGradient id="g" x1="0" x2="1">
                                        <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.06" />
                                        <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.06" />
                                    </linearGradient>
                                </defs>
                                <g fill="none" stroke="#9be7ff" strokeOpacity="0.25" strokeWidth="2">
                                    <circle cx="480" cy="80" r="40" />
                                    <rect x="80" y="120" width="200" height="120" rx="12" />
                                    <path d="M60 320 L540 320" strokeLinecap="round" />
                                </g>
                            </svg>
                        </div>
                    </div>
                </motion.div>
            </div>
        </section>
    )
}
