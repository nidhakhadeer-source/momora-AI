import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { useToast } from '@/hooks/useToast'
import type { ToastTone } from '@/store/toastContext'
import { cn } from '@/utils'

const toneConfig: Record<
  ToastTone,
  { icon: typeof CheckCircle2; wrapper: string; iconClass: string }
> = {
  success: {
    icon: CheckCircle2,
    wrapper:
      'border-[#cbe8d9] bg-white dark:border-[#2d5340] dark:bg-[#1b2e24]',
    iconClass: 'text-momora-mint-text dark:text-[#9ee6bf]',
  },
  error: {
    icon: XCircle,
    wrapper:
      'border-[#fecaca] bg-white dark:border-[#63292e] dark:bg-[#2d1a1d]',
    iconClass: 'text-[#b71c1c] dark:text-[#f87171]',
  },
  warning: {
    icon: AlertTriangle,
    wrapper:
      'border-[#fde4c2] bg-white dark:border-[#4e3c27] dark:bg-[#2a2016]',
    iconClass: 'text-[#b45309] dark:text-[#fbbf24]',
  },
  info: {
    icon: Info,
    wrapper:
      'border-momora-border bg-white dark:border-[#3d3245] dark:bg-[#28212f]',
    iconClass: 'text-momora-purple dark:text-[#d4b3dc]',
  },
}

export function ToastViewport() {
  const { toasts, dismissToast } = useToast()

  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-20 left-4 z-50 flex max-w-sm flex-col gap-2.5 sm:right-6 sm:left-auto lg:bottom-6"
    >
      {toasts.map((toast) => {
        const cfg = toneConfig[toast.tone]
        const Icon = cfg.icon
        return (
          <div
            key={toast.id}
            className={cn(
              'animate-toast-in pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-lg',
              cfg.wrapper,
            )}
          >
            <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', cfg.iconClass)} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                {toast.title}
              </p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-momora-muted dark:text-[#c7bccd]">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-momora-muted transition hover:bg-black/5 hover:text-momora-purple-text dark:text-[#b5acb9] dark:hover:bg-white/10 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
