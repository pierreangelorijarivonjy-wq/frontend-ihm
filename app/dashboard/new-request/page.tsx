'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import api from '@/lib/api'
import { DashboardLayout } from '@/components/dashboard-layout'
import { AlertCircle } from 'lucide-react'

const createRequestSchema = z.object({
  type: z.enum(['DEMENAGEMENT', 'TRANSPORT', 'LIVRAISON'], {
    errorMap: () => ({ message: 'Sélectionnez un type de demande' }),
  }),
  origin: z.string().min(5, 'Adresse de départ invalide'),
  destination: z.string().min(5, 'Adresse de destination invalide'),
  description: z.string().optional(),
  vehicleType: z.string().min(1, 'Choisissez un type de véhicule'),
  estimatedWeightKg: z.coerce
    .number({ invalid_type_error: 'Indiquez un poids estimé' })
    .min(0.1, 'Le poids doit être au moins 0,1 kg'),
  scheduledAt: z.string().refine((date) => new Date(date) > new Date(), {
    message: 'La date doit être dans le futur',
  }),
})

type CreateRequestFormData = z.infer<typeof createRequestSchema>

const requestTypes = [
  { value: 'DEMENAGEMENT' as const, label: 'Déménagement', emoji: '🏠' },
  { value: 'TRANSPORT' as const, label: 'Transport', emoji: '📦' },
  { value: 'LIVRAISON' as const, label: 'Livraison', emoji: '🚚' },
]

const vehicleOptions = [
  { value: '', label: 'Sélectionner…' },
  { value: 'Van 2x1', label: 'Fourgon 2×1' },
  { value: 'Van 3x2', label: 'Fourgon 3×2' },
  { value: 'Truck 4x2', label: 'Camion 4×2' },
  { value: 'Truck 6x2', label: 'Camion 6×2' },
  { value: 'Autre', label: 'Autre (préciser en description)' },
]

