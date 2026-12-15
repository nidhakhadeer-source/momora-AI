import type { ApiBaseResponse } from './api'

export type UserRole = 'patient' | 'doctor' | 'admin'

export interface AuthUser {
  id: number
  name: string
  email: string
  role: UserRole
  patient_code?: string | null
  doctor_name?: string | null
  specialty?: string | null
  clinic?: string | null
  phone?: string | null
  address?: string | null
  gender?: string | null
  date_of_birth?: string | null
  blood_group?: string | null
  profile_photo?: string | null
}

export interface AuthSession {
  token: string
  expiresAt: string | null
  user: AuthUser
}

export interface LoginRequest {
  email: string
  password: string
  role?: UserRole
}

export interface LoginResponse extends ApiBaseResponse {
  token?: string | null
  expires_at?: string | null
  user?: AuthUser | null
}

export interface SignUpRequest {
  fullName: string
  email: string
  password: string
  dateOfBirth: string
}

export interface SignUpResponse extends ApiBaseResponse {
  token?: string | null
  expires_at?: string | null
  user?: AuthUser | null
}

export interface ResetPasswordRequest {
  reset_token: string
  new_password: string
  confirm_password?: string
  email?: string
  user_id?: number
}
