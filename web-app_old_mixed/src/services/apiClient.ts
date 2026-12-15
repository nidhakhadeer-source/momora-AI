import axios, { type AxiosRequestConfig } from 'axios'
import { isTokenExpired, storage, toFormUrlEncoded, toMultipartFormData } from '@/utils'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/momora-api').replace(
  /\/+$/,
  '',
)

const API_TIMEOUT_MS = Number(import.meta.env.VITE_API_TIMEOUT_MS || 30000)

export const SESSION_EXPIRED_EVENT = 'momora:session-expired'

export class ApiError extends Error {
  status: number | undefined
  code: string | undefined
  isSessionExpired: boolean

  constructor(
    message: string,
    options?: { status?: number; code?: string; isSessionExpired?: boolean },
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = options?.status
    this.code = options?.code
    this.isSessionExpired = Boolean(options?.isSessionExpired)
  }
}

async function extractErrorPayload(
  rawData: unknown,
): Promise<{ message?: string; error_code?: string } | undefined> {
  if (!rawData) return undefined

  if (typeof Blob !== 'undefined' && rawData instanceof Blob) {
    try {
      const text = await rawData.text()
      if (!text.trim()) return undefined
      return JSON.parse(text) as { message?: string; error_code?: string }
    } catch {
      return undefined
    }
  }

  if (typeof rawData === 'object') {
    return rawData as { message?: string; error_code?: string }
  }

  return undefined
}

export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/`,
  timeout: API_TIMEOUT_MS,
  headers: {
    Accept: 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const session = storage.getSession()
  if (session && isTokenExpired(session.expiresAt)) {
    storage.clearSession()
    const expiredMsg = 'Your session has expired. Please log in again.'
    window.dispatchEvent(
      new CustomEvent(SESSION_EXPIRED_EVENT, { detail: { message: expiredMsg } }),
    )
    return Promise.reject(new ApiError(expiredMsg, { status: 401, isSessionExpired: true }))
  }

  const token = session?.token ?? storage.getToken()
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`
  }

  // Ensure browser sets proper multipart boundary for FormData
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type']
  } else if (config.data instanceof URLSearchParams && !config.headers['Content-Type']) {
    config.headers['Content-Type'] = 'application/x-www-form-urlencoded;charset=UTF-8'
  }

  return config
})

apiClient.interceptors.response.use(
  (response) => {
    const payload = response.data as { success?: boolean; message?: string; error_code?: string } | undefined
    if (
      payload &&
      typeof payload === 'object' &&
      !(payload instanceof Blob) &&
      payload.success === false
    ) {
      return Promise.reject(
        new ApiError(payload.message || 'Request failed', {
          status: response.status,
          code: payload.error_code,
        }),
      )
    }
    return response
  },
  async (error) => {
    if (axios.isAxiosError(error)) {
      const status = error.response?.status
      const requestUrl = String(error.config?.url || '')
      const isPublicAuthRequest =
        requestUrl.includes('auth/login.php') ||
        requestUrl.includes('auth/signup.php') ||
        requestUrl.includes('auth/forgot_password.php') ||
        requestUrl.includes('auth/reset_password.php')

      const hadAuthHeader = Boolean(error.config?.headers?.Authorization)
      const serverData = await extractErrorPayload(error.response?.data)
      const serverMessage = serverData?.message

      if (status === 401 && !isPublicAuthRequest && hadAuthHeader) {
        storage.clearSession()
        const expiredMsg = serverMessage || 'Your session has expired. Please log in again.'
        window.dispatchEvent(
          new CustomEvent(SESSION_EXPIRED_EVENT, { detail: { message: expiredMsg } }),
        )
        return Promise.reject(
          new ApiError(expiredMsg, { status: 401, isSessionExpired: true }),
        )
      }

      if (serverMessage) {
        return Promise.reject(
          new ApiError(serverMessage, { status, code: serverData?.error_code }),
        )
      }

      if (error.code === 'ECONNABORTED' || error.message.toLowerCase().includes('network')) {
        return Promise.reject(
          new ApiError('Unable to reach the server. Check your connection and try again.', {
            status,
            code: error.code,
          }),
        )
      }

      return Promise.reject(new ApiError(error.message || 'Request failed', { status }))
    }

    return Promise.reject(error)
  },
)

export async function apiGet<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.get<T>(url, config)
  return response.data
}

export async function apiPostForm<T>(
  url: string,
  fields: Record<string, string | number | boolean | null | undefined>,
  config?: AxiosRequestConfig,
): Promise<T> {
  const response = await apiClient.post<T>(url, toFormUrlEncoded(fields), config)
  return response.data
}

export async function apiPostJson<T>(
  url: string,
  body: unknown,
  config?: AxiosRequestConfig,
): Promise<T> {
  const response = await apiClient.post<T>(url, body, {
    ...config,
    headers: {
      'Content-Type': 'application/json',
      ...config?.headers,
    },
  })
  return response.data
}

export async function apiPostMultipart<T>(
  url: string,
  fields: Record<string, string | number | boolean | File | Blob | null | undefined>,
  config?: AxiosRequestConfig,
): Promise<T> {
  const response = await apiClient.post<T>(url, toMultipartFormData(fields), {
    timeout: 90000,
    ...config,
  })
  return response.data
}

export async function apiFetchBlob(
  url: string,
  config?: AxiosRequestConfig,
): Promise<{ blob: Blob; contentType: string }> {
  const response = await apiClient.get<Blob>(url, {
    ...config,
    responseType: 'blob',
  })
  const contentType =
    (response.headers['content-type'] as string | undefined) || response.data.type || 'application/octet-stream'
  return { blob: response.data, contentType }
}
