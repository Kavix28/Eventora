import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { LandingPageBuilder } from '@/features/builder/LandingPageBuilder'
import type { EventDetail } from '@/types/api'

const mockEvent: EventDetail = {
  id: 'ev-1',
  name: 'DevSummit 2026',
  slug: 'devsummit-2026',
  description: 'Annual developer gathering',
  category: 'Conference',
  eventDate: '2026-12-20',
  startTime: '09:00',
  endTime: '17:00',
  mode: 'OFFLINE',
  venue: 'Bengaluru Hall',
  organizerDetails: 'Eventora Org',
  contactInfo: 'hi@eventora.local',
  bannerUrl: null,
  logoUrl: null,
  promoVideoUrl: null,
  galleryUrls: [],
  status: 'DRAFT',
  registrationClosed: false,
  registrationStartAt: null,
  registrationEndAt: null,
  maxRegistrations: 100,
  registeredCount: 0,
  totalCapacity: 100,
  remainingSeats: 100,
  publishedAt: null,
  createdAt: '2026-12-10T00:00:00Z',
  updatedAt: '2026-12-10T00:00:00Z',
  organizationName: 'Acme Tech',
  organizationLogoUrl: null,
  landingPage: {
    template: 'MODERN',
    updatedAt: '2026-12-10T00:00:00Z',
    config: {
      theme: {
        primaryColor: '#4f46e5',
        backgroundColor: '#f8fafc',
        textColor: '#0f172a',
        fontFamily: 'Inter',
        buttonStyle: 'ROUNDED',
      },
      hero: {
        heading: 'DevSummit 2026',
        subheading: 'Learn and build',
        bannerUrl: null,
        logoUrl: null,
        ctaText: 'Register Now',
        highlights: ['Hands-on talks'],
      },
      sections: [
        {
          id: 'sec-about',
          type: 'ABOUT',
          title: 'About the Event',
          enabled: true,
          data: { summary: 'Deep dive engineering day', highlights: [] },
        },
        {
          id: 'sec-venue',
          type: 'VENUE',
          title: 'Venue & Access',
          enabled: true,
          data: { venueName: 'Bengaluru Hall', address: 'MG Road' },
        },
      ],
    },
  },
  formFields: [],
  ticketCategories: [],
}

describe('LandingPageBuilder', () => {
  it('adds, reorders, and removes sections in live preview', () => {
    render(<LandingPageBuilder event={mockEvent} onSaved={vi.fn()} />)

    // Add FAQs section
    fireEvent.click(screen.getByRole('button', { name: /FAQs/i }))
    expect(screen.getAllByText('Frequently Asked Questions').length).toBeGreaterThan(0)

    // Move Venue up before About
    fireEvent.click(screen.getByRole('button', { name: /Move Venue & Access up/i }))
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument()

    // Remove FAQs section
    fireEvent.click(screen.getByRole('button', { name: /Remove Frequently Asked Questions/i }))
    expect(screen.queryByText('Frequently Asked Questions')).not.toBeInTheDocument()
  })
})
