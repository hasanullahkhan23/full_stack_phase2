import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-gray-100 text-gray-700',
        secondary: 'bg-gray-100 text-gray-600',
        success: 'bg-green-50 text-green-700 border border-green-200',
        warning: 'bg-amber-50 text-amber-700 border border-amber-200',
        destructive: 'bg-red-50 text-red-700 border border-red-200',
        outline: 'border border-gray-200 text-gray-600',
        // Priority
        'priority-low': 'bg-gray-100 text-gray-600',
        'priority-medium': 'bg-amber-50 text-amber-700 border border-amber-200',
        'priority-high': 'bg-red-50 text-red-700 border border-red-200',
        // Status
        'status-active': 'bg-blue-50 text-blue-700 border border-blue-200',
        'status-completed': 'bg-green-50 text-green-700 border border-green-200',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
