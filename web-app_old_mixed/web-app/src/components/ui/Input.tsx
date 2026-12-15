import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/utils'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  hint?: string
  error?: string
  leftIcon?: ReactNode
  rightElement?: ReactNode
}

export function Input({
  label,
  hint,
  error,
  leftIcon,
  rightElement,
  id,
  className,
  ...props
}: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`
  const hintId = `${inputId}-hint`
  const describedBy = error ? errorId : hint ? hintId : undefined

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-semibold tracking-wide text-momora-subtitle dark:text-[#c7bccd]"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leftIcon && (
          <span className="pointer-events-none absolute left-3.5 text-momora-muted dark:text-[#a69cad]">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(
            'h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-momora-purple-text placeholder:text-momora-muted/75 transition-colors duration-150 focus:outline-none focus:ring-2 dark:bg-[#1f1a24] dark:text-[#ede7ef] dark:placeholder:text-[#8b8194]',
            Boolean(leftIcon) && 'pl-10',
            Boolean(rightElement) && 'pr-11',
            error
              ? 'border-[#d32f2f] focus:border-[#d32f2f] focus:ring-[#d32f2f]/20 dark:border-[#f87171]'
              : 'border-momora-border focus:border-momora-purple focus:ring-momora-purple/15 dark:border-[#3d3245] dark:focus:border-[#d4b3dc] dark:focus:ring-[#d4b3dc]/20',
            props.disabled && 'cursor-not-allowed bg-momora-surface-subtle opacity-65 dark:bg-[#28212f]',
            className,
          )}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-2.5 flex items-center">{rightElement}</div>
        )}
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-[#b71c1c] dark:text-[#f87171]">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-xs text-momora-muted dark:text-[#a69cad]">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
