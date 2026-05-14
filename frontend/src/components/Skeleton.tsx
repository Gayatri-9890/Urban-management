import React from 'react'

export function SkeletonLine({ width = '100%', height = 12 }: { width?: string | number; height?: number }) {
    const w = typeof width === 'number' ? `${width}px` : width
    return <div style={{ width: w, height }} className={`animate-pulse rounded bg-slate-200 dark:bg-white/10`} />
}

export default function SkeletonCard() {
    return (
        <div className="animate-pulse space-y-3 rounded-2xl bg-white/60 p-4 dark:bg-white/6">
            <div style={{ height: 24 }} className="w-32 rounded bg-slate-200 dark:bg-white/10" />
            <div style={{ height: 144 }} className="rounded bg-slate-200 dark:bg-white/10" />
        </div>
    )
}
