import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Calendar, Moon, Settings, ShieldCheck, Stethoscope, Sun, Users } from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  ErrorBanner,
  PageHeader,
} from '@/components'
import { useAuth, useTheme } from '@/hooks'
import { adminService } from '@/services'
import type { AdminProfileData } from '@/types'
import { getErrorMessage } from '@/utils'

export function AdminProfilePage() {
  const { user, updateUser } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const latestUserRef = useRef(user)

  useEffect(() => {
    latestUserRef.current = user
  }, [user])

  const [profile, setProfile] = useState<AdminProfileData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    adminService
      .getProfile()
      .then((response) => {
        if (!active) return
        if (response.success && response.data) {
          setProfile(response.data)
          const syncedPhoto =
            response.data.photoUrl ||
            response.data.photo_url ||
            response.data.profilePhoto ||
            response.data.profile_photo ||
            null
          const currentUser = latestUserRef.current
          if (currentUser && syncedPhoto && syncedPhoto !== currentUser.profile_photo) {
            updateUser({ profile_photo: syncedPhoto })
          }
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load administrator profile.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch admin profile.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [updateUser])

  const profilePhotoSrc =
    profile?.photoUrl ||
    profile?.photo_url ||
    profile?.profilePhoto ||
    profile?.profile_photo ||
    user?.profile_photo ||
    null

  if (isLoading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Administration"
        title="Admin Profile"
        subtitle="Verified administrator identity, display preferences, and security management links."
      />

      {errorMessage && <ErrorBanner message={errorMessage} />}

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card className="space-y-5 text-center">
          <div className="flex flex-col items-center">
            <Avatar src={profilePhotoSrc} name={profile?.name || user?.name || 'Admin'} size="xl" />
            <h2 className="mt-4 text-lg font-bold text-momora-purple-text dark:text-[#ede7ef]">
              {profile?.name || user?.name}
            </h2>
            <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
              {profile?.email || user?.email}
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Badge tone="purple">Administrator</Badge>
              <Badge tone={profile?.is_active === 1 ? 'mint' : 'danger'}>
                {profile?.is_active === 1 ? 'Active Account' : 'Inactive'}
              </Badge>
            </div>
          </div>

          {profile?.created_at && (
            <div className="flex items-center justify-center gap-2 border-t border-momora-border-subtle pt-4 text-xs text-momora-muted dark:border-[#2e2536] dark:text-[#b4a7be]">
              <Calendar className="h-4 w-4 text-momora-purple dark:text-[#d4b3dc]" />
              <span>Account created: {profile.created_at}</span>
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Appearance" subtitle="Choose your preferred workspace theme" />
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {isDark ? (
                  <Moon className="h-5 w-5 text-[#d4b3dc]" />
                ) : (
                  <Sun className="h-5 w-5 text-momora-purple" />
                )}
                <div>
                  <p className="text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                    {isDark ? 'Dark Theme' : 'Light Theme'}
                  </p>
                  <p className="text-xs text-momora-muted dark:text-[#b4a7be]">
                    Persisted across sessions in your browser.
                  </p>
                </div>
              </div>
              <Button variant="secondary" size="sm" onClick={toggleTheme}>
                Toggle Theme
              </Button>
            </div>
          </Card>

          <Card>
            <CardHeader title="Security & Directory Shortcuts" subtitle="Quick access to administrative controls" />
            <div className="grid gap-2.5">
              <Link
                to="/admin/settings"
                className="flex items-center justify-between rounded-xl border border-momora-border-subtle px-4 py-3 text-sm font-semibold text-momora-purple-text transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:text-[#ede7ef] dark:hover:bg-[#251f2d]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Settings className="h-4 w-4 text-momora-purple" />
                  Password, Session Timeout &amp; Audit Log
                </span>
                <ArrowRight className="h-4 w-4 text-momora-muted" />
              </Link>

              <Link
                to="/admin/doctors"
                className="flex items-center justify-between rounded-xl border border-momora-border-subtle px-4 py-3 text-sm font-medium text-momora-purple-text transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:text-[#ede7ef] dark:hover:bg-[#251f2d]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Stethoscope className="h-4 w-4 text-momora-purple" />
                  Manage Doctors Directory
                </span>
                <ArrowRight className="h-4 w-4 text-momora-muted" />
              </Link>

              <Link
                to="/admin/patients"
                className="flex items-center justify-between rounded-xl border border-momora-border-subtle px-4 py-3 text-sm font-medium text-momora-purple-text transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:text-[#ede7ef] dark:hover:bg-[#251f2d]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Users className="h-4 w-4 text-momora-rose" />
                  Manage Patient Accounts
                </span>
                <ArrowRight className="h-4 w-4 text-momora-muted" />
              </Link>

              <Link
                to="/admin/pharmacy-verification"
                className="flex items-center justify-between rounded-xl border border-momora-border-subtle px-4 py-3 text-sm font-medium text-momora-purple-text transition hover:border-momora-purple/40 hover:bg-momora-surface-subtle/60 dark:border-[#342a3d] dark:text-[#ede7ef] dark:hover:bg-[#251f2d]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-momora-purple" />
                  Pharmacy E-Prescription Verification
                </span>
                <ArrowRight className="h-4 w-4 text-momora-muted" />
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
