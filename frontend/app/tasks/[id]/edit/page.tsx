'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { useToast } from '@/hooks/use-toast'
import { Navbar } from '@/components/tasks/navbar'
import { TaskForm } from '@/components/tasks/task-form'
import { getTasks, updateTask } from '@/lib/api'
import { formValuesToPayload } from '@/lib/utils'
import type { Task, TaskFormValues } from '@/types/task'

export default function EditTaskPage() {
  const router = useRouter()
  const params = useParams<{ id: string }>()
  const { user, isLoading: authLoading, logout } = useAuth()
  const { showToast } = useToast()

  const [task, setTask] = useState<Task | null>(null)
  const [taskLoading, setTaskLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login')
    }
  }, [authLoading, user, router])

  // Load the task
  useEffect(() => {
    if (!user || !params.id) return
    setTaskLoading(true)
    getTasks(user.id)
      .then((tasks) => {
        const found = tasks.find((t) => t.id === params.id)
        if (found) {
          setTask(found)
        } else {
          setNotFound(true)
        }
      })
      .catch(() => setNotFound(true))
      .finally(() => setTaskLoading(false))
  }, [user, params.id])

  async function handleSubmit(values: TaskFormValues) {
    if (!user || !task) return
    setSubmitting(true)
    try {
      await updateTask(user.id, task.id, formValuesToPayload(values))
      showToast({ message: 'Task updated successfully', variant: 'success' })
      router.push('/dashboard')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update task'
      showToast({ message: msg, variant: 'error' })
    } finally {
      setSubmitting(false)
    }
  }

  if (authLoading || taskLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
      </div>
    )
  }

  if (!user) return null

  if (notFound) {
    return (
      <div className="flex min-h-screen flex-col bg-gray-50">
        <Navbar user={user} onLogout={logout} />
        <div className="flex flex-1 flex-col items-center justify-center gap-3">
          <p className="text-sm font-medium text-gray-500">Task not found.</p>
          <button
            onClick={() => router.push('/dashboard')}
            className="text-sm text-blue-600 hover:underline"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    )
  }

  const defaultValues: TaskFormValues = {
    title: task?.title ?? '',
    description: task?.description ?? '',
    due_date: task?.due_date ?? '',
    priority: task?.priority ?? 'medium',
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
            <h1 className="mb-1 text-base font-semibold text-gray-900">
              Edit Task
            </h1>
            <p className="mb-6 text-xs text-gray-400 truncate">
              {task?.title}
            </p>
            <TaskForm
              defaultValues={defaultValues}
              onSubmit={handleSubmit}
              submitting={submitting}
              submitLabel="Save Changes"
              onCancel={() => router.push('/dashboard')}
            />
          </div>
        </div>
      </main>
    </div>
  )
}
