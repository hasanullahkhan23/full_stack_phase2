import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(dateStr: string | null): string {
  if (!dateStr) return ''
  const date = new Date(dateStr + 'T00:00:00')
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function isPastDate(dateStr: string | null): boolean {
  if (!dateStr) return false
  const date = new Date(dateStr + 'T00:00:00')
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return date < today
}

export function formValuesToPayload(values: {
  title: string
  description: string
  due_date: string
  priority: string
}) {
  return {
    title: values.title.trim(),
    description: values.description.trim() || null,
    due_date: values.due_date || null,
    priority: values.priority as 'low' | 'medium' | 'high',
  }
}
