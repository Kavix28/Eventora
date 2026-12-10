import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  Globe,
  Plus,
  Rocket,
  Save,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/hooks/useAuth'
import { LandingPageBuilder } from '@/features/builder/LandingPageBuilder'
import { FormBuilder } from '@/features/builder/FormBuilder'
import { TicketCategoriesEditor } from '@/features/builder/TicketCategoriesEditor'
import {
  Badge,
  Button,
  Card,
  ImageUploadField,
  Input,
  Label,
  Select,
  Skeleton,
  Textarea,
} from '@/components/ui'
import { eventsApi, getApiErrorMessage } from '@/services/api'
import type { EventDetail } from '@/types/api'

const STEPS = [
  { num: 1, title: 'Event Details' },
  { num: 2, title: 'Landing Page' },
  { num: 3, title: 'Registration Form' },
  { num: 4, title: 'Ticket Categories' },
  { num: 5, title: 'Review & Publish' },
]

const CATEGORIES = [
  'Conference',
  'Workshop',
  'Hackathon',
  'Meetup',
  'Webinar',
  'Tech Talk',
  'Cultural',
  'Other',
]

const eventSchema = z
  .object({
    name: z.string().min(3, 'Event name must be at least 3 characters').max(200),
    slug: z
      .string()
      .regex(/^[a-z0-9-]*$/, 'Lowercase letters, numbers, and hyphens only')
      .max(200)
      .optional(),
    description: z.string().min(10, 'Description must be at least 10 characters').max(5000),
    category: z.string().min(1, 'Category is required'),
    eventDate: z.string().min(1, 'Event date is required'),
    startTime: z.string().min(1, 'Start time is required'),
    endTime: z.string().min(1, 'End time is required'),
    mode: z.enum(['ONLINE', 'OFFLINE']),
    venue: z.string().min(2, 'Venue or online location is required').max(300),
    organizerDetails: z.string().min(2, 'Organizer details are required').max(2000),
    contactInfo: z.string().min(3, 'Contact info is required').max(255),
    promoVideoUrl: z.string().max(500).optional(),
  })
  .refine((v) => v.endTime > v.startTime, {
    message: 'End time must be after start time',
    path: ['endTime'],
  })

type EventForm = z.infer<typeof eventSchema>

