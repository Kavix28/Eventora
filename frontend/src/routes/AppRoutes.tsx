import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { DashboardLayout } from '@/layouts/DashboardLayout'
import { Skeleton } from '@/components/ui'
import { LandingProductPage } from '@/pages/LandingProductPage'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { PublicEventPage } from '@/pages/PublicEventPage'
import { RegistrationConfirmationPage } from '@/pages/RegistrationConfirmationPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { DashboardOverviewPage } from '@/pages/dashboard/DashboardOverviewPage'
import { EventsListPage } from '@/pages/dashboard/EventsListPage'
import { EventWizardPage } from '@/pages/dashboard/EventWizardPage'
import { EventManagePage } from '@/pages/dashboard/EventManagePage'
import { EventPreviewPage } from '@/pages/dashboard/EventPreviewPage'
import { OrganizationSettingsPage } from '@/pages/dashboard/OrganizationSettingsPage'

function ProtectedRoute() {
  const { token, isReady } = useAuth()
  if (!isReady) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <Skeleton className="h-12 w-48" />
      </div>
    )
  }
  if (!token) {
    return <Navigate to="/login" replace />
  }
  return <Outlet />
}

function GuestOnlyRoute() {
  const { token, isReady } = useAuth()
  if (!isReady) return null
  if (token) {
    return <Navigate to="/dashboard" replace />
  }
  return <Outlet />
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<LandingProductPage />} />
      <Route path="/event/:slug" element={<PublicEventPage />} />
      <Route path="/event/:slug/confirmation/:token" element={<RegistrationConfirmationPage />} />

      <Route element={<GuestOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard/events/:eventId/preview" element={<EventPreviewPage />} />
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<DashboardOverviewPage />} />
          <Route path="/dashboard/events" element={<EventsListPage />} />
          <Route path="/dashboard/events/new" element={<EventWizardPage />} />
          <Route path="/dashboard/events/:eventId" element={<EventManagePage />} />
          <Route path="/dashboard/events/:eventId/edit" element={<EventWizardPage />} />
          <Route path="/dashboard/settings" element={<OrganizationSettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
