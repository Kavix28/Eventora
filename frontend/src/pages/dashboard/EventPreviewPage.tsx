import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Eye } from 'lucide-react'
import { DynamicRegistrationForm } from '@/components/DynamicRegistrationForm'
import { EventLandingRenderer } from '@/components/EventLandingRenderer'
import { Button, Skeleton } from '@/components/ui'
import { eventsApi, getApiErrorMessage } from '@/services/api'

export function EventPreviewPage() {
  const { eventId } = useParams<{ eventId: string }>()

  const { data: event, isLoading, error } = useQuery({
    queryKey: ['event-preview', eventId],
    queryFn: () => eventsApi.preview(eventId!),
    enabled: Boolean(eventId),
  })

  if (isLoading) {
    return (
      <div className="p-8 max-w-5xl mx-auto space-y-6">
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    )
  }

  if (error || !event) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <p className="text-sm font-semibold text-rose-700">
            {getApiErrorMessage(error, 'Failed to load preview')}
          </p>
          <Link to="/dashboard/events">
            <Button variant="outline">Back to Events</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col">
      <div className="sticky top-0 z-40 border-b border-indigo-200 bg-indigo-950 px-4 py-2.5 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs sm:text-sm">
          <Eye className="h-4 w-4 text-indigo-300" />
          <span className="font-medium">
            Owner Preview Mode ({event.status}) — Only visible to your organization
          </span>
        </div>
        <Link to={`/dashboard/events/${event.id}/edit?step=2`}>
          <Button size="sm" variant="outline" className="bg-white text-slate-900">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Builder
          </Button>
        </Link>
      </div>

      <EventLandingRenderer
        isPreview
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
            previewMode
            fields={event.formFields}
            ticketCategories={event.ticketCategories}
            remainingSeats={event.remainingSeats}
            primaryColor={event.landingPage.config.theme.primaryColor}
            onSubmit={() => {}}
          />
        }
      />
    </div>
  )
}
