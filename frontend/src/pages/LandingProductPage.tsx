import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  FormInput,
  LayoutTemplate,
  ShieldCheck,
  Sparkles,
  Ticket,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui'

const FEATURES = [
  {
    icon: LayoutTemplate,
    title: 'No-Code Landing Page Builder',
    desc: 'Compose sections, customize colors & fonts, switch templates, and preview live before publishing.',
  },
  {
    icon: FormInput,
    title: 'Dynamic Registration Forms',
    desc: 'Build custom participant forms with 9 field types, one-click presets, and strict server validation.',
  },
  {
    icon: Ticket,
    title: 'Atomic Ticket Capacity',
    desc: 'Manage free ticket categories with opening/closing windows and concurrency-safe seat locks.',
  },
  {
    icon: BarChart3,
    title: 'Real-Time Event Dashboard',
    desc: 'Track category fill rates, search participants, inspect submitted answers, and export safe CSVs.',
  },
  {
    icon: ShieldCheck,
    title: 'Multi-Tenant Isolation',
    desc: 'Every organization workspace is strictly isolated on the server with BCrypt + JWT security.',
  },
  {
    icon: CheckCircle2,
    title: 'Instant Confirmation & QR Pass',
    desc: 'Attendees get a unique registration code, downloadable QR ticket, and SMTP confirmation email.',
  },
]

export function LandingProductPage() {
  const { token } = useAuth()

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight">Eventora</span>
          </Link>

          <div className="flex items-center gap-3">
            {token ? (
              <Link to="/dashboard">
                <Button size="sm">
                  Go to Dashboard
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-16 pb-14 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            Create. Publish. Connect.
          </span>
          <h1 className="mt-5 text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 max-w-3xl mx-auto">
            Launch branded event pages and manage registrations in minutes.
          </h1>
          <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
            Eventora gives organizations a unified no-code landing page builder, dynamic registration
            forms, free ticket capacity controls, and a real-time attendee dashboard.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to={token ? '/dashboard/events/new' : '/register'}>
              <Button size="lg">
                {token ? 'Create an Event' : 'Create Organization Account'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            {!token && (
              <Link to="/login">
                <Button size="lg" variant="outline">
                  Sign in to Workspace
                </Button>
              </Link>
            )}
          </div>
        </section>

        <section className="border-t border-slate-200/80 bg-slate-50/70 py-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-center text-2xl font-bold text-slate-900">
              Built for modern event teams
            </h2>
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {FEATURES.map((f) => (
                <div
                  key={f.title}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <f.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">{f.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
