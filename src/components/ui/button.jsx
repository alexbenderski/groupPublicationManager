import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cn } from '@/lib/utils'

const buttonVariants = {
  default: 'bg-blue-500 text-white hover:bg-blue-600 shadow-sm',
  destructive: 'bg-red-500 text-white hover:bg-red-600 shadow-sm',
  outline: 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-700',
  secondary: 'bg-slate-100 text-slate-700 hover:bg-slate-200',
  ghost: 'hover:bg-slate-100 text-slate-700',
  link: 'text-blue-500 underline-offset-4 hover:underline',
  success: 'bg-green-500 text-white hover:bg-green-600 shadow-sm',
  warning: 'bg-amber-500 text-white hover:bg-amber-600 shadow-sm',
}

const buttonSizes = {
  default: 'h-9 px-4 py-2 text-sm',
  sm: 'h-7 px-3 text-xs',
  lg: 'h-11 px-6 text-base',
  icon: 'h-8 w-8',
}

const Button = React.forwardRef(
  ({ className, variant = 'default', size = 'default', asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400',
          'disabled:pointer-events-none disabled:opacity-50',
          buttonVariants[variant] ?? buttonVariants.default,
          buttonSizes[size] ?? buttonSizes.default,
          className
        )}
        {...props}
      />
    )
  }
)
Button.displayName = 'Button'

export { Button }
