'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Input } from '@/components/ui/input'
import type { TaskFormValues, Priority } from '@/types/task'
import { PRIORITY_OPTIONS } from '@/types/task'
import { cn } from '@/lib/utils'

const taskSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(200, 'Title must be 200 characters or less')
    .refine((v) => v.trim().length > 0, 'Title cannot be only whitespace'),
  description: z
    .string()
    .max(1000, 'Description must be 1000 characters or less')
    .optional()
    .default(''),
  due_date: z.string().optional().default(''),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
})

type TaskSchema = z.infer<typeof taskSchema>

interface TaskFormProps {
  defaultValues?: Partial<TaskFormValues>
  onSubmit: (values: TaskFormValues) => Promise<void>
  submitting?: boolean
  submitLabel?: string
  onCancel?: () => void
  cancelLabel?: string
}

export function TaskForm({
  defaultValues,
  onSubmit,
  submitting = false,
  submitLabel = 'Save Task',
  onCancel,
  cancelLabel = 'Cancel',
}: TaskFormProps) {
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<TaskSchema>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: defaultValues?.title ?? '',
      description: defaultValues?.description ?? '',
      due_date: defaultValues?.due_date ?? '',
      priority: defaultValues?.priority ?? 'medium',
    },
  })

  // Reset when defaultValues change (e.g., edit different task)
  useEffect(() => {
    reset({
      title: defaultValues?.title ?? '',
      description: defaultValues?.description ?? '',
      due_date: defaultValues?.due_date ?? '',
      priority: defaultValues?.priority ?? 'medium',
    })
  }, [
    defaultValues?.title,
    defaultValues?.description,
    defaultValues?.due_date,
    defaultValues?.priority,
    reset,
  ])

  const priority = watch('priority')

  async function handleFormSubmit(data: TaskSchema) {
    await onSubmit({
      title: data.title,
      description: data.description ?? '',
      due_date: data.due_date ?? '',
      priority: data.priority as Priority,
    })
  }

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit)}
      id="task-form"
      className="flex flex-col gap-4"
    >
      {/* Title */}
      <Input
        label="Title"
        required
        placeholder="What needs to be done?"
        error={errors.title?.message}
        disabled={submitting}
        {...register('title')}
      />

      {/* Description */}
      <Input
        label="Description"
        as="textarea"
        rows={3}
        placeholder="Add details (optional)"
        error={errors.description?.message}
        disabled={submitting}
        {...register('description')}
      />

      <div className="grid grid-cols-2 gap-3">
        {/* Due Date */}
        <Input
          label="Due Date"
          type="date"
          error={errors.due_date?.message}
          disabled={submitting}
          {...register('due_date')}
        />

        {/* Priority */}
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-gray-700 select-none">
            Priority
          </label>
          <div className="flex gap-1.5">
            {PRIORITY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setValue('priority', opt.value)}
                disabled={submitting}
                className={cn(
                  'flex-1 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors',
                  priority === opt.value
                    ? opt.value === 'high'
                      ? 'border-red-400 bg-red-50 text-red-700'
                      : opt.value === 'medium'
                        ? 'border-amber-400 bg-amber-50 text-amber-700'
                        : 'border-gray-300 bg-gray-100 text-gray-700'
                    : 'border-gray-200 bg-white text-gray-500 hover:bg-gray-50',
                  'disabled:opacity-50 disabled:cursor-not-allowed',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="rounded-md border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            {cancelLabel}
          </button>
        )}
        <button
          type="submit"
          form="task-form"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {submitting && (
            <svg
              className="h-3.5 w-3.5 animate-spin"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 100 16v-4l-3 3 3 3v-4a8 8 0 01-8-8z"
              />
            </svg>
          )}
          {submitLabel}
        </button>
      </div>
    </form>
  )
}
