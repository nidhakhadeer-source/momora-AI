import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Badge, Button, Card, ErrorBanner, Input, Modal } from '@/components'
import { useAuth, useToast } from '@/hooks'
import { authService } from '@/services'
import type { UserRole } from '@/types'
import { getDashboardPathForRole, getErrorMessage } from '@/utils'

const ROLE_META: Record<
  UserRole,
  { title: string; subtitle: string; badgeTone: 'rose' | 'blue' | 'amber' }
> = {
  patient: {
    title: 'Patient login',
    subtitle: 'Continue your personalized pregnancy journey.',
    badgeTone: 'rose',
  },
  doctor: {
    title: 'Doctor & Clinician login',
    subtitle: 'Access patient monitoring and clinical tools.',
    badgeTone: 'blue',
  },
  admin: {
    title: 'Administrator login',
    subtitle: 'Manage system access and healthcare settings.',
    badgeTone: 'amber',
  },
}

function parseRole(raw: string | null): UserRole {
  if (raw === 'doctor' || raw === 'admin' || raw === 'patient') return raw
  return 'patient'
}

export function LoginPage() {
  const [searchParams] = useSearchParams()
  const selectedRole = parseRole(searchParams.get('role'))
  return <LoginForm key={selectedRole} selectedRole={selectedRole} />
}

function LoginForm({ selectedRole }: { selectedRole: UserRole }) {
  const navigate = useNavigate()
  const { setSession, sessionExpiredMessage, consumeSessionExpiredMessage } = useAuth()
  const { showToast } = useToast()

  const meta = ROLE_META[selectedRole]

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [showProviderModal, setShowProviderModal] = useState(false)

  const displayError = errorMessage ?? sessionExpiredMessage

  const clearErrors = () => {
    setErrorMessage(null)
    if (sessionExpiredMessage) {
      consumeSessionExpiredMessage()
    }
  }

  const validate = (): string | null => {
    const trimmedEmail = email.trim()
    if (!trimmedEmail) return 'Please enter your email address.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return 'Please enter a valid email address.'
    }
    if (!password) return 'Please enter your password.'
    return null
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const validationError = validate()
    if (validationError) {
      setErrorMessage(validationError)
      return
    }

    setIsLoading(true)
    clearErrors()

    try {
      const response = await authService.login({
        email: email.trim(),
        password,
        role: selectedRole,
      })

      if (!response.success || !response.token || !response.user) {
        setErrorMessage(response.message || 'Invalid email or password.')
        return
      }

      setSession({
        token: response.token,
        expiresAt: response.expires_at ?? null,
        user: response.user,
      })

      showToast({
        tone: 'success',
        title: `Welcome back, ${response.user.name}`,
        description: `Signed in to your ${response.user.role} portal.`,
      })

      navigate(getDashboardPathForRole(response.user.role), { replace: true })
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Invalid email or password.'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      <Card padding="lg" className="animate-scale-in">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/role-select')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-momora-muted transition hover:text-momora-purple-text dark:text-[#b5acb9] dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Change role
          </button>

          <Badge tone={meta.badgeTone} dot className="capitalize">
            {selectedRole}
          </Badge>
        </div>

        <div className="mt-4">
          <h1 className="text-2xl font-bold tracking-tight text-momora-purple-text sm:text-[28px] dark:text-[#ede7ef]">
            {meta.title}
          </h1>
          <p className="mt-1 text-sm text-momora-muted dark:text-[#b5acb9]">{meta.subtitle}</p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4" noValidate>
          {displayError && <ErrorBanner message={displayError} />}

          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              clearErrors()
            }}
            leftIcon={<Mail className="h-4 w-4" />}
          />

          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              clearErrors()
            }}
            leftIcon={<Lock className="h-4 w-4" />}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="rounded-lg p-1.5 text-momora-muted transition hover:text-momora-purple dark:text-[#b5acb9] dark:hover:text-[#d4b3dc]"
              >
                {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </button>
            }
          />

          {selectedRole !== 'admin' && (
            <div className="flex justify-end">
              <Link
                to={`/forgot-password?role=${selectedRole}`}
                className="text-xs font-semibold text-momora-purple transition hover:text-momora-purple-dark dark:text-[#d4b3dc]"
              >
                Forgot password?
              </Link>
            </div>
          )}

          <div className="pt-2">
            <Button
              type="submit"
              size="lg"
              fullWidth
              isLoading={isLoading}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              {isLoading ? 'Logging in...' : 'Log in securely'}
            </Button>
          </div>
        </form>

        <div className="mt-6 border-t border-momora-border-subtle pt-5 text-center dark:border-[#2e2536]">
          {selectedRole === 'patient' && (
            <Link
              to="/signup"
              className="text-xs font-bold text-momora-purple transition hover:text-momora-purple-dark dark:text-[#d4b3dc]"
            >
              New patient? Create a patient account
            </Link>
          )}
          {selectedRole === 'doctor' && (
            <button
              type="button"
              onClick={() => setShowProviderModal(true)}
              className="text-xs font-bold text-momora-purple transition hover:text-momora-purple-dark dark:text-[#d4b3dc]"
            >
              New clinician? Request provider access
            </button>
          )}
          {selectedRole === 'admin' && (
            <p className="text-xs text-momora-muted dark:text-[#a69cad]">
              System Administrator portal · Self-registration is disabled.
            </p>
          )}
        </div>
      </Card>

      <Modal
        isOpen={showProviderModal}
        onClose={() => setShowProviderModal(false)}
        title="Clinician Account Access"
        subtitle="Managed via Clinic Administration"
        size="sm"
        footer={
          <Button size="sm" onClick={() => setShowProviderModal(false)}>
            Got it
          </Button>
        }
      >
        <p className="text-sm leading-relaxed text-momora-subtitle dark:text-[#c7bccd]">
          Doctor accounts are provisioned directly by a Momora AI clinic administrator with your
          medical license ID and assigned facility. Contact your administrator to receive your
          login credentials.
        </p>
      </Modal>
    </>
  )
}
