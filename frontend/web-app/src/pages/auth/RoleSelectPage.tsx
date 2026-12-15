import { ArrowLeft, ChevronRight, Heart, ShieldCheck, Stethoscope } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Card } from '@/components'
import type { UserRole } from '@/types'
import { cn } from '@/utils'

const ROLE_CARDS: Array<{
  role: UserRole
  title: string
  subtitle: string
  description: string
  variant: 'blush' | 'blue' | 'amber'
  iconBg: string
  iconText: string
  icon: typeof Heart
}> = [
  {
    role: 'patient',
    title: 'Patient',
    subtitle: 'Expectant Mother',
    description: 'Track vitals, appointments, medications, baby growth, and consult your care team.',
    variant: 'blush',
    iconBg: 'bg-[#f8d3dc] dark:bg-[#3b2533]',
    iconText: 'text-[#c04b76] dark:text-[#e89bb4]',
    icon: Heart,
  },
  {
    role: 'doctor',
    title: 'Doctor',
    subtitle: 'Medical Professional',
    description: 'Monitor assigned patients, review reports, manage clinic schedule, and issue e-Rx.',
    variant: 'blue',
    iconBg: 'bg-[#cce0f8] dark:bg-[#21324b]',
    iconText: 'text-[#2563eb] dark:text-[#93c5fd]',
    icon: Stethoscope,
  },
  {
    role: 'admin',
    title: 'Admin',
    subtitle: 'Administrator',
    description: 'Provision clinician accounts, manage patient access, security, and audit logs.',
    variant: 'amber',
    iconBg: 'bg-[#fcdcb0] dark:bg-[#3b2e1d]',
    iconText: 'text-[#d97706] dark:text-[#fbbf24]',
    icon: ShieldCheck,
  },
]

export function RoleSelectPage() {
  const navigate = useNavigate()

  const handleSelectRole = (role: UserRole) => {
    navigate(`/login?role=${role}`)
  }

  return (
    <Card padding="lg" className="animate-scale-in">
      <button
        type="button"
        onClick={() => navigate('/')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-momora-muted transition hover:text-momora-purple-text dark:text-[#b5acb9] dark:hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </button>

      <div className="mt-4">
        <h1 className="text-2xl font-bold tracking-tight text-momora-purple-text sm:text-[28px] dark:text-[#ede7ef]">
          Select Your Role
        </h1>
        <p className="mt-1 text-sm text-momora-muted dark:text-[#b5acb9]">Continue as:</p>
      </div>

      <div className="mt-6 space-y-3.5">
        {ROLE_CARDS.map((item) => {
          const Icon = item.icon
          return (
            <Card
              key={item.role}
              variant={item.variant}
              interactive
              padding="md"
              onClick={() => handleSelectRole(item.role)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  handleSelectRole(item.role)
                }
              }}
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div
                    className={cn(
                      'flex h-12 w-12 shrink-0 items-center justify-center rounded-full',
                      item.iconBg,
                      item.iconText,
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-base font-bold text-momora-purple-text dark:text-[#ede7ef]">
                      {item.title}
                    </p>
                    <p className="text-xs font-semibold text-momora-subtitle dark:text-[#c7bccd]">
                      {item.subtitle}
                    </p>
                    <p className="mt-1 text-xs text-momora-muted dark:text-[#a69cad]">
                      {item.description}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-momora-muted dark:text-[#b5acb9]" />
              </div>
            </Card>
          )
        })}
      </div>
    </Card>
  )
}
