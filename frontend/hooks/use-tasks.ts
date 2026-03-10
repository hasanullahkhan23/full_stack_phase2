'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  toggleComplete,
} from '@/lib/api'
import type {
  Task,
  CreateTaskPayload,
  UpdateTaskPayload,
  FilterType,
  SortType,
} from '@/types/task'
import { PRIORITY_ORDER } from '@/types/task'
import { showToastGlobal } from '@/hooks/use-toast'

export function useTasks(userId: string) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<FilterType>('all')
  const [sort, setSort] = useState<SortType>('created_at')

  // Initial fetch
  const fetchTasks = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    setError(null)
    try {
      const data = await getTasks(userId)
      setTasks(data)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load tasks'
      setError(msg)
      showToastGlobal({ message: msg, variant: 'error' })
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    fetchTasks()
  }, [fetchTasks])

  // Derived filtered + sorted list
  const filteredTasks = useMemo(() => {
    let result = [...tasks]

    // Filter
    if (filter === 'active') result = result.filter((t) => !t.completed)
    else if (filter === 'completed') result = result.filter((t) => t.completed)

    // Sort
    result.sort((a, b) => {
      if (sort === 'due_date') {
        if (!a.due_date && !b.due_date) return 0
        if (!a.due_date) return 1   // nulls last
        if (!b.due_date) return -1
        return a.due_date.localeCompare(b.due_date)
      }
      if (sort === 'priority') {
        return PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority]
      }
      // created_at — newest first
      return b.created_at.localeCompare(a.created_at)
    })

    return result
  }, [tasks, filter, sort])

  const isFiltered = filter !== 'all'

  // CRUD actions
  const addTask = useCallback(
    async (payload: CreateTaskPayload) => {
      const created = await createTask(userId, payload)
      setTasks((prev) => [created, ...prev])
      showToastGlobal({ message: 'Task created successfully', variant: 'success' })
      return created
    },
    [userId],
  )

  const editTask = useCallback(
    async (id: string, payload: UpdateTaskPayload) => {
      const updated = await updateTask(userId, id, payload)
      setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)))
      showToastGlobal({ message: 'Task updated successfully', variant: 'success' })
      return updated
    },
    [userId],
  )

  const removeTask = useCallback(
    async (id: string) => {
      await deleteTask(userId, id)
      setTasks((prev) => prev.filter((t) => t.id !== id))
      showToastGlobal({ message: 'Task deleted', variant: 'success' })
    },
    [userId],
  )

  const toggleTask = useCallback(
    async (id: string) => {
      // Optimistic update
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
      )
      try {
        const updated = await toggleComplete(userId, id)
        setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)))
      } catch (err) {
        // Revert on failure
        setTasks((prev) =>
          prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
        )
        const msg = err instanceof Error ? err.message : 'Failed to update task'
        showToastGlobal({ message: msg, variant: 'error' })
      }
    },
    [userId],
  )

  return {
    tasks,
    filteredTasks,
    loading,
    error,
    filter,
    sort,
    isFiltered,
    setFilter,
    setSort,
    addTask,
    editTask,
    removeTask,
    toggleTask,
    refetch: fetchTasks,
  }
}
