import axios from 'axios'
import type {
  AuthResponse,
  DashboardOverview,
  EventAnalytics,
  EventDetail,
  EventMode,
  EventStatus,
  EventSummary,
  FormFieldDto,
  LandingPageConfig,
  LandingPageDto,
  LandingTemplate,
  OrganizationSummary,
  PagedRegistrations,
  PublicEvent,
  RegistrationConfirmation,
  RegistrationDetail,
} from '@/types/api'

const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '/api/v1'
const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '')

export const TOKEN_STORAGE_KEY = 'eventora_jwt'
export const ORG_STORAGE_KEY = 'eventora_org'

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const url: string = error?.config?.url || ''
    if (status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register')) {
      localStorage.removeItem(TOKEN_STORAGE_KEY)
      localStorage.removeItem(ORG_STORAGE_KEY)
      window.dispatchEvent(new Event('eventora:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; fieldErrors?: { field: string; message: string }[] } | undefined
    if (data?.message) return data.message
    if (data?.fieldErrors?.length) {
      return `${data.fieldErrors[0].field}: ${data.fieldErrors[0].message}`
    }
    if (error.message) return error.message
  }
  if (error instanceof Error) return error.message
  return fallback
}

export function resolveMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url
  }
  if (API_BASE_URL.startsWith('http')) {
    const origin = new URL(API_BASE_URL).origin
    return `${origin}${url.startsWith('/') ? '' : '/'}${url}`
  }
  return url
}

export interface RegisterPayload {
  name: string
  email: string
  phone: string
  password: string
  logoUrl?: string | null
  description?: string | null
}

export interface UpsertEventPayload {
  name: string
  slug?: string
  description: string
  category: string
  eventDate: string
  startTime: string
  endTime: string
  mode: EventMode
  venue: string
  organizerDetails: string
  contactInfo: string
  bannerUrl?: string | null
  logoUrl?: string | null
  promoVideoUrl?: string | null
  galleryUrls?: string[]
}

export const authApi = {
  register: (payload: RegisterPayload) =>
    apiClient.post<AuthResponse>('/auth/register', payload).then((r) => r.data),
  login: (payload: { email: string; password: string }) =>
    apiClient.post<AuthResponse>('/auth/login', payload).then((r) => r.data),
  logout: () => apiClient.post('/auth/logout').then((r) => r.data),
}

export const orgApi = {
  me: () => apiClient.get<OrganizationSummary>('/organization/me').then((r) => r.data),
  updateMe: (payload: {
    name: string
    phone: string
    logoUrl?: string | null
    description?: string | null
  }) => apiClient.put<OrganizationSummary>('/organization/me', payload).then((r) => r.data),
}

export const mediaApi = {
  upload: async (file: File): Promise<string> => {
    const form = new FormData()
    form.append('file', file)
    const { data } = await apiClient.post<{ url: string }>('/media/upload', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return data.url
  },
}

export const dashboardApi = {
  overview: () => apiClient.get<DashboardOverview>('/dashboard/overview').then((r) => r.data),
}

export const eventsApi = {
  list: (params?: { status?: EventStatus | ''; q?: string }) =>
    apiClient
      .get<EventSummary[]>('/events', {
        params: {
          status: params?.status || undefined,
          q: params?.q || undefined,
        },
      })
      .then((r) => r.data),
  get: (eventId: string) => apiClient.get<EventDetail>(`/events/${eventId}`).then((r) => r.data),
  preview: (eventId: string) =>
    apiClient.get<EventDetail>(`/events/${eventId}/preview`).then((r) => r.data),
  create: (payload: UpsertEventPayload) =>
    apiClient.post<EventDetail>('/events', payload).then((r) => r.data),
  update: (eventId: string, payload: UpsertEventPayload) =>
    apiClient.put<EventDetail>(`/events/${eventId}`, payload).then((r) => r.data),
  remove: (eventId: string) => apiClient.delete(`/events/${eventId}`),
  updateLandingPage: (
    eventId: string,
    payload: { template: LandingTemplate; config: LandingPageConfig },
  ) => apiClient.put<LandingPageDto>(`/events/${eventId}/landing-page`, payload).then((r) => r.data),
  updateFormFields: (eventId: string, fields: Omit<FormFieldDto, 'id' | 'sortOrder'>[]) =>
    apiClient.put<FormFieldDto[]>(`/events/${eventId}/form-fields`, { fields }).then((r) => r.data),
  updateTickets: (
    eventId: string,
    payload: {
      maxRegistrations: number | null
      registrationStartAt: string | null
      registrationEndAt: string | null
      categories: { id?: string; name: string; description?: string | null; quantity: number }[]
    },
  ) => apiClient.put<EventDetail>(`/events/${eventId}/ticket-categories`, payload).then((r) => r.data),
  publish: (eventId: string) =>
    apiClient.post<EventDetail>(`/events/${eventId}/publish`).then((r) => r.data),
  unpublish: (eventId: string) =>
    apiClient.post<EventDetail>(`/events/${eventId}/unpublish`).then((r) => r.data),
  cancel: (eventId: string) =>
    apiClient.post<EventDetail>(`/events/${eventId}/cancel`).then((r) => r.data),
  setRegistrationClosed: (eventId: string, closed: boolean) =>
    apiClient
      .post<EventDetail>(`/events/${eventId}/registration-status`, { closed })
      .then((r) => r.data),
  analytics: (eventId: string) =>
    apiClient.get<EventAnalytics>(`/events/${eventId}/analytics`).then((r) => r.data),
  registrations: (
    eventId: string,
    params: { categoryId?: string; fromDate?: string; toDate?: string; q?: string; page?: number; size?: number },
  ) =>
    apiClient
      .get<PagedRegistrations>(`/events/${eventId}/registrations`, {
        params: {
          categoryId: params.categoryId || undefined,
          fromDate: params.fromDate || undefined,
          toDate: params.toDate || undefined,
          q: params.q || undefined,
          page: params.page ?? 0,
          size: params.size ?? 15,
        },
      })
      .then((r) => r.data),
  registrationDetail: (eventId: string, registrationId: string) =>
    apiClient
      .get<RegistrationDetail>(`/events/${eventId}/registrations/${registrationId}`)
      .then((r) => r.data),
  exportCsv: async (
    eventId: string,
    params: { categoryId?: string; fromDate?: string; toDate?: string; q?: string },
  ) => {
    const response = await apiClient.get<Blob>(`/events/${eventId}/registrations/export`, {
      params: {
        categoryId: params.categoryId || undefined,
        fromDate: params.fromDate || undefined,
        toDate: params.toDate || undefined,
        q: params.q || undefined,
      },
      responseType: 'blob',
    })
    const url = window.URL.createObjectURL(response.data)
    const link = document.createElement('a')
    link.href = url
    link.download = `event-${eventId}-registrations.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
  },
}

export const publicApi = {
  getEvent: (slug: string) =>
    apiClient.get<PublicEvent>(`/public/events/${slug}`).then((r) => r.data),
  register: (slug: string, payload: { ticketCategoryId: string; answers: Record<string, unknown> }) =>
    apiClient
      .post<RegistrationConfirmation>(`/public/events/${slug}/register`, payload)
      .then((r) => r.data),
  getConfirmation: (token: string) =>
    apiClient.get<RegistrationConfirmation>(`/public/registrations/${token}`).then((r) => r.data),
}
