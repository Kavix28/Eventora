import { useState, type FormEvent } from 'react'
import { AlertCircle, CheckCircle2, Ticket } from 'lucide-react'
import type { FormFieldDto, TicketCategoryDto } from '@/types/api'
import { Button, Input, Label, Select, Textarea } from '@/components/ui'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_REGEX = /^[+0-9\s()-]{7,25}$/

export function validateDynamicAnswers(
  fields: FormFieldDto[],
  values: Record<string, unknown>,
): Record<string, string> {
  const errors: Record<string, string> = {}

  for (const field of fields) {
    const raw = values[field.fieldKey]
    const rules = field.validationRules || {}

    if (field.fieldType === 'CHECKBOX') {
      const arr = Array.isArray(raw) ? (raw as string[]) : []
      if (field.required && arr.length === 0) {
        errors[field.fieldKey] = `${field.label} is required`
      }
      continue
    }

    const str = raw == null ? '' : String(raw).trim()
    if (!str) {
      if (field.required) {
        errors[field.fieldKey] = `${field.label} is required`
      }
      continue
    }

    if (field.fieldType === 'EMAIL' && !EMAIL_REGEX.test(str)) {
      errors[field.fieldKey] = 'Enter a valid email address'
    } else if (field.fieldType === 'PHONE' && !PHONE_REGEX.test(str)) {
      errors[field.fieldKey] = 'Enter a valid phone number'
    } else if (field.fieldType === 'NUMBER') {
      const num = Number(str)
      if (Number.isNaN(num)) {
        errors[field.fieldKey] = 'Enter a valid number'
      } else {
        if (rules.minValue != null && num < rules.minValue) {
          errors[field.fieldKey] = `Must be at least ${rules.minValue}`
        } else if (rules.maxValue != null && num > rules.maxValue) {
          errors[field.fieldKey] = `Must be at most ${rules.maxValue}`
        }
      }
    } else if (field.fieldType === 'SHORT_TEXT' || field.fieldType === 'LONG_TEXT') {
      if (rules.minLength != null && str.length < rules.minLength) {
        errors[field.fieldKey] = `Must be at least ${rules.minLength} characters`
      } else if (rules.maxLength != null && str.length > rules.maxLength) {
        errors[field.fieldKey] = `Must be at most ${rules.maxLength} characters`
      }
    } else if (
      (field.fieldType === 'DROPDOWN' || field.fieldType === 'RADIO') &&
      field.options.length > 0 &&
      !field.options.includes(str)
    ) {
      errors[field.fieldKey] = 'Select a valid option'
    }
  }

  return errors
}

