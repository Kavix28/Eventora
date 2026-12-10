import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Activity,
  ArrowRight,
  CalendarDays,
  Plus,
  Users,
} from 'lucide-react'
import { dashboardApi, getApiErrorMessage } from '@/services/api'
import { Badge, Button, Card, EmptyState, Skeleton } from '@/components/ui'
import { formatDate, formatDateTime, formatTime } from '@/utils/format'

export function DashboardOverviewPage() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboard-overview'],
    queryFn: dashboardApi.overview,
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <Skeleton className="h-72" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <Card className="p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-rose-700">
          {getApiErrorMessage(error, 'Failed to load dashboard overview')}
        </p>
        <Button size="sm" variant="outline" onClick={() => refetch()}>
          Retry
        </Button>
      </Card>
    )
  }

  const stats = [
    {
      label: 'Total Events Created',
      value: data.totalEvents,
      icon: CalendarDays,
      tone: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Active Published Events',
      value: data.activeEvents,
      icon: Activity,
      tone: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Total Registrations',
      value: data.totalRegistrations,
      icon: Users,
      tone: 'bg-violet-50 text-violet-600',
    },
  ]

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Organization Dashboard
          </h1>
          <p className="text-sm text-slate-600">
            Track events, registrations, and recent attendee activity.
          </p>
        </div>
        <Link to="/dashboard/events/new">
          <Button>
            <Plus className="h-4 w-4" />
            Create Event
          </Button>
        </Link>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map((st) => (
          <Card key={st.label} className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">{st.label}</p>
              <p className="mt-1 text-3xl font-bold text-slate-900">{st.value}</p>
            </div>
            <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${st.tone}`}>
              <st.icon className="h-5 w-5" />
            </div>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upcoming & Past Events */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Upcoming Events</h2>
              <Link
                to="/dashboard/events"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {data.upcomingEvents.length === 0 ? (
              <EmptyState
                icon={<CalendarDays className="h-5 w-5" />}
                title="No upcoming events"
                description="Create your first event to design a custom landing page and start accepting registrations."
                action={
                  <Link to="/dashboard/events/new">
                    <Button size="sm">Create Event</Button>
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {data.upcomingEvents.map((ev) => (
                  <Link
                    key={ev.id}
                    to={`/dashboard/events/${ev.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3.5 hover:border-indigo-300 hover:bg-indigo-50/20 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900 truncate">{ev.name}</p>
                        <Badge
                          tone={
                            ev.status === 'PUBLISHED'
                              ? 'emerald'
                              : ev.status === 'CANCELLED'
                                ? 'rose'
                                : 'amber'
                          }
                        >
                          {ev.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {formatDate(ev.eventDate)} • {formatTime(ev.startTime)} • {ev.venue}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-slate-900">
                        {ev.registeredCount} / {ev.totalCapacity}
                      </p>
                      <p className="text-[11px] text-slate-500">registered</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Past Events</h2>
            {data.pastEvents.length === 0 ? (
              <p className="text-sm text-slate-500">No past events recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {data.pastEvents.map((ev) => (
                  <Link
                    key={ev.id}
                    to={`/dashboard/events/${ev.id}`}
                    className="flex items-center justify-between rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900">{ev.name}</p>
                      <p className="text-xs text-slate-500">{formatDate(ev.eventDate)}</p>
                    </div>
                    <span className="text-xs font-semibold text-slate-700">
                      {ev.registeredCount} attendees
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Recent Registrations */}
        <Card className="lg:col-span-5 p-5 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Recent Registrations</h2>
          {data.recentRegistrations.length === 0 ? (
            <EmptyState
              icon={<Users className="h-5 w-5" />}
              title="No registrations yet"
              description="Once you publish an event and share its public link, participant registrations will appear here."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentRegistrations.map((reg) => (
                <Link
                  key={reg.id}
                  to={`/dashboard/events/${reg.eventId}`}
                  className="block py-3 first:pt-0 last:pb-0 hover:bg-slate-50/70 rounded-md px-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {reg.attendeeName || reg.attendeeEmail || reg.registrationCode}
                    </p>
                    <Badge tone="indigo">{reg.ticketCategoryName}</Badge>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    {reg.eventName} • {reg.registrationCode}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {formatDateTime(reg.registeredAt)}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
