'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Calendar, Pencil, Trash2, Flag } from 'lucide-react'
import type { Task, Priority } from '@/types/task'
import { formatDate, isPastDate, cn } from '@/lib/utils'

const priorityConfig: Record<
  Priority,
  { label: string; dot: string; badge: string }
> = {
  high: {
    label: 'High',
    dot: 'bg-red-500',
    badge: 'text-red-600 bg-red-50 border-red-200',
  },
  medium: {
    label: 'Medium',
    dot: 'bg-amber-500',
    badge: 'text-amber-600 bg-amber-50 border-amber-200',
  },
  low: {
    label: 'Low',
    dot: 'bg-gray-400',
    badge: 'text-gray-500 bg-gray-100 border-gray-200',
  },
}

interface TaskCardProps {
  task: Task
  onToggleComplete: (id: string) => void
  onDelete: (id: string) => void
  // onEdit opens the edit page (separate page per user request)
  taskEditHref?: string
}

export function TaskCard({
  task,
  onToggleComplete,
  onDelete,
  taskEditHref,
}: TaskCardProps) {
  const router = useRouter()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const p = priorityConfig[task.priority]
  const overdue = !task.completed && isPastDate(task.due_date)

  function handleEdit() {
    if (taskEditHref) {
      router.push(taskEditHref)
    }
  }

  return (
    <div
      className={cn(
        'group relative rounded-xl border bg-white p-4 shadow-sm transition-all',
        'hover:shadow-md hover:border-gray-300',
        task.completed && 'opacity-60',
        overdue && !task.completed && 'border-red-200',
      )}
    >
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <button
          onClick={() => onToggleComplete(task.id)}
          aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
          className={cn(
            'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-all',
            task.completed
              ? 'border-blue-500 bg-blue-500'
              : 'border-gray-300 hover:border-blue-400',
          )}
        >
          {task.completed && (
            <svg
              className="h-3 w-3 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={3}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            </svg>
          )}
        </button>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <p
              className={cn(
                'text-sm font-medium text-gray-900 leading-snug',
                task.completed && 'line-through text-gray-400',
              )}
            >
              {task.title}
            </p>
            {/* Priority badge */}
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium',
                p.badge,
              )}
            >
              <span className={cn('h-1.5 w-1.5 rounded-full', p.dot)} />
              {p.label}
            </span>
          </div>

          {task.description && (
            <p className="text-xs text-gray-500 line-clamp-2 mb-2">
              {task.description}
            </p>
          )}

          <div className="flex items-center gap-3 text-xs text-gray-400">
            {task.due_date && (
              <span
                className={cn(
                  'flex items-center gap-1',
                  overdue && 'text-red-500 font-medium',
                )}
              >
                <Calendar className="h-3 w-3" />
                {overdue ? 'Overdue · ' : ''}
                {formatDate(task.due_date)}
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button
            onClick={handleEdit}
            aria-label="Edit task"
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setConfirmDelete(true)}
            aria-label="Delete task"
            className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Delete confirmation */}
      {confirmDelete && (
        <div className="mt-3 flex items-center justify-between rounded-lg bg-red-50 border border-red-100 px-3 py-2">
          <p className="text-xs text-red-700 font-medium">Delete this task?</p>
          <div className="flex gap-2">
            <button
              onClick={() => setConfirmDelete(false)}
              className="rounded px-2 py-1 text-xs text-gray-600 hover:bg-white transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                setConfirmDelete(false)
                onDelete(task.id)
              }}
              className="rounded bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-700 transition-colors"
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
