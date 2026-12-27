import axios from 'axios'

interface ValidationIssue { msg?: string }

// FastAPI sends `detail` as text for most errors, but as a list of issues for
// validation errors. React crashes if it is asked to render that list.
export function errorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) return fallback
  const detail: unknown = error.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (!Array.isArray(detail)) return fallback

  const messages = (detail as ValidationIssue[])
    .map((issue) => issue?.msg?.replace(/^Value error, /, ''))
    .filter(Boolean)
  return messages.join('. ') || fallback
}
