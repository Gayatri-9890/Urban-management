import React, { useEffect, useState } from 'react'
import { Bell, ChevronDown } from 'lucide-react'
import { api, getStoredUser, setStoredUser } from '../lib/auth'

export default function TopNavbar() {
  const [user, setUser] = useState<any>(() => getStoredUser())

  useEffect(() => {
    api.get('/auth/me').then(res => {
      setUser(res.data)
      setStoredUser(res.data)
    }).catch(() => undefined)
  }, [])

  return (
    <div className="flex items-center justify-end gap-4 px-4 py-3"> 
      <button className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/6"> 
        <Bell />
        <span className="absolute -top-1 -right-1 inline-flex h-3 w-3 items-center justify-center rounded-full bg-rose-500 text-white text-[10px]">3</span>
      </button>
      <div className="flex items-center gap-2 rounded-full bg-white/60 px-3 py-1 shadow-sm dark:bg-white/6">
        <div className="h-8 w-8 rounded-full bg-slate-200 text-slate-700 grid place-items-center dark:bg-white/8">P</div>
        <div className="hidden flex-col text-sm leading-none md:flex">
          <span className="font-semibold text-slate-900 dark:text-white">{user?.name || user?.email || 'User'}</span>
          <span className="text-xs text-slate-500 dark:text-slate-400 capitalize">{user?.role || 'Role'} | {user?.zoneName || 'Zone pending'} Zone</span>
        </div>
        <ChevronDown />
      </div>
    </div>
  )
}
