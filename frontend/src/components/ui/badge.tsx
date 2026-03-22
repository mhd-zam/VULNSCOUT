import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
        secondary: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
        destructive: 'bg-red-500/10 text-red-400 border-red-500/20',
        outline: 'border-[#2d3148] text-slate-400',
        critical: 'bg-red-500/10 text-red-400 border-red-500/20',
        high: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
        medium: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
        low: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
        info: 'bg-gray-500/10 text-gray-400 border-gray-500/20',
        success: 'bg-green-500/10 text-green-400 border-green-500/20',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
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
