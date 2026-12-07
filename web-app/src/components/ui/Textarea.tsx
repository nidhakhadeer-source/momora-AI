import { useId, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/utils'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  hint?: string
  error?: string
}

export function Textarea({ label, hint, error, id, className, ...props }: TextareaProps) {
  const generatedId = useId()
  const textareaId = id ?? generatedId
  const errorId = `${textareaId}-error`
  const hintId = `${textareaId}-hint`
  const describedBy = error ? errorId : hint ? hintId : undefined

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={textareaId}
          className="block text-xs font-semibold tracking-wide text-momora-subtitle dark:text-[#c7bccd]"
        >
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={cn(
          'min-h-[96px] w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-momora-purple-text placeholder:text-momora-muted/75 transition-colors duration-150 focus:outline-none focus:ring-2 dark:bg-[#1f1a24] dark:text-[#ede7ef] dark:placeholder:text-[#8b8194]',
          error
            ? 'border-[#d32f2f] focus:border-[#d32f2f] focus:ring-[#d32f2f]/20 dark:border-[#f87171]'
            : 'border-momora-border focus:border-momora-purple focus:ring-momora-purple/15 dark:border-[#3d3245] dark:focus:border-[#d4b3dc] dark:focus:ring-[#d4b3dc]/20',
          className,
        )}
        {...props}
      />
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

export interface SelectOption {
  label: string
  value: string
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  hint?: string
  error?: string
  options: SelectOption[]
}

export function Select({ label, hint, error, options, id, className, ...props }: SelectProps) {
  const generatedId = useId()
  const selectId = id ?? generatedId
  const errorId = `${selectId}-error`
  const hintId = `${selectId}-hint`
  const describedBy = error ? errorId : hint ? hintId : undefined

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={selectId}
          className="block text-xs font-semibold tracking-wide text-momora-subtitle dark:text-[#c7bccd]"
        >
          {label}
        </label>
      )}
      <select
        id={selectId}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={cn(
          'h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-momora-purple-text transition-colors duration-150 focus:outline-none focus:ring-2 dark:bg-[#1f1a24] dark:text-[#ede7ef]',
          error
            ? 'border-[#d32f2f] focus:border-[#d32f2f] focus:ring-[#d32f2f]/20 dark:border-[#f87171]'
            : 'border-momora-border focus:border-momora-purple focus:ring-momora-purple/15 dark:border-[#3d3245] dark:focus:border-[#d4b3dc] dark:focus:ring-[#d4b3dc]/20',
          className,
        )}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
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