export function EventWizardPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { organization } = useAuth()

  const isEditMode = Boolean(eventId)
  const initialStep = Number(searchParams.get('step') || '1')
  const [step, setStep] = useState<number>(
    isEditMode && initialStep >= 1 && initialStep <= 5 ? initialStep : 1,
  )

  useEffect(() => {
    const paramStep = Number(searchParams.get('step') || '1')
    if (isEditMode && paramStep >= 1 && paramStep <= 5) {
      setStep(paramStep)
    }
  }, [isEditMode, searchParams])

  const {
    data: event,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['event-detail', eventId],
    queryFn: () => eventsApi.get(eventId!),
    enabled: isEditMode,
  })

  function goToStep(next: number) {
    if (!isEditMode && next > 1) {
      toast.info('Save Step 1 basic details first to unlock the builders')
      return
    }
    setStep(next)
    if (isEditMode) {
      setSearchParams({ step: String(next) })
    }
  }

  async function refreshAll() {
    await refetch()
    queryClient.invalidateQueries({ queryKey: ['events'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] })
  }

  if (isEditMode && isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  if (isEditMode && (error || !event)) {
    return (
      <Card className="p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-rose-700">
          {getApiErrorMessage(error, 'Failed to load event')}
        </p>
        <Link to="/dashboard/events">
          <Button variant="outline" size="sm">
            Back to Events
          </Button>
        </Link>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header & Stepper */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {event ? event.name : 'Create New Event'}
            </h1>
            {event && (
              <Badge
                tone={
                  event.status === 'PUBLISHED'
                    ? 'emerald'
                    : event.status === 'CANCELLED'
                      ? 'rose'
                      : 'amber'
                }
              >
                {event.status}
              </Badge>
            )}
          </div>
          <p className="text-sm text-slate-600">
            Save progress at any step and return whenever you are ready to publish.
          </p>
        </div>

        {event && (
          <Link to={`/dashboard/events/${event.id}`}>
            <Button variant="outline" size="sm">
              Event Dashboard
            </Button>
          </Link>
        )}
      </div>

      {/* 5-Step Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {STEPS.map((s) => {
          const active = step === s.num
          const disabled = !isEditMode && s.num > 1
          return (
            <button
              key={s.num}
              type="button"
              disabled={disabled}
              onClick={() => goToStep(s.num)}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                active
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-800'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                  active ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {s.num}
              </span>
              <span className="truncate">{s.title}</span>
            </button>
          )
        })}
      </div>

      {step === 1 && (
        <StepOneBasicDetails
          event={event ?? null}
          defaultOrganizer={organization?.name || ''}
          defaultContact={organization?.email || ''}
          onCreated={(created) => {
            queryClient.invalidateQueries({ queryKey: ['events'] })
            queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] })
            navigate(`/dashboard/events/${created.id}/edit?step=2`, { replace: true })
          }}
          onUpdated={async () => {
            await refreshAll()
          }}
          onAdvance={() => goToStep(2)}
        />
      )}

      {step === 2 && event && (
        <LandingPageBuilder
          event={event}
          onSaved={refreshAll}
          onNextStep={() => goToStep(3)}
        />
      )}

      {step === 3 && event && (
        <FormBuilder
          event={event}
          onSaved={refreshAll}
          onNextStep={() => goToStep(4)}
        />
      )}

      {step === 4 && event && (
        <TicketCategoriesEditor
          event={event}
          onSaved={refreshAll}
          onNextStep={() => goToStep(5)}
        />
      )}

      {step === 5 && event && (
        <StepFiveReviewPublish
          event={event}
          onChanged={refreshAll}
          onJumpStep={goToStep}
        />
      )}
    </div>
  )
}

function StepOneBasicDetails({
  event,
  defaultOrganizer,
  defaultContact,
  onCreated,
  onUpdated,
  onAdvance,
}: {
  event: EventDetail | null
  defaultOrganizer: string
  defaultContact: string
  onCreated: (created: EventDetail) => void
  onUpdated: () => Promise<void>
  onAdvance: () => void
}) {
  const [bannerUrl, setBannerUrl] = useState<string | null>(event?.bannerUrl || null)
  const [logoUrl, setLogoUrl] = useState<string | null>(event?.logoUrl || null)
  const [galleryUrls, setGalleryUrls] = useState<string[]>(event?.galleryUrls || [])
  const [advanceAfterSave, setAdvanceAfterSave] = useState(true)

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<EventForm>({
    resolver: zodResolver(eventSchema),
    defaultValues: event
      ? {
          name: event.name,
          slug: event.slug,
          description: event.description,
          category: event.category,
          eventDate: event.eventDate,
          startTime: event.startTime.slice(0, 5),
          endTime: event.endTime.slice(0, 5),
          mode: event.mode,
          venue: event.venue,
          organizerDetails: event.organizerDetails,
          contactInfo: event.contactInfo,
          promoVideoUrl: event.promoVideoUrl || '',
        }
      : {
          category: 'Conference',
          mode: 'OFFLINE',
          startTime: '10:00',
          endTime: '17:00',
          organizerDetails: defaultOrganizer,
          contactInfo: defaultContact,
        },
  })

  const mode = watch('mode')

  async function onSubmit(values: EventForm) {
    const payload = {
      name: values.name,
      slug: values.slug || undefined,
      description: values.description,
      category: values.category,
      eventDate: values.eventDate,
      startTime: values.startTime,
      endTime: values.endTime,
      mode: values.mode,
      venue: values.venue,
      organizerDetails: values.organizerDetails,
      contactInfo: values.contactInfo,
      bannerUrl,
      logoUrl,
      promoVideoUrl: values.promoVideoUrl || null,
      galleryUrls: galleryUrls.filter(Boolean),
    }

    try {
      if (event) {
        await eventsApi.update(event.id, payload)
        await onUpdated()
        toast.success('Event details saved')
        if (advanceAfterSave) onAdvance()
      } else {
        const created = await eventsApi.create(payload)
        toast.success('Event draft created! Customize your landing page next.')
        onCreated(created)
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save event details'))
    }
  }

  return (
    <Card className="p-6">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label required>Event Name</Label>
            <Input placeholder="TechFest 2026" {...register('name')} />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
          </div>
          <div>
            <Label required>Category</Label>
            <Select {...register('category')}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {event && (
          <div>
            <Label>Public Event Slug (/event/{'{slug}'})</Label>
            <Input placeholder="techfest-2026" {...register('slug')} />
            {errors.slug && <p className="mt-1 text-xs text-rose-600">{errors.slug.message}</p>}
          </div>
        )}

        <div>
          <Label required>Event Description</Label>
          <Textarea
            rows={4}
            placeholder="Describe what attendees will learn, build, or experience..."
            {...register('description')}
          />
          {errors.description && (
            <p className="mt-1 text-xs text-rose-600">{errors.description.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <Label required>Event Date</Label>
            <Input type="date" {...register('eventDate')} />
            {errors.eventDate && (
              <p className="mt-1 text-xs text-rose-600">{errors.eventDate.message}</p>
            )}
          </div>
          <div>
            <Label required>Start Time</Label>
            <Input type="time" {...register('startTime')} />
            {errors.startTime && (
              <p className="mt-1 text-xs text-rose-600">{errors.startTime.message}</p>
            )}
          </div>
          <div>
            <Label required>End Time</Label>
            <Input type="time" {...register('endTime')} />
            {errors.endTime && (
              <p className="mt-1 text-xs text-rose-600">{errors.endTime.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label required>Format / Mode</Label>
            <Select {...register('mode')}>
              <option value="OFFLINE">Offline (In-Person)</option>
              <option value="ONLINE">Online (Virtual)</option>
            </Select>
          </div>
          <div className="md:col-span-2">
            <Label required>
              {mode === 'ONLINE' ? 'Online Platform / Link Info' : 'Venue / Location'}
            </Label>
            <Input
              placeholder={
                mode === 'ONLINE'
                  ? 'Zoom Webinar / YouTube Live'
                  : 'Main Auditorium, Bengaluru'
              }
              {...register('venue')}
            />
            {errors.venue && <p className="mt-1 text-xs text-rose-600">{errors.venue.message}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label required>Organizer Details</Label>
            <Input placeholder="Hosted by Developer Circle" {...register('organizerDetails')} />
            {errors.organizerDetails && (
              <p className="mt-1 text-xs text-rose-600">{errors.organizerDetails.message}</p>
            )}
          </div>
          <div>
            <Label required>Contact Information</Label>
            <Input placeholder="events@acme.org / +91 98765 43210" {...register('contactInfo')} />
            {errors.contactInfo && (
              <p className="mt-1 text-xs text-rose-600">{errors.contactInfo.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-200 pt-4">
          <ImageUploadField
            label="Event Banner"
            value={bannerUrl}
            onChange={setBannerUrl}
            hint="Recommended 16:9 image (max 5MB)"
          />
          <ImageUploadField
            label="Event Logo"
            aspect="square"
            value={logoUrl}
            onChange={setLogoUrl}
            hint="Square badge image (max 5MB)"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-200 pt-4">
          <div>
            <Label>Promotional Video Link (Optional Bonus)</Label>
            <Input
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              {...register('promoVideoUrl')}
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="mb-0">Additional Gallery Images (Optional Bonus)</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setGalleryUrls((prev) => [...prev, ''])}
              >
                <Plus className="h-3.5 w-3.5" /> Add Image
              </Button>
            </div>
            {galleryUrls.map((url, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <div className="flex-1">
                  <ImageUploadField
                    label={`Gallery #${idx + 1}`}
                    value={url || null}
                    onChange={(nextUrl) =>
                      setGalleryUrls((prev) =>
                        prev.map((item, i) => (i === idx ? nextUrl || '' : item)),
                      )
                    }
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setGalleryUrls((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded"
                  aria-label="Remove gallery image"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-200">
          {event && (
            <Button
              type="submit"
              variant="outline"
              loading={isSubmitting}
              onClick={() => setAdvanceAfterSave(false)}
            >
              <Save className="h-4 w-4" />
              Save Draft
            </Button>
          )}
          <Button
            type="submit"
            loading={isSubmitting}
            onClick={() => setAdvanceAfterSave(true)}
          >
            {event ? 'Save & Continue' : 'Save Draft & Continue'}
          </Button>
        </div>
      </form>
    </Card>
  )
}

function StepFiveReviewPublish({
  event,
  onChanged,
  onJumpStep,
}: {
  event: EventDetail
  onChanged: () => Promise<void>
  onJumpStep: (step: number) => void
}) {
  const [busy, setBusy] = useState(false)
  const publicUrl = `${window.location.origin}/event/${event.slug}`

  async function handlePublishToggle() {
    setBusy(true)
    try {
      if (event.status === 'PUBLISHED') {
        await eventsApi.unpublish(event.id)
        toast.success('Event reverted to draft')
      } else {
        await eventsApi.publish(event.id)
        toast.success('Event published! Your public link is live.')
      }
      await onChanged()
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Action failed'))
    } finally {
      setBusy(false)
    }
  }

  async function handleRegistrationToggle() {
    setBusy(true)
    try {
      await eventsApi.setRegistrationClosed(event.id, !event.registrationClosed)
      await onChanged()
      toast.success(
        !event.registrationClosed ? 'Registrations closed' : 'Registrations reopened',
      )
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update registration status'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <Card className="lg:col-span-7 p-6 space-y-5">
        <h2 className="text-base font-semibold text-slate-900">Readiness Checklist</h2>
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
            <span className="flex items-center gap-2 text-slate-700">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Event Details &amp; Media
            </span>
            <button
              type="button"
              onClick={() => onJumpStep(1)}
              className="text-xs font-medium text-indigo-600 hover:underline cursor-pointer"
            >
              Edit
            </button>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
            <span className="flex items-center gap-2 text-slate-700">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Landing Page ({event.landingPage.config.sections.filter((s) => s.enabled).length}{' '}
              active sections, {event.landingPage.template} template)
            </span>
            <button
              type="button"
              onClick={() => onJumpStep(2)}
              className="text-xs font-medium text-indigo-600 hover:underline cursor-pointer"
            >
              Edit
            </button>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
            <span className="flex items-center gap-2 text-slate-700">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Registration Form ({event.formFields.length} fields)
            </span>
            <button
              type="button"
              onClick={() => onJumpStep(3)}
              className="text-xs font-medium text-indigo-600 hover:underline cursor-pointer"
            >
              Edit
            </button>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
            <span className="flex items-center gap-2 text-slate-700">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Ticket Categories ({event.ticketCategories.length} tiers, {event.totalCapacity}{' '}
              total seats)
            </span>
            <button
              type="button"
              onClick={() => onJumpStep(4)}
              className="text-xs font-medium text-indigo-600 hover:underline cursor-pointer"
            >
              Edit
            </button>
          </div>
        </div>
      </Card>

      <Card className="lg:col-span-5 p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Publishing &amp; Public Link</h2>
          <p className="text-xs text-slate-500 mt-1">
            Preview your page before publishing, or publish to make the link public.
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Globe className="h-3.5 w-3.5 text-indigo-600" />
            Public URL
          </div>
          <p className="font-mono text-xs text-slate-800 break-all">{publicUrl}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                navigator.clipboard.writeText(publicUrl)
                toast.success('Public link copied')
              }}
            >
              <Copy className="h-3.5 w-3.5" />
              Copy URL
            </Button>
            <a
              href={`/dashboard/events/${event.id}/preview`}
              target="_blank"
              rel="noreferrer"
            >
              <Button type="button" size="sm" variant="outline">
                <Eye className="h-3.5 w-3.5" />
                Owner Preview
              </Button>
            </a>
            {event.status === 'PUBLISHED' && (
              <a href={`/event/${event.slug}`} target="_blank" rel="noreferrer">
                <Button type="button" size="sm" variant="outline">
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Public
                </Button>
              </a>
            )}
          </div>
        </div>

        <div className="space-y-2.5 pt-2">
          {event.status !== 'CANCELLED' && (
            <Button
              type="button"
              size="lg"
              loading={busy}
              variant={event.status === 'PUBLISHED' ? 'outline' : 'primary'}
              className="w-full"
              onClick={handlePublishToggle}
            >
              <Rocket className="h-4 w-4" />
              {event.status === 'PUBLISHED' ? 'Unpublish Event' : 'Publish Event Live'}
            </Button>
          )}
          {event.status === 'PUBLISHED' && (
            <Button
              type="button"
              variant="outline"
              loading={busy}
              className="w-full"
              onClick={handleRegistrationToggle}
            >
              {event.registrationClosed ? 'Reopen Registrations' : 'Close Registrations'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  )
}
