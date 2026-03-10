import { authClient } from './auth'
import type { Task, CreateTaskPayload, UpdateTaskPayload } from '@/types/task'

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

async function getAuthHeader(): Promise<Record<string, string>> {
  const session = await authClient.getSession()
  const token = (session?.data as any)?.session?.token
  if (!token) {
    if (typeof window !== 'undefined') {
      window.location.href = '/login'
    }
    throw new Error('Not authenticated')
  }
  return { Authorization: `Bearer ${token}` }
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.ok) {
    if (res.status === 204) return undefined as T
    return res.json() as Promise<T>
  }

  if (res.status === 401) {
    await authClient.signOut()
    if (typeof window !== 'undefined') {
      // Show a brief toast before redirect — caught by the global toast listener
      const event = new CustomEvent('session-expired')
      window.dispatchEvent(event)
      setTimeout(() => { window.location.href = '/login' }, 1500)
    }
    throw new Error('Session expired')
  }

  if (res.status === 404) throw new Error('Task not found')
  if (res.status === 422) throw new Error('Invalid data submitted')

  let message = 'Something went wrong. Please try again.'
  try {
    const body = await res.json()
    if (body?.detail) message = body.detail
  } catch {
    // ignore parse errors
  }
  throw new Error(message)
}

export async function getTasks(userId: string): Promise<Task[]> {
  const headers = await getAuthHeader()
  const res = await fetch(`${BASE_URL}/api/${userId}/tasks`, {
    headers,
    cache: 'no-store',
  }).catch(() => { throw new Error('Network error. Check your connection.') })
  return handleResponse<Task[]>(res)
}

export async function createTask(
  userId: string,
  data: CreateTaskPayload,
): Promise<Task> {
  const headers = await getAuthHeader()
  const res = await fetch(`${BASE_URL}/api/${userId}/tasks`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).catch(() => { throw new Error('Network error. Check your connection.') })
  return handleResponse<Task>(res)
}

export async function updateTask(
  userId: string,
  id: string,
  data: UpdateTaskPayload,
): Promise<Task> {
  const headers = await getAuthHeader()
  const res = await fetch(`${BASE_URL}/api/${userId}/tasks/${id}`, {
    method: 'PUT',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  }).catch(() => { throw new Error('Network error. Check your connection.') })
  return handleResponse<Task>(res)
}

export async function deleteTask(userId: string, id: string): Promise<void> {
  const headers = await getAuthHeader()
  const res = await fetch(`${BASE_URL}/api/${userId}/tasks/${id}`, {
    method: 'DELETE',
    headers,
  }).catch(() => { throw new Error('Network error. Check your connection.') })
  return handleResponse<void>(res)
}

export async function toggleComplete(userId: string, id: string): Promise<Task> {
  const headers = await getAuthHeader()
  const res = await fetch(`${BASE_URL}/api/${userId}/tasks/${id}/complete`, {
    method: 'PATCH',
    headers,
  }).catch(() => { throw new Error('Network error. Check your connection.') })
  return handleResponse<Task>(res)
}
