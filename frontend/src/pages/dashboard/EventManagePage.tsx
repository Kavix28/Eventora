import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Ban,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FormInput,
  LayoutTemplate,
  Lock,
  LockOpen,
  Rocket,
  Search,
  Ticket,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { eventsApi, getApiErrorMessage } from '@/services/api'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Label,
  Select,
  Skeleton,
} from '@/components/ui'
import { formatDate, formatDateTime, formatTime } from '@/utils/format'

export function EventManagePage() {
  const { eventId } = useParams<{ eventId: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [q, setQ] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(0)
  const [selectedRegId, setSelectedRegId] = useState<string | null>(null)
  const [confirmAction, setConfirmAction] = useState<'cancel' | 'delete' | null>(null)
  const [actionBusy, setActionBusy] = useState(false)

  const eventQuery = useQuery({
    queryKey: ['event-detail', eventId],
    queryFn: () => eventsApi.get(eventId!),
    enabled: Boolean(eventId),
  })

  const analyticsQuery = useQuery({
    queryKey: ['event-analytics', eventId],
    queryFn: () => eventsApi.analytics(eventId!),
    enabled: Boolean(eventId),
  })

  const regsQuery = useQuery({
    queryKey: ['event-registrations', eventId, categoryId, fromDate, toDate, q, page],
    queryFn: () =>
      eventsApi.registrations(eventId!, {
        categoryId,
        fromDate,
        toDate,
        q,
        page,
        size: 15,
      }),
    enabled: Boolean(eventId),
  })

  const detailQuery = useQuery({
    queryKey: ['registration-detail', eventId, selectedRegId],
    queryFn: () => eventsApi.registrationDetail(eventId!, selectedRegId!),
    enabled: Boolean(eventId && selectedRegId),
  })

  async function refreshEvent() {
    await Promise.all([
      eventQuery.refetch(),
      analyticsQuery.refetch(),
      regsQuery.refetch(),
      queryClient.invalidateQueries({ queryKey: ['events'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] }),
    ])
  }

  async function handlePublishToggle() {
    if (!eventQuery.data) return
    setActionBusy(true)
    try {
      if (eventQuery.data.status === 'PUBLISHED') {
        await eventsApi.unpublish(eventQuery.data.id)
        toast.success('Event unpublished')
      } else {
        await eventsApi.publish(eventQuery.data.id)
        toast.success('Event published live')
      }
      await refreshEvent()
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update publish status'))
    } finally {
      setActionBusy(false)
    }
  }

  async function handleRegistrationToggle() {
    if (!eventQuery.data) return
    setActionBusy(true)
    try {
      const nextClosed = !eventQuery.data.registrationClosed
      await eventsApi.setRegistrationClosed(eventQuery.data.id, nextClosed)
      toast.success(nextClosed ? 'Registrations closed' : 'Registrations reopened')
      await refreshEvent()
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update registration status'))
    } finally {
      setActionBusy(false)
    }
  }

  async function handleDestructiveConfirm() {
    if (!eventQuery.data || !confirmAction) return
    setActionBusy(true)
    try {
      if (confirmAction === 'cancel') {
        await eventsApi.cancel(eventQuery.data.id)
        toast.success('Event cancelled')
        setConfirmAction(null)
        await refreshEvent()
      } else {
        await eventsApi.remove(eventQuery.data.id)
        toast.success('Event deleted')
        queryClient.invalidateQueries({ queryKey: ['events'] })
        queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] })
        navigate('/dashboard/events')
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Operation failed'))
    } finally {
      setActionBusy(false)
    }
  }

  async function handleExportCsv() {
    if (!eventId) return
    try {
      await eventsApi.exportCsv(eventId, { categoryId, fromDate, toDate, q })
      toast.success('CSV exported')
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Export failed'))
    }
  }

  if (eventQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    )
  }

  if (eventQuery.error || !eventQuery.data) {
    return (
      <Card className="p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-rose-700">
          {getApiErrorMessage(eventQuery.error, 'Event not found')}
        </p>
        <Link to="/dashboard/events">
          <Button size="sm" variant="outline">
            Back to Events
          </Button>
        </Link>
      </Card>
    )
  }

  const event = eventQuery.data
  const analytics = analyticsQuery.data
  const publicUrl = `${window.location.origin}/event/${event.slug}`

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{event.name}</h1>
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
              {event.registrationClosed && event.status !== 'CANCELLED' && (
                <Badge tone="rose">Registrations Closed</Badge>
              )}
            </div>
            <p className="text-xs text-slate-600">
              {event.category} • {formatDate(event.eventDate)} • {formatTime(event.startTime)} –{' '}
              {formatTime(event.endTime)} • {event.venue}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {event.status === 'PUBLISHED' ? (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText(publicUrl)
                    toast.success('Public URL copied')
                  }}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy Public URL
                </Button>
                <a href={`/event/${event.slug}`} target="_blank" rel="noreferrer">
                  <Button size="sm" variant="outline">
                    <ExternalLink className="h-3.5 w-3.5" />
                    Public Page
                  </Button>
                </a>
              </>
            ) : (
              <a href={`/dashboard/events/${event.id}/preview`} target="_blank" rel="noreferrer">
                <Button size="sm" variant="outline">
                  <Eye className="h-3.5 w-3.5" />
                  Preview Draft
                </Button>
              </a>
            )}
          </div>
        </div>

        {/* Management Toolbar */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <Link to={`/dashboard/events/${event.id}/edit?step=1`}>
            <Button size="sm" variant="outline">
              <Edit3 className="h-3.5 w-3.5" />
              Edit Details
            </Button>
          </Link>
          <Link to={`/dashboard/events/${event.id}/edit?step=2`}>
            <Button size="sm" variant="outline">
              <LayoutTemplate className="h-3.5 w-3.5" />
              Landing Page
            </Button>
          </Link>
          <Link to={`/dashboard/events/${event.id}/edit?step=3`}>
            <Button size="sm" variant="outline">
              <FormInput className="h-3.5 w-3.5" />
              Form Builder
            </Button>
          </Link>
          <Link to={`/dashboard/events/${event.id}/edit?step=4`}>
            <Button size="sm" variant="outline">
              <Ticket className="h-3.5 w-3.5" />
              Tickets &amp; Capacity
            </Button>
          </Link>

          <div className="flex-1" />

          {event.status !== 'CANCELLED' && (
            <>
              <Button
                size="sm"
                variant={event.status === 'PUBLISHED' ? 'outline' : 'primary'}
                loading={actionBusy}
                onClick={handlePublishToggle}
              >
                <Rocket className="h-3.5 w-3.5" />
                {event.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
              </Button>
              <Button
                size="sm"
                variant="outline"
                loading={actionBusy}
                onClick={handleRegistrationToggle}
              >
                {event.registrationClosed ? (
                  <>
                    <LockOpen className="h-3.5 w-3.5" />
                    Reopen Registrations
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    Close Registrations
                  </>
                )}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="text-rose-600 hover:bg-rose-50"
                onClick={() => setConfirmAction('cancel')}
              >
                <Ban className="h-3.5 w-3.5" />
                Cancel Event
              </Button>
            </>
          )}
          <Button
            size="sm"
            variant="danger"
            onClick={() => setConfirmAction('delete')}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </Card>

      {/* Stats & Ticket Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Card className="p-4">
              <p className="text-xs font-medium text-slate-500">Total Registrations</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {analytics?.totalRegistrations ?? event.registeredCount}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-medium text-slate-500">Seats Remaining</p>
              <p className="mt-1 text-2xl font-bold text-indigo-600">
                {analytics?.remainingSeats ?? event.remainingSeats}
              </p>
            </Card>
          </div>

          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Registrations by Ticket Tier</h2>
            {(analytics?.categories || event.ticketCategories).map((cat) => {
              const pct = cat.quantity > 0 ? Math.min(100, (cat.registeredCount / cat.quantity) * 100) : 0
              return (
                <div key={cat.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{cat.name}</span>
                    <span className="text-slate-500">
                      {cat.registeredCount} / {cat.quantity} ({cat.remainingSeats} left)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </Card>
        </div>

        {/* Bonus Registrations Over Time Chart */}
        <Card className="lg:col-span-7 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Registrations Over Time</h2>
            <span className="text-xs text-slate-500">Daily trend (UTC)</span>
          </div>
          {!analytics?.registrationsOverTime?.length ? (
            <div className="h-52 flex items-center justify-center text-xs text-slate-500">
              Registration trend chart will appear after the first participant signs up.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.registrationsOverTime}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#4f46e5"
                    fill="#4f46e5"
                    fillOpacity={0.18}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Participant Management */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Participants</h2>
            <p className="text-xs text-slate-500">
              Search attendees, filter by ticket or date, inspect full answers, and export CSV.
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Label>Search</Label>
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-8" />
            <Input
              className="pl-9"
              placeholder="Name, email, phone, or ID..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setPage(0)
              }}
            />
          </div>
          <div>
            <Label>Ticket Category</Label>
            <Select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value)
                setPage(0)
              }}
            >
              <option value="">All Categories</option>
              {event.ticketCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>From Date</Label>
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value)
                setPage(0)
              }}
            />
          </div>
          <div>
            <Label>To Date</Label>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value)
                setPage(0)
              }}
            />
          </div>
        </div>

        {regsQuery.isLoading ? (
          <Skeleton className="h-48 w-full" />
        ) : !regsQuery.data || regsQuery.data.items.length === 0 ? (
          <EmptyState
            icon={<Users className="h-6 w-6" />}
            title="No participants found"
            description="No registrations match the current search or filter criteria."
          />
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Reg ID</th>
                    <th className="px-4 py-3">Participant</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Ticket</th>
                    <th className="px-4 py-3">Registered</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {regsQuery.data.items.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                        {row.registrationCode}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {row.attendeeName || '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{row.attendeeEmail || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{row.attendeePhone || '—'}</td>
                      <td className="px-4 py-3">
                        <Badge tone="indigo">{row.ticketCategoryName}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDateTime(row.registeredAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSelectedRegId(row.id)}
                        >
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {regsQuery.data.totalPages > 1 && (
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>
                  Page {regsQuery.data.page + 1} of {regsQuery.data.totalPages} (
                  {regsQuery.data.totalItems} total)
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page === 0}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={page + 1 >= regsQuery.data.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Participant Full Details Modal */}
      {selectedRegId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-semibold text-slate-900">Participant Details</h3>
              <button
                type="button"
                onClick={() => setSelectedRegId(null)}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
                aria-label="Close participant details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {detailQuery.isLoading || !detailQuery.data ? (
              <div className="py-6 space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-32 w-full" />
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-3 border border-slate-200">
                  <div>
                    <p className="font-mono text-sm font-bold text-slate-900">
                      {detailQuery.data.registrationCode}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDateTime(detailQuery.data.registeredAt)} • Email:{' '}
                      {detailQuery.data.emailStatus}
                    </p>
                  </div>
                  <Badge tone="indigo">{detailQuery.data.ticketCategoryName}</Badge>
                </div>

                <dl className="space-y-2.5">
                  {detailQuery.data.answers.map((ans) => (
                    <div key={ans.fieldKey} className="rounded-lg border border-slate-100 p-3">
                      <dt className="text-xs text-slate-500">{ans.fieldLabelSnapshot}</dt>
                      <dd className="text-sm font-medium text-slate-900 mt-0.5 break-words">
                        {Array.isArray(ans.value) ? ans.value.join(', ') : String(ans.value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={confirmAction === 'cancel'}
        title="Cancel this event?"
        description="Cancelling closes all registrations and marks the event as CANCELLED. Public visitors will no longer be able to view or register."
        confirmLabel="Cancel Event"
        destructive
        loading={actionBusy}
        onConfirm={handleDestructiveConfirm}
        onCancel={() => setConfirmAction(null)}
      />
      <ConfirmDialog
        open={confirmAction === 'delete'}
        title="Delete this event permanently?"
        description="This permanently deletes the event, landing page configuration, ticket tiers, and all participant registration records. This action cannot be undone."
        confirmLabel="Delete Permanently"
        destructive
        loading={actionBusy}
        onConfirm={handleDestructiveConfirm}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  )
}
