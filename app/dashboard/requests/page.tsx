'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import api from '@/lib/api'
import { DashboardLayout } from '@/components/dashboard-layout'
import { AlertCircle } from 'lucide-react'

interface Request {
  id: string
  type: string
  origin: string
  destination: string
  status: string
  scheduledAt: string
  price?: number
  transporter?: {
    name: string
    phone: string
    vehicle: string
  }
}

export default function RequestsPage() {
  const [requests, setRequests] = useState<Request[]>([])
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    const fetchRequests = async () => {
      try {
        setIsLoading(true)
        const response = await api.get('/requests/my')
        setRequests(response.data)
      } catch (err: any) {
        setError('Erreur lors du chargement des demandes')
        console.error(err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchRequests()
  }, [])

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'badge badge-warning'
      case 'CONFIRMED':
        return 'badge badge-info'
      case 'IN_TRANSIT':
        return 'badge bg-orange-100 text-orange-800'
      case 'DELIVERED':
        return 'badge badge-success'
      case 'CANCELLED':
        return 'badge badge-danger'
      default:
        return 'badge badge-info'
    }
  }

  const getStatusLabel = (status: string) => {
    const labels: { [key: string]: string } = {
      PENDING: 'En attente',
      CONFIRMED: 'Confirmée',
      IN_TRANSIT: 'En cours',
      DELIVERED: 'Livrée',
      CANCELLED: 'Annulée',
    }
    return labels[status] || status
  }

  const filteredRequests = requests.filter((req) => {
    if (filter === 'pending') {
      return ['PENDING', 'CONFIRMED', 'IN_TRANSIT'].includes(req.status)
    }
    if (filter === 'completed') {
      return ['DELIVERED', 'CANCELLED'].includes(req.status)
    }
    return true
  })

  const countAll = requests.length
  const countPending = requests.filter((r) =>
    ['PENDING', 'CONFIRMED', 'IN_TRANSIT'].includes(r.status),
  ).length
  const countCompleted = requests.filter((r) =>
    ['DELIVERED', 'CANCELLED'].includes(r.status),
  ).length

  if (isLoading) {
    return (
      <DashboardLayout title="Mes demandes">
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent" />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title="Mes demandes">
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-danger flex-shrink-0 mt-0.5" />
          <p className="text-danger text-sm">{error}</p>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6 border-b border-gray-200">
        {[
          { value: 'all' as const, label: 'Toutes', count: countAll },
          { value: 'pending' as const, label: 'En cours', count: countPending },
          { value: 'completed' as const, label: 'Terminées', count: countCompleted },
        ].map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setFilter(tab.value)}
            className={`px-4 py-3 font-medium transition-colors cursor-pointer ${
              filter === tab.value
                ? 'text-accent border-b-2 border-accent'
                : 'text-secondary hover:text-primary'
            }`}
          >
            {tab.label}
            <span className="ml-2 text-sm">({tab.count})</span>
          </button>
        ))}
      </div>

      {/* Requests List */}
      {filteredRequests.length > 0 ? (
        <div className="grid grid-cols-1 gap-4">
          {filteredRequests.map((request) => (
            <Link
              key={request.id}
              href={`/dashboard/requests/${request.id}`}
              className="card hover:shadow-md hover:border-accent transition-all cursor-pointer"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-sm text-secondary font-medium">{request.type}</p>
                  <p className="font-bold text-primary">{request.destination}</p>
                </div>
                <span className={getStatusBadgeColor(request.status)}>
                  {getStatusLabel(request.status)}
                </span>
              </div>

              <p className="text-sm text-secondary mb-3">📍 De: {request.origin}</p>

              <div className="flex items-center justify-between">
                <p className="text-xs text-secondary">
                  {new Date(request.scheduledAt).toLocaleDateString('fr-FR')} à{' '}
                  {new Date(request.scheduledAt).toLocaleTimeString('fr-FR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
                {request.price && <p className="font-semibold text-accent">{request.price}€</p>}
              </div>

              {request.transporter && (
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <p className="text-sm text-secondary">
                    <strong>Transporteur:</strong> {request.transporter.name}
                  </p>
                </div>
              )}
            </Link>
          ))}
        </div>
      ) : (
        <div className="card text-center py-16">
          <p className="text-secondary text-lg mb-4">Aucune demande pour cette catégorie</p>
          <Link href="/dashboard/new-request" className="btn-primary">
            Créer une demande
          </Link>
        </div>
      )}
    </DashboardLayout>
  )
}
