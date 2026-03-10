'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CheckSquare } from 'lucide-react'
import { authClient } from '@/lib/auth'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const signupSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be 100 characters or less'),
  email: z.string().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
})

type SignupForm = z.infer<typeof signupSchema>

function PasswordStrength({ password }: { password: string }) {
  const len = password.length
  const hasNumber = /\d/.test(password)
  const hasSymbol = /[^a-zA-Z0-9]/.test(password)
  const hasMixed = /[a-z]/.test(password) && /[A-Z]/.test(password)

  let strength: 0 | 1 | 2 | 3 = 0
  if (len >= 8) strength = 1
  if (len >= 8 && (hasNumber || hasMixed)) strength = 2
  if (len >= 12 && hasNumber && (hasSymbol || hasMixed)) strength = 3

  if (!password) return null

  const labels = ['', 'Weak', 'Fair', 'Strong']
  const colors = ['', 'bg-red-400', 'bg-amber-400', 'bg-green-500']
  const textColors = ['', 'text-red-500', 'text-amber-600', 'text-green-600']

  return (
    <div className="mt-1.5">
      <div className="flex gap-1 mb-1">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className={cn(
              'h-1 flex-1 rounded-full transition-all',
              i <= strength ? colors[strength] : 'bg-gray-200',
            )}
          />
        ))}
      </div>
      <p className={cn('text-xs', textColors[strength])}>
        {labels[strength]} password
      </p>
    </div>
  )
}

export default function SignupPage() {
  const router = useRouter()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
  })

  const passwordValue = watch('password') ?? ''

  async function onSubmit(data: SignupForm) {
    setServerError(null)
    try {
      const result = await authClient.signUp.email({
        name: data.name,
        email: data.email,
        password: data.password,
      })
      if (result.error) {
        setServerError(result.error.message ?? 'Registration failed. Please try again.')
        return
      }
      router.push('/dashboard')
      router.refresh()
    } catch {
      setServerError('Something went wrong. Please try again.')
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="mb-8 flex flex-col items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 shadow-md">
            <CheckSquare className="h-5 w-5 text-white" />
          </div>
          <h1 className="text-xl font-bold text-gray-900">TaskFlow</h1>
          <p className="text-sm text-gray-500">Create your account</p>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-gray-100 bg-white p-8 shadow-sm">
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <Input
              label="Full Name"
              placeholder="Jane Smith"
              required
              autoComplete="name"
              error={errors.name?.message}
              disabled={isSubmitting}
              {...register('name')}
            />

            <Input
              label="Email"
              type="email"
              placeholder="you@example.com"
              required
              autoComplete="email"
              error={errors.email?.message}
              disabled={isSubmitting}
              {...register('email')}
            />

            <div>
              <Input
                label="Password"
                type="password"
                showToggle
                placeholder="Min. 8 characters"
                required
                autoComplete="new-password"
                error={errors.password?.message}
                disabled={isSubmitting}
                {...register('password')}
              />
              <PasswordStrength password={passwordValue} />
            </div>

            {serverError && (
              <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-xs text-red-600">
                {serverError}
              </p>
            )}

            <Button
              type="submit"
              fullWidth
              loading={isSubmitting}
              className="mt-1"
            >
              Create Account
            </Button>
          </form>
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-sm text-gray-500">
          Already have an account?{' '}
          <Link
            href="/login"
            className="font-medium text-blue-600 hover:text-blue-700 hover:underline"
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  )
}
