import axios from 'axios'
import { createSupabaseClient } from './supabase'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add auth token to every request
api.interceptors.request.use(async (config) => {
  try {
    const supabase = createSupabaseClient()
    const { data: { session } } = await supabase.auth.getSession()
    if (session?.access_token) {
      config.headers.Authorization = `Bearer ${session.access_token}`
    }
  } catch (error) {
    // In dev mode without Supabase, use a stored token
    const token = localStorage.getItem('dev_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  }
  return config
})

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Don't hard-redirect on 401 — let each page handle it gracefully
    // to avoid redirect loops with the middleware
    return Promise.reject(error)
  }
)

// Scan API
export const scanApi = {
  startScan: async (data: {
    target_url: string
    target_type: string
    scan_type: string
    consent_given: boolean
    code_content?: string
  }) => {
    const response = await api.post('/api/scans/start', data)
    return response.data
  },

  listScans: async (limit = 20, offset = 0) => {
    const response = await api.get('/api/scans/', { params: { limit, offset } })
    return response.data
  },

  getScan: async (scanId: string) => {
    const response = await api.get(`/api/scans/${scanId}`)
    return response.data
  },

  deleteScan: async (scanId: string) => {
    const response = await api.delete(`/api/scans/${scanId}`)
    return response.data
  },

  getReport: async (scanId: string) => {
    const response = await api.get(`/api/scans/${scanId}/report`, {
      responseType: 'blob',
    })
    return response.data
  },

  generateFix: async (scanId: string, vulnerabilityId: string) => {
    const response = await api.post(`/api/scans/${scanId}/fix`, null, {
      params: { vulnerability_id: vulnerabilityId },
    })
    return response.data
  },

  markFixed: async (scanId: string, vulnId: string) => {
    const response = await api.post(`/api/scans/${scanId}/vulnerabilities/${vulnId}/mark-fixed`)
    return response.data
  },
}

// Dashboard API
export const dashboardApi = {
  getStats: async () => {
    const response = await api.get('/api/dashboard/stats')
    return response.data
  },

  getTrends: async (days = 30) => {
    const response = await api.get('/api/dashboard/trends', { params: { days } })
    return response.data
  },
}

// Users API
export const userApi = {
  getMe: async () => {
    const response = await api.get('/api/users/me')
    return response.data
  },
  upgradeToPro: async () => {
    const response = await api.post('/api/users/upgrade')
    return response.data
  },
}

export default api
