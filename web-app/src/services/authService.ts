import type {
  ApiBaseResponse,
  LoginRequest,
  LoginResponse,
  ResetPasswordRequest,
  SignUpRequest,
  SignUpResponse,
} from '@/types'
import { apiPostForm } from './apiClient'

export const authService = {
  login(payload: LoginRequest): Promise<LoginResponse> {
    return apiPostForm<LoginResponse>('auth/login.php', {
      email: payload.email,
      password: payload.password,
      role: payload.role,
    })
  },

  signup(payload: SignUpRequest): Promise<SignUpResponse> {
    return apiPostForm<SignUpResponse>('auth/signup.php', {
      fullName: payload.fullName,
      email: payload.email,
      password: payload.password,
      dateOfBirth: payload.dateOfBirth,
    })
  },

  logout(): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('auth/logout.php', {})
  },

  forgotPassword(email: string): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('auth/forgot_password.php', { email })
  },

  resetPassword(payload: ResetPasswordRequest): Promise<ApiBaseResponse> {
    return apiPostForm<ApiBaseResponse>('auth/reset_password.php', {
      reset_token: payload.reset_token,
      new_password: payload.new_password,
      confirm_password: payload.confirm_password,
      email: payload.email,
      user_id: payload.user_id,
    })
  },
}
