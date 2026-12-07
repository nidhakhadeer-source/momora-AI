/**
 * Serializes key/value parameters into `application/x-www-form-urlencoded`,
 * matching Retrofit's `@FormUrlEncoded` behavior expected by PHP `$_POST` / `getInput()`.
 */
export function toFormUrlEncoded(
  fields: Record<string, string | number | boolean | null | undefined>,
): URLSearchParams {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined && value !== null) {
      params.append(key, String(value))
    }
  }
  return params
}

/**
 * Builds a `FormData` payload for `multipart/form-data` endpoints,
 * omitting `null` and `undefined` values.
 */
export function toMultipartFormData(
  fields: Record<string, string | number | boolean | File | Blob | null | undefined>,
): FormData {
  const formData = new FormData()
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue
    if (value instanceof File || value instanceof Blob) {
      formData.append(key, value)
    } else {
      formData.append(key, String(value))
    }
  }
  return formData
}
