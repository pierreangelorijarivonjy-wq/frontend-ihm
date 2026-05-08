'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AlertCircle } from 'lucide-react'
import api from '@/lib/api'
import { useAuthStore } from '@/store/auth.store'

const registerSchema = z
  .object({
    name: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
    username: z.string().min(2, 'Le nom d\'utilisateur doit contenir au moins 2 caractères'),
    password: z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  })

type RegisterFormData = z.infer<typeof registerSchema>

export default function RegisterPage() {
  const router = useRouter()
  const setAuth = useAuthStore((state) => state.setAuth)
  const [apiError, setApiError] = useState<string>('')
  const [isLoading, setIsLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  })

  const onSubmit = async (data: RegisterFormData) => {
    try {
      setIsLoading(true)
      setApiError('')

      const response = await api.post('/auth/register', {
        name: data.name,
        username: data.username,
        password: data.password,
      })

      const { user, access_token } = response.data

      setAuth(user, access_token)
      router.push('/dashboard')
    } catch (error: any) {
      setApiError(
        error.response?.data?.message || 'Erreur lors de l\'inscription, veuillez réessayer'
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="card">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold font-display text-primary mb-2">TransGo</h1>
        <p className="text-secondary">Créez votre compte</p>
      </div>

      {apiError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
          <AlertCircle className="w-5 h-5 text-danger flex-shrink-0 mt-0.5" />
          <p className="text-danger text-sm">{apiError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div>
          <label className="form-label">Nom complet</label>
          <input
            type="text"
            {...register('name')}
            placeholder="Jean Dupont"
            className="form-input"
          />
          {errors.name && <p className="form-error">{errors.name.message}</p>}
        </div>

        <div>
          <label className="form-label">Nom d'utilisateur</label>
          <input
            type="text"
            {...register('username')}
            placeholder="johndoe"
            className="form-input"
          />
          {errors.username && <p className="form-error">{errors.username.message}</p>}
        </div>

        <div>
          <label className="form-label">Mot de passe</label>
          <input
            type="password"
            {...register('password')}
            placeholder="••••••••"
            className="form-input"
          />
          {errors.password && <p className="form-error">{errors.password.message}</p>}
        </div>

        <div>
          <label className="form-label">Confirmer le mot de passe</label>
          <input
            type="password"
            {...register('confirmPassword')}
            placeholder="••••••••"
            className="form-input"
          />
          {errors.confirmPassword && (
            <p className="form-error">{errors.confirmPassword.message}</p>
          )}
        </div>

        <button type="submit" disabled={isLoading} className="btn-primary w-full">
          {isLoading ? 'Inscription en cours...' : 'S\'inscrire'}
        </button>
      </form>

      <div className="divider" />

      <p className="text-center text-secondary">
        Déjà inscrit ?{' '}
        <Link href="/login" className="text-accent font-semibold hover:underline">
          Se connecter
        </Link>
      </p>
    </div>
  )
}
