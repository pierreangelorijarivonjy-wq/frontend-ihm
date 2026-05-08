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

const loginSchema = z.object({
  username: z.string().min(2, 'Le nom d\'utilisateur est requis'),
  password: z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères'),
})

type LoginFormData = z.infer<typeof loginSchema>

export default function LoginPage() {
  const router = useRouter()
  const setAuth = useAuthStore((state) => state.setAuth)
  const [apiError, setApiError] = useState<string>('')
  const [isLoading, setIsLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginFormData) => {
    try {
      setIsLoading(true)
      setApiError('')

      const response = await api.post('/auth/login', data)
      const { user, access_token } = response.data

      setAuth(user, access_token)
      router.push('/dashboard')
    } catch (error: any) {
      setApiError(
        error.response?.data?.message || 'Erreur lors de la connexion, veuillez réessayer'
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="card">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold font-display text-primary mb-2">TransGo</h1>
        <p className="text-secondary">Connectez-vous à votre compte</p>
      </div>

      {apiError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
          <AlertCircle className="w-5 h-5 text-danger flex-shrink-0 mt-0.5" />
          <p className="text-danger text-sm">{apiError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div>
          <label className="form-label">Nom d'utilisateur</label>
          <input
            type="text"
            {...register('username')}
            placeholder="admin ou votre nom"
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

        <button type="submit" disabled={isLoading} className="btn-primary w-full">
          {isLoading ? 'Connexion en cours...' : 'Se connecter'}
        </button>
      </form>

      <div className="divider" />

      <p className="text-center text-secondary">
        Pas encore de compte ?{' '}
        <Link href="/register" className="text-accent font-semibold hover:underline">
          S'inscrire
        </Link>
      </p>
    </div>
  )
}
