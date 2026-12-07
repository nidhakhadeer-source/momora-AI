import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Info, UserPlus } from 'lucide-react'
import {
  Button,
  Card,
  CardHeader,
  DashboardSkeleton,
  ErrorBanner,
  Input,
  PageHeader,
  Select,
} from '@/components'
import { useToast } from '@/hooks'
import { adminService } from '@/services'
import { getErrorMessage } from '@/utils'

export function AddDoctorPage() {
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [clinics, setClinics] = useState<string[]>([
    'Willow Maternity Clinic',
    "SIMATS Women's Care",
    'City Central Maternity Center',
  ])
  const [isLoading, setIsLoading] = useState(true)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [specialty, setSpecialty] = useState('Obstetrics')
  const [licenseId, setLicenseId] = useState('')
  const [clinic, setClinic] = useState('Willow Maternity Clinic')

  const [namePlaceholder, setNamePlaceholder] = useState('Dr Olivia Bennett')
  const [emailPlaceholder, setEmailPlaceholder] = useState('olivia.bennett@willow.example')
  const [licensePlaceholder, setLicensePlaceholder] = useState('OBS-28482')

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    adminService
      .getAddDoctorFormData()
      .then((res) => {
        if (!active) return
        if (res.success && res.data) {
          if (res.data.availableClinics?.length) {
            setClinics(res.data.availableClinics)
            setClinic(res.data.defaultClinic || res.data.availableClinics[0])
          }
          if (res.data.defaultSpecialty) setSpecialty(res.data.defaultSpecialty)
          if (res.data.defaultName) setNamePlaceholder(res.data.defaultName)
          if (res.data.defaultEmail) setEmailPlaceholder(res.data.defaultEmail)
          if (res.data.defaultLicenseId) setLicensePlaceholder(res.data.defaultLicenseId)
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) {
      setFormError('Clinician full name is required.')
      return
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Enter a valid work email address.')
      return
    }
    if (!specialty.trim() || !clinic.trim()) {
      setFormError('Specialty and clinic are required.')
      return
    }

    setFormError(null)
    setIsSubmitting(true)
    try {
      const response = await adminService.createDoctor({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        specialty: specialty.trim(),
        licenseId: licenseId.trim(),
        clinic: clinic.trim(),
      })

      if (response.success) {
        showToast({
          tone: 'success',
          title: 'Doctor account provisioned',
          description: `${name.trim()} can now sign in with temporary password Doctor123!`,
        })
        navigate('/admin/doctors')
      } else {
        setFormError(response.message || 'Could not create doctor account.')
      }
    } catch (error) {
      setFormError(getErrorMessage(error, 'Failed to create doctor account.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return <DashboardSkeleton />
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Link to="/admin/doctors">
          <Button size="sm" variant="secondary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Back to Doctors
          </Button>
        </Link>
      </div>

      <PageHeader
        eyebrow="Directory"
        title="Add New Doctor"
        subtitle="Provision a new maternity clinician account with specialty, license ID, and clinic assignment."
      />

      <Card className="max-w-2xl">
        <CardHeader
          title="Clinician Account Form"
          subtitle="All fields below sync directly with the doctor directory"
        />

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={namePlaceholder}
              required
            />
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={emailPlaceholder}
              required
            />
            <Input
              label="Medical Specialty"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              placeholder="Obstetrics & Gynecology"
              required
            />
            <Input
              label="Medical License ID (Optional — auto-generated if empty)"
              value={licenseId}
              onChange={(e) => setLicenseId(e.target.value)}
              placeholder={licensePlaceholder}
            />
          </div>

          <Select
            label="Primary Clinic"
            value={clinic}
            onChange={(e) => setClinic(e.target.value)}
            options={clinics.map((c) => ({ label: c, value: c }))}
          />

          <div className="flex items-start gap-2.5 rounded-xl border border-momora-border-subtle bg-momora-surface-subtle/60 p-3.5 text-xs text-momora-muted dark:border-[#342a3d] dark:bg-[#241e2c] dark:text-[#b4a7be]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-momora-purple dark:text-[#d4b3dc]" />
            <span>
              New doctor accounts are initialized with the backend&apos;s default clinician onboarding password (<code>Doctor123!</code>). Advise the doctor to rotate it upon first sign-in.
            </span>
          </div>

          {formError && <ErrorBanner message={formError} />}

          <div className="flex justify-end gap-3 border-t border-momora-border-subtle pt-4 dark:border-[#2e2536]">
            <Link to="/admin/doctors">
              <Button type="button" variant="secondary">
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              isLoading={isSubmitting}
              leftIcon={isSubmitting ? undefined : <UserPlus className="h-4 w-4" />}
            >
              Create Doctor Account
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
