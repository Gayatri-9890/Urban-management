import React from 'react'

type Props = {
  size?: number
  stroke?: number
  progress: number // 0-100
  color?: string
}

export default function CircularProgress({ size = 120, stroke = 10, progress, color = '#10B981' }: Props) {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const dash = (progress / 100) * circumference

  return (
    <div style={{ width: size, height: size }} className="relative">
      <svg width={size} height={size} className="transform -rotate-90">
        <defs>
          <linearGradient id="cg" x1="0%" x2="100%">
            <stop offset="0%" stopColor={color} stopOpacity="0.9" />
            <stop offset="100%" stopColor={color} stopOpacity="0.6" />
          </linearGradient>
        </defs>
        <circle cx={size/2} cy={size/2} r={radius} strokeWidth={stroke} stroke="#e6edf3" fill="none" />
        <circle cx={size/2} cy={size/2} r={radius} strokeWidth={stroke} stroke="url(#cg)" fill="none" strokeLinecap="round" strokeDasharray={`${dash} ${circumference - dash}`} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">
        <div className="text-center">
          <p className="text-2xl font-semibold text-gray-900 dark:text-white">{Math.round(progress)}%</p>
          <p className="text-xs text-gray-500 dark:text-gray-300">Compliance</p>
        </div>
      </div>
    </div>
  )
}
