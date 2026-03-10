'use client'

import * as React from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement | HTMLTextAreaElement> {
  label?: string
  error?: string
  showToggle?: boolean
  as?: 'input' | 'textarea'
  rows?: number
}

const Input = React.forwardRef<
  HTMLInputElement | HTMLTextAreaElement,
  InputProps
>(
  (
    {
      className,
      label,
      error,
      showToggle = false,
      type = 'text',
      as = 'input',
      rows = 3,
      id,
      required,
      disabled,
      ...props
    },
    ref,
  ) => {
    const [showPassword, setShowPassword] = React.useState(false)
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')
    const effectiveType = type === 'password' && showPassword ? 'text' : type

    const baseClasses = cn(
      'w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900',
      'placeholder:text-gray-400',
      'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
      'disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400',
      'transition-colors',
      error && 'border-red-400 focus:ring-red-400',
      className,
    )

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-gray-700 select-none"
          >
            {label}
            {required && (
              <span className="ml-0.5 text-red-500" aria-hidden>
                *
              </span>
            )}
          </label>
        )}

        <div className="relative">
          {as === 'textarea' ? (
            <textarea
              id={inputId}
              ref={ref as React.Ref<HTMLTextAreaElement>}
              className={cn(baseClasses, 'resize-none')}
              rows={rows}
              disabled={disabled}
              aria-invalid={!!error}
              aria-describedby={error ? `${inputId}-error` : undefined}
              {...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
            />
          ) : (
            <input
              id={inputId}
              ref={ref as React.Ref<HTMLInputElement>}
              type={effectiveType}
              className={cn(baseClasses, showToggle && 'pr-10')}
              disabled={disabled}
              aria-invalid={!!error}
              aria-describedby={error ? `${inputId}-error` : undefined}
              {...(props as React.InputHTMLAttributes<HTMLInputElement>)}
            />
          )}

          {type === 'password' && showToggle && (
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        {error && (
          <p
            id={`${inputId}-error`}
            role="alert"
            className="text-xs text-red-500"
          >
            {error}
          </p>
        )}
      </div>
    )
  },
)
Input.displayName = 'Input'

export { Input }
