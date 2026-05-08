'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import api from '@/lib/api'
import { useAuthStore } from '@/store/auth.store'
import { DashboardLayout } from '@/components/dashboard-layout'
import { AlertCircle, CheckCircle, Clock, MapPin, Phone, Truck } from 'lucide-react'

interface RequestDetail {
  id: string
  type: string
  origin: string
  destination: string
  description?: string
  status: string
  scheduledAt: string
  price?: number
  transporter?: {
    id: string
    name: string
    phone: string
    vehicle: string
    rating: number
  }
}

const statusSteps = [
  { status: 'PENDING', label: 'En attente', icon: Clock },
  { status: 'CONFIRMED', label: 'Confirmée', icon: CheckCircle },
  { status: 'IN_TRANSIT', label: 'En cours', icon: Truck },
  { status: 'DELIVERED', label: 'Livrée', icon: CheckCircle },
]

export default function RequestDetailPage({ params }: { params: { id: string } }) {
  const user = useAuthStore((state) => state.user);
  const router = useRouter()
  const [request, setRequest] = useState<RequestDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string>('')
  const [transporters, setTransporters] = useState<any[]>([])
  const [selectedTransporter, setSelectedTransporter] = useState<string>('')
  const [price, setPrice] = useState<string>('')

  useEffect(() => {
    const fetchRequest = async () => {
      try {
        setIsLoading(true)
        const response = await api.get(`/requests/${params.id}`)
        setRequest(response.data)
        if (response.data.price) setPrice(response.data.price.toString())
      } catch (err: any) {
        setError('Impossible de charger les détails de la demande')
        console.error(err)
      } finally {
        setIsLoading(false)
      }
    }

    const fetchTransporters = async () => {
      try {
        const response = await api.get('/transporters')
        setTransporters(response.data)
      } catch (err) {
        console.error('Error fetching transporters')
      }
    }

    fetchRequest()
    if (user?.role === 'ADMIN') fetchTransporters()
  }, [params.id, user?.role])

  const handleCancel = async () => {
    if (!request) return

    if (confirm('Êtes-vous sûr de vouloir annuler cette demande ?')) {
      try {
        await api.patch(`/requests/${request.id}/cancel`)
        router.push('/dashboard/requests')
      } catch (err) {
        setError('Erreur lors de l\'annulation')
      }
    }
  }

  const handleConfirm = async () => {
    if (!selectedTransporter || !price) {
      setError('Veuillez sélectionner un transporteur et un prix')
      return
    }

    try {
      await api.patch(`/requests/${params.id}/assign/${selectedTransporter}`, {
        price: parseFloat(price)
      })
      window.location.reload()
    } catch (err: any) {
      setError('Erreur lors de la confirmation')
    }
  }

  const handleDelete = async () => {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette demande définitivement ?')) {
        try {
            await api.delete(`/requests/${params.id}`)
            router.push('/dashboard/requests')
        } catch (err) {
            setError('Erreur lors de la suppression')
        }
    }
  }

  const handleUpdateStatus = async (status: string) => {
      try {
          await api.patch(`/requests/${params.id}/status`, { status })
          window.location.reload()
      } catch (err) {
          setError('Erreur lors de la mise à jour du statut')
      }
  }

  const getStatusColor = (stepStatus: string) => {
    if (request?.status === 'CANCELLED') return 'text-gray-300'
    const statusOrder = ['PENDING', 'CONFIRMED', 'IN_TRANSIT', 'DELIVERED']
    const requestStatusIndex = statusOrder.indexOf(request?.status || '')
    const stepIndex = statusOrder.indexOf(stepStatus)

    if (requestStatusIndex < 0) return 'text-gray-300'
    if (stepIndex === requestStatusIndex) return 'text-accent'
    if (stepIndex < requestStatusIndex) return 'text-success'
    return 'text-gray-300'
  }

  if (isLoading) {
    return (
      <DashboardLayout title="Détail de la demande" showBack>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent" />
        </div>
      </DashboardLayout>
    )
  }

  if (!request) {
    return (
      <DashboardLayout title="Détail de la demande" showBack>
        <div className="card text-center py-16">
          <p className="text-secondary">Demande non trouvée</p>
        </div>
      </DashboardLayout>
    )
  }

  const isAdmin = user?.role === 'ADMIN';

  return (
    <DashboardLayout title="Détail de la demande" showBack>
      <div className="max-w-3xl">
        <nav className="mb-6 flex items-center gap-2 text-sm text-secondary" aria-label="Fil d'Ariane">
          <span>Tableau de bord</span>
          <span aria-hidden>/</span>
          <Link href="/dashboard/requests" className="hover:text-accent">
            {isAdmin ? 'Toutes les demandes' : 'Mes demandes'}
          </Link>
          <span aria-hidden>/</span>
          <span className="text-primary font-medium">Détail</span>
        </nav>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-danger flex-shrink-0 mt-0.5" />
            <p className="text-danger text-sm">{error}</p>
          </div>
        )}

        {/* Request Header */}
        <div className="card mb-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-sm text-secondary font-medium">{request.type}</p>
              <p className="text-2xl font-bold text-primary">Demande #{request.id.slice(0, 8)}</p>
            </div>
            <span className={`text-sm font-semibold px-4 py-2 rounded-full ${
              request.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
              request.status === 'CONFIRMED' ? 'bg-blue-100 text-blue-800' :
              request.status === 'IN_TRANSIT' ? 'bg-orange-100 text-orange-800' :
              request.status === 'DELIVERED' ? 'bg-green-100 text-green-800' :
              'bg-red-100 text-red-800'
            }`}>
              {request.status === 'PENDING' ? 'En attente' :
               request.status === 'CONFIRMED' ? 'Confirmée' :
               request.status === 'IN_TRANSIT' ? 'En cours' :
               request.status === 'DELIVERED' ? 'Livrée' :
               'Annulée'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 mt-6">
            <div>
              <p className="text-secondary text-sm mb-1">Date prévue</p>
              <p className="font-semibold text-primary">
                {new Date(request.scheduledAt).toLocaleDateString('fr-FR')}
              </p>
            </div>
            {request.price && (
              <div>
                <p className="text-secondary text-sm mb-1">Prix</p>
                <p className="font-semibold text-accent text-lg">{request.price}€</p>
              </div>
            )}
          </div>
        </div>

        {/* Admin Tools */}
        {isAdmin && (
            <div className="card mb-6 border-l-4 border-accent">
                <h3 className="font-bold text-primary mb-4 flex items-center gap-2">
                    <AlertCircle className="text-accent" size={20} />
                    Administration
                </h3>
                
                {request.status === 'PENDING' ? (
                    <div className="space-y-4 pt-2">
                        <p className="text-sm text-secondary">Confirmer la demande en assignant un transporteur et un prix :</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="form-label">Transporteur</label>
                                <select 
                                    className="form-input"
                                    value={selectedTransporter}
                                    onChange={(e) => setSelectedTransporter(e.target.value)}
                                >
                                    <option value="">Sélectionner...</option>
                                    {transporters.map(t => (
                                        <option key={t.id} value={t.id}>{t.name} ({t.vehicle})</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="form-label">Prix (€)</label>
                                <input 
                                    type="number" 
                                    className="form-input" 
                                    placeholder="0.00"
                                    value={price}
                                    onChange={(e) => setPrice(e.target.value)}
                                />
                            </div>
                        </div>
                        <button onClick={handleConfirm} className="btn-primary w-full">Confirmer et Envoyer au client</button>
                    </div>
                ) : (
                    <div className="space-y-4 pt-2">
                        <p className="text-sm text-secondary">Mettre à jour l'étape de livraison :</p>
                        <div className="flex flex-wrap gap-2">
                            <button onClick={() => handleUpdateStatus('IN_TRANSIT')} className={`btn-secondary text-xs ${request.status === 'IN_TRANSIT' ? 'bg-orange-100' : ''}`}>En cours</button>
                            <button onClick={() => handleUpdateStatus('DELIVERED')} className={`btn-secondary text-xs ${request.status === 'DELIVERED' ? 'bg-green-100' : ''}`}>Livrée</button>
                            <button onClick={() => handleUpdateStatus('CANCELLED')} className="btn-secondary text-xs text-danger">Annulée</button>
                        </div>
                    </div>
                )}
                
                <div className="mt-6 pt-4 border-t border-gray-100">
                    <button onClick={handleDelete} className="text-danger text-sm font-semibold hover:underline">Supprimer définitivement la demande</button>
                </div>
            </div>
        )}

        {/* Locations */}
        <div className="card mb-6">
          <h3 className="font-bold text-primary mb-4">Itinéraire</h3>

          <div className="space-y-4">
            <div className="flex gap-3">
              <MapPin className="w-5 h-5 text-accent flex-shrink-0 mt-1" />
              <div>
                <p className="text-secondary text-sm">Point de départ</p>
                <p className="font-semibold text-primary">{request.origin}</p>
              </div>
            </div>

            <div className="flex gap-3">
              <MapPin className="w-5 h-5 text-success flex-shrink-0 mt-1" />
              <div>
                <p className="text-secondary text-sm">Point de destination</p>
                <p className="font-semibold text-primary">{request.destination}</p>
              </div>
            </div>

            {request.description && (
              <div>
                <p className="text-secondary text-sm mb-2">Description</p>
                <p className="text-primary">{request.description}</p>
              </div>
            )}
          </div>
        </div>

        {/* Timeline */}
        <div className="card mb-6">
          <h3 className="font-bold text-primary mb-6">Progression</h3>

          {request.status === 'CANCELLED' ? (
            <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">
              Cette demande a été annulée.
            </div>
          ) : (
            <div className="space-y-4">
              {statusSteps.map((step, index) => {
                const Icon = step.icon
                const isActive = request.status === step.status
                const currentIdx = statusSteps.findIndex((s) => s.status === request.status)
                const isCompleted = currentIdx > index

                return (
                  <div key={step.status} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <Icon className={`w-6 h-6 ${getStatusColor(step.status)}`} />
                      {index < statusSteps.length - 1 && (
                        <div
                          className={`w-1 h-8 mt-2 ${
                            isCompleted ? 'bg-success' : 'bg-gray-200'
                          }`}
                        />
                      )}
                    </div>
                    <div className="pt-1">
                      <p
                        className={`font-semibold ${
                          isActive || isCompleted ? 'text-primary' : 'text-gray-300'
                        }`}
                      >
                        {step.label}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Transporter Info */}
        {request.transporter && (
          <div className="card mb-6 bg-blue-50 border-2 border-blue-200">
            <h3 className="font-bold text-primary mb-4">Informations du transporteur</h3>

            <div className="space-y-3">
              <div>
                <p className="text-secondary text-sm">Nom</p>
                <p className="font-semibold text-primary">{request.transporter.name}</p>
              </div>

              <div className="flex gap-4">
                <div>
                  <p className="text-secondary text-sm">Véhicule</p>
                  <p className="font-semibold text-primary flex items-center gap-2">
                    <Truck size={16} />
                    {request.transporter.vehicle}
                  </p>
                </div>

                <div>
                  <p className="text-secondary text-sm">Note</p>
                  <p className="font-semibold text-primary">⭐ {request.transporter.rating}/5</p>
                </div>
              </div>

              <div>
                <p className="text-secondary text-sm">Téléphone</p>
                <a
                  href={`tel:${request.transporter.phone}`}
                  className="font-semibold text-accent hover:underline flex items-center gap-2"
                >
                  <Phone size={16} />
                  {request.transporter.phone}
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          {request.status === 'PENDING' && !isAdmin && (
            <button
              onClick={handleCancel}
              className="btn-secondary flex-1"
            >
              Annuler la demande
            </button>
          )}
          <button
            onClick={() => router.back()}
            className="btn-secondary flex-1"
          >
            Retour
          </button>
        </div>
      </div>
    </DashboardLayout>
  )
}
