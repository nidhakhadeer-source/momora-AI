import { lazy, Suspense, type ComponentType } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { CardSkeleton, RouteErrorBoundary } from '@/components'
import { useAuth } from '@/hooks'
import { AuthLayout, DashboardLayout } from '@/layouts'
import { getDashboardPathForRole } from '@/utils'
import { GuestOnlyRoute } from './GuestOnlyRoute'
import { ProtectedRoute } from './ProtectedRoute'

function lazyNamed<TModule extends Record<string, ComponentType<object>>, TKey extends keyof TModule>(
  importer: () => Promise<TModule>,
  exportName: TKey,
) {
  return lazy(async () => {
    const mod = await importer()
    return { default: mod[exportName] }
  })
}

// Auth & Public pages
const OnboardingPage = lazyNamed(() => import('@/pages/auth/OnboardingPage'), 'OnboardingPage')
const RoleSelectPage = lazyNamed(() => import('@/pages/auth/RoleSelectPage'), 'RoleSelectPage')
const LoginPage = lazyNamed(() => import('@/pages/auth/LoginPage'), 'LoginPage')
const SignUpPage = lazyNamed(() => import('@/pages/auth/SignUpPage'), 'SignUpPage')
const ForgotPasswordPage = lazyNamed(
  () => import('@/pages/auth/ForgotPasswordPage'),
  'ForgotPasswordPage',
)
const ResetPasswordPage = lazyNamed(
  () => import('@/pages/auth/ResetPasswordPage'),
  'ResetPasswordPage',
)
const DesignSystemPage = lazyNamed(() => import('@/pages/DesignSystemPage'), 'DesignSystemPage')
const NotFoundPage = lazyNamed(() => import('@/pages/NotFoundPage'), 'NotFoundPage')

// Patient portal pages
const PatientDashboardPage = lazyNamed(
  () => import('@/pages/patient/PatientDashboardPage'),
  'PatientDashboardPage',
)
const PregnancyDetailsPage = lazyNamed(
  () => import('@/pages/patient/PregnancyDetailsPage'),
  'PregnancyDetailsPage',
)
const HealthOverviewPage = lazyNamed(
  () => import('@/pages/patient/HealthOverviewPage'),
  'HealthOverviewPage',
)
const MaternalMlAssessmentPage = lazyNamed(
  () => import('@/pages/patient/MaternalMlAssessmentPage'),
  'MaternalMlAssessmentPage',
)
const BloodPressurePage = lazyNamed(
  () => import('@/pages/patient/BloodPressurePage'),
  'BloodPressurePage',
)
const WeightTrackerPage = lazyNamed(
  () => import('@/pages/patient/WeightTrackerPage'),
  'WeightTrackerPage',
)
const SymptomLoggerPage = lazyNamed(
  () => import('@/pages/patient/SymptomLoggerPage'),
  'SymptomLoggerPage',
)
const BabyDevelopmentPage = lazyNamed(
  () => import('@/pages/patient/BabyDevelopmentPage'),
  'BabyDevelopmentPage',
)
const NutritionPlanPage = lazyNamed(
  () => import('@/pages/patient/NutritionPlanPage'),
  'NutritionPlanPage',
)
const MedicationsPage = lazyNamed(() => import('@/pages/patient/MedicationsPage'), 'MedicationsPage')
const AppointmentsPage = lazyNamed(
  () => import('@/pages/patient/AppointmentsPage'),
  'AppointmentsPage',
)
const ReportsPage = lazyNamed(() => import('@/pages/patient/ReportsPage'), 'ReportsPage')
const AiChatPage = lazyNamed(() => import('@/pages/patient/AiChatPage'), 'AiChatPage')
const DoctorAdvicePage = lazyNamed(
  () => import('@/pages/patient/DoctorAdvicePage'),
  'DoctorAdvicePage',
)
const PatientPrescriptionsPage = lazyNamed(
  () => import('@/pages/patient/PatientPrescriptionsPage'),
  'PatientPrescriptionsPage',
)
const PatientProfilePage = lazyNamed(
  () => import('@/pages/patient/PatientProfilePage'),
  'PatientProfilePage',
)

// Doctor portal pages
const DoctorDashboardPage = lazyNamed(
  () => import('@/pages/doctor/DoctorDashboardPage'),
  'DoctorDashboardPage',
)
const AssignedPatientsPage = lazyNamed(
  () => import('@/pages/doctor/AssignedPatientsPage'),
  'AssignedPatientsPage',
)
const DoctorPatientHistoryPage = lazyNamed(
  () => import('@/pages/doctor/DoctorPatientHistoryPage'),
  'DoctorPatientHistoryPage',
)
const DoctorPatientMonitoringPage = lazyNamed(
  () => import('@/pages/doctor/DoctorPatientMonitoringPage'),
  'DoctorPatientMonitoringPage',
)
const DoctorConsultationsPage = lazyNamed(
  () => import('@/pages/doctor/DoctorConsultationsPage'),
  'DoctorConsultationsPage',
)
const DoctorSchedulePage = lazyNamed(
  () => import('@/pages/doctor/DoctorSchedulePage'),
  'DoctorSchedulePage',
)
const DoctorAvailabilityPage = lazyNamed(
  () => import('@/pages/doctor/DoctorAvailabilityPage'),
  'DoctorAvailabilityPage',
)
const IssuePrescriptionPage = lazyNamed(
  () => import('@/pages/doctor/IssuePrescriptionPage'),
  'IssuePrescriptionPage',
)
const DoctorProfilePage = lazyNamed(
  () => import('@/pages/doctor/DoctorProfilePage'),
  'DoctorProfilePage',
)

