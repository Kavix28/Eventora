export type EventMode = 'ONLINE' | 'OFFLINE'
export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'CANCELLED'
export type EmailStatus = 'PENDING' | 'SENT' | 'FAILED' | 'SKIPPED'
export type LandingTemplate = 'MODERN' | 'CLASSIC'

export type SectionType =
  | 'ABOUT'
  | 'SCHEDULE'
  | 'SPEAKERS'
  | 'SPONSORS'
  | 'VENUE'
  | 'FAQS'
  | 'CONTACT'

export type FieldType =
  | 'SHORT_TEXT'
  | 'LONG_TEXT'
  | 'EMAIL'
  | 'PHONE'
  | 'NUMBER'
  | 'DROPDOWN'
  | 'RADIO'
  | 'CHECKBOX'
  | 'DATE'

export interface OrganizationSummary {
  id: string
  name: string
  slug: string
  email: string
  phone: string
  logoUrl: string | null
  description: string | null
  createdAt: string
}

export interface AuthResponse {
  token: string
  organization: OrganizationSummary
}

export interface ThemeConfig {
  primaryColor: string
  backgroundColor: string
  textColor: string
  fontFamily: string
  buttonStyle: 'ROUNDED' | 'PILL' | 'SHARP'
}

export interface HeroConfig {
  heading: string
  subheading: string
  bannerUrl: string | null
  logoUrl: string | null
  ctaText: string
  highlights: string[]
}

export interface LandingSection {
  id: string
  type: SectionType
  title: string
  enabled: boolean
  data: Record<string, any>
}

export interface LandingPageConfig {
  theme: ThemeConfig
  hero: HeroConfig
  sections: LandingSection[]
}

export interface LandingPageDto {
  template: LandingTemplate
  config: LandingPageConfig
  updatedAt: string
}

export interface ValidationRules {
  minLength?: number | null
  maxLength?: number | null
  minValue?: number | null
  maxValue?: number | null
}

export interface FormFieldDto {
  id?: string
  fieldKey: string
  label: string
  fieldType: FieldType
  required: boolean
  placeholder: string | null
  options: string[]
  validationRules: ValidationRules
  sortOrder: number
}

export interface TicketCategoryDto {
  id: string
  name: string
  description: string | null
  quantity: number
  registeredCount: number
  remainingSeats: number
  sortOrder: number
}

export interface EventSummary {
  id: string
  name: string
  slug: string
  category: string
  eventDate: string
  startTime: string
  endTime: string
  mode: EventMode
  venue: string
  status: EventStatus
  registrationClosed: boolean
  maxRegistrations: number | null
  registeredCount: number
  totalCapacity: number
  remainingSeats: number
  bannerUrl: string | null
  logoUrl: string | null
  createdAt: string
  publishedAt: string | null
}

export interface EventDetail extends EventSummary {
  description: string
  organizerDetails: string
  contactInfo: string
  promoVideoUrl: string | null
  galleryUrls: string[]
  registrationStartAt: string | null
  registrationEndAt: string | null
  updatedAt: string
  organizationName: string
  organizationLogoUrl: string | null
  landingPage: LandingPageDto
  formFields: FormFieldDto[]
  ticketCategories: TicketCategoryDto[]
}

export interface RecentRegistration {
  id: string
  registrationCode: string
  eventId: string
  eventName: string
  ticketCategoryName: string
  attendeeName: string
  attendeeEmail: string
  registeredAt: string
}

export interface DashboardOverview {
  totalEvents: number
  activeEvents: number
  totalRegistrations: number
  upcomingEvents: EventSummary[]
  pastEvents: EventSummary[]
  recentRegistrations: RecentRegistration[]
}

export interface PublicEvent {
  id: string
  name: string
  slug: string
  description: string
  category: string
  eventDate: string
  startTime: string
  endTime: string
  mode: EventMode
  venue: string
  organizerDetails: string
  contactInfo: string
  bannerUrl: string | null
  logoUrl: string | null
  promoVideoUrl: string | null
  galleryUrls: string[]
  organizationName: string
  organizationLogoUrl: string | null
  registrationOpen: boolean
  registrationClosedReason: string | null
  registrationStartAt: string | null
  registrationEndAt: string | null
  totalCapacity: number
  registeredCount: number
  remainingSeats: number
  landingPage: LandingPageDto
  formFields: FormFieldDto[]
  ticketCategories: TicketCategoryDto[]
}

export interface AnswerDto {
  fieldKey: string
  fieldLabelSnapshot: string
  fieldType: string
  value: unknown
}

export interface RegistrationConfirmation {
  id: string
  registrationCode: string
  confirmationToken: string
  eventName: string
  eventSlug: string
  eventDate: string
  startTime: string
  endTime: string
  mode: EventMode
  venue: string
  organizationName: string
  ticketCategoryName: string
  attendeeName: string
  attendeeEmail: string
  emailStatus: EmailStatus
  registeredAt: string
  answers: AnswerDto[]
}

export interface RegistrationSummary {
  id: string
  registrationCode: string
  ticketCategoryId: string
  ticketCategoryName: string
  attendeeName: string
  attendeeEmail: string
  attendeePhone: string
  emailStatus: EmailStatus
  registeredAt: string
}

export interface RegistrationDetail extends RegistrationSummary {
  answers: AnswerDto[]
}

export interface PagedRegistrations {
  items: RegistrationSummary[]
  page: number
  size: number
  totalItems: number
  totalPages: number
}

export interface EventAnalytics {
  totalRegistrations: number
  totalCapacity: number
  remainingSeats: number
  categories: TicketCategoryDto[]
  registrationsOverTime: { date: string; count: number }[]
}
