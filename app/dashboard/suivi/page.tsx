'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import api from '@/lib/api'
import { DashboardLayout } from '@/components/dashboard-layout'
import { AlertCircle, ArrowRight } from 'lucide-react'

interface RequestItem {
  id: string
  type: string
  origin: string
  destination: string
  status: string
  scheduledAt: string
}

const activeStatuses = ['PENDING', 'CONFIRMED', 'IN_TRANSIT']

export default function SuiviPage() {
  const [requests, setRequests] = useState<RequestItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const run = async () => {
      try {
        const { data } = await api.get('/requests/my')
        setRequests(
          (data as RequestItem[]).filter((r) => activeStatuses.includes(r.status)),
        )
      } catch {
        setError('Impossible de charger vos demandes en cours.')
      } finally {
        setLoading(false)
      }
    }
    run()
  }, [])

  const label = (s: string) => {
    const m: Record<string, string> = {
      PENDING: 'En attente',
      CONFIRMED: 'Confirmée',
      IN_TRANSIT: 'En cours',
      DELIVERED: 'Livrée',
      CANCELLED: 'Annulée',
    }
    return m[s] || s
  }

  if (loading) {
    return (
      <DashboardLayout title="Suivi">
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent" />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title="Suivi">
      <div className="mb-6 flex items-center gap-2 text-sm text-secondary">
        <span>Tableau de bord</span>
        <span>/</span>
        <span className="text-primary font-medium">Suivi</span>
      </div>

      <p className="text-secondary mb-6 max-w-2xl">
        Demandes actives (en attente, confirmées ou en cours). Pour l&apos;historique complet,{' '}
        <Link href="/dashboard/requests" className="text-accent font-semibold hover:underline">
          Mes demandes
        </Link>
        .
      </p>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-danger flex-shrink-0 mt-0.5" />
          <p className="text-danger text-sm">{error}</p>
        </div>
      )}

      {requests.length === 0 ? (
        <div className="card text-center py-16">
          <p className="text-secondary mb-4">Aucune demande en cours à suivre.</p>
          <Link href="/dashboard/new-request" className="btn-primary inline-block">
            Créer une demande
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <Link
              key={r.id}
              href={`/dashboard/requests/${r.id}`}
              className="card flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-accent/40 hover:shadow-md transition-all group"
            >
              <div>
                <p className="text-sm text-secondary font-medium">{r.type}</p>
                <p className="font-bold text-primary">{r.destination}</p>
                <p className="text-xs text-secondary mt-1">
                  {new Date(r.scheduledAt).toLocaleString('fr-FR')}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span
                  className={`badge text-sm ${
                    r.status === 'PENDING'
                      ? 'badge-warning'
                      : r.status === 'CONFIRMED'
                        ? 'badge-info'
                        : 'bg-orange-100 text-orange-800'
                  }`}
                >
                  {label(r.status)}
                </span>
                <ArrowRight className="w-5 h-5 text-accent opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </DashboardLayout>
  )
}
