import React, { useState } from 'react'
import { Bell, Lock, User } from 'lucide-react'
import Modal from '../Modal'
import { toast } from 'react-toastify'

type Props = {
  name: string
  role: string
  id?: string
  avatarUrl?: string
  status?: 'Active' | 'Suspended'
  lastLogin?: string
}

export default function ProfileCard({ name, role, id, avatarUrl, status = 'Active', lastLogin }: Props) {
  const initials = name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
  const [open, setOpen] = useState(false)

  function handleChangePassword(oldP: string, newP: string) {
    console.log('change password', oldP, newP)
    toast.success('Password updated')
    setOpen(false)
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 text-gray-900 shadow-md dark:border-gray-700 dark:bg-gray-900 dark:text-white">
      <div className="flex items-center gap-4">
        <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-gray-100 text-2xl font-semibold text-gray-900 shadow-md dark:bg-gray-800 dark:text-white">
          {avatarUrl ? <img src={avatarUrl} alt={name} className="h-full w-full rounded-xl object-cover" /> : initials}
        </div>
        <div className="flex-1">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">{name}</p>
              <p className="text-sm text-gray-500 dark:text-gray-300">{role} · {id?.slice(0, 8)}</p>
            </div>
            <div className={`rounded-full px-3 py-1 text-xs font-semibold ${status === 'Active' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-100' : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100'}`}>{status}</div>
          </div>
          <div className="mt-3 grid gap-2 sm:flex sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 text-sm text-gray-700 dark:text-gray-300">
              <User size={16} /> <span className="font-medium">ID</span> <span>{id}</span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-gray-200 px-3 py-2 text-sm font-semibold text-gray-800 shadow-md hover:bg-gray-300 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"><Lock size={14} /> Change password</button>
              <button onClick={() => toast.info('Notifications toggled')} className="inline-flex items-center gap-2 rounded-xl bg-gray-200 px-3 py-2 text-sm font-semibold text-gray-800 shadow-md hover:bg-gray-300 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"><Bell size={14} /> Notifications</button>
            </div>
          </div>
          {lastLogin && <p className="mt-3 text-xs text-gray-500 dark:text-gray-300">Last login: {lastLogin}</p>}
        </div>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Change password">
        <form onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget as HTMLFormElement); handleChangePassword(f.get('old') as string, f.get('new') as string) }}>
          <div className="grid gap-3">
            <input name="old" placeholder="Old password" type="password" className="rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-900 outline-none" />
            <input name="new" placeholder="New password" type="password" className="rounded-xl border border-gray-200 px-3 py-2 text-sm text-gray-900 outline-none" />
            <div className="flex justify-end">
              <button type="submit" className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">Save</button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}
