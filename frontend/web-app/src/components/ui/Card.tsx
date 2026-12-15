import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/utils'

export type CardVariant = 'default' | 'subtle' | 'lavender' | 'blush' | 'mint' | 'blue' | 'amber'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant
  interactive?: boolean
  padding?: 'none' | 'sm' | 'md' | 'lg'
}

const cardVariants: Record<CardVariant, string> = {
  default:
    'bg-white border-momora-border-subtle dark:bg-[#1f1a24] dark:border-[#2e2536]',
  subtle:
    'bg-momora-surface-subtle border-momora-border-subtle dark:bg-[#28212f] dark:border-[#3d3245]',
  lavender:
    'bg-momora-lavender-bg/70 border-momora-border dark:bg-[#2c2036] dark:border-[#49345a]',
  blush:
    'bg-momora-pink-bg border-[#f8dce3] dark:bg-[#281c23] dark:border-[#48303e]',
  mint:
    'bg-momora-mint-bg/75 border-[#cbe8d9] dark:bg-[#1b2e24] dark:border-[#2d5340]',
  blue:
    'bg-[#f0f5fd] border-[#d6e3f8] dark:bg-[#172233] dark:border-[#2b3f5b]',
  amber:
    'bg-[#fef8ed] border-[#fde4c2] dark:bg-[#2a2016] dark:border-[#4e3c27]',
}

const paddingClasses = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
}

export function Card({
  variant = 'default',
  interactive = false,
  padding = 'md',
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl border shadow-[0_1px_2px_rgba(45,35,53,0.04)] transition-all duration-150',
        cardVariants[variant],
        paddingClasses[padding],
        interactive &&
          'cursor-pointer hover:-translate-y-0.5 hover:border-momora-purple/40 hover:shadow-[0_6px_18px_rgba(45,35,53,0.06)] dark:hover:border-[#d4b3dc]/40',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: string
  subtitle?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex items-start justify-between gap-4', className)}>
      <div>
        <h3 className="text-base font-bold tracking-tight text-momora-purple-text dark:text-[#ede7ef]">
          {title}
        </h3>
        {subtitle && (
          <p className="mt-0.5 text-xs text-momora-muted dark:text-[#b5acb9]">{subtitle}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}
