import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { CalendarDays, Copy, ExternalLink, Plus, Search, Settings2 } from 'lucide-react'
import { toast } from 'sonner'
import { eventsApi, getApiErrorMessage } from '@/services/api'
import type { EventStatus } from '@/types/api'
import { Badge, Button, Card, EmptyState, Input, Select, Skeleton } from '@/components/ui'
import { formatDate, formatTime } from '@/utils/format'

export function EventsListPage() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<EventStatus | ''>('')

  const { data, isLoading, error } = useQuery({
    queryKey: ['events', status, search],
    queryFn: () => eventsApi.list({ status, q: search }),
  })

  function copyPublicUrl(slug: string) {
    const url = `${window.location.origin}/event/${slug}`
    navigator.clipboard.writeText(url)
    toast.success('Public link copied')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Events</h1>
          <p className="text-sm text-slate-600">
            Create, customize, publish, and manage all your organization events.
          </p>
        </div>
        <Link to="/dashboard/events/new">
          <Button>
            <Plus className="h-4 w-4" />
            Create Event
          </Button>
        </Link>
      </div>

      <Card className="p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <Input
            className="pl-9"
            placeholder="Search events by name, category, or venue..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          className="sm:w-44"
          value={status}
          onChange={(e) => setStatus(e.target.value as EventStatus | '')}
        >
          <option value="">All Statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
          <option value="CANCELLED">Cancelled</option>
        </Select>
      </Card>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
      ) : error ? (
        <Card className="p-6 text-sm text-rose-700">
          {getApiErrorMessage(error, 'Failed to load events')}
        </Card>
      ) : !data || data.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="h-6 w-6" />}
          title="No events match your criteria"
          description="Start building an event with the 5-step creation wizard."
          action={
            <Link to="/dashboard/events/new">
              <Button size="sm">Create Event</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.map((ev) => (
            <Card key={ev.id} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/dashboard/events/${ev.id}`}
                      className="text-base font-semibold text-slate-900 hover:text-indigo-600"
                    >
                      {ev.name}
                    </Link>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {ev.category} • {ev.mode}
                    </p>
                  </div>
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

                <p className="text-xs text-slate-600">
                  {formatDate(ev.eventDate)} • {formatTime(ev.startTime)} – {formatTime(ev.endTime)}
                </p>
                <p className="text-xs text-slate-500 truncate">{ev.venue}</p>
              </div>

              <div className="border-t border-slate-100 pt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">
                  {ev.registeredCount} / {ev.totalCapacity} registered
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {ev.status === 'PUBLISHED' && (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => copyPublicUrl(ev.slug)}
                        title="Copy public link"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      <a
                        href={`/event/${ev.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
                      >
                        Public <ExternalLink className="h-3 w-3" />
                      </a>
                    </>
                  )}
                  <Link to={`/dashboard/events/${ev.id}/edit`}>
                    <Button size="sm" variant="outline">
                      <Settings2 className="h-3.5 w-3.5" />
                      Builder
                    </Button>
                  </Link>
                  <Link to={`/dashboard/events/${ev.id}`}>
                    <Button size="sm">Manage</Button>
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
