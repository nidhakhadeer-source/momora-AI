import { storage } from './storage'

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/momora-api').replace(/\/+$/, '')
const BACKEND_TARGET = (
  import.meta.env.VITE_API_TARGET_URL || 'http://localhost/momora-AI'
).replace(/\/+$/, '')

/**
 * Normalizes backend relative paths or localhost/ngrok URLs into a browser-accessible URL
 * routed through the configured API base (Vite proxy in dev, or backend origin in prod).
 */
export function resolveMediaUrl(rawPath?: string | null): string | null {
  if (!rawPath) return null
  const trimmed = rawPath.trim()
  if (!trimmed) return null

  if (/^blob:|^data:/i.test(trimmed)) {
    return trimmed
  }

  // Strip scheme + host + optional /momora-AI/ prefix if pointing at local/backend URLs
  const localMatch = trimmed.match(
    /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(?:\/momora-AI)?\/(.+)$/i,
  )
  if (localMatch?.[1]) {
    return `${API_BASE}/${localMatch[1].replace(/^\/+/, '')}`
  }

  // Strip /momora-AI/ from ngrok or external backend URLs for protected endpoints when proxied
  const momoraPathMatch = trimmed.match(/^https?:\/\/[^/]+\/momora-AI\/(.+)$/i)
  if (momoraPathMatch?.[1]) {
    return `${API_BASE}/${momoraPathMatch[1].replace(/^\/+/, '')}`
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed
  }

  const cleaned = trimmed.replace(/^\/+/, '').replace(/^momora-AI\//i, '')
  return `${API_BASE}/${cleaned}`
}

/**
 * Resolves a protected endpoint or download URL and attaches the active Bearer token
 * as `?token=` for direct browser downloads/previews when headers cannot be attached.
 */
export function resolveProtectedMediaUrl(rawPath?: string | null): string | null {
  const resolved = resolveMediaUrl(rawPath)
  if (!resolved) return null

  const token = storage.getToken()
  if (!token) return resolved

  const separator = resolved.includes('?') ? '&' : '?'
  return `${resolved}${separator}token=${encodeURIComponent(token)}`
}

export function getBackendOrigin(): string {
  return BACKEND_TARGET
}
