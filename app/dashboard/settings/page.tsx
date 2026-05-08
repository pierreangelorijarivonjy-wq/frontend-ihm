'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import api from '@/lib/api'
import { DashboardLayout } from '@/components/dashboard-layout'
import { useAuthStore } from '@/store/auth.store'
import { AlertCircle, CheckCircle2 } from 'lucide-react'

const profileSchema = z.object({
  name: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
  username: z.string().min(2, 'Le nom d\'utilisateur doit contenir au moins 2 caractères'),
})

type ProfileForm = z.infer<typeof profileSchema>

export default function SettingsPage() {
  const setAuth = useAuthStore((s) => s.setAuth)
  const token = useAuthStore((s) => s.token)
  const [isLoading, setIsLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [loadError, setLoadError] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
  })

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/users/me')
        reset({
          name: data.name,
          username: data.username,
        })
      } catch {
        setLoadError('Impossible de charger votre profil.')
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [reset])

  const onSubmit = async (data: ProfileForm) => {
    setMessage('')
    try {
      const { data: updated } = await api.patch('/users/me', data)
      if (token) {
        setAuth(
          {
            id: updated.id,
            username: updated.username,
            name: updated.name,
            role: updated.role,
          },
          token,
        )
      }
      setMessage('Profil mis à jour.')
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string | string[] } } }
      const m = e.response?.data?.message
      setMessage(
        typeof m === 'string' ? m : Array.isArray(m) ? m.join(', ') : 'Mise à jour impossible.',
      )
    }
  }

  if (isLoading) {
    return (
      <DashboardLayout title="Paramètres">
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent" />
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout title="Paramètres">
      <div className="mb-6 flex items-center gap-2 text-sm text-secondary">
        <span>Tableau de bord</span>
        <span>/</span>
        <span className="text-primary font-medium">Paramètres</span>
      </div>

      <div className="max-w-2xl">
        {loadError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-danger flex-shrink-0 mt-0.5" />
            <p className="text-danger text-sm">{loadError}</p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="card">
          <h2 className="font-bold text-primary font-display text-xl mb-6">Profil utilisateur</h2>

          {message && (
            <div
              className={`mb-4 p-3 rounded-lg text-sm flex items-start gap-2 ${
                message === 'Profil mis à jour.'
                  ? 'bg-green-50 border border-green-200 text-green-800'
                  : 'bg-red-50 border border-red-200 text-danger'
              }`}
            >
              {message === 'Profil mis à jour.' ? (
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              )}
              {message}
            </div>
          )}

          <div className="space-y-5">
            <div>
              <label className="form-label" htmlFor="settings-name">
                Nom complet
              </label>
              <input
                id="settings-name"
                type="text"
                {...register('name')}
                className="form-input"
                autoComplete="name"
              />
              {errors.name && <p className="form-error">{errors.name.message}</p>}
            </div>

            <div>
              <label className="form-label" htmlFor="settings-username">
                Nom d'utilisateur
              </label>
              <input
                id="settings-username"
                type="text"
                {...register('username')}
                className="form-input"
                autoComplete="username"
              />
              {errors.username && <p className="form-error">{errors.username.message}</p>}
            </div>

            <button type="submit" disabled={isSubmitting} className="btn-primary cursor-pointer">
              {isSubmitting ? 'Enregistrement…' : 'Enregistrer les modifications'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  )
}
