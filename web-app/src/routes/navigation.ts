import {
  Activity,
  Apple,
  Baby,
  Bell,
  Calendar,
  CalendarClock,
  Clock,
  FileText,
  HeartPulse,
  Home,
  LayoutDashboard,
  MessageSquareHeart,
  Pill,
  Scale,
  Settings,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Thermometer,
  User,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { UserRole } from '@/types'

export interface NavItemConfig {
  label: string
  path: string
  icon: LucideIcon
  mobileTab?: boolean
  mobileLabel?: string
}

export interface NavGroupConfig {
  title: string
  items: NavItemConfig[]
}

export const ROLE_NAVIGATION: Record<UserRole, NavGroupConfig[]> = {
  patient: [
    {
      title: 'Overview',
      items: [
        { label: 'Home Dashboard', path: '/patient/dashboard', icon: Home, mobileTab: true, mobileLabel: 'Home' },
        { label: 'Pregnancy Details', path: '/patient/pregnancy', icon: Baby },
        { label: 'Health Overview', path: '/patient/health', icon: Activity, mobileTab: true, mobileLabel: 'Track' },
      ],
    },
    {
      title: 'Vitals & Symptoms',
      items: [
        { label: 'Blood Pressure', path: '/patient/blood-pressure', icon: HeartPulse },
        { label: 'Weight Tracker', path: '/patient/weight', icon: Scale },
        { label: 'Symptom Logger', path: '/patient/symptoms', icon: Thermometer },
        { label: 'Maternal Health ML Assessment', path: '/patient/ml-assessment', icon: Activity },
      ],
    },
    {
      title: 'Care & Guidance',
      items: [
        { label: 'AI Pregnancy Chat', path: '/patient/ai-chat', icon: Sparkles, mobileTab: true, mobileLabel: 'AI' },
        { label: 'Contact My Doctor', path: '/patient/doctor-advice', icon: MessageSquareHeart },
        { label: 'Appointments', path: '/patient/appointments', icon: Calendar, mobileTab: true, mobileLabel: 'Care' },
        { label: 'Medications', path: '/patient/medications', icon: Pill },
        { label: 'E-Prescriptions', path: '/patient/prescriptions', icon: FileText },
        { label: 'Medical Reports', path: '/patient/reports', icon: FileText },
      ],
    },
    {
      title: 'Education',
      items: [
        { label: 'Baby Development', path: '/patient/baby-development', icon: Baby },
        { label: 'Nutrition Plan', path: '/patient/nutrition', icon: Apple },
      ],
    },
    {
      title: 'Account',
      items: [
        { label: 'Notifications', path: '/patient/notifications', icon: Bell },
        { label: 'My Profile', path: '/patient/profile', icon: User, mobileTab: true, mobileLabel: 'You' },
      ],
    },
  ],
  doctor: [
    {
      title: 'Overview',
      items: [
        { label: 'Doctor Dashboard', path: '/doctor/dashboard', icon: LayoutDashboard, mobileTab: true, mobileLabel: 'Home' },
      ],
    },
    {
      title: 'Clinical Care',
      items: [
        { label: 'Assigned Patients', path: '/doctor/patients', icon: Users, mobileTab: true, mobileLabel: 'Patients' },
        { label: 'Consultations', path: '/doctor/consultations', icon: MessageSquareHeart, mobileTab: true, mobileLabel: 'Advice' },
        { label: 'Appointment Schedule', path: '/doctor/schedule', icon: CalendarClock, mobileTab: true, mobileLabel: 'Schedule' },
        { label: 'Clinic Availability', path: '/doctor/availability', icon: Clock },
        { label: 'Issue E-Prescription', path: '/doctor/prescriptions/new', icon: Pill },
      ],
    },
    {
      title: 'Account',
      items: [
        { label: 'Notifications', path: '/doctor/notifications', icon: Bell },
        { label: 'Doctor Profile', path: '/doctor/profile', icon: Stethoscope },
      ],
    },
  ],
  admin: [
    {
      title: 'Overview',
      items: [
        { label: 'Admin Dashboard', path: '/admin/dashboard', icon: LayoutDashboard, mobileTab: true, mobileLabel: 'Home' },
      ],
    },
    {
      title: 'Directory & Access',
      items: [
        { label: 'Manage Doctors', path: '/admin/doctors', icon: Stethoscope, mobileTab: true, mobileLabel: 'Doctors' },
        { label: 'Add Doctor', path: '/admin/doctors/new', icon: UserPlus },
        { label: 'Manage Patients', path: '/admin/patients', icon: Users, mobileTab: true, mobileLabel: 'Patients' },
        { label: 'Pharmacy Verification', path: '/admin/pharmacy-verification', icon: ShieldCheck },
      ],
    },
    {
      title: 'System',
      items: [
        { label: 'Security & Settings', path: '/admin/settings', icon: Settings, mobileTab: true, mobileLabel: 'Settings' },
        { label: 'Notifications', path: '/admin/notifications', icon: Bell },
        { label: 'Admin Profile', path: '/admin/profile', icon: User },
      ],
    },
  ],
}

export function getMobileTabsForRole(role: UserRole): NavItemConfig[] {
  return ROLE_NAVIGATION[role]
    .flatMap((group) => group.items)
    .filter((item) => item.mobileTab)
}

export function getPageTitleForPath(role: UserRole, pathname: string): string {
  const items = ROLE_NAVIGATION[role].flatMap((group) => group.items)
  const exact = items.find((item) => item.path === pathname)
  if (exact) return exact.label

  if (pathname.startsWith('/doctor/patients/') && pathname.endsWith('/monitoring')) {
    return 'Patient Health Monitoring'
  }
  if (pathname.startsWith('/doctor/patients/')) {
    return 'Patient Medical History'
  }
  return 'Momora AI'
}
