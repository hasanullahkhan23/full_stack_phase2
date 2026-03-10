'use client'

import * as React from 'react'
import { X, CheckCircle2, AlertCircle, Info } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useToast, type ToastItem } from '@/hooks/use-toast'

const variantConfig = {
  success: {
    bg: 'bg-green-50 border-green-200',
    text: 'text-green-800',
    icon: <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />,
  },
  error: {
    bg: 'bg-red-50 border-red-200',
    text: 'text-red-800',
    icon: <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />,
  },
  info: {
    bg: 'bg-blue-50 border-blue-200',
    text: 'text-blue-800',
    icon: <Info className="h-4 w-4 text-blue-600 shrink-0" />,
  },
}

function ToastNotification({
  toast,
  onDismiss,
}: {
  toast: ToastItem
  onDismiss: (id: string) => void
}) {
  const config = variantConfig[toast.variant]
  return (
    <div
      role="alert"
      aria-live="polite"
      className={cn(
        'flex items-start gap-3 rounded-lg border px-4 py-3 shadow-lg animate-slide-in',
        'min-w-[280px] max-w-sm',
        config.bg,
        config.text,
      )}
    >
      {config.icon}
      <p className="flex-1 text-sm font-medium">{toast.message}</p>
      <button
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="shrink-0 text-current opacity-50 hover:opacity-100 transition-opacity"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

export function ToastContainer() {
  const { toasts, dismissToast } = useToast()

  if (toasts.length === 0) return null

  return (
    <div
      aria-label="Notifications"
      className={cn(
        'fixed z-[100] flex flex-col gap-2 pointer-events-none',
        // Desktop: top-right; Mobile: top-center
        'top-4 right-4 sm:right-4',
        'left-4 sm:left-auto',
      )}
    >
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <ToastNotification toast={toast} onDismiss={dismissToast} />
        </div>
      ))}
    </div>
  )
}
