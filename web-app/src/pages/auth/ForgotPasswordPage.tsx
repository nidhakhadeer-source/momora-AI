import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, Mail } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Card, ErrorBanner, Input } from '@/components'
import { authService } from '@/services'
import { getErrorMessage } from '@/utils'

export function ForgotPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const roleParam = searchParams.get('role') || 'patient'

  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const trimmed = email.trim()
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setErrorMessage('Please enter a valid email address.')
      return
    }

    setIsLoading(true)
    setErrorMessage(null)

    try {
      const response = await authService.forgotPassword(trimmed)
      setSubmittedMessage(
        response.message ||
          'If an account exists for this email, reset instructions have been generated.',
      )
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Unable to process password recovery request.'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card padding="lg" className="animate-scale-in">
      <button
        type="button"
        onClick={() => navigate(`/login?role=${roleParam}`)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-momora-muted transition hover:text-momora-purple-text dark:text-[#b5acb9] dark:hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to login
      </button>

      <div className="mt-4">
        <h1 className="text-2xl font-bold tracking-tight text-momora-purple-text sm:text-[28px] dark:text-[#ede7ef]">
          Forgot password
        </h1>
        <p className="mt-1 text-sm text-momora-muted dark:text-[#b5acb9]">
          Available for Patient and Doctor accounts. Administrator recovery requires contacting
          your system administrator.
        </p>
      </div>

      {submittedMessage ? (
        <div className="mt-6 space-y-5">
          <div className="rounded-2xl border border-[#cbe8d9] bg-momora-mint-bg/60 p-4 dark:border-[#2d5340] dark:bg-[#1b2e24]">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-momora-mint-text dark:text-[#9ee6bf]" />
              <div>
                <p className="text-sm font-semibold text-momora-mint-text dark:text-[#9ee6bf]">
                  Reset request recorded
                </p>
                <p className="mt-1 text-xs leading-relaxed text-momora-subtitle dark:text-[#d5ede0]">
                  {submittedMessage}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              fullWidth
              rightIcon={<ArrowRight className="h-4 w-4" />}
              onClick={() =>
                navigate(
                  `/reset-password?email=${encodeURIComponent(email.trim())}&role=${encodeURIComponent(roleParam)}`,
                )
              }
            >
              Enter reset token
            </Button>
            <Button
              variant="outline"
              fullWidth
              onClick={() => navigate(`/login?role=${roleParam}`)}
            >
              Return to login
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4" noValidate>
          {errorMessage && <ErrorBanner message={errorMessage} />}

          <Input
            label="Registered email address"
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

          <Button
            type="submit"
            size="lg"
            fullWidth
            isLoading={isLoading}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            {isLoading ? 'Sending request...' : 'Request reset token'}
          </Button>
        </form>
      )}

      <div className="mt-6 border-t border-momora-border-subtle pt-5 text-center dark:border-[#2e2536]">
        <Link
          to={`/reset-password?role=${encodeURIComponent(roleParam)}`}
          className="text-xs font-bold text-momora-purple transition hover:text-momora-purple-dark dark:text-[#d4b3dc]"
        >
          Already have a reset token? Reset password
        </Link>
      </div>
    </Card>
  )
}
