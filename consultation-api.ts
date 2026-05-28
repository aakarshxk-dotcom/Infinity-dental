import { useConsultationStore } from './consultation-store'

/**
 * Get authentication headers from the consultation store.
 * Returns Content-Type and Authorization (if token exists).
 */
function getAuthHeaders(): Record<string, string> {
  const token = useConsultationStore.getState().consultationToken
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  return headers
}

/**
 * Drop-in replacement for `fetch()` that automatically includes
 * the consultation auth token from the Zustand store.
 *
 * Usage:
 *   consultationFetch('/api/consultation/sessions', { method: 'POST', body: ... })
 *   consultationFetch('/api/consultation/sessions?status=live')
 */
export async function consultationFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const headers = getAuthHeaders()
  return fetch(path, {
    ...options,
    headers: {
      ...headers,
      ...(options.headers as Record<string, string> | undefined),
    },
  })
}