// Admin portal pages
const AdminDashboardPage = lazyNamed(
  () => import('@/pages/admin/AdminDashboardPage'),
  'AdminDashboardPage',
)
const AdminDoctorsPage = lazyNamed(() => import('@/pages/admin/AdminDoctorsPage'), 'AdminDoctorsPage')
const AddDoctorPage = lazyNamed(() => import('@/pages/admin/AddDoctorPage'), 'AddDoctorPage')
const AdminPatientsPage = lazyNamed(
  () => import('@/pages/admin/AdminPatientsPage'),
  'AdminPatientsPage',
)
const PharmacyVerificationPage = lazyNamed(
  () => import('@/pages/admin/PharmacyVerificationPage'),
  'PharmacyVerificationPage',
)
const AdminSettingsPage = lazyNamed(
  () => import('@/pages/admin/AdminSettingsPage'),
  'AdminSettingsPage',
)
const AdminProfilePage = lazyNamed(() => import('@/pages/admin/AdminProfilePage'), 'AdminProfilePage')

// Shared authenticated pages
const NotificationsPage = lazyNamed(
  () => import('@/pages/shared/NotificationsPage'),
  'NotificationsPage',
)

function RootEntry() {
  const { isAuthenticated, user, sessionExpiredMessage } = useAuth()
  if (isAuthenticated && user) {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />
  }
  if (sessionExpiredMessage) {
    return <Navigate to="/login" replace />
  }
  return <OnboardingPage />
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <RouteErrorBoundary>
        <Suspense
          fallback={
            <div className="mx-auto max-w-3xl px-4 py-12">
              <CardSkeleton />
            </div>
          }
        >
          <Routes>
            {/* Public & Authentication Routes (Blocked while signed in) */}
            <Route element={<GuestOnlyRoute />}>
              <Route element={<AuthLayout />}>
                <Route path="/" element={<RootEntry />} />
                <Route path="/role-select" element={<RoleSelectPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignUpPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
              </Route>
            </Route>

            {/* Design System Reference Route */}
            <Route element={<AuthLayout />}>
              <Route path="/design-system" element={<DesignSystemPage />} />
            </Route>

            {/* Patient Portal Routes */}
            <Route element={<ProtectedRoute allowedRoles={['patient']} />}>
              <Route element={<DashboardLayout />}>
                <Route path="/patient/dashboard" element={<PatientDashboardPage />} />
                <Route path="/patient/pregnancy" element={<PregnancyDetailsPage />} />
                <Route path="/patient/health" element={<HealthOverviewPage />} />
                <Route path="/patient/ml-assessment" element={<MaternalMlAssessmentPage />} />
                <Route path="/patient/blood-pressure" element={<BloodPressurePage />} />
                <Route path="/patient/weight" element={<WeightTrackerPage />} />
                <Route path="/patient/symptoms" element={<SymptomLoggerPage />} />
                <Route path="/patient/baby-development" element={<BabyDevelopmentPage />} />
                <Route path="/patient/nutrition" element={<NutritionPlanPage />} />
                <Route path="/patient/medications" element={<MedicationsPage />} />
                <Route path="/patient/appointments" element={<AppointmentsPage />} />
                <Route path="/patient/reports" element={<ReportsPage />} />
                <Route path="/patient/ai-chat" element={<AiChatPage />} />
                <Route path="/patient/doctor-advice" element={<DoctorAdvicePage />} />
                <Route path="/patient/prescriptions" element={<PatientPrescriptionsPage />} />
                <Route path="/patient/notifications" element={<NotificationsPage />} />
                <Route path="/patient/profile" element={<PatientProfilePage />} />
              </Route>
            </Route>

            {/* Doctor Portal Routes */}
            <Route element={<ProtectedRoute allowedRoles={['doctor']} />}>
              <Route element={<DashboardLayout />}>
                <Route path="/doctor/dashboard" element={<DoctorDashboardPage />} />
                <Route path="/doctor/patients" element={<AssignedPatientsPage />} />
                <Route path="/doctor/patients/:patientId" element={<DoctorPatientHistoryPage />} />
                <Route
                  path="/doctor/patients/:patientId/monitoring"
                  element={<DoctorPatientMonitoringPage />}
                />
                <Route path="/doctor/consultations" element={<DoctorConsultationsPage />} />
                <Route path="/doctor/schedule" element={<DoctorSchedulePage />} />
                <Route path="/doctor/availability" element={<DoctorAvailabilityPage />} />
                <Route path="/doctor/prescriptions/new" element={<IssuePrescriptionPage />} />
                <Route path="/doctor/notifications" element={<NotificationsPage />} />
                <Route path="/doctor/profile" element={<DoctorProfilePage />} />
              </Route>
            </Route>

            {/* Admin Portal Routes */}
            <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
              <Route element={<DashboardLayout />}>
                <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
                <Route path="/admin/doctors" element={<AdminDoctorsPage />} />
                <Route path="/admin/doctors/new" element={<AddDoctorPage />} />
                <Route path="/admin/patients" element={<AdminPatientsPage />} />
                <Route path="/admin/pharmacy-verification" element={<PharmacyVerificationPage />} />
                <Route path="/admin/settings" element={<AdminSettingsPage />} />
                <Route path="/admin/notifications" element={<NotificationsPage />} />
                <Route path="/admin/profile" element={<AdminProfilePage />} />
              </Route>
            </Route>

            {/* Fallback */}
            <Route element={<AuthLayout />}>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
      </RouteErrorBoundary>
    </BrowserRouter>
  )
}
