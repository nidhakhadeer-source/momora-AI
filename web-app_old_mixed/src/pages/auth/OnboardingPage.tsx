import { ArrowRight, HeartHandshake, ShieldCheck, Sparkles } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button, Card } from '@/components'
import { storage } from '@/utils'

export function OnboardingPage() {
  const navigate = useNavigate()

  const handleGetStarted = () => {
    storage.setOnboardingCompleted(true)
    navigate('/role-select')
  }

  const handlePatientSignUp = () => {
    storage.setOnboardingCompleted(true)
    navigate('/signup')
  }

  return (
    <Card padding="lg" className="animate-scale-in">
      <div className="inline-flex items-center gap-2 rounded-full bg-momora-lavender-bg px-3.5 py-1.5 text-xs font-semibold text-momora-purple-dark dark:bg-[#3b2745] dark:text-[#f1e7f5]">
        <HeartHandshake className="h-4 w-4" />
        Welcome to Momora AI
      </div>

      <h1 className="mt-5 text-3xl font-bold tracking-tight text-momora-purple-text dark:text-[#ede7ef]">
        Personalized maternal care, calmly connected.
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-momora-subtitle dark:text-[#c7bccd]">
        Track blood pressure, maternal weight, fetal development, medications, and antenatal
        appointments alongside guided AI support and your assigned maternity care team.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Card variant="blush" padding="sm">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/80 text-[#c04b76] dark:bg-[#3b2533] dark:text-[#e89bb4]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                AI Pregnancy Companion
              </p>
              <p className="mt-0.5 text-xs text-momora-muted dark:text-[#b5acb9]">
                Week-aware educational guidance with red-flag symptom triage.
              </p>
            </div>
          </div>
        </Card>

        <Card variant="lavender" padding="sm">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/80 text-momora-purple dark:bg-[#3b2745] dark:text-[#d4b3dc]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-momora-purple-text dark:text-[#ede7ef]">
                Clinician Continuity
              </p>
              <p className="mt-0.5 text-xs text-momora-muted dark:text-[#b5acb9]">
                Two-way doctor messaging, medical report vault, and e-prescriptions.
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button
          size="lg"
          fullWidth
          onClick={handleGetStarted}
          rightIcon={<ArrowRight className="h-4 w-4" />}
        >
          Sign In to Portal
        </Button>
        <Button
          size="lg"
          variant="outline"
          fullWidth
          onClick={handlePatientSignUp}
        >
          Create Patient Account
        </Button>
      </div>
    </Card>
  )
}
