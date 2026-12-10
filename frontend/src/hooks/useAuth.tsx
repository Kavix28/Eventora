import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import {
  authApi,
  mediaApi,
  orgApi,
  ORG_STORAGE_KEY,
  TOKEN_STORAGE_KEY,
  type RegisterPayload,
} from '@/services/api'
import type { OrganizationSummary } from '@/types/api'

interface AuthContextValue {
  token: string | null
  organization: OrganizationSummary | null
  isReady: boolean
  login: (email: string, password: string) => Promise<void>
  register: (payload: RegisterPayload, logoFile?: File | null) => Promise<void>
  logout: () => Promise<void>
  setOrganization: (org: OrganizationSummary) => void
  refreshOrganization: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY))
  const [organization, setOrgState] = useState<OrganizationSummary | null>(() => {
    const raw = localStorage.getItem(ORG_STORAGE_KEY)
    if (!raw) return null
    try {
      return JSON.parse(raw) as OrganizationSummary
    } catch {
      return null
    }
  })
  const [isReady, setIsReady] = useState(false)

  const setOrganization = useCallback((org: OrganizationSummary) => {
    setOrgState(org)
    localStorage.setItem(ORG_STORAGE_KEY, JSON.stringify(org))
  }, [])

  const clearSession = useCallback(() => {
    setToken(null)
    setOrgState(null)
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    localStorage.removeItem(ORG_STORAGE_KEY)
  }, [])

  const refreshOrganization = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_STORAGE_KEY)) return
    const org = await orgApi.me()
    setOrganization(org)
  }, [setOrganization])

  useEffect(() => {
    const handleUnauthorized = () => clearSession()
    window.addEventListener('eventora:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('eventora:unauthorized', handleUnauthorized)
  }, [clearSession])

  useEffect(() => {
    let active = true
    async function hydrate() {
      const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY)
      if (!savedToken) {
        if (active) setIsReady(true)
        return
      }
      try {
        const org = await orgApi.me()
        if (active) setOrganization(org)
      } catch {
        if (active) clearSession()
      } finally {
        if (active) setIsReady(true)
      }
    }
    hydrate()
    return () => {
      active = false
    }
  }, [clearSession, setOrganization])

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authApi.login({ email, password })
      localStorage.setItem(TOKEN_STORAGE_KEY, res.token)
      setToken(res.token)
      setOrganization(res.organization)
    },
    [setOrganization],
  )

  const register = useCallback(
    async (payload: RegisterPayload, logoFile?: File | null) => {
      const res = await authApi.register(payload)
      localStorage.setItem(TOKEN_STORAGE_KEY, res.token)
      setToken(res.token)
      let currentOrg = res.organization
      if (logoFile) {
        const uploadedUrl = await mediaApi.upload(logoFile)
        currentOrg = await orgApi.updateMe({
          name: res.organization.name,
          phone: res.organization.phone,
          description: res.organization.description,
          logoUrl: uploadedUrl,
        })
      }
      setOrganization(currentOrg)
    },
    [setOrganization],
  )

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Stateless token logout always clears local state
    } finally {
      clearSession()
    }
  }, [clearSession])

  return (
    <AuthContext.Provider
      value={{
        token,
        organization,
        isReady,
        login,
        register,
        logout,
        setOrganization,
        refreshOrganization,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
