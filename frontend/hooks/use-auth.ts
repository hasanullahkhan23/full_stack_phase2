'use client'

import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth'
import type { User } from '@/types/user'

export function useAuth() {
  const router = useRouter()
  const { data: sessionData, isPending: isLoading } = authClient.useSession()

  const user: User | null = sessionData?.user
    ? {
        id: sessionData.user.id,
        name: sessionData.user.name ?? '',
        email: sessionData.user.email,
      }
    : null

  async function logout() {
    await authClient.signOut()
    router.push('/login')
    router.refresh()
  }

  return { user, isLoading, logout }
}
