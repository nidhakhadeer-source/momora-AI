import type { ReactNode } from 'react'
import { cn } from '@/utils'

export type BadgeTone = 'neutral' | 'purple' | 'mint' | 'rose' | 'blue' | 'amber' | 'danger'

export interface BadgeProps {
  tone?: BadgeTone
  dot?: boolean
  children: ReactNode
  className?: string
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-[#f2eff5] text-momora-subtitle dark:bg-[#2c2533] dark:text-[#c7bccd]',
  purple: 'bg-momora-lavender-bg text-momora-purple-dark dark:bg-[#3b2745] dark:text-[#f1e7f5]',
  mint: 'bg-momora-mint-bg text-momora-mint-text dark:bg-[#1b2e24] dark:text-[#9ee6bf]',
  rose: 'bg-momora-pink-bg text-[#c04b76] dark:bg-[#3b2533] dark:text-[#e89bb4]',
  blue: 'bg-[#e6effd] text-[#2563eb] dark:bg-[#1e2f47] dark:text-[#93c5fd]',
  amber: 'bg-[#fef3dc] text-[#b45309] dark:bg-[#3b2e1d] dark:text-[#fbbf24]',
  danger: 'bg-[#feecec] text-[#b71c1c] dark:bg-[#361b1e] dark:text-[#f87171]',
}

const dotClasses: Record<BadgeTone, string> = {
  neutral: 'bg-momora-muted',
  purple: 'bg-momora-purple dark:bg-[#d4b3dc]',
  mint: 'bg-momora-mint-text dark:bg-[#6ee7b7]',
  rose: 'bg-[#c04b76] dark:bg-[#e89bb4]',
  blue: 'bg-[#2563eb] dark:bg-[#93c5fd]',
  amber: 'bg-[#d97706] dark:bg-[#fbbf24]',
  danger: 'bg-[#b71c1c] dark:bg-[#f87171]',
}

export function Badge({ tone = 'neutral', dot = false, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold',
        toneClasses[tone],
        className,
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', dotClasses[tone])} />}
      {children}
    </span>
  )
}
