import axios from 'axios'

/**
 * Extracts a clean user-facing message from ApiError, AxiosError, or unknown errors.
 */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(error)) {
    const serverMessage = (error.response?.data as { message?: string } | undefined)?.message
    if (serverMessage && serverMessage.trim().length > 0) {
      return serverMessage
    }
    if (error.code === 'ECONNABORTED' || error.message.toLowerCase().includes('network')) {
      return 'Unable to reach the Momora AI backend. Verify Apache/PHP is running.'
    }
    return error.message || fallback
  }
  if (error instanceof Error) {
    return error.message || fallback
  }
  return fallback
}

/**
 * Cleans legacy PHP UTF-8 replacement sequences (e.g. "??" separators or trailing arrows)
 * into readable middle-dot separators for web typography.
 */
export function sanitizeDisplayText(value: string | null | undefined, fallback = ''): string {
  if (!value) return fallback
  const cleaned = value
    .replace(/\s*[➔→]\s*$/u, '')
    .replace(/\?\?([CF])\b/g, '°$1')
    .replace(/\s+\?\?\s*$/g, '')
    .replace(/\s+\?\?\s+/g, ' · ')
    .replace(/\s{2,}/g, ' ')
    .trim()
  return cleaned || fallback
}
