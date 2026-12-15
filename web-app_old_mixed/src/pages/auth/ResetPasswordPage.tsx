import { useEffect, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Lock, Mail } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Card, ErrorBanner, Input } from '@/components'
import { useAuth, useToast } from '@/hooks'
import { authService } from '@/services'
import { getErrorMessage } from '@/utils'

export function ResetPasswordPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const { clearSession } = useAuth()
  const { showToast } = useToast()

  const roleParam = searchParams.get('role') || 'patient'
  const [email, setEmail] = useState(searchParams.get('email') || '')
  const [resetToken, setResetToken] = useState(searchParams.get('token') || '')

  // Scrub token query parameter from browser URL/history after capturing into state
  useEffect(() => {
    if (searchParams.has('token')) {
      const next = new URLSearchParams(searchParams)
      next.delete('token')
      setSearchParams(next, { replace: true })
    }
  }, [searchParams, setSearchParams])
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const validate = (): string | null => {
    if (!resetToken.trim()) return 'Please provide the 64-character reset token.'
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return 'Please enter a valid email address.'
    }
    if (!newPassword || newPassword.length < 6) {
      return 'Password must be at least 6 characters long.'
    }
    if (newPassword !== confirmPassword) {
      return 'Passwords do not match.'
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
      const response = await authService.resetPassword({
        reset_token: resetToken.trim(),
        new_password: newPassword,
        confirm_password: confirmPassword,
        email: email.trim() || undefined,
      })

      clearSession()
      showToast({
        tone: 'success',
        title: 'Password updated',
        description: response.message || 'You can now log in with your new password.',
      })
      navigate(`/login?role=${encodeURIComponent(roleParam)}`, { replace: true })
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Unable to reset password.'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card padding="lg" className="animate-scale-in">
      <button
        type="button"
        onClick={() => navigate(`/forgot-password?role=${roleParam}`)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-momora-muted transition hover:text-momora-purple-text dark:text-[#b5acb9] dark:hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </button>

      <div className="mt-4">
        <h1 className="text-2xl font-bold tracking-tight text-momora-purple-text sm:text-[28px] dark:text-[#ede7ef]">
          Reset password
        </h1>
        <p className="mt-1 text-sm text-momora-muted dark:text-[#b5acb9]">
          Enter your reset token and choose a new password for your account.
        </p>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4" noValidate>
        {errorMessage && <ErrorBanner message={errorMessage} />}

        <Input
          label="Email address (optional if token is supplied)"
          type="email"
          autoComplete="email"
          placeholder="Enter your registered email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            setErrorMessage(null)
          }}
          leftIcon={<Mail className="h-4 w-4" />}
        />

        <Input
          label="Reset token"
          type="text"
          placeholder="Paste your 64-character reset token"
          value={resetToken}
          onChange={(e) => {
            setResetToken(e.target.value)
            setErrorMessage(null)
          }}
          leftIcon={<KeyRound className="h-4 w-4" />}
        />

        <Input
          label="New password"
          type={showNewPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="Minimum 6 characters"
          value={newPassword}
          onChange={(e) => {
            setNewPassword(e.target.value)
            setErrorMessage(null)
          }}
          leftIcon={<Lock className="h-4 w-4" />}
          rightElement={
            <button
              type="button"
              onClick={() => setShowNewPassword((prev) => !prev)}
              aria-label={showNewPassword ? 'Hide password' : 'Show password'}
              className="rounded-lg p-1.5 text-momora-muted transition hover:text-momora-purple dark:text-[#b5acb9]"
            >
              {showNewPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
          }
        />

        <Input
          label="Confirm new password"
          type={showConfirmPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="Re-enter new password"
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
              aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
              className="rounded-lg p-1.5 text-momora-muted transition hover:text-momora-purple dark:text-[#b5acb9]"
            >
              {showConfirmPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
          }
        />

        <div className="pt-2">
          <Button
            type="submit"
            size="lg"
            fullWidth
            isLoading={isLoading}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            {isLoading ? 'Updating password...' : 'Reset password'}
          </Button>
        </div>
      </form>
    </Card>
  )
}
