import React, { useState } from 'react'

type Props = {
  label: string
  value?: string
  onSave?: (v: string) => void
  type?: string
}

export default function EditableField({ label, value = '', onSave, type = 'text' }: Props) {
  const [editing, setEditing] = useState(false)
  const [val, setVal] = useState(value)

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-900 dark:text-white">{label}</p>
        <button onClick={() => setEditing(!editing)} className="text-xs font-medium text-blue-700 hover:text-blue-800 dark:text-blue-300 dark:hover:text-blue-200">
          {editing ? 'Cancel' : 'Edit'}
        </button>
      </div>
      <div className="flex items-center gap-3">
        {editing ? (
          <>
            <input type={type} value={val} onChange={e => setVal(e.target.value)} className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white" />
            <button onClick={() => { onSave?.(val); setEditing(false) }} className="rounded-xl bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700">Save</button>
          </>
        ) : (
          <p className="text-sm text-gray-700 dark:text-gray-300">{val || <span className="text-gray-500 dark:text-gray-300">Not set</span>}</p>
        )}
      </div>
    </div>
  )
}
