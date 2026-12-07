import { AlertCircle, RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/utils'
import { Button } from './Button'

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode
  title: string
  description: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-momora-border bg-white/70 px-6 py-12 text-center dark:border-[#3d3245] dark:bg-[#1f1a24]/70',
        className,
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-momora-lavender-bg text-momora-purple dark:bg-[#3b2745] dark:text-[#d4b3dc]">
        {icon}
      </div>
      <h3 className="mt-4 text-base font-bold text-momora-purple-text dark:text-[#ede7ef]">
        {title}
      </h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-momora-muted dark:text-[#b5acb9]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorBanner({
  message,
  onRetry,
  className,
}: {
  message: string
  onRetry?: () => void
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#fecaca] bg-[#fff5f5] px-4 py-3 dark:border-[#63292e] dark:bg-[#2d1a1d]',
        className,
      )}
    >
      <div className="flex items-center gap-2.5">
        <AlertCircle className="h-4 w-4 shrink-0 text-[#b71c1c] dark:text-[#f87171]" />
        <p className="text-xs font-medium text-[#991b1b] dark:text-[#fecaca]">{message}</p>
      </div>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          onClick={onRetry}
        >
          Retry
        </Button>
      )}
    </div>
  )
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string
  title: string
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-momora-purple dark:text-[#d4b3dc]">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-momora-purple-text sm:text-[28px] dark:text-[#ede7ef]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 text-sm text-momora-muted dark:text-[#b5acb9]">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  )
}

export function StatCard({
  label,
  value,
  meta,
  icon,
  tone = 'purple',
  onClick,
}: {
  label: string
  value: string | number
  meta?: string
  icon: ReactNode
  tone?: 'purple' | 'rose' | 'mint' | 'blue' | 'amber'
  onClick?: () => void
}) {
  const iconTone = {
    purple: 'bg-momora-lavender-bg text-momora-purple dark:bg-[#3b2745] dark:text-[#d4b3dc]',
    rose: 'bg-momora-pink-bg text-[#c04b76] dark:bg-[#3b2533] dark:text-[#e89bb4]',
    mint: 'bg-momora-mint-bg text-momora-mint-text dark:bg-[#1b2e24] dark:text-[#9ee6bf]',
    blue: 'bg-[#e6effd] text-[#2563eb] dark:bg-[#1e2f47] dark:text-[#93c5fd]',
    amber: 'bg-[#fef3dc] text-[#b45309] dark:bg-[#3b2e1d] dark:text-[#fbbf24]',
  }[tone]

  return (
    <div
      onClick={onClick}
      className={cn(
        'rounded-2xl border border-momora-border-subtle bg-white p-5 shadow-[0_1px_2px_rgba(45,35,53,0.04)] transition-all duration-150 dark:border-[#2e2536] dark:bg-[#1f1a24]',
        onClick &&
          'cursor-pointer hover:-translate-y-0.5 hover:border-momora-purple/40 hover:shadow-[0_6px_18px_rgba(45,35,53,0.06)] dark:hover:border-[#d4b3dc]/40',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold text-momora-muted dark:text-[#b5acb9]">{label}</p>
        <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', iconTone)}>
          {icon}
        </div>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight text-momora-purple-text dark:text-[#ede7ef]">
        {value}
      </p>
      {meta && <p className="mt-1 text-xs text-momora-muted dark:text-[#a69cad]">{meta}</p>}
    </div>
  )
}
