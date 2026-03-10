import type { Metadata } from 'next'
import '@/styles/globals.css'
import { ToastContainer } from '@/components/ui/toast'

export const metadata: Metadata = {
  title: 'TaskFlow — Todo App',
  description: 'A clean, modern task management app',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        {children}
        <ToastContainer />
      </body>
    </html>
  )
}
