export type Priority = 'low' | 'medium' | 'high'
export type FilterType = 'all' | 'active' | 'completed'
export type SortType = 'due_date' | 'priority' | 'created_at'

export interface Task {
  id: string
  user_id: string
  title: string
  description: string | null
  completed: boolean
  due_date: string | null   // ISO 8601 date: "YYYY-MM-DD"
  priority: Priority
  created_at: string        // ISO 8601 datetime
  updated_at: string        // ISO 8601 datetime
}

export interface TaskFormValues {
  title: string
  description: string
  due_date: string          // empty string when not set
  priority: Priority
}

export interface TaskFormErrors {
  title?: string
  description?: string
  due_date?: string
  priority?: string
}

export interface CreateTaskPayload {
  title: string
  description: string | null
  due_date: string | null
  priority: Priority
}

export interface UpdateTaskPayload {
  title: string
  description: string | null
  due_date: string | null
  priority: Priority
}

export const DEFAULT_TASK_FORM: TaskFormValues = {
  title: '',
  description: '',
  due_date: '',
  priority: 'medium',
}

export const PRIORITY_OPTIONS = [
  { label: 'Low', value: 'low' as Priority },
  { label: 'Medium', value: 'medium' as Priority },
  { label: 'High', value: 'high' as Priority },
] as const

export const SORT_OPTIONS = [
  { label: 'Date Created', value: 'created_at' as SortType },
  { label: 'Due Date', value: 'due_date' as SortType },
  { label: 'Priority', value: 'priority' as SortType },
] as const

export const FILTER_OPTIONS = [
  { label: 'All', value: 'all' as FilterType },
  { label: 'Active', value: 'active' as FilterType },
  { label: 'Completed', value: 'completed' as FilterType },
] as const

export const PRIORITY_ORDER: Record<Priority, number> = {
  high: 3,
  medium: 2,
  low: 1,
}
