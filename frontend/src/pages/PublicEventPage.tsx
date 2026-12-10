import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { DynamicRegistrationForm } from '@/components/DynamicRegistrationForm'
import { EventLandingRenderer } from '@/components/EventLandingRenderer'
import { Button, Skeleton } from '@/components/ui'
import { getApiErrorMessage, publicApi } from '@/services/api'

export function PublicEventPage() {
  const { slug } = useParams<{ slug: string }>()
  const navigate = useNavigate()
  const [submitting, setSubmitting] = useState(false)

  const {
    data: event,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['public-event', slug],
    queryFn: () => publicApi.getEvent(slug!),
    enabled: Boolean(slug),
    retry: false,
  })

  async function handleRegister(ticketCategoryId: string, answers: Record<string, unknown>) {
    if (!slug) return
    setSubmitting(true)
    try {
      const confirmation = await publicApi.register(slug, { ticketCategoryId, answers })
      toast.success('Registration confirmed!')
      navigate(`/event/${slug}/confirmation/${confirmation.confirmationToken}`, {
        state: { confirmation },
      })
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Could not complete registration'))
      refetch()
    } finally {
      setSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 sm:p-10 max-w-5xl mx-auto space-y-6">
        <Skeleton className="h-56 w-full rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Skeleton className="lg:col-span-7 h-96 rounded-2xl" />
          <Skeleton className="lg:col-span-5 h-96 rounded-2xl" />
        </div>
      </div>
    )
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="max-w-md text-center space-y-3 rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
          <h1 className="text-xl font-bold text-slate-900">Event not available</h1>
          <p className="text-sm text-slate-600">
            This event link may be unpublished, cancelled, or no longer exists.
          </p>
          <Link to="/">
            <Button variant="outline">Back to Eventora</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <EventLandingRenderer
      template={event.landingPage.template}
      config={event.landingPage.config}
      meta={{
        name: event.name,
        category: event.category,
        eventDate: event.eventDate,
        startTime: event.startTime,
        endTime: event.endTime,
        mode: event.mode,
        venue: event.venue,
        organizationName: event.organizationName,
        organizationLogoUrl: event.organizationLogoUrl,
        bannerUrl: event.bannerUrl,
        logoUrl: event.logoUrl,
        promoVideoUrl: event.promoVideoUrl,
        galleryUrls: event.galleryUrls,
      }}
      registrationSlot={
        <DynamicRegistrationForm
          fields={event.formFields}
          ticketCategories={event.ticketCategories}
          remainingSeats={event.remainingSeats}
          registrationOpen={event.registrationOpen}
          closedReason={event.registrationClosedReason}
          primaryColor={event.landingPage.config.theme.primaryColor}
          submitting={submitting}
          onSubmit={handleRegister}
        />
      }
    />
  )
}
