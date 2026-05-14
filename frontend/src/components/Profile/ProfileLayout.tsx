import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import ProfileCard from './ProfileCard'
import EditableField from './EditableField'
import { Moon, Sun } from 'lucide-react'
import { api, getStoredUser, setStoredUser } from '../../lib/auth'

type Props = {
  role: string
}

export default function ProfileLayout({ role }: Props) {
  const [user, setUser] = useState<any>(() => getStoredUser() || {})

  useEffect(() => {
    api.get('/me').then(res => {
      setUser(res.data)
      setStoredUser(res.data)
    }).catch(() => undefined)
  }, [])

  const displayName = user?.name || user?.email || 'User'
  const displayRole = user?.role || role
  const displayZone = user?.zoneName || user?.assignedZone || 'Zone pending'

  return (
    <motion.section initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.36 }}>
      <div className="grid items-stretch gap-6 md:grid-cols-3">
        <div className="md:col-span-1">
          <ProfileCard name={displayName} role={`${displayRole} | ${displayZone} Zone`} id={String(user?.id || '-')} status="Active" lastLogin="Current session" />
          <div className="mt-4 space-y-3 rounded-xl border border-gray-200 bg-white p-4 text-gray-900 shadow-md dark:border-gray-700 dark:bg-gray-900 dark:text-white">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-gray-900 dark:text-white">Preferences</p>
              <div className="flex items-center gap-2">
                <button className="rounded-lg bg-gray-200 p-2 text-gray-800 hover:bg-gray-300 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"><Sun size={16} /></button>
                <button className="rounded-lg bg-gray-200 p-2 text-gray-800 hover:bg-gray-300 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"><Moon size={16} /></button>
              </div>
            </div>
            <div className="mt-3">
              <label className="flex items-center gap-3">
                <input type="checkbox" defaultChecked className="h-4 w-4 rounded" />
                <span className="text-sm text-gray-700 dark:text-gray-300">Receive email notifications</span>
              </label>
            </div>
          </div>
        </div>

        <div className="space-y-4 md:col-span-2">
          <motion.div whileHover={{ y: -4 }} className="rounded-xl border border-gray-200 bg-white p-6 text-gray-900 shadow-md dark:border-gray-700 dark:bg-gray-900 dark:text-white">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Account</h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-300">Authenticated municipal account details</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <EditableField label="Full name" value={displayName} onSave={(v) => console.log('save name', v)} />
              <EditableField label="Email" value={user?.email || '-'} onSave={(v) => console.log('save email', v)} type="email" />
              <EditableField label="Phone" value={user?.phone || '-'} onSave={(v) => console.log('save phone', v)} />
              <EditableField label="Zone" value={displayZone} onSave={(v) => console.log('save zone', v)} />
            </div>
          </motion.div>
        </div>
      </div>
    </motion.section>
  )
}
