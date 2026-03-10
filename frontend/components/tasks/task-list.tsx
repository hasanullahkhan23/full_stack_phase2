'use client'

import { ClipboardList, SearchX } from 'lucide-react'
import { TaskCard } from './task-card'
import type { Task } from '@/types/task'

interface TaskListProps {
  tasks: Task[]
  loading: boolean
  emptyMessage?: string
  isFiltered?: boolean
  onToggleComplete: (id: string) => void
  onDelete: (id: string) => void
  onClearFilter?: () => void
}

function SkeletonCard() {
  return (
    <div className="rounded-xl border bg-white p-4 shadow-sm animate-skeleton-pulse">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 h-5 w-5 rounded-full bg-gray-200 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-3/4 rounded bg-gray-200" />
          <div className="h-3 w-1/2 rounded bg-gray-100" />
          <div className="h-3 w-1/4 rounded bg-gray-100" />
        </div>
        <div className="h-5 w-14 rounded-full bg-gray-100 shrink-0" />
      </div>
    </div>
  )
}

export function TaskList({
  tasks,
  loading,
  emptyMessage = 'No tasks yet',
  isFiltered = false,
  onToggleComplete,
  onDelete,
  onClearFilter,
}: TaskListProps) {
  if (loading) {
    return (
      <div className="flex flex-col gap-3">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    )
  }

  if (tasks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        {isFiltered ? (
          <>
            <SearchX className="mb-3 h-10 w-10 text-gray-300" />
            <p className="text-sm font-medium text-gray-500">
              No tasks match this filter
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Try a different filter or create a new task.
            </p>
            {onClearFilter && (
              <button
                onClick={onClearFilter}
                className="mt-3 text-xs text-blue-600 hover:underline"
              >
                Clear filter
              </button>
            )}
          </>
        ) : (
          <>
            <ClipboardList className="mb-3 h-10 w-10 text-gray-300" />
            <p className="text-sm font-medium text-gray-500">{emptyMessage}</p>
            <p className="mt-1 text-xs text-gray-400">
              Click &ldquo;+ New Task&rdquo; above to get started.
            </p>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {tasks.map((task) => (
        <TaskCard
          key={task.id}
          task={task}
          onToggleComplete={onToggleComplete}
          onDelete={onDelete}
          taskEditHref={`/tasks/${task.id}/edit`}
        />
      ))}
    </div>
  )
}
