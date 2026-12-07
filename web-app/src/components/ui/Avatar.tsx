import { useState } from 'react'
import { cn, resolveMediaUrl } from '@/utils'

export interface AvatarProps {
  src?: string | null
  name?: string
  initials?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  tone?: 'purple' | 'rose' | 'blue' | 'amber'
  className?: string
}

const sizeClasses = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-lg',
}

const toneClasses = {
  purple: 'bg-momora-lavender-bg text-momora-purple-dark dark:bg-[#3b2745] dark:text-[#f1e7f5]',
  rose: 'bg-momora-pink-bg text-[#c04b76] dark:bg-[#3b2533] dark:text-[#e89bb4]',
  blue: 'bg-[#e6effd] text-[#2563eb] dark:bg-[#1e2f47] dark:text-[#93c5fd]',
  amber: 'bg-[#fef3dc] text-[#b45309] dark:bg-[#3b2e1d] dark:text-[#fbbf24]',
}

function deriveInitials(name?: string, fallback?: string): string {
  if (fallback && fallback.trim()) return fallback.trim().slice(0, 2).toUpperCase()
  if (!name || !name.trim()) return 'MA'
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return parts[0].slice(0, 2).toUpperCase()
}

export function Avatar({
  src,
  name,
  initials,
  size = 'md',
  tone = 'purple',
  className,
}: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const displayInitials = deriveInitials(name, initials)
  const resolvedSrc = resolveMediaUrl(src)
  const imgFailed = Boolean(resolvedSrc && failedSrc === resolvedSrc)

  if (resolvedSrc && !imgFailed) {
    return (
      <img
        src={resolvedSrc}
        alt={name || 'User avatar'}
        loading="lazy"
        decoding="async"
        onError={() => setFailedSrc(resolvedSrc)}
        className={cn(
          'shrink-0 rounded-full border border-momora-border object-cover dark:border-[#3d3245]',
          sizeClasses[size],
          className,
        )}
      />
    )
  }

  return (
    <div
      aria-label={name || 'User avatar'}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-bold',
        sizeClasses[size],
        toneClasses[tone],
        className,
      )}
    >
      {displayInitials}
    </div>
  )
}
