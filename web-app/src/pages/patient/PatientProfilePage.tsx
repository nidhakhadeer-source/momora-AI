import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import {
  Camera,
  CheckCircle2,
  Moon,
  Save,
  ShieldCheck,
  Stethoscope,
  Sun,
} from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  ErrorBanner,
  Input,
  PageHeader,
  Select,
  Textarea,
} from '@/components'
import { useAuth, useTheme, useToast } from '@/hooks'
import { patientService } from '@/services'
import type { PatientProfileData } from '@/types'
import { getErrorMessage } from '@/utils'

const BLOOD_GROUPS = [
  'O positive',
  'O negative',
  'A positive',
  'A negative',
  'B positive',
  'B negative',
  'AB positive',
  'AB negative',
]

function normalizeDateForInput(raw: string | null | undefined): string {
  if (!raw) return ''
  const trimmed = raw.trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed
  const parsed = new Date(trimmed)
  if (Number.isNaN(parsed.getTime())) return ''
  const yyyy = parsed.getFullYear()
  const mm = String(parsed.getMonth() + 1).padStart(2, '0')
  const dd = String(parsed.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

export function PatientProfilePage() {
  const { user, updateUser } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const { showToast } = useToast()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [profile, setProfile] = useState<PatientProfileData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [gender, setGender] = useState('Female')
  const [bloodGroup, setBloodGroup] = useState('O positive')
  const [address, setAddress] = useState('')
  const [reminderSummary, setReminderSummary] = useState('')
  const [isCareTeamSharingOn, setIsCareTeamSharingOn] = useState(true)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const applyProfileToForm = useCallback((data: PatientProfileData) => {
    setProfile(data)
    setFullName(data.fullName || '')
    setEmail(data.email || '')
    setPhone(data.phone || '')
    setDateOfBirth(normalizeDateForInput(data.dateOfBirth))
    setGender(data.gender || 'Female')
    setBloodGroup(data.bloodGroup || 'O positive')
    setAddress(data.address || '')
    setReminderSummary(data.reminderSummary || '')
    setIsCareTeamSharingOn(Boolean(data.isCareTeamSharingOn))
  }, [])

  const loadProfile = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage(null)
    try {
      const response = await patientService.getProfile()
      if (response.success && response.data) {
        applyProfileToForm(response.data)
      } else {
        throw new Error(response.message || 'Unable to load profile.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to fetch patient profile.'))
    } finally {
      setIsLoading(false)
    }
  }, [applyProfileToForm])

  useEffect(() => {
    let active = true
    patientService
      .getProfile()
      .then((response) => {
        if (!active) return
        if (response.success && response.data) {
          applyProfileToForm(response.data)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load profile.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch patient profile.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [applyProfileToForm])

  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !user) return

    if (!file.type.startsWith('image/')) {
      showToast({
        tone: 'error',
        title: 'Invalid file type',
        description: 'Please select a PNG, JPG, or WEBP image file.',
      })
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast({
        tone: 'error',
        title: 'Image too large',
        description: 'Profile photos must be 5 MB or smaller.',
      })
      return
    }

    setIsUploadingPhoto(true)
    try {
      const response = await patientService.uploadProfilePhoto(user.id, file)
      if (response.success) {
        const nextPhoto = response.data?.photo_url || response.data?.profile_photo || null
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                photoUrl: nextPhoto ?? prev.photoUrl,
                profilePhoto: response.data?.profile_photo ?? prev.profilePhoto,
              }
            : prev,
        )
        if (nextPhoto) {
          updateUser({ profile_photo: nextPhoto })
        }
        showToast({
          tone: 'success',
          title: 'Photo updated',
          description: 'Your profile avatar has been updated.',
        })
      } else {
        showToast({
          tone: 'error',
          title: 'Upload failed',
          description: response.message || 'Could not upload photo.',
        })
      }
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Upload failed',
        description: getErrorMessage(error, 'Unable to upload profile photo.'),
      })
    } finally {
      setIsUploadingPhoto(false)
    }
  }

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {}
    if (!fullName.trim()) errors.fullName = 'Full name is required.'
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Enter a valid email address.'
    }
    if (phone.trim().length > 20) {
      errors.phone = 'Phone number must be 20 characters or fewer.'
    }
    if (dateOfBirth) {
      const parsed = new Date(dateOfBirth)
      if (Number.isNaN(parsed.getTime()) || parsed > new Date()) {
        errors.dateOfBirth = 'Date of birth cannot be in the future.'
      }
    }
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!validateForm()) return

    setIsSaving(true)
    try {
      const response = await patientService.updateProfile({
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        date_of_birth: dateOfBirth,
        gender,
        blood_group: bloodGroup,
        address: address.trim(),
        reminder_summary: reminderSummary.trim(),
        is_care_team_sharing_on: isCareTeamSharingOn ? 1 : 0,
      })

      if (response.success) {
        updateUser({
          name: fullName.trim(),
          email: email.trim(),
          phone: phone.trim() || null,
          address: address.trim() || null,
          gender,
          blood_group: bloodGroup,
          date_of_birth: dateOfBirth || null,
        })
        await loadProfile()
        showToast({
          tone: 'success',
          title: 'Profile saved',
          description: 'Your personal and maternal care preferences are updated.',
        })
      } else {
        showToast({
          tone: 'error',
          title: 'Save failed',
          description: response.message || 'Could not save profile changes.',
        })
      }
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Save failed',
        description: getErrorMessage(error, 'Unable to update profile right now.'),
      })
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account & Care Preferences"
        title="My Profile"
        subtitle="Manage your personal information, profile photo, and care-team sharing settings."
      />

      {errorMessage && <ErrorBanner message={errorMessage} onRetry={() => void loadProfile()} />}

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* Left Summary Card */}
        <div className="space-y-6">
          <Card className="space-y-5 text-center">
            <div className="flex flex-col items-center">
              <div className="relative">
                <Avatar
                  src={profile?.photoUrl || profile?.profilePhoto || user?.profile_photo}
                  name={fullName || user?.name || 'Patient'}
                  size="xl"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploadingPhoto}
                  aria-label="Upload profile photo"
                  className="absolute right-0 bottom-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-momora-purple text-white shadow-sm transition hover:bg-momora-purple-dark disabled:opacity-60 dark:border-[#1f1a24]"
                >
                  <Camera className="h-4 w-4" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => void handlePhotoChange(e)}
                />
              </div>

              <h2 className="mt-4 text-lg font-bold text-momora-purple-text dark:text-[#ede7ef]">
                {profile?.fullName || user?.name}
              </h2>
              <p className="text-xs text-momora-muted dark:text-[#b4a7be]">{profile?.email || user?.email}</p>

              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {profile?.patientId && <Badge tone="purple">{profile.patientId}</Badge>}
                <Badge tone="rose">{bloodGroup}</Badge>
              </div>
            </div>

            <div className="space-y-2.5 border-t border-momora-border-subtle pt-4 text-left dark:border-[#2e2536]">
              <div className="flex items-center gap-2.5 text-xs">
                <Stethoscope className="h-4 w-4 shrink-0 text-momora-purple dark:text-[#d4b3dc]" />
                <div>
                  <p className="text-momora-muted dark:text-[#9c8ea7]">Assigned Doctor</p>
                  <p className="font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                    {profile?.careTeamDoctorName || 'Not assigned yet'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 text-xs">
                <ShieldCheck className="h-4 w-4 shrink-0 text-momora-mint-text dark:text-[#8fd4ae]" />
                <div>
                  <p className="text-momora-muted dark:text-[#9c8ea7]">Care Team Sharing</p>
                  <p className="font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                    {isCareTeamSharingOn ? 'Enabled with assigned doctor' : 'Disabled'}
                  </p>
                </div>
              </div>
            </div>

            <Button
              variant="secondary"
              size="sm"
              fullWidth
              isLoading={isUploadingPhoto}
              leftIcon={<Camera className="h-4 w-4" />}
              onClick={() => fileInputRef.current?.click()}
            >
              Change Profile Photo
            </Button>
          </Card>

          <Card>
            <CardHeader title="Appearance" subtitle="Switch display theme for your browser" />
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {isDark ? (
                  <Moon className="h-4 w-4 text-[#d4b3dc]" />
                ) : (
                  <Sun className="h-4 w-4 text-momora-purple" />
                )}
                <span className="text-sm font-medium text-momora-purple-text dark:text-[#ede7ef]">
                  {isDark ? 'Dark mode enabled' : 'Light mode enabled'}
                </span>
              </div>
              <Button variant="outline" size="sm" onClick={toggleTheme}>
                Switch
              </Button>
            </div>
          </Card>
        </div>

        {/* Right Edit Form */}
        <Card>
          <CardHeader
            title="Personal & Medical Details"
            subtitle="Changes sync across your Momora AI patient portal and mobile app"
          />

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                error={fieldErrors.fullName}
                required
              />
              <Input
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={fieldErrors.email}
                required
              />
              <Input
                label="Phone Number"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                error={fieldErrors.phone}
                placeholder="+91 98765 43210"
              />
              <Input
                label="Date of Birth"
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                error={fieldErrors.dateOfBirth}
              />
              <Select
                label="Gender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                options={[
                  { label: 'Female', value: 'Female' },
                  { label: 'Non-binary', value: 'Non-binary' },
                  { label: 'Prefer not to say', value: 'Prefer not to say' },
                ]}
              />
              <Select
                label="Blood Group"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                options={BLOOD_GROUPS.map((bg) => ({ label: bg, value: bg }))}
              />
            </div>

            <Textarea
              label="Address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Residential street, city, and postal code"
              rows={2}
            />

            <Input
              label="Care Reminder Summary"
              value={reminderSummary}
              onChange={(e) => setReminderSummary(e.target.value)}
              placeholder="e.g., Morning prenatal vitamin + evening walk"
              hint="Shown as a personal reminder summary on your profile."
            />

            <div className="flex items-start justify-between gap-4 rounded-xl border border-momora-border-subtle bg-momora-surface-subtle/50 p-4 dark:border-[#342a3d] dark:bg-[#241e2c]">
              <div>
                <p className="text-sm font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                  Share vitals & reports with care team
                </p>
                <p className="mt-0.5 text-xs text-momora-muted dark:text-[#b4a7be]">
                  Allows your assigned doctor to inspect blood pressure logs, symptoms, and uploaded reports.
                </p>
              </div>
              <input
                type="checkbox"
                checked={isCareTeamSharingOn}
                onChange={(e) => setIsCareTeamSharingOn(e.target.checked)}
                aria-label="Share vitals and reports with care team"
                className="mt-1 h-5 w-5 cursor-pointer rounded accent-momora-purple"
              />
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-momora-border-subtle pt-4 dark:border-[#2e2536]">
              <Button type="button" variant="secondary" onClick={() => void loadProfile()}>
                Reset Changes
              </Button>
              <Button
                type="submit"
                isLoading={isSaving}
                leftIcon={isSaving ? undefined : <Save className="h-4 w-4" />}
              >
                Save Profile
              </Button>
            </div>

            {profile && !isSaving && (
              <p className="flex items-center justify-end gap-1.5 text-[11px] text-momora-muted dark:text-[#9c8ea7]">
                <CheckCircle2 className="h-3.5 w-3.5 text-momora-mint-text dark:text-[#8fd4ae]" />
                Connected to live Momora AI profile record
              </p>
            )}
          </form>
        </Card>
      </div>
    </div>
  )
}
