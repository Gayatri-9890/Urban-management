import React from 'react'

export default function Footer() {
    return (
        <footer className="border-t border-slate-800/60 mt-12 py-6">
            <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between text-sm text-slate-400">
                <div>© {new Date().getFullYear()} Urban Waste Intelligence</div>
                <div className="space-x-4 mt-3 md:mt-0">
                    <a href="#" className="text-slate-400 hover:text-white">Privacy</a>
                    <a href="#" className="text-slate-400 hover:text-white">Terms</a>
                </div>
            </div>
        </footer>
    )
}
