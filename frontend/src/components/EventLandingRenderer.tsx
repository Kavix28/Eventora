import type { ReactNode } from 'react'
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  HelpCircle,
  Mail,
  MapPin,
  PlayCircle,
  Sparkles,
  Users,
} from 'lucide-react'
import { resolveMediaUrl } from '@/services/api'
import type {
  EventMode,
  LandingPageConfig,
  LandingSection,
  LandingTemplate,
} from '@/types/api'
import { formatDate, formatTime } from '@/utils/format'

export interface EventLandingMeta {
  name: string
  category: string
  eventDate: string
  startTime: string
  endTime: string
  mode: EventMode
  venue: string
  organizationName: string
  organizationLogoUrl?: string | null
  bannerUrl?: string | null
  logoUrl?: string | null
  promoVideoUrl?: string | null
  galleryUrls?: string[]
}

function getButtonRadius(style?: string): string {
  if (style === 'PILL') return '9999px'
  if (style === 'SHARP') return '2px'
  return '10px'
}

function getEmbedVideoUrl(url?: string | null): string | null {
  if (!url) return null
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{6,})/)
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`
  return null
}

export function EventLandingRenderer({
  meta,
  template,
  config,
  registrationSlot,
  isPreview = false,
  selectedSectionId,
  onSelectSection,
}: {
  meta: EventLandingMeta
  template: LandingTemplate
  config: LandingPageConfig
  registrationSlot?: ReactNode
  isPreview?: boolean
  selectedSectionId?: string | null
  onSelectSection?: (sectionId: string) => void
}) {
  const theme = config.theme || {
    primaryColor: '#4f46e5',
    backgroundColor: '#f8fafc',
    textColor: '#0f172a',
    fontFamily: 'Inter',
    buttonStyle: 'ROUNDED',
  }
  const hero = config.hero || {
    heading: meta.name,
    subheading: '',
    bannerUrl: meta.bannerUrl || null,
    logoUrl: meta.logoUrl || null,
    ctaText: 'Register Now',
    highlights: [],
  }
  const sections = (config.sections || []).filter((s) => s.enabled !== false)

  const bannerSrc = resolveMediaUrl(hero.bannerUrl || meta.bannerUrl)
  const logoSrc = resolveMediaUrl(hero.logoUrl || meta.logoUrl || meta.organizationLogoUrl)
  const btnRadius = getButtonRadius(theme.buttonStyle)
  const embedVideo = getEmbedVideoUrl(meta.promoVideoUrl)
  const isClassic = template === 'CLASSIC'

  const scrollToRegister = () => {
    if (isPreview) return
    document.getElementById('event-register-section')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div
      style={{
        backgroundColor: theme.backgroundColor || '#f8fafc',
        color: theme.textColor || '#0f172a',
        fontFamily: theme.fontFamily || 'Inter, system-ui, sans-serif',
      }}
      className="min-h-full w-full transition-colors"
    >
      {/* Hero Banner */}
      <header className="relative overflow-hidden border-b border-slate-200/70 bg-white/80">
        {bannerSrc ? (
          <div className="relative h-56 sm:h-72 w-full overflow-hidden bg-slate-900">
            <img src={bannerSrc} alt={hero.heading || meta.name} className="h-full w-full object-cover opacity-85" />
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(to top, rgba(15,23,42,0.78), rgba(15,23,42,0.2))`,
              }}
            />
          </div>
        ) : (
          <div
            className="h-32 sm:h-40 w-full"
            style={{
              background: `linear-gradient(135deg, ${theme.primaryColor}22, ${theme.primaryColor}08)`,
            }}
          />
        )}

        <div
          className={`mx-auto max-w-6xl px-4 sm:px-8 pb-8 ${
            bannerSrc ? '-mt-16 relative z-10' : '-mt-12 relative z-10'
          } ${isClassic ? 'text-center' : ''}`}
        >
          <div
            className={`rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-sm ${
              isClassic ? 'mx-auto max-w-4xl' : ''
            }`}
          >
            <div
              className={`flex flex-wrap items-center gap-3 mb-4 ${
                isClassic ? 'justify-center' : 'justify-between'
              }`}
            >
              <div className="flex items-center gap-3">
                {logoSrc ? (
                  <img
                    src={logoSrc}
                    alt={meta.organizationName}
                    className="h-12 w-12 rounded-xl border border-slate-200 object-cover bg-white"
                  />
                ) : (
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-xl text-white font-bold text-sm"
                    style={{ backgroundColor: theme.primaryColor }}
                  >
                    {(meta.organizationName || meta.name).slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="text-left">
                  <span
                    className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide"
                    style={{
                      backgroundColor: `${theme.primaryColor}18`,
                      color: theme.primaryColor,
                    }}
                  >
                    {meta.category}
                  </span>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">
                    Hosted by {meta.organizationName}
                  </p>
                </div>
              </div>

              {!isClassic && (
                <button
                  type="button"
                  onClick={scrollToRegister}
                  style={{ backgroundColor: theme.primaryColor, borderRadius: btnRadius }}
                  className="px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:opacity-95 transition-opacity cursor-pointer"
                >
                  {hero.ctaText || 'Register Now'}
                </button>
              )}
            </div>

            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900">
              {hero.heading || meta.name}
            </h1>
            {hero.subheading && (
              <p
                className={`mt-2 text-base sm:text-lg text-slate-600 max-w-3xl ${
                  isClassic ? 'mx-auto' : ''
                }`}
              >
                {hero.subheading}
              </p>
            )}

            <div
              className={`mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600 ${
                isClassic ? 'justify-center' : ''
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4" style={{ color: theme.primaryColor }} />
                {formatDate(meta.eventDate)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" style={{ color: theme.primaryColor }} />
                {formatTime(meta.startTime)} – {formatTime(meta.endTime)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                {meta.mode === 'ONLINE' ? (
                  <Globe className="h-4 w-4" style={{ color: theme.primaryColor }} />
                ) : (
                  <MapPin className="h-4 w-4" style={{ color: theme.primaryColor }} />
                )}
                {meta.mode === 'ONLINE' ? `Online • ${meta.venue}` : meta.venue}
              </span>
            </div>

            {hero.highlights && hero.highlights.length > 0 && (
              <div
                className={`mt-5 flex flex-wrap gap-2 ${isClassic ? 'justify-center' : ''}`}
              >
                {hero.highlights.map((item, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700"
                  >
                    <Sparkles className="h-3 w-3" style={{ color: theme.primaryColor }} />
                    {item}
                  </span>
                ))}
              </div>
            )}

            {isClassic && (
              <div className="mt-6">
                <button
                  type="button"
                  onClick={scrollToRegister}
                  style={{ backgroundColor: theme.primaryColor, borderRadius: btnRadius }}
                  className="px-6 py-2.5 text-sm font-semibold text-white shadow-xs hover:opacity-95 transition-opacity cursor-pointer"
                >
                  {hero.ctaText || 'Register Now'}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content + Registration Layout */}
      <div className="mx-auto max-w-6xl px-4 sm:px-8 py-8 sm:py-10">
        <div
          className={
            isClassic
              ? 'space-y-8 max-w-4xl mx-auto'
              : registrationSlot
                ? 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-start'
                : 'space-y-6 max-w-4xl mx-auto'
          }
        >
          <div className={isClassic ? 'space-y-6' : registrationSlot ? 'lg:col-span-7 space-y-6' : 'space-y-6'}>
            {sections.map((section) => (
              <SectionCard
                key={section.id}
                section={section}
                primaryColor={theme.primaryColor}
                selected={selectedSectionId === section.id}
                onClick={onSelectSection ? () => onSelectSection(section.id) : undefined}
              />
            ))}

            {embedVideo && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
                <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2 mb-4">
                  <PlayCircle className="h-5 w-5" style={{ color: theme.primaryColor }} />
                  Event Preview Video
                </h2>
                <div className="aspect-video w-full overflow-hidden rounded-xl bg-slate-900">
                  <iframe
                    src={embedVideo}
                    title="Event promotional video"
                    className="h-full w-full"
                    allowFullScreen
                  />
                </div>
              </section>
            )}

            {meta.galleryUrls && meta.galleryUrls.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
                <h2 className="text-lg font-semibold text-slate-900 mb-4">Event Gallery</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {meta.galleryUrls.map((url, i) => {
                    const src = resolveMediaUrl(url)
                    if (!src) return null
                    return (
                      <img
                        key={i}
                        src={src}
                        alt={`Event gallery ${i + 1}`}
                        className="h-32 w-full rounded-xl object-cover border border-slate-200"
                      />
                    )
                  })}
                </div>
              </section>
            )}
          </div>

          {registrationSlot && (
            <div
              id="event-register-section"
              className={isClassic ? 'w-full' : 'lg:col-span-5 lg:sticky lg:top-6'}
            >
              {registrationSlot}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function SectionCard({
  section,
  primaryColor,
  selected,
  onClick,
}: {
  section: LandingSection
  primaryColor: string
  selected?: boolean
  onClick?: () => void
}) {
  const data = section.data || {}
  const sectionImage = resolveMediaUrl(data.imageUrl as string | undefined)

  return (
    <section
      onClick={onClick}
      className={`rounded-2xl border bg-white p-6 shadow-2xs transition-all ${
        onClick ? 'cursor-pointer hover:border-indigo-300' : ''
      } ${selected ? 'border-indigo-500 ring-2 ring-indigo-500/20' : 'border-slate-200/90'}`}
    >
      <div className="flex items-center justify-between gap-2 mb-4">
        <h2 className="text-lg font-semibold text-slate-900">{section.title}</h2>
        <span
          className="h-1.5 w-8 rounded-full"
          style={{ backgroundColor: `${primaryColor}55` }}
        />
      </div>

      {sectionImage && (
        <img
          src={sectionImage}
          alt={section.title}
          className="mb-4 max-h-60 w-full rounded-xl object-cover border border-slate-200"
        />
      )}

      {section.type === 'ABOUT' && (
        <div className="space-y-4">
          {data.summary && (
            <p className="text-sm leading-relaxed text-slate-600 whitespace-pre-line">
              {String(data.summary)}
            </p>
          )}
          {Array.isArray(data.highlights) && data.highlights.length > 0 && (
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {data.highlights.map((h: string, i: number) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                  <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" style={{ color: primaryColor }} />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {section.type === 'SCHEDULE' && (
        <div className="space-y-3">
          {(Array.isArray(data.items) ? data.items : []).length === 0 ? (
            <p className="text-sm text-slate-500">Schedule details coming soon.</p>
          ) : (
            (data.items as Record<string, string>[]).map((item, idx) => (
              <div
                key={idx}
                className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
              >
                <span
                  className="inline-block shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold"
                  style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                >
                  {item.time || 'TBA'}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900">{item.title || 'Session'}</p>
                  {item.speaker && <p className="text-xs font-medium text-slate-500 mt-0.5">{item.speaker}</p>}
                  {item.description && <p className="text-xs text-slate-600 mt-1">{item.description}</p>}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {section.type === 'SPEAKERS' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(Array.isArray(data.speakers) ? data.speakers : []).length === 0 ? (
            <p className="text-sm text-slate-500">Speaker lineup will be announced soon.</p>
          ) : (
            (data.speakers as Record<string, string>[]).map((sp, idx) => {
              const avatar = resolveMediaUrl(sp.imageUrl)
              return (
                <div
                  key={idx}
                  className="flex items-start gap-3 rounded-xl border border-slate-200/80 p-3.5 bg-slate-50/40"
                >
                  {avatar ? (
                    <img
                      src={avatar}
                      alt={sp.name}
                      className="h-12 w-12 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: primaryColor }}
                    >
                      {(sp.name || 'SP').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">{sp.name || 'Guest Speaker'}</p>
                    {sp.role && <p className="text-xs font-medium text-slate-500">{sp.role}</p>}
                    {sp.bio && <p className="text-xs text-slate-600 mt-1 line-clamp-3">{sp.bio}</p>}
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {section.type === 'SPONSORS' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {(Array.isArray(data.sponsors) ? data.sponsors : []).length === 0 ? (
            <p className="text-sm text-slate-500">Sponsorship opportunities open.</p>
          ) : (
            (data.sponsors as Record<string, string>[]).map((sp, idx) => {
              const logo = resolveMediaUrl(sp.logoUrl)
              return (
                <div
                  key={idx}
                  className="flex flex-col items-center text-center rounded-xl border border-slate-200 p-4 bg-slate-50/50"
                >
                  {logo ? (
                    <img src={logo} alt={sp.name} className="h-10 object-contain mb-2" />
                  ) : (
                    <Users className="h-7 w-7 mb-2 text-slate-400" />
                  )}
                  <p className="text-sm font-semibold text-slate-900">{sp.name || 'Sponsor'}</p>
                  {sp.tier && (
                    <span className="mt-1 text-[11px] font-medium uppercase tracking-wide text-slate-500">
                      {sp.tier}
                    </span>
                  )}
                  {sp.website && (
                    <a
                      href={sp.website}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium hover:underline"
                      style={{ color: primaryColor }}
                    >
                      Visit <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )
            })
          )}
        </div>
      )}

      {section.type === 'VENUE' && (
        <div className="space-y-2.5 text-sm text-slate-600">
          <div className="flex items-start gap-2.5">
            <MapPin className="h-4 w-4 mt-0.5 shrink-0" style={{ color: primaryColor }} />
            <div>
              <p className="font-semibold text-slate-900">{data.venueName || 'Venue Details'}</p>
              {data.address && <p className="text-slate-600 mt-0.5">{String(data.address)}</p>}
            </div>
          </div>
          {data.instructions && (
            <p className="rounded-lg bg-slate-50 border border-slate-100 p-3 text-xs text-slate-600">
              {String(data.instructions)}
            </p>
          )}
          {data.mapUrl && (
            <a
              href={String(data.mapUrl)}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
              style={{ color: primaryColor }}
            >
              Open Directions <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}

      {section.type === 'FAQS' && (
        <div className="space-y-3">
          {(Array.isArray(data.items) ? data.items : []).length === 0 ? (
            <p className="text-sm text-slate-500">No FAQs added yet.</p>
          ) : (
            (data.items as Record<string, string>[]).map((faq, idx) => (
              <div key={idx} className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
                <p className="text-sm font-semibold text-slate-900 flex items-start gap-2">
                  <HelpCircle className="h-4 w-4 mt-0.5 shrink-0" style={{ color: primaryColor }} />
                  {faq.question || 'Question'}
                </p>
                <p className="mt-1.5 pl-6 text-xs leading-relaxed text-slate-600">
                  {faq.answer || 'Answer pending.'}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {section.type === 'CONTACT' && (
        <div className="space-y-2 text-sm text-slate-600">
          {data.organizer && (
            <p className="font-semibold text-slate-900">{String(data.organizer)}</p>
          )}
          {data.contact && (
            <p className="inline-flex items-center gap-2 text-slate-700">
              <Mail className="h-4 w-4" style={{ color: primaryColor }} />
              {String(data.contact)}
            </p>
          )}
          {data.note && <p className="text-xs text-slate-500">{String(data.note)}</p>}
        </div>
      )}
    </section>
  )
}
