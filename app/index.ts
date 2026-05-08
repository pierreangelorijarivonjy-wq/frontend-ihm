/**
 * TransGo - Transport, Moving & Delivery Platform
 * 
 * Frontend setup for Next.js 14 + TypeScript + Tailwind CSS
 * 
 * Features:
 * - App Router with Auth layout
 * - Zustand store for auth state
 * - react-hook-form + Zod validation
 * - Complete request management UI
 * - Responsive design (mobile, tablet, desktop)
 * 
 * Start: npm run dev
 * App: http://localhost:3000
 */

// Export store
export { useAuthStore } from '@/store/auth.store'

// Export API client
export { default as api } from '@/lib/api'
