import * as React from 'react'
import { cn } from '@/lib/utils'

const badgeVariants = {
  default: 'bg-blue-100 text-blue-700 border-blue-200',
  secondary: 'bg-slate-100 text-slate-600 border-slate-200',
  destructive: 'bg-red-100 text-red-600 border-red-200',
  success: 'bg-green-100 text-green-700 border-green-200',
  warning: 'bg-amber-100 text-amber-700 border-amber-200',
  outline: 'bg-transparent border-slate-300 text-slate-600',
}

function Badge({ className, variant = 'default', ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold transition-colors',
        badgeVariants[variant] ?? badgeVariants.default,
        className
      )}
      {...props}
    />
  )
}

export { Badge }
