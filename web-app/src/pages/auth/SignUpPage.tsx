import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Calendar, Eye, EyeOff, Lock, Mail, User } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Card, ErrorBanner, Input } from '@/components'
import { useAuth, useToast } from '@/hooks'
import { authService } from '@/services'
import { getErrorMessage } from '@/utils'

function calculateAgeYears(dobIso: string): number | null {
  const parsed = new Date(`${dobIso}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return null

  const today = new Date()
  let age = today.getFullYear() - parsed.getFullYear()
  const monthDiff = today.getMonth() - parsed.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < parsed.getDate())) {
    age--
  }
  return age
}

export function SignUpPage() {
  const navigate = useNavigate()
  const { setSession } = useAuth()
  const { showToast } = useToast()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isTermsAgreed, setIsTermsAgreed] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [maxDobIso] = useState(() => new Date().toISOString().split('T')[0])

  const validate = (): string | null => {
    if (!fullName.trim()) return 'Please enter your full name.'
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return 'Please provide a valid email address.'
    }
    if (!dateOfBirth) return 'Please select your date of birth.'
    const age = calculateAgeYears(dateOfBirth)
    if (age === null) return 'Invalid date of birth.'
    if (dateOfBirth > maxDobIso) return 'Date of birth cannot be in the future.'
    if (age < 18) return 'You must be at least 18 years old to register.'
    if (!password || password.length < 6) {
      return 'Password must be at least 6 characters long.'
    }
    if (password !== confirmPassword) return 'Passwords do not match.'
    if (!isTermsAgreed) {
      return 'Please agree to the Terms and Privacy Notice.'
    }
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
    setErrorMessage(null)

    try {
      const response = await authService.signup({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        dateOfBirth,
      })

      if (!response.success || !response.token || !response.user) {
        setErrorMessage(response.message || 'Registration failed.')
        return
      }

      setSession({
        token: response.token,
        expiresAt: response.expires_at ?? null,
        user: response.user,
      })

      showToast({
        tone: 'success',
        title: 'Account created',
        description: 'Your personalized pregnancy care workspace is ready.',
      })

      navigate('/patient/dashboard', { replace: true })
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Registration failed. Please try again.'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card padding="lg" className="animate-scale-in">
      <button
        type="button"
        onClick={() => navigate('/login?role=patient')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-momora-muted transition hover:text-momora-purple-text dark:text-[#b5acb9] dark:hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Patient login
      </button>

      <div className="mt-4">
        <h1 className="text-2xl font-bold tracking-tight text-momora-purple-dark sm:text-[28px] dark:text-[#ede7ef]">
          Begin your journey
        </h1>
        <p className="mt-1 text-sm text-momora-muted dark:text-[#b5acb9]">
          Create your personal patient account.
        </p>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4" noValidate>
        {errorMessage && <ErrorBanner message={errorMessage} />}

        <Input
          label="Full name"
          type="text"
          autoComplete="name"
          placeholder="Enter your full name"
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value)
            setErrorMessage(null)
          }}
          leftIcon={<User className="h-4 w-4" />}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setErrorMessage(null)
            }}
            leftIcon={<Mail className="h-4 w-4" />}
          />

          <Input
            label="Date of birth"
            type="date"
            max={maxDobIso}
            value={dateOfBirth}
            onChange={(e) => {
              setDateOfBirth(e.target.value)
              setErrorMessage(null)
            }}
            leftIcon={<Calendar className="h-4 w-4" />}
            hint="Must be 18 or older"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Create password"
            hint="At least 6 characters (12+ recommended)."
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              setErrorMessage(null)
            }}
            leftIcon={<Lock className="h-4 w-4" />}
            rightElement={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="rounded-lg p-1.5 text-momora-muted transition hover:text-momora-purple dark:text-[#b5acb9]"
              >
                {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </button>
            }
          />

          <Input
            label="Confirm password"
            type={showConfirmPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value)
              setErrorMessage(null)
            }}
            leftIcon={<Lock className="h-4 w-4" />}
            rightElement={
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                className="rounded-lg p-1.5 text-momora-muted transition hover:text-momora-purple dark:text-[#b5acb9]"
              >
                {showConfirmPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </button>
            }
          />
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-momora-border-subtle bg-momora-surface-subtle/60 p-3.5 dark:border-[#2e2536] dark:bg-[#241e2c]">
          <input
            type="checkbox"
            checked={isTermsAgreed}
            onChange={(e) => {
              setIsTermsAgreed(e.target.checked)
              setErrorMessage(null)
            }}
            className="mt-0.5 h-4 w-4 rounded border-momora-border accent-momora-purple"
          />
          <span className="text-xs leading-relaxed text-momora-subtitle dark:text-[#c7bccd]">
            I agree to the Terms and Privacy Notice, including processing sensitive health data for
            my pregnancy care.
          </span>
        </label>

        <div className="pt-2">
          <Button
            type="submit"
            size="lg"
            fullWidth
            isLoading={isLoading}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            {isLoading ? 'Creating account...' : 'Create patient account'}
          </Button>
        </div>
      </form>

      <div className="mt-6 border-t border-momora-border-subtle pt-5 text-center dark:border-[#2e2536]">
        <Link
          to="/login?role=patient"
          className="text-xs font-bold text-momora-purple transition hover:text-momora-purple-dark dark:text-[#d4b3dc]"
        >
          Already have an account? Log in
        </Link>
      </div>
    </Card>
  )
}
