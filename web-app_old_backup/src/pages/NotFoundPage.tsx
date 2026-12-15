import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <p className="text-sm font-semibold uppercase tracking-widest text-momora-purple">404</p>
      <h1 className="mt-2 text-2xl font-bold text-momora-purple-text dark:text-white">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-momora-muted dark:text-purple-200/70">
        The requested route is not configured yet.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-momora-purple px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-momora-purple-dark"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to home
      </Link>
    </div>
  )
}
