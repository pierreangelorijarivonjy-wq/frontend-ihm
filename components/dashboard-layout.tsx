'use client'

import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth.store'
import { Sidebar } from '@/components/sidebar'
import { Topbar } from '@/components/topbar'
import { useEffect, useState } from 'react'

interface DashboardLayoutProps {
  children: React.ReactNode
  title: string
  showBack?: boolean
  action?: {
    label: string
    onClick: () => void
  }
}

export function DashboardLayout({
  children,
  title,
  showBack = false,
  action,
}: DashboardLayoutProps) {
  const router = useRouter()
  const user = useAuthStore((s) => s.user)
  const token = useAuthStore((s) => s.token)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const p = useAuthStore.persist
    if (!p) {
      setHydrated(true)
      return
    }
    const finish = () => setHydrated(true)
    const unsub = p.onFinishHydration(finish)
    if (p.hasHydrated?.()) {
      finish()
    }
    return unsub
  }, [])

  useEffect(() => {
    if (!hydrated) return
    const hasToken =
      !!token ||
      (typeof window !== 'undefined' && !!localStorage.getItem('token'))
    if (!user && !hasToken) {
      router.replace('/login')
    }
  }, [hydrated, user, token, router])

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent" />
      </div>
    )
  }

  const hasToken =
    !!token ||
    (typeof window !== 'undefined' && !!localStorage.getItem('token'))
  if (!user && !hasToken) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent" />
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />

      <div className="flex-1 flex flex-col md:ml-[280px] overflow-hidden">
        <Topbar title={title} showBack={showBack} action={action} />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  )
}
