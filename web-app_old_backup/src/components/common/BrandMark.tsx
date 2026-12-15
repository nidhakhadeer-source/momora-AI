import { HeartHandshake } from 'lucide-react'

interface BrandMarkProps {
  compact?: boolean
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <div className="inline-flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-momora-purple text-white shadow-sm">
        <HeartHandshake className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="text-left leading-tight">
          <p className="text-base font-bold tracking-tight text-momora-purple-dark dark:text-white">
            Momora AI
          </p>
          <p className="text-xs text-momora-muted dark:text-purple-200/70">
            Maternal Health Platform
          </p>
        </div>
      )}
    </div>
  )
}
