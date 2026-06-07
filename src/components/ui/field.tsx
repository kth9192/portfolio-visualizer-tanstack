'use client'

import * as React from 'react'
import { Field as BaseField } from '@base-ui/react/field'
import type { FieldError as RHFFieldError } from 'react-hook-form'

import { cn } from '#/lib/utils.ts'

function Field({
  className,
  orientation = 'vertical',
  ...props
}: React.ComponentProps<typeof BaseField.Root> & {
  orientation?: 'vertical' | 'horizontal'
}) {
  return (
    <BaseField.Root
      className={cn(
        'flex',
        orientation === 'vertical' ? 'flex-col gap-1.5' : 'flex-row items-center gap-3',
        className,
      )}
      {...props}
    />
  )
}

function FieldGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-4', className)} {...props} />
}

function FieldLabel({
  className,
  ...props
}: React.ComponentProps<typeof BaseField.Label>) {
  return (
    <BaseField.Label
      className={cn('text-sm font-medium leading-none text-foreground', className)}
      {...props}
    />
  )
}

function FieldDescription({
  className,
  ...props
}: React.ComponentProps<typeof BaseField.Description>) {
  return (
    <BaseField.Description
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

function FieldError({
  errors,
  className,
}: {
  errors?: (RHFFieldError | undefined)[]
  className?: string
}) {
  const messages = errors?.map((e) => e?.message).filter(Boolean)
  if (!messages?.length) return null

  return (
    <p className={cn('text-sm text-destructive', className)}>
      {messages.join(', ')}
    </p>
  )
}

export { Field, FieldGroup, FieldLabel, FieldDescription, FieldError }