export default function NewRequestPage() {
  const router = useRouter()
  const [apiError, setApiError] = useState<string>('')
  const [isLoading, setIsLoading] = useState(false)
  const [step, setStep] = useState<'type' | 'details' | 'confirmation'>('type')
  const [confirmationData, setConfirmationData] = useState<{
    request: Record<string, unknown>
    transporters: unknown[]
  } | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    reset,
  } = useForm<CreateRequestFormData>({
    resolver: zodResolver(createRequestSchema),
    defaultValues: {
      type: 'TRANSPORT',
      vehicleType: '',
      estimatedWeightKg: undefined,
    },
  })

  const watchType = watch('type')

  const selectType = (value: CreateRequestFormData['type']) => {
    setValue('type', value, { shouldValidate: true })
    setStep('details')
  }

  const onSubmit = async (data: CreateRequestFormData) => {
    try {
      setIsLoading(true)
      setApiError('')

      const response = await api.post('/requests', {
        type: data.type,
        origin: data.origin,
        destination: data.destination,
        description: data.description || undefined,
        vehicleType: data.vehicleType,
        estimatedWeightKg: data.estimatedWeightKg,
        scheduledAt: new Date(data.scheduledAt).toISOString(),
      })

      const newRequest = response.data

      const transportersResponse = await api.get(
        '/transporters/nearest?lat=48.8566&lng=2.3522&radius=15',
      )

      setConfirmationData({
        request: newRequest,
        transporters: transportersResponse.data,
      })

      setStep('confirmation')
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string | string[] } } }
      const msg = err.response?.data?.message
      const text = Array.isArray(msg) ? msg.join(', ') : msg
      setApiError(text || 'Erreur lors de la création de la demande')
    } finally {
      setIsLoading(false)
    }
  }

  const handleAssignTransporter = async (transporterId: string, price: number) => {
    if (!confirmationData) return
    try {
      setIsLoading(true)
      await api.patch(
        `/requests/${confirmationData.request.id as string}/assign/${transporterId}`,
        { price },
      )
      router.push('/dashboard/requests')
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } }
      setApiError(err.response?.data?.message || 'Erreur lors de l\'assignation du transporteur')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <DashboardLayout title="Nouvelle demande" showBack>
      <div className="max-w-2xl">
        <nav className="mb-6 flex items-center gap-2 text-sm text-secondary" aria-label="Fil d'Ariane">
          <span>Tableau de bord</span>
          <span aria-hidden>/</span>
          <span className="text-primary font-medium">Nouvelle demande</span>
        </nav>

        {apiError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-danger flex-shrink-0 mt-0.5" />
            <p className="text-danger text-sm">{apiError}</p>
          </div>
        )}

        {step === 'type' && (
          <div className="card">
            <h2 className="font-bold font-display text-primary mb-6">
              Quel type de service demandez-vous ?
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {requestTypes.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => selectType(t.value)}
                  className={`p-6 border-2 rounded-xl transition-all duration-200 cursor-pointer text-left hover:border-accent hover:shadow-md ${
                    watchType === t.value ? 'border-accent bg-red-50/50' : 'border-gray-200'
                  }`}
                >
                  <div className="text-4xl mb-3" aria-hidden>
                    {t.emoji}
                  </div>
                  <p className="font-semibold text-primary">{t.label}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 'details' && (
          <form onSubmit={handleSubmit(onSubmit)} className="card space-y-5">
            <input type="hidden" {...register('type')} />

            <div>
              <label className="form-label">Adresse de départ</label>
              <input
                type="text"
                {...register('origin')}
                placeholder="Ex. 123 rue de Rivoli, Paris 75004"
                className="form-input"
                autoComplete="street-address"
              />
              {errors.origin && <p className="form-error">{errors.origin.message}</p>}
            </div>

            <div>
              <label className="form-label">Adresse d&apos;arrivée</label>
              <input
                type="text"
                {...register('destination')}
                placeholder="Ex. 456 avenue des Champs-Élysées, Paris 75008"
                className="form-input"
              />
              {errors.destination && (
                <p className="form-error">{errors.destination.message}</p>
              )}
            </div>

            <div>
              <label className="form-label">Date et heure</label>
              <input
                type="datetime-local"
                {...register('scheduledAt')}
                className="form-input"
              />
              {errors.scheduledAt && (
                <p className="form-error">{errors.scheduledAt.message}</p>
              )}
            </div>

            <div>
              <label className="form-label">Type de véhicule souhaité</label>
              <select {...register('vehicleType')} className="form-input cursor-pointer">
                {vehicleOptions.map((o) => (
                  <option key={o.value || 'empty'} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              {errors.vehicleType && (
                <p className="form-error">{errors.vehicleType.message}</p>
              )}
            </div>

            <div>
              <label className="form-label">Poids estimé (kg)</label>
              <input
                type="number"
                step="0.1"
                min={0.1}
                {...register('estimatedWeightKg')}
                placeholder="Ex. 120"
                className="form-input"
              />
              {errors.estimatedWeightKg && (
                <p className="form-error">{errors.estimatedWeightKg.message}</p>
              )}
            </div>

            <div>
              <label className="form-label">Description (optionnel)</label>
              <textarea
                {...register('description')}
                placeholder="Détails sur le déménagement, accès, étage, etc."
                rows={4}
                className="form-input resize-none"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  reset()
                  setStep('type')
                }}
                className="btn-secondary flex-1 cursor-pointer"
              >
                Retour
              </button>
              <button type="submit" disabled={isLoading} className="btn-primary flex-1 cursor-pointer">
                {isLoading ? 'Création...' : 'Créer la demande'}
              </button>
            </div>
          </form>
        )}

        {step === 'confirmation' && confirmationData && (
          <div className="space-y-6">
            <div className="card bg-green-50 border-2 border-success/40">
              <div className="flex items-start gap-4 mb-4">
                <div className="text-4xl" aria-hidden>
                  ✅
                </div>
                <div>
                  <h2 className="font-bold text-primary text-lg">Demande créée avec succès</h2>
                  <p className="text-secondary text-sm mt-1">
                    Référence :{' '}
                    <code className="font-mono text-primary bg-white px-2 py-0.5 rounded">
                      {String(confirmationData.request.id)}
                    </code>
                  </p>
                </div>
              </div>
            </div>

            <div className="card">
              <h3 className="font-bold text-primary mb-4">Résumé</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <span className="text-secondary">Type</span>
                  <span className="font-medium text-primary text-right">
                    {String(confirmationData.request.type)}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-secondary">Départ</span>
                  <span className="font-medium text-primary text-right">
                    {String(confirmationData.request.origin)}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-secondary">Destination</span>
                  <span className="font-medium text-primary text-right">
                    {String(confirmationData.request.destination)}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-secondary">Véhicule</span>
                  <span className="font-medium text-primary text-right">
                    {String(confirmationData.request.vehicleType ?? '—')}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-secondary">Poids estimé</span>
                  <span className="font-medium text-primary text-right">
                    {confirmationData.request.estimatedWeightKg != null
                      ? `${confirmationData.request.estimatedWeightKg} kg`
                      : '—'}
                  </span>
                </div>
              </div>
            </div>

            <div className="card">
              <h3 className="font-bold text-primary mb-4">Transporteurs disponibles (tri par distance)</h3>
              <div className="space-y-3">
                {(confirmationData.transporters as Array<{
                  id: string
                  name: string
                  vehicle: string
                  rating: number
                  distance?: number
                }>).length > 0 ? (
                  (confirmationData.transporters as Array<{
                    id: string
                    name: string
                    vehicle: string
                    rating: number
                    distance?: number
                  }>).map((transporter) => (
                    <div
                      key={transporter.id}
                      className="p-4 border border-gray-200 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-accent/50 transition-colors"
                    >
                      <div>
                        <p className="font-semibold text-primary">{transporter.name}</p>
                        <p className="text-sm text-secondary">{transporter.vehicle}</p>
                        <p className="text-sm text-secondary">⭐ {transporter.rating}/5</p>
                        {transporter.distance != null && (
                          <p className="text-sm text-accent font-medium">
                            📍 {transporter.distance} km
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAssignTransporter(transporter.id, 50)}
                        disabled={isLoading}
                        className="btn-primary text-sm shrink-0 cursor-pointer"
                      >
                        Choisir
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-secondary text-center py-8">
                    Aucun transporteur disponible dans votre secteur
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="btn-secondary w-full cursor-pointer"
            >
              Retour au tableau de bord
            </button>
          </div>
        )}
      </div>
    </DashboardLayout>
  )
}
