'use client'

import { useEffect, useMemo } from 'react'
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Circle,
  Popup,
  useMap,
} from 'react-leaflet'
import { LatLngBounds } from 'leaflet'
import 'leaflet/dist/leaflet.css'

export type MapTransporter = {
  id: string
  name: string
  phone: string
  vehicle: string
  latitude: number
  longitude: number
  available: boolean
  rating: number
}

export type UserLocation = {
  lat: number
  lng: number
  /** Précision en mètres (GPS), si fournie par le navigateur */
  accuracyM?: number
}

type Props = {
  transporters: MapTransporter[]
  userLocation: UserLocation | null
}

function formatCoord(n: number) {
  return n.toFixed(6)
}

/** Recadre la carte quand les points ou la position changent */
function FitBounds({ bounds }: { bounds: LatLngBounds | null }) {
  const map = useMap()
  useEffect(() => {
    if (!bounds) return
    map.invalidateSize()
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 17, animate: true })
  }, [map, bounds])
  return null
}

function buildBounds(
  transporters: MapTransporter[],
  user: UserLocation | null,
): LatLngBounds | null {
  const pts: [number, number][] = [
    ...transporters.map((t) => [t.latitude, t.longitude] as [number, number]),
  ]
  if (user) {
    pts.push([user.lat, user.lng])
  }
  if (pts.length === 0) return null
  const b = new LatLngBounds(pts)
  const ne = b.getNorthEast()
  const sw = b.getSouthWest()
  if (ne.lat === sw.lat && ne.lng === sw.lng) {
    b.extend([ne.lat + 0.008, ne.lng + 0.008])
    b.extend([sw.lat - 0.008, sw.lng - 0.008])
  }
  return b
}

/** Carte OSM : transporteurs + optionnellement ta position GPS (haute précision). */
export default function TransportersMap({ transporters, userLocation }: Props) {
  const bounds = useMemo(
    () => buildBounds(transporters, userLocation),
    [transporters, userLocation],
  )

  const defaultCenter: [number, number] = [48.8566, 2.3522]
  const defaultZoom = transporters.length === 0 && !userLocation ? 5 : 12

  if (transporters.length === 0 && !userLocation) {
    return (
      <div className="h-[320px] w-full rounded-lg border border-dashed border-gray-200 bg-gray-50 flex flex-col items-center justify-center text-secondary text-sm px-4 text-center">
        <p>Aucun transporteur à afficher.</p>
        <p className="mt-2 text-xs">Utilisez « Ma position » pour centrer la carte sur vous.</p>
      </div>
    )
  }

  return (
    <MapContainer
      center={userLocation ? [userLocation.lat, userLocation.lng] : defaultCenter}
      zoom={defaultZoom}
      scrollWheelZoom
      className="h-[320px] w-full rounded-lg z-0 border border-gray-100 shadow-inner"
      style={{ minHeight: 320 }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {bounds && <FitBounds bounds={bounds} />}

      {userLocation && userLocation.accuracyM != null && userLocation.accuracyM > 5 && (
        <Circle
          center={[userLocation.lat, userLocation.lng]}
          radius={userLocation.accuracyM}
          pathOptions={{
            color: '#2563EB',
            fillColor: '#3B82F6',
            fillOpacity: 0.12,
            weight: 1,
          }}
        />
      )}

      {userLocation && (
        <CircleMarker
          center={[userLocation.lat, userLocation.lng]}
          radius={12}
          pathOptions={{
            color: '#1D4ED8',
            fillColor: '#2563EB',
            fillOpacity: 1,
            weight: 3,
          }}
        >
          <Popup>
            <div className="text-sm min-w-[200px]">
              <p className="font-semibold text-primary">Vous</p>
              <p className="text-xs font-mono text-secondary mt-1">
                {formatCoord(userLocation.lat)}°, {formatCoord(userLocation.lng)}°
              </p>
              {userLocation.accuracyM != null && (
                <p className="text-xs text-secondary mt-1">
                  Précision ≈ {Math.round(userLocation.accuracyM)} m (GPS)
                </p>
              )}
              <a
                href={`https://www.openstreetmap.org/?mlat=${userLocation.lat}&mlon=${userLocation.lng}#map=18/${userLocation.lat}/${userLocation.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent text-xs font-semibold mt-2 inline-block hover:underline"
              >
                Ouvrir dans OpenStreetMap (zoom précis)
              </a>
            </div>
          </Popup>
        </CircleMarker>
      )}

      {transporters.map((t) => (
        <CircleMarker
          key={t.id}
          center={[t.latitude, t.longitude]}
          radius={11}
          pathOptions={{
            color: t.available ? '#16A34A' : '#9CA3AF',
            fillColor: t.available ? '#16A34A' : '#9CA3AF',
            fillOpacity: 0.9,
            weight: 2,
          }}
        >
          <Popup>
            <div className="text-sm min-w-[200px]">
              <p className="font-semibold text-primary">{t.name}</p>
              <p className="text-[11px] text-secondary uppercase tracking-wide mt-0.5">
                Position actuelle (base)
              </p>
              <p className="text-secondary text-xs">{t.vehicle}</p>
              <p className="text-xs font-mono text-primary mt-2">
                {formatCoord(t.latitude)}°, {formatCoord(t.longitude)}°
              </p>
              <p className="text-xs mt-1">⭐ {t.rating.toFixed(1)}/5</p>
              <p className="text-xs text-secondary">
                {t.available ? 'Disponible' : 'Indisponible'}
              </p>
              <a
                href={`https://www.openstreetmap.org/?mlat=${t.latitude}&mlon=${t.longitude}#map=18/${t.latitude}/${t.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent text-xs font-semibold mt-2 inline-block hover:underline"
              >
                Voir sur la carte (zoom rue)
              </a>
              <a
                href={`tel:${t.phone.replace(/\s/g, '')}`}
                className="inline-block mt-2 text-accent font-semibold hover:underline"
              >
                Appeler
              </a>
            </div>
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  )
}
