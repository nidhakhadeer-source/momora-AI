import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Building2, Camera, GraduationCap, Moon, Save, ShieldCheck, Sun } from 'lucide-react'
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
import { doctorService } from '@/services'
import type { DoctorProfileData } from '@/types'
import { getErrorMessage } from '@/utils'

export function DoctorProfilePage() {
  const { user, updateUser } = useAuth()
  const { isDark, toggleTheme } = useTheme()
  const { showToast } = useToast()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [profile, setProfile] = useState<DoctorProfileData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [fullName, setFullName] = useState('')
  const [specialty, setSpecialty] = useState('')
  const [licenseId, setLicenseId] = useState('')
  const [clinic, setClinic] = useState('')
  const [gender, setGender] = useState('Female')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [qualification, setQualification] = useState('')
  const [experienceYears, setExperienceYears] = useState('')
  const [pendingPhoto, setPendingPhoto] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const previewUrlRef = useRef<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    previewUrlRef.current = previewUrl
  }, [previewUrl])

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    }
  }, [])

  const applyProfile = useCallback((data: DoctorProfileData) => {
    setProfile(data)
    setFullName(data.fullName || '')
    setSpecialty(data.specialty || '')
    setLicenseId(data.licenseId || '')
    setClinic(data.clinic || '')
    setGender(data.gender || 'Female')
    setPhone(data.phone || '')
    setAddress(data.address || '')
    setQualification(data.qualification || '')
    setExperienceYears(
      data.experienceYears !== null && data.experienceYears !== undefined
        ? String(data.experienceYears)
        : '',
    )
    setPendingPhoto(null)
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }
    setPreviewUrl(null)
  }, [])

  const loadProfile = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage(null)
    try {
      const response = await doctorService.getProfile()
      if (response.success && response.data) {
        applyProfile(response.data)
      } else {
        throw new Error(response.message || 'Unable to load doctor profile.')
      }
    } catch (error) {
      setErrorMessage(getErrorMessage(error, 'Failed to fetch doctor profile.'))
    } finally {
      setIsLoading(false)
    }
  }, [applyProfile])

  useEffect(() => {
    let active = true
    doctorService
      .getProfile()
      .then((response) => {
        if (!active) return
        if (response.success && response.data) {
          applyProfile(response.data)
          setErrorMessage(null)
        } else {
          setErrorMessage(response.message || 'Unable to load doctor profile.')
        }
      })
      .catch((error: unknown) => {
        if (!active) return
        setErrorMessage(getErrorMessage(error, 'Failed to fetch doctor profile.'))
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [applyProfile])

  const handlePhotoSelected = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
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
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
    }
    const nextObjectUrl = URL.createObjectURL(file)
    previewUrlRef.current = nextObjectUrl
    setPendingPhoto(file)
    setPreviewUrl(nextObjectUrl)
  }

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {}
    if (!fullName.trim()) errors.fullName = 'Full name is required.'
    if (!specialty.trim()) errors.specialty = 'Specialty is required.'
    if (!licenseId.trim()) errors.licenseId = 'Medical license ID is required.'
    if (!clinic.trim()) errors.clinic = 'Clinic name is required.'
    if (experienceYears.trim() !== '') {
      const years = Number(experienceYears)
      if (!Number.isInteger(years) || years < 0 || years > 80) {
        errors.experienceYears = 'Enter valid years of experience (0-80).'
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
      const response = await doctorService.updateProfile(
        {
          fullName: fullName.trim(),
          specialty: specialty.trim(),
          licenseId: licenseId.trim(),
          clinic: clinic.trim(),
          gender,
          phone: phone.trim(),
          address: address.trim(),
          qualification: qualification.trim(),
          experienceYears: experienceYears.trim() === '' ? '' : Number(experienceYears),
        },
        pendingPhoto,
      )

      if (response.success) {
        const nextPhoto = response.data?.photoUrl ?? profile?.photoUrl ?? null
        if (response.data) {
          applyProfile(response.data)
        } else {
          await loadProfile()
        }
        updateUser({
          name: fullName.trim(),
          specialty: specialty.trim(),
          clinic: clinic.trim(),
          phone: phone.trim() || null,
          address: address.trim() || null,
          profile_photo: nextPhoto,
        })
        showToast({
          tone: 'success',
          title: 'Clinician profile updated',
          description: 'Your credentials and practice details are saved.',
        })
      } else {
        showToast({
          tone: 'error',
          title: 'Save failed',
          description: response.message || 'Could not update doctor profile.',
        })
      }
    } catch (error) {
      showToast({
        tone: 'error',
        title: 'Save failed',
        description: getErrorMessage(error, 'Unable to update doctor profile right now.'),
      })
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />
  }

  const displayedPhoto = previewUrl || profile?.photoUrl || user?.profile_photo

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Clinician Credentials"
        title="Doctor Profile"
        subtitle="Manage your clinical specialty, medical license ID, clinic location, and profile photo."
      />

      {errorMessage && <ErrorBanner message={errorMessage} onRetry={() => void loadProfile()} />}

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <div className="space-y-6">
          <Card className="space-y-5 text-center">
            <div className="flex flex-col items-center">
              <div className="relative">
                <Avatar src={displayedPhoto} name={fullName || user?.name || 'Doctor'} size="xl" />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Choose profile photo"
                  className="absolute right-0 bottom-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-momora-purple text-white shadow-sm transition hover:bg-momora-purple-dark dark:border-[#1f1a24]"
                >
                  <Camera className="h-4 w-4" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handlePhotoSelected}
                />
              </div>

              <h2 className="mt-4 text-lg font-bold text-momora-purple-text dark:text-[#ede7ef]">
                {fullName || user?.name}
              </h2>
              <p className="text-xs text-momora-muted dark:text-[#b4a7be]">{profile?.email || user?.email}</p>

              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {licenseId && <Badge tone="purple">{licenseId}</Badge>}
                {specialty && <Badge tone="mint">{specialty}</Badge>}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-momora-border-subtle pt-4 text-left dark:border-[#2e2536]">
              <div className="flex items-center gap-2.5 text-xs">
                <Building2 className="h-4 w-4 shrink-0 text-momora-purple dark:text-[#d4b3dc]" />
                <div>
                  <p className="text-momora-muted dark:text-[#9c8ea7]">Practice Clinic</p>
                  <p className="font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                    {clinic || 'Not specified'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 text-xs">
                <GraduationCap className="h-4 w-4 shrink-0 text-momora-rose dark:text-[#e5a8c2]" />
                <div>
                  <p className="text-momora-muted dark:text-[#9c8ea7]">Qualification</p>
                  <p className="font-semibold text-momora-purple-text dark:text-[#ede7ef]">
                    {qualification || 'Not recorded'}
                  </p>
                </div>
              </div>
            </div>

            {pendingPhoto && (
              <p className="rounded-lg bg-momora-lavender-bg/70 px-3 py-2 text-xs font-medium text-momora-purple-dark dark:bg-[#31233e] dark:text-[#e0c3ea]">
                New photo selected: {pendingPhoto.name}. Click Save Profile to upload.
              </p>
            )}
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

        <Card>
          <CardHeader
            title="Practice & Credential Details"
            subtitle="Login email is managed by clinic administration"
            action={<Badge tone="neutral"><ShieldCheck className="mr-1 h-3.5 w-3.5" />Verified Role</Badge>}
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
                label="Account Email (Read-only)"
                value={profile?.email || user?.email || ''}
                disabled
              />
              <Input
                label="Specialty"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                error={fieldErrors.specialty}
                required
              />
              <Input
                label="Medical License ID"
                value={licenseId}
                onChange={(e) => setLicenseId(e.target.value)}
                error={fieldErrors.licenseId}
                required
              />
              <Input
                label="Primary Clinic"
                value={clinic}
                onChange={(e) => setClinic(e.target.value)}
                error={fieldErrors.clinic}
                required
              />
              <Input
                label="Qualification"
                value={qualification}
                onChange={(e) => setQualification(e.target.value)}
                placeholder="e.g., MD, FACOG"
              />
              <Input
                label="Years of Experience"
                type="number"
                min={0}
                max={80}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                error={fieldErrors.experienceYears}
              />
              <Input
                label="Phone Number"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <Select
                label="Gender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                options={[
                  { label: 'Female', value: 'Female' },
                  { label: 'Male', value: 'Male' },
                  { label: 'Prefer not to say', value: 'Prefer not to say' },
                ]}
              />
            </div>

            <Textarea
              label="Clinic Address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows={2}
            />

            <div className="flex items-center justify-end gap-3 border-t border-momora-border-subtle pt-4 dark:border-[#2e2536]">
              <Button type="button" variant="secondary" onClick={() => void loadProfile()}>
                Reset Changes
              </Button>
              <Button type="submit" isLoading={isSaving} leftIcon={isSaving ? undefined : <Save className="h-4 w-4" />}>
                Save Profile
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  )
}
