import React from 'react'
import { CheckCircle2, Camera, UploadCloud, Clock } from 'lucide-react'

type Activity = { id: string; type: 'scan' | 'upload' | 'complete'; title: string; time: string }

const icons = {
    scan: Camera,
    upload: UploadCloud,
    complete: CheckCircle2,
}

export default function ActivityTimeline({ items }: { items: Activity[] }) {
    return (
        <div className="space-y-3">
            {items.map(it => {
                const Icon = icons[it.type]
                return (
                    <div key={it.id} className="flex items-start gap-3">
                        <div className="mt-1 grid h-9 w-9 place-items-center rounded-full bg-gray-100 shadow-sm dark:bg-gray-800">
                            <Icon size={16} className="text-gray-800 dark:text-white" />
                        </div>
                        <div className="flex-1">
                            <div className="flex items-center justify-between">
                                <p className="font-semibold text-gray-900 dark:text-white">{it.title}</p>
                                <p className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-300"><Clock size={12} />{it.time}</p>
                            </div>
                            <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">{it.type === 'scan' ? 'QR scan logged' : it.type === 'upload' ? 'Photo uploaded' : 'Task completed'}</p>
                        </div>
                    </div>
                )
            })}
        </div>
    )
}