export function DynamicRegistrationForm({
  fields,
  ticketCategories,
  remainingSeats,
  registrationOpen = true,
  closedReason,
  primaryColor = '#4f46e5',
  submitting = false,
  previewMode = false,
  onSubmit,
}: {
  fields: FormFieldDto[]
  ticketCategories: TicketCategoryDto[]
  remainingSeats: number
  registrationOpen?: boolean
  closedReason?: string | null
  primaryColor?: string
  submitting?: boolean
  previewMode?: boolean
  onSubmit: (ticketCategoryId: string, answers: Record<string, unknown>) => Promise<void> | void
}) {
  const firstAvailable = ticketCategories.find((c) => c.remainingSeats > 0)?.id ?? ticketCategories[0]?.id ?? ''
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(firstAvailable)
  const [values, setValues] = useState<Record<string, unknown>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [previewSuccess, setPreviewSuccess] = useState(false)

  const activeCategoryId =
    ticketCategories.some((c) => c.id === selectedCategoryId) ? selectedCategoryId : firstAvailable

  function setValue(key: string, val: unknown) {
    setValues((prev) => ({ ...prev, [key]: val }))
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
  }

  function toggleCheckbox(key: string, option: string) {
    const current = Array.isArray(values[key]) ? ([...(values[key] as string[])]) : []
    const idx = current.indexOf(option)
    if (idx >= 0) current.splice(idx, 1)
    else current.push(option)
    setValue(key, current)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setPreviewSuccess(false)
    const nextErrors = validateDynamicAnswers(fields, values)
    if (!previewMode && !activeCategoryId) {
      nextErrors._ticket = 'Select a ticket category'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    if (previewMode) {
      setPreviewSuccess(true)
      return
    }
    await onSubmit(activeCategoryId, values)
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Event Registration</h2>
          <p className="text-xs text-slate-500 mt-0.5">Free admission • Instant confirmation</p>
        </div>
        {!previewMode && (
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            {remainingSeats} {remainingSeats === 1 ? 'seat' : 'seats'} left
          </span>
        )}
      </div>

      {!previewMode && !registrationOpen && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-900">Registrations Unavailable</p>
            <p className="text-xs text-amber-800 mt-0.5">
              {closedReason || 'Registrations are currently closed for this event.'}
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        {ticketCategories.length > 0 && (
          <div className="space-y-2">
            <Label required>Select Ticket Category</Label>
            <div className="space-y-2">
              {ticketCategories.map((cat) => {
                const soldOut = !previewMode && cat.remainingSeats <= 0
                const isSelected = activeCategoryId === cat.id
                return (
                  <label
                    key={cat.id}
                    className={`flex items-start justify-between gap-3 rounded-xl border p-3 transition-colors ${
                      soldOut
                        ? 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
                        : isSelected
                          ? 'border-indigo-500 bg-indigo-50/40 cursor-pointer'
                          : 'border-slate-200 hover:border-slate-300 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <input
                        type="radio"
                        name="ticketCategory"
                        value={cat.id}
                        disabled={soldOut || (!previewMode && !registrationOpen)}
                        checked={isSelected}
                        onChange={() => setSelectedCategoryId(cat.id)}
                        className="mt-1 accent-indigo-600"
                      />
                      <div>
                        <p className="text-sm font-medium text-slate-900 flex items-center gap-1.5">
                          <Ticket className="h-3.5 w-3.5 text-indigo-600" />
                          {cat.name}
                        </p>
                        {cat.description && (
                          <p className="text-xs text-slate-500 mt-0.5">{cat.description}</p>
                        )}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        soldOut
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {soldOut ? 'Sold Out' : `${cat.remainingSeats} left`}
                    </span>
                  </label>
                )
              })}
            </div>
            {errors._ticket && <p className="text-xs text-rose-600">{errors._ticket}</p>}
          </div>
        )}

        {fields.map((field) => {
          const val = values[field.fieldKey]
          const err = errors[field.fieldKey]
          const disabled = !previewMode && !registrationOpen

          return (
            <div key={field.fieldKey}>
              <Label required={field.required} htmlFor={`reg-${field.fieldKey}`}>
                {field.label}
              </Label>

              {field.fieldType === 'LONG_TEXT' ? (
                <Textarea
                  id={`reg-${field.fieldKey}`}
                  rows={3}
                  disabled={disabled}
                  placeholder={field.placeholder || ''}
                  value={typeof val === 'string' ? val : ''}
                  onChange={(e) => setValue(field.fieldKey, e.target.value)}
                />
              ) : field.fieldType === 'DROPDOWN' ? (
                <Select
                  id={`reg-${field.fieldKey}`}
                  disabled={disabled}
                  value={typeof val === 'string' ? val : ''}
                  onChange={(e) => setValue(field.fieldKey, e.target.value)}
                >
                  <option value="">Select an option...</option>
                  {field.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </Select>
              ) : field.fieldType === 'RADIO' ? (
                <div className="space-y-1.5 pt-0.5">
                  {field.options.map((opt) => (
                    <label key={opt} className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="radio"
                        name={`field-${field.fieldKey}`}
                        disabled={disabled}
                        checked={val === opt}
                        onChange={() => setValue(field.fieldKey, opt)}
                        className="accent-indigo-600"
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              ) : field.fieldType === 'CHECKBOX' ? (
                <div className="space-y-1.5 pt-0.5">
                  {field.options.map((opt) => {
                    const checked = Array.isArray(val) && (val as string[]).includes(opt)
                    return (
                      <label key={opt} className="flex items-center gap-2 text-sm text-slate-700">
                        <input
                          type="checkbox"
                          disabled={disabled}
                          checked={checked}
                          onChange={() => toggleCheckbox(field.fieldKey, opt)}
                          className="rounded accent-indigo-600"
                        />
                        <span>{opt}</span>
                      </label>
                    )
                  })}
                </div>
              ) : (
                <Input
                  id={`reg-${field.fieldKey}`}
                  disabled={disabled}
                  type={
                    field.fieldType === 'EMAIL'
                      ? 'email'
                      : field.fieldType === 'PHONE'
                        ? 'tel'
                        : field.fieldType === 'NUMBER'
                          ? 'number'
                          : field.fieldType === 'DATE'
                            ? 'date'
                            : 'text'
                  }
                  placeholder={field.placeholder || ''}
                  value={typeof val === 'string' ? val : ''}
                  onChange={(e) => setValue(field.fieldKey, e.target.value)}
                />
              )}

              {err && <p className="mt-1 text-xs text-rose-600">{err}</p>}
            </div>
          )
        })}

        {previewSuccess && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            Form validation passed in preview mode!
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          loading={submitting}
          disabled={!previewMode && (!registrationOpen || remainingSeats <= 0)}
          style={!previewMode ? { backgroundColor: primaryColor } : undefined}
          className="w-full"
        >
          {previewMode
            ? 'Test Form Validation'
            : registrationOpen
              ? 'Complete Free Registration'
              : 'Registration Closed'}
        </Button>
      </form>
    </div>
  )
}
