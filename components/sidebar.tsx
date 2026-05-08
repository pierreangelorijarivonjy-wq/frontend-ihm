'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth.store'
import { LayoutDashboard, LogOut, Menu, Package, Plus, Settings, Truck, ClipboardList, MapPinned } from 'lucide-react'
import { useEffect, useState } from 'react'
import api from '@/lib/api'

export function Sidebar() {
  const router = useRouter()
  const { user, logout } = useAuthStore()
  const [isOpen, setIsOpen] = useState(false)
  const [requestCount, setRequestCount] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const { data } = await api.get('/requests/my')
        if (!cancelled) setRequestCount(Array.isArray(data) ? data.length : 0)
      } catch {
        if (!cancelled) setRequestCount(null)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const handleLogout = () => {
    logout()
    router.push('/login')
  }

  const isAdmin = user?.role === 'ADMIN'
  const navItems = [
    { label: 'Tableau de bord', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Nouvelle demande', href: '/dashboard/new-request', icon: Plus },
    {
      label: isAdmin ? 'Les demandes' : 'Mes demandes',
      href: '/dashboard/requests',
      icon: ClipboardList,
      badge: requestCount,
    },
    ...(isAdmin ? [
      { label: 'Transporteurs', href: '/dashboard/transporters', icon: Truck },
      { label: 'Suivi', href: '/dashboard/suivi', icon: MapPinned },
    ] : []),
    { label: 'Paramètres', href: '/dashboard/settings', icon: Settings },
  ]

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-primary text-white rounded-lg cursor-pointer"
        aria-label="Ouvrir le menu"
      >
        <Menu size={20} />
      </button>

      <aside
        className={`fixed top-0 left-0 bottom-0 w-[280px] bg-primary text-white p-6 overflow-y-auto transition-transform duration-300 z-40 md:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <Link
          href="/dashboard"
          className="flex items-center gap-2 mb-8 text-2xl font-bold font-display text-white hover:opacity-90 transition-opacity"
          onClick={() => setIsOpen(false)}
        >
          <Package className="w-8 h-8 text-accent" aria-hidden />
          TransGo
        </Link>

        <nav className="space-y-1 mb-8" aria-label="Navigation principale">
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Icon className="w-5 h-5 text-gray-300 shrink-0" aria-hidden />
                <span className="font-medium flex-1">{item.label}</span>
                {item.badge != null && item.badge > 0 && (
                  <span className="text-xs font-semibold bg-accent text-white px-2 py-0.5 rounded-full min-w-[1.5rem] text-center">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        <div className="absolute bottom-6 left-6 right-6">
          <div className="h-px bg-white/20 mb-4" />

          <div className="bg-white/10 rounded-lg p-4 mb-4">
            <p className="text-sm text-gray-300 mb-1">Connecté en tant que</p>
            <p className="font-semibold truncate">{user?.name}</p>
            <p className="text-xs text-gray-400 truncate">{user?.username}</p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-accent text-white rounded-lg font-medium hover:bg-red-600 transition-colors cursor-pointer"
          >
            <LogOut size={18} />
            Déconnexion
          </button>
        </div>
      </aside>

      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 md:hidden"
          onClick={() => setIsOpen(false)}
          role="presentation"
        />
      )}
    </>
  )
}
