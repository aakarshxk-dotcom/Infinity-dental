'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'

const ToastActionElement = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ className, ...props }, ref) => (
  <button
    ref={ref}
    className={cn('inline-flex h-8 shrink-0 items-center justify-center rounded-md border bg-transparent px-3 text-sm font-medium ring-offset-background transition-colors hover:bg-secondary focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none disabled:opacity-50', className)}
    {...props}
  />
))
ToastActionElement.displayName = 'ToastActionElement'

export type ToastProps = {
  variant?: 'default' | 'destructive'
  className?: string
  open?: boolean
  onOpenChange?: (open: boolean) => void
  action?: ToastActionElement
  title?: React.ReactNode
  description?: React.ReactNode
  children?: React.ReactNode
}

export type ToastActionElement = React.ReactElement<typeof ToastActionElement>
