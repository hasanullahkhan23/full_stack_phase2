import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'

// Server component — redirect based on session cookie
export default async function RootPage() {
  const cookieStore = await cookies()
  const hasSession = cookieStore.has('better-auth.session_token')

  if (hasSession) {
    redirect('/dashboard')
  } else {
    redirect('/login')
  }
}
