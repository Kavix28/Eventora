import { useRef } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { QRCodeCanvas } from 'qrcode.react'
import { Calendar, CheckCircle2, Clock, Download, Mail, MapPin, Ticket } from 'lucide-react'
import { publicApi } from '@/services/api'
import type { RegistrationConfirmation } from '@/types/api'
import { Button, Card, Skeleton } from '@/components/ui'
import { formatDate, formatTime } from '@/utils/format'

export function RegistrationConfirmationPage() {
  const { slug, token } = useParams<{ slug: string; token: string }>()
  const location = useLocation()
  const stateConfirmation = (location.state as { confirmation?: RegistrationConfirmation } | null)?.confirmation
  const qrWrapperRef = useRef<HTMLDivElement>(null)

  const { data, isLoading, error } = useQuery({
    queryKey: ['confirmation', token],
    queryFn: () => publicApi.getConfirmation(token!),
    initialData: stateConfirmation,
    enabled: Boolean(token),
  })

  function downloadQrTicket() {
    const canvas = qrWrapperRef.current?.querySelector('canvas')
    if (!canvas || !data) return
    const url = canvas.toDataURL('image/png')
    const link = document.createElement('a')
    link.href = url
    link.download = `${data.registrationCode}-ticket.png`
    link.click()
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 p-8 max-w-2xl mx-auto">
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <Card className="p-8 max-w-md text-center space-y-3">
          <h1 className="text-lg font-bold text-slate-900">Confirmation not found</h1>
          <p className="text-sm text-slate-600">We could not verify this registration pass.</p>
          <Link to={slug ? `/event/${slug}` : '/'}>
            <Button variant="outline">Return to Event</Button>
          </Link>
        </Card>
      </div>
    )
  }

  const qrValue = JSON.stringify({
    code: data.registrationCode,
    event: data.eventSlug,
    ticket: data.ticketCategoryName,
  })

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-2xl space-y-6">
        <Card className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Registration Confirmed!</h1>
                <p className="text-sm text-slate-600 mt-0.5">
                  You are registered for <span className="font-semibold">{data.eventName}</span>
                </p>
              </div>
            </div>
            <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-center">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-indigo-600">
                Registration ID
              </span>
              <span className="font-mono text-base font-bold text-indigo-900">
                {data.registrationCode}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-8 space-y-2.5 text-sm text-slate-700">
              <p className="flex items-center gap-2">
                <Ticket className="h-4 w-4 text-indigo-600" />
                <span>
                  Pass: <strong>{data.ticketCategoryName}</strong> (Free Admission)
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-indigo-600" />
                <span>{formatDate(data.eventDate)}</span>
              </p>
              <p className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-indigo-600" />
                <span>
                  {formatTime(data.startTime)} – {formatTime(data.endTime)}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-indigo-600" />
                <span>
                  {data.mode === 'ONLINE' ? `Online • ${data.venue}` : data.venue}
                </span>
              </p>
              {data.attendeeEmail && (
                <p className="flex items-center gap-2 text-xs text-slate-500 pt-1">
                  <Mail className="h-4 w-4 text-slate-400" />
                  Confirmation email queued for <strong>{data.attendeeEmail}</strong>
                </p>
              )}
            </div>

            <div
              ref={qrWrapperRef}
              className="md:col-span-4 flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <QRCodeCanvas value={qrValue} size={132} />
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-3 w-full"
                onClick={downloadQrTicket}
              >
                <Download className="h-3.5 w-3.5" />
                Download QR Pass
              </Button>
            </div>
          </div>

          {data.answers.length > 0 && (
            <div className="border-t border-slate-200 pt-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">Submitted Details</h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                {data.answers.map((ans) => (
                  <div key={ans.fieldKey} className="rounded-lg bg-slate-50 p-3 border border-slate-100">
                    <dt className="text-xs text-slate-500">{ans.fieldLabelSnapshot}</dt>
                    <dd className="font-medium text-slate-900 mt-0.5 break-words">
                      {Array.isArray(ans.value) ? ans.value.join(', ') : String(ans.value)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <Link to={`/event/${data.eventSlug}`}>
              <Button variant="outline" size="sm">
                Back to Event Page
              </Button>
            </Link>
            <Button type="button" variant="ghost" size="sm" onClick={() => window.print()}>
              Print Confirmation
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}
