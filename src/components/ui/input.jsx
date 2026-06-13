import * as React from 'react'
import { cn } from '@/lib/utils'

const Input = React.forwardRef(({ className, type = 'text', ...props }, ref) => (
  <input
    type={type}
    ref={ref}
    className={cn(
      'flex h-9 w-full rounded-md border border-slate-200 bg-white px-3 py-1 text-sm',
      'text-slate-900 placeholder:text-slate-400',
      'focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent',
      'disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-slate-50',
      'transition-colors',
      className
    )}
    {...props}
  />
))
Input.displayName = 'Input'

export { Input }
