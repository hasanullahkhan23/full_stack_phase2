'use client'

import { useState, useCallback } from 'react'

export type ToastVariant = 'success' | 'error' | 'info'

export interface ToastItem {
  id: string
  message: string
  variant: ToastVariant
  duration: number
}

let _showToast: ((item: Omit<ToastItem, 'id'>) => void) | null = null

// Module-level function so non-React code (e.g. api.ts) can show toasts
export function showToastGlobal(item: Omit<ToastItem, 'id'>) {
  _showToast?.(item)
}

export function useToast() {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const showToast = useCallback((item: Omit<ToastItem, 'id'>) => {
    const id = Math.random().toString(36).slice(2)
    const duration = item.duration ?? 4000
    const toast: ToastItem = { ...item, id, duration }

    setToasts((prev) => [...prev, toast])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, duration)
  }, [])

  // Register global accessor
  if (_showToast !== showToast) {
    _showToast = showToast
  }

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  return { toasts, showToast, dismissToast }
}
