'use client'

import { useRouter } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'

interface TopbarProps {
  title: string
  showBack?: boolean
  action?: {
    label: string
    onClick: () => void
  }
}

export function Topbar({ title, showBack = false, action }: TopbarProps) {
  const router = useRouter()

  return (
    <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
      <div className="flex items-center gap-4">
        {showBack && (
          <button
            onClick={() => router.back()}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronLeft size={20} className="text-text" />
          </button>
        )}
        <h1 className="text-2xl font-bold font-display text-primary">{title}</h1>
      </div>

      {action && (
        <button
          onClick={action.onClick}
          className="btn-primary"
        >
          {action.label}
        </button>
      )}
    </div>
  )
}
