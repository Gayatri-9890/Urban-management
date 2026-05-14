import React from 'react'
import Hero from '../ui/landing/Hero'
import Problem from '../ui/landing/Problem'
import Architecture from '../ui/landing/Architecture'
import Stats from '../ui/landing/Stats'
import WorkerFeatures from '../ui/landing/WorkerFeatures'
import AIMonitoring from '../ui/landing/AIMonitoring'
import Tracking from '../ui/landing/Tracking'
import HowItWorks from '../ui/landing/HowItWorks'
import DashboardPreviews from '../ui/landing/DashboardPreviews'
import SocialImpact from '../ui/landing/SocialImpact'
import Contact from '../ui/landing/Contact'
import Footer from '../ui/landing/Footer'

export default function Landing() {
    return (
        <div className="bg-gradient-to-br from-slate-900 via-indigo-900 to-black text-white min-h-screen">
            <Hero />
            <main className="max-w-7xl mx-auto px-6 py-12 space-y-28">
                <Problem />
                <Architecture />
                <Stats />
                <WorkerFeatures />
                <AIMonitoring />
                <Tracking />
                <HowItWorks />
                <DashboardPreviews />
                <SocialImpact />
                <Contact />
            </main>
            <Footer />
        </div>
    )
}
