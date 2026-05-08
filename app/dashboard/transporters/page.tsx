'use client'

import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { DashboardLayout } from '@/components/dashboard-layout'
import type { UserLocation } from '@/components/transporters-map'
import { MapPin, Navigation, Phone, Star, Truck } from 'lucide-react'

const TransportersMap = dynamic(() => import('@/components/transporters-map'), {
  ssr: false,
  loading: () => (
    <div
      className="h-[320px] w-full rounded-lg bg-gray-100 animate-pulse border border-gray-200"
      aria-hidden
    />
  ),
})

interface Transporter {
  id: string
  name: string
  phone: string
  vehicle: string
  latitude: number
  longitude: number
  available: boolean
  rating: number
}

export default function TransportersPage() {
  const [list, setList] = useState<Transporter[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null)
  const [geoLoading, setGeoLoading] = useState(false)
  const [geoHint, setGeoHint] = useState('')

  useEffect(() => {
    const run = async () => {
      try {
        const { data } = await api.get('/transporters')
        setList(data)
      } catch {
        setError('Impossible de charger la liste des transporteurs.')
      } finally {
        setLoading(false)
      }
    }
    run()
  }, [])

  const locateMe = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoHint('La géolocalisation n’est pas disponible sur ce navigateur.')
      return
    }
    setGeoLoading(true)
    setGeoHint('')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracyM: pos.coords.accuracy,
        })
        setGeoLoading(false)
      },
      (err) => {
        setGeoLoading(false)
        if (err.code === err.PERMISSION_DENIED) {
          setGeoHint('Permission refusée : autorisez la localisation pour le site (icône à gauche de la barre d’adresse).')
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setGeoHint('Position indisponible (GPS désactivé ou signal faible).')
        } else {
          setGeoHint('Délai dépassé ou erreur de localisation.')
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 25000,
        maximumAge: 0,
      },
    )
  }

  if (loading) {
    return (
      <DashboardLayout title="Transporteurs">
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent" />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title="Transporteurs">
      <div className="mb-6 flex items-center gap-2 text-sm text-secondary">
        <span>Tableau de bord</span>
        <span>/</span>
        <span className="text-primary font-medium">Transporteurs</span>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-danger text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="card p-3 overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 px-1 mb-3">
            <div>
              <p className="font-display font-bold text-primary">Carte des transporteurs</p>
              <p className="text-secondary text-xs mt-1 max-w-xl">
                Coordonnées en <strong>6 décimales</strong> (~1 m). Les points verts/gris sont la{' '}
                <strong>position enregistrée</strong> de chaque transporteur dans l’application (pas une
                adresse postale saisie).
              </p>
            </div>
            <button
              type="button"
              onClick={locateMe}
              disabled={geoLoading}
              className="btn-primary inline-flex items-center gap-2 text-sm py-2 px-4 shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Navigation className="w-4 h-4" aria-hidden />
              {geoLoading ? 'Localisation…' : 'Ma position'}
            </button>
          </div>
          {geoHint && (
            <p className="text-xs text-danger mb-2 px-1" role="status">
              {geoHint}
            </p>
          )}
          {userLocation && !geoHint && (
            <p className="text-xs text-success mb-2 px-1" role="status">
              Position affichée : précision GPS ≈ {Math.round(userLocation.accuracyM ?? 0)} m
            </p>
          )}
          <TransportersMap transporters={list} userLocation={userLocation} />
        </div>
        <div className="card">
          <h2 className="font-bold font-display text-primary mb-2">Légende</h2>
          <ul className="text-sm text-secondary space-y-2">
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-blue-600 border-2 border-white shadow" /> Vous (GPS)
            </li>
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-success" /> Transporteur disponible
            </li>
            <li className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-gray-300" /> Indisponible
            </li>
            <li className="flex items-center gap-2">
              <Star className="w-4 h-4 text-warning" /> Note moyenne
            </li>
          </ul>
          <p className="text-xs text-secondary mt-4 leading-relaxed">
            « Destination » d’une livraison se trouve sur la fiche de <strong>chaque demande</strong> (adresse
            d’arrivée). Ici, la carte montre surtout <strong>où se situe le transporteur</strong> pour le calcul
            de distance.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {list.map((t) => (
          <div
            key={t.id}
            className="card hover:shadow-md hover:border-accent/30 transition-all duration-200"
          >
            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <p className="font-display font-bold text-primary">{t.name}</p>
                <p className="text-sm text-secondary flex items-center gap-1 mt-1">
                  <Truck className="w-4 h-4" /> {t.vehicle}
                </p>
              </div>
              <span
                className={`text-xs font-semibold px-2 py-1 rounded-full ${
                  t.available ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {t.available ? 'Disponible' : 'Indisponible'}
              </span>
            </div>
            <div className="flex items-start gap-4 text-sm text-secondary mb-4">
              <span className="flex items-center gap-1 shrink-0">
                <Star className="w-4 h-4 text-warning" /> {t.rating.toFixed(1)}/5
              </span>
              <span className="flex items-start gap-1 min-w-0">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="font-mono text-xs break-all">
                  {t.latitude.toFixed(6)}, {t.longitude.toFixed(6)}
                </span>
              </span>
            </div>
            <p className="text-xs text-secondary mb-2 font-mono">{t.phone}</p>
            <a
              href={`tel:${t.phone.replace(/\s/g, '')}`}
              title={`Appeler ${t.name} au ${t.phone}`}
              className="btn-primary w-full inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Phone className="w-4 h-4" aria-hidden />
              Contacter
            </a>
            <p className="text-[11px] text-secondary mt-2 leading-snug">
              Ouvre l&apos;application téléphone ou VoIP par défaut (ex. Linphone).
            </p>
          </div>
        ))}
      </div>
    </DashboardLayout>
  )
}
