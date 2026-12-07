import { Loader2 } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/utils'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  isLoading?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  fullWidth?: boolean
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-momora-purple text-white hover:bg-momora-purple-dark shadow-xs dark:bg-[#d4b3dc] dark:text-[#2e1935] dark:hover:bg-[#e3c9e9]',
  secondary:
    'bg-momora-lavender-bg text-momora-purple-dark hover:bg-[#e7d7ee] dark:bg-[#3b2745] dark:text-[#f1e7f5] dark:hover:bg-[#493155]',
  outline:
    'border border-momora-border bg-white text-momora-purple-text hover:bg-momora-surface-subtle dark:border-[#3d3245] dark:bg-[#1f1a24] dark:text-[#ede7ef] dark:hover:bg-[#28212f]',
  ghost:
    'text-momora-subtitle hover:bg-momora-surface-subtle dark:text-[#c7bccd] dark:hover:bg-[#28212f]',
  danger:
    'bg-[#b71c1c] text-white hover:bg-[#991b1b] shadow-xs dark:bg-[#dc2626] dark:hover:bg-[#b91c1c]',
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs gap-1.5 rounded-xl',
  md: 'h-10 px-4.5 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-sm gap-2 rounded-full',
}

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      className={cn(
        'inline-flex items-center justify-center font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-momora-purple disabled:cursor-not-allowed disabled:opacity-55 active:scale-[0.985]',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : leftIcon}
      <span>{children}</span>
      {!isLoading && rightIcon}
    </button>
  )
}
