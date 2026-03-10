'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { useToast } from '@/hooks/use-toast'
import { Navbar } from '@/components/tasks/navbar'
import { TaskForm } from '@/components/tasks/task-form'
import { createTask } from '@/lib/api'
import { formValuesToPayload } from '@/lib/utils'
import type { TaskFormValues } from '@/types/task'

export default function CreateTaskPage() {
  const router = useRouter()
  const { user, isLoading: authLoading, logout } = useAuth()
  const { showToast } = useToast()
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login')
    }
  }, [authLoading, user, router])

  async function handleSubmit(values: TaskFormValues) {
    if (!user) return
    setSubmitting(true)
    try {
      await createTask(user.id, formValuesToPayload(values))
      showToast({ message: 'Task created successfully', variant: 'success' })
      router.push('/dashboard')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create task'
      showToast({ message: msg, variant: 'error' })
    } finally {
      setSubmitting(false)
    }
  }

  if (authLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Navbar user={user} onLogout={logout} />

      <main className="flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-lg">
          {/* Back */}
          <button
            onClick={() => router.back()}
            className="mb-6 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </button>

          {/* Card */}
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <h1 className="mb-6 text-base font-semibold text-gray-900">
              Create New Task
            </h1>
            <TaskForm
              onSubmit={handleSubmit}
              submitting={submitting}
              submitLabel="Create Task"
              onCancel={() => router.push('/dashboard')}
            />
          </div>
        </div>
      </main>
    </div>
  )
}
