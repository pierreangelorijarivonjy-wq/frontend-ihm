import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'TransGo - Transport & Delivery App',
  description: 'Find transporters and manage your delivery requests easily',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
