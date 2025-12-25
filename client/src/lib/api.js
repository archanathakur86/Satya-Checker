import axios from 'axios'

const base = import.meta.env.VITE_API_BASE || ''

// Create a shared axios instance so we can attach interceptors
export const api = axios.create({
  baseURL: base || undefined,
})

// Attach Authorization header if token exists
api.interceptors.request.use((config) => {
  try {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    if (token && !config.headers?.Authorization) {
      config.headers = { ...(config.headers || {}), Authorization: `Bearer ${token}` }
    }
  } catch {}
  return config
})

// Auto-logout on 401 to avoid stale/invalid tokens causing confusion
api.interceptors.response.use(
  (resp) => resp,
  (error) => {
    const status = error?.response?.status
    if (status === 401) {
      try {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          // Redirect to login with optional return path
          const ret = encodeURIComponent(window.location.pathname + window.location.search)
          window.location.href = `/login?next=${ret}`
        }
      } catch {}
    }
    return Promise.reject(error)
  }
)

// Convenience wrappers
export function apiPost(path, data, config = {}) {
  return api.post(path, data, config)
}

export function apiGet(path, config = {}) {
  return api.get(path, config)
}
