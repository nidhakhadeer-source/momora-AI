import { HeartPulse, Moon, ShieldCheck, Sparkles, Sun } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'
import { BrandMark, CardSkeleton, RouteSuspense } from '@/components'
import { useTheme } from '@/hooks'

export function AuthLayout() {
  const { isDark, toggleTheme } = useTheme()

  return (
    <div className="min-h-screen bg-[#faf8fc] dark:bg-[#141218]">
      <a
        href="#auth-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-momora-purple focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link to="/" className="focus:outline-none">
          <BrandMark />
        </Link>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-momora-border bg-white text-momora-purple transition hover:bg-momora-lavender-bg dark:border-[#3d3245] dark:bg-[#1f1a24] dark:text-[#d4b3dc]"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      <main
        id="auth-main-content"
        tabIndex={-1}
        className="mx-auto grid max-w-6xl gap-8 px-4 pb-12 focus:outline-none sm:px-6 lg:grid-cols-12 lg:items-start"
      >
        <aside className="hidden rounded-3xl border border-momora-border-subtle bg-white p-8 shadow-xs lg:col-span-5 lg:block dark:border-[#2e2536] dark:bg-[#1f1a24]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-momora-pink-bg px-3 py-1 text-xs font-semibold text-[#c04b76] dark:bg-[#3b2533] dark:text-[#e89bb4]">
            Maternal Care Ecosystem
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-momora-purple-text dark:text-[#ede7ef]">
            Calm, connected prenatal monitoring for mothers &amp; clinicians.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-momora-muted dark:text-[#b5acb9]">
            One unified clinical platform connecting daily maternal vitals, guided AI support,
            two-way obstetric consultations, and digital prescriptions.
          </p>

          <ul className="mt-6 space-y-4">
            <li className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-momora-pink-bg text-[#c04b76] dark:bg-[#3b2533] dark:text-[#e89bb4]">
                <HeartPulse className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                  Vitals &amp; Gestational Tracking
                </p>
                <p className="text-xs text-momora-muted dark:text-[#a69cad]">
                  Blood pressure, weight trends, symptoms, and week-by-week fetal milestones.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-momora-lavender-bg text-momora-purple dark:bg-[#3b2745] dark:text-[#d4b3dc]">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                  Clinically Grounded AI Companion
                </p>
                <p className="text-xs text-momora-muted dark:text-[#a69cad]">
                  Safe, non-diagnostic pregnancy Q&amp;A with instant red-flag triage.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-momora-mint-bg text-momora-mint-text dark:bg-[#1b2e24] dark:text-[#9ee6bf]">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                  Role-Isolated Care Portals
                </p>
                <p className="text-xs text-momora-muted dark:text-[#a69cad]">
                  Dedicated portals for Expectant Mothers, Obstetricians, and Administrators.
                </p>
              </div>
            </li>
          </ul>
        </aside>

        <section className="lg:col-span-7">
          <RouteSuspense fallback={<CardSkeleton />}>
            <Outlet />
          </RouteSuspense>
        </section>
      </main>
    </div>
  )
}
