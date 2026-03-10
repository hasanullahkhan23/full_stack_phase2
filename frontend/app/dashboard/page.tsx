'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, LayoutDashboard } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { useTasks } from '@/hooks/use-tasks'
import { useToast } from '@/hooks/use-toast'
import { Navbar } from '@/components/tasks/navbar'
import { TaskList } from '@/components/tasks/task-list'
import { TaskForm } from '@/components/tasks/task-form'
import { Modal } from '@/components/ui/modal'
import { FILTER_OPTIONS, SORT_OPTIONS, DEFAULT_TASK_FORM } from '@/types/task'
import type { TaskFormValues, FilterType, SortType } from '@/types/task'
import { formValuesToPayload, cn } from '@/lib/utils'

export default function DashboardPage() {
  const router = useRouter()
  const { user, isLoading: authLoading, logout } = useAuth()
  const { showToast } = useToast()

  // Redirect if not authenticated (client-side fallback)
  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/login')
    }
  }, [authLoading, user, router])

  const {
    filteredTasks,
    loading: tasksLoading,
    filter,
    sort,
    isFiltered,
    setFilter,
    setSort,
    addTask,
    removeTask,
    toggleTask,
  } = useTasks(user?.id ?? '')

  // --- Add Task modal state ---
  const [showAddModal, setShowAddModal] = useState(false)
  const [addSubmitting, setAddSubmitting] = useState(false)

  async function handleAddSubmit(values: TaskFormValues) {
    setAddSubmitting(true)
    try {
      await addTask(formValuesToPayload(values))
      setShowAddModal(false)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create task'
      showToast({ message: msg, variant: 'error' })
    } finally {
      setAddSubmitting(false)
    }
  }

  // Loading screen
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
      </div>
    )
  }

  if (!user) return null

  const completedCount = filteredTasks.filter((t) => t.completed).length
  const totalCount = filteredTasks.length

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Navbar user={user} onLogout={logout} />

      <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl">
          {/* Page header */}
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <LayoutDashboard className="h-5 w-5 text-gray-400" />
              <h1 className="text-lg font-semibold text-gray-900">My Tasks</h1>
              {!tasksLoading && totalCount > 0 && (
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                  {completedCount}/{totalCount}
                </span>
              )}
            </div>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 active:bg-blue-800 transition-colors"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">New Task</span>
              <span className="sm:hidden">New</span>
            </button>
          </div>

          {/* Filter + Sort controls */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            {/* Filter tabs */}
            <div className="flex rounded-lg border border-gray-200 bg-white p-0.5 shadow-sm">
              {FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setFilter(opt.value as FilterType)}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                    filter === opt.value
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-gray-500 hover:text-gray-700',
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Sort dropdown */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">Sort:</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortType)}
                className="rounded-md border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Task list */}
          <TaskList
            tasks={filteredTasks}
            loading={tasksLoading}
            emptyMessage="You have no tasks yet. Create one to get started."
            isFiltered={isFiltered}
            onToggleComplete={toggleTask}
            onDelete={removeTask}
            onClearFilter={() => setFilter('all')}
          />
        </div>
      </main>

      {/* Add Task Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => !addSubmitting && setShowAddModal(false)}
        title="New Task"
      >
        <TaskForm
          defaultValues={DEFAULT_TASK_FORM}
          onSubmit={handleAddSubmit}
          submitting={addSubmitting}
          submitLabel="Create Task"
          onCancel={() => setShowAddModal(false)}
        />
      </Modal>
    </div>
  )
}
