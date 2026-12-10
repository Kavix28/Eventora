import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { DynamicRegistrationForm } from '@/components/DynamicRegistrationForm'
import type { FormFieldDto, TicketCategoryDto } from '@/types/api'

const sampleCategories: TicketCategoryDto[] = [
  {
    id: 'cat-1',
    name: 'General',
    description: 'Standard free admission',
    quantity: 50,
    registeredCount: 10,
    remainingSeats: 40,
    sortOrder: 0,
  },
]

const sampleFields: FormFieldDto[] = [
  {
    fieldKey: 'full_name',
    label: 'Full Name',
    fieldType: 'SHORT_TEXT',
    required: true,
    placeholder: 'Your name',
    options: [],
    validationRules: { minLength: 2 },
    sortOrder: 0,
  },
  {
    fieldKey: 'email',
    label: 'Email Address',
    fieldType: 'EMAIL',
    required: true,
    placeholder: 'you@example.com',
    options: [],
    validationRules: {},
    sortOrder: 1,
  },
  {
    fieldKey: 'track',
    label: 'Track',
    fieldType: 'DROPDOWN',
    required: true,
    placeholder: null,
    options: ['Frontend', 'Backend'],
    validationRules: {},
    sortOrder: 2,
  },
]

describe('DynamicRegistrationForm', () => {
  it('shows inline validation errors for missing required and malformed email fields', async () => {
    const onSubmit = vi.fn()
    render(
      <DynamicRegistrationForm
        fields={sampleFields}
        ticketCategories={sampleCategories}
        remainingSeats={40}
        onSubmit={onSubmit}
      />,
    )

    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'invalid-email' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Complete Free Registration/i }))

    expect(await screen.findByText('Full Name is required')).toBeInTheDocument()
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument()
    expect(screen.getByText('Track is required')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits selected ticket category and validated answers', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    render(
      <DynamicRegistrationForm
        fields={sampleFields}
        ticketCategories={sampleCategories}
        remainingSeats={40}
        onSubmit={onSubmit}
      />,
    )

    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Priya Sharma' } })
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: 'priya@example.com' },
    })
    fireEvent.change(screen.getByLabelText(/Track/i), { target: { value: 'Backend' } })
    fireEvent.click(screen.getByRole('button', { name: /Complete Free Registration/i }))

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith('cat-1', {
        full_name: 'Priya Sharma',
        email: 'priya@example.com',
        track: 'Backend',
      }),
    )
  })
})
