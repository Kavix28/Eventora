import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Save, ShieldCheck, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { DynamicRegistrationForm } from '@/components/DynamicRegistrationForm'
import { Button, Input, Label, Select } from '@/components/ui'
import { eventsApi, getApiErrorMessage } from '@/services/api'
import type { EventDetail, FieldType, FormFieldDto } from '@/types/api'

const FIELD_TYPES: { value: FieldType; label: string }[] = [
  { value: 'SHORT_TEXT', label: 'Short Text' },
  { value: 'LONG_TEXT', label: 'Long Text' },
  { value: 'EMAIL', label: 'Email' },
  { value: 'PHONE', label: 'Phone' },
  { value: 'NUMBER', label: 'Number' },
  { value: 'DROPDOWN', label: 'Dropdown' },
  { value: 'RADIO', label: 'Radio Choice' },
  { value: 'CHECKBOX', label: 'Checkbox Multi-Select' },
  { value: 'DATE', label: 'Date' },
]

const PRESETS: {
  label: string
  fieldKeyHint: string
  fieldType: FieldType
  required: boolean
  placeholder?: string
  options?: string[]
}[] = [
  { label: 'Full Name', fieldKeyHint: 'full_name', fieldType: 'SHORT_TEXT', required: true, placeholder: 'Jane Doe' },
  { label: 'Email Address', fieldKeyHint: 'email', fieldType: 'EMAIL', required: true, placeholder: 'you@example.com' },
  { label: 'Phone Number', fieldKeyHint: 'phone', fieldType: 'PHONE', required: true, placeholder: '+91 98765 43210' },
  { label: 'College / University', fieldKeyHint: 'college_university', fieldType: 'SHORT_TEXT', required: false },
  { label: 'Course / Branch', fieldKeyHint: 'course_branch', fieldType: 'SHORT_TEXT', required: false },
  {
    label: 'Year of Study',
    fieldKeyHint: 'year_of_study',
    fieldType: 'DROPDOWN',
    required: false,
    options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate'],
  },
  { label: 'Company', fieldKeyHint: 'company', fieldType: 'SHORT_TEXT', required: false },
  { label: 'Designation', fieldKeyHint: 'designation', fieldType: 'SHORT_TEXT', required: false },
  { label: 'Age', fieldKeyHint: 'age', fieldType: 'NUMBER', required: false },
  {
    label: 'Gender',
    fieldKeyHint: 'gender',
    fieldType: 'RADIO',
    required: false,
    options: ['Female', 'Male', 'Non-binary', 'Prefer not to say'],
  },
  { label: 'Address', fieldKeyHint: 'address', fieldType: 'LONG_TEXT', required: false },
]

function requiresOptions(type: FieldType): boolean {
  return type === 'DROPDOWN' || type === 'RADIO' || type === 'CHECKBOX'
}

export function FormBuilder({
  event,
  onSaved,
  onNextStep,
}: {
  event: EventDetail
  onSaved: () => Promise<void> | void
  onNextStep?: () => void
}) {
  const [fields, setFields] = useState<FormFieldDto[]>(() => structuredClone(event.formFields))
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    setFields(structuredClone(event.formFields))
    setDirty(false)
  }, [event.id, event.updatedAt])

  function updateFields(next: FormFieldDto[]) {
    setFields(next.map((f, idx) => ({ ...f, sortOrder: idx })))
    setDirty(true)
  }

  function addPreset(preset: (typeof PRESETS)[number]) {
    const uniqueKey = fields.some((f) => f.fieldKey === preset.fieldKeyHint)
      ? `${preset.fieldKeyHint}_${Date.now().toString(36)}`
      : preset.fieldKeyHint
    updateFields([
      ...fields,
      {
        fieldKey: uniqueKey,
        label: preset.label,
        fieldType: preset.fieldType,
        required: preset.required,
        placeholder: preset.placeholder || '',
        options: preset.options ? [...preset.options] : [],
        validationRules: {},
        sortOrder: fields.length,
      },
    ])
  }

  function addBlankField(type: FieldType = 'SHORT_TEXT') {
    const label = FIELD_TYPES.find((t) => t.value === type)?.label || 'Custom Field'
    updateFields([
      ...fields,
      {
        fieldKey: `field_${Date.now().toString(36)}`,
        label,
        fieldType: type,
        required: false,
        placeholder: '',
        options: requiresOptions(type) ? ['Option 1', 'Option 2'] : [],
        validationRules: {},
        sortOrder: fields.length,
      },
    ])
  }

  function moveField(idx: number, delta: number) {
    const target = idx + delta
    if (target < 0 || target >= fields.length) return
    const next = [...fields]
    const [moved] = next.splice(idx, 1)
    next.splice(target, 0, moved)
    updateFields(next)
  }

  function patchField(idx: number, patch: Partial<FormFieldDto>) {
    const next = fields.map((f, i) => {
      if (i !== idx) return f
      const updated = { ...f, ...patch }
      if (patch.fieldType && requiresOptions(patch.fieldType) && updated.options.length === 0) {
        updated.options = ['Option 1', 'Option 2']
      }
      return updated
    })
    updateFields(next)
  }

  async function handleSave(advance = false) {
    if (fields.length === 0) {
      toast.error('Add at least one registration field')
      return
    }
    for (const f of fields) {
      if (!f.label.trim()) {
        toast.error('Every field must have a label')
        return
      }
      if (requiresOptions(f.fieldType) && f.options.filter((o) => o.trim()).length === 0) {
        toast.error(`Field "${f.label}" requires at least one option`)
        return
      }
    }

    setSaving(true)
    try {
      await eventsApi.updateFormFields(
        event.id,
        fields.map((f) => ({
          fieldKey: f.fieldKey,
          label: f.label.trim(),
          fieldType: f.fieldType,
          required: f.required,
          placeholder: f.placeholder || null,
          options: requiresOptions(f.fieldType)
            ? f.options.map((o) => o.trim()).filter(Boolean)
            : [],
          validationRules: f.validationRules || {},
        })),
      )
      setDirty(false)
      await onSaved()
      toast.success('Registration form saved')
      if (advance && onNextStep) onNextStep()
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save registration form'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Dynamic Registration Form Builder</h3>
          <p className="text-xs text-slate-500">
            Stable field keys preserve historical answers even if labels change later.
            {dirty && <span className="ml-2 font-medium text-amber-600">Unsaved changes</span>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" loading={saving} onClick={() => handleSave(false)}>
            <Save className="h-3.5 w-3.5" />
            Save Form
          </Button>
          {onNextStep && (
            <Button size="sm" loading={saving} onClick={() => handleSave(true)}>
              Save &amp; Continue
            </Button>
          )}
        </div>
      </div>

      {/* Common Presets */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
        <p className="text-xs font-semibold text-slate-700">Quick Field Presets</p>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.fieldKeyHint}
              type="button"
              onClick={() => addPreset(preset)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
            >
              <Plus className="h-3 w-3" />
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Field Config List */}
        <div className="lg:col-span-7 space-y-3">
          {fields.map((field, idx) => (
            <div key={field.fieldKey} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                    {field.fieldKey}
                  </span>
                  {field.required && (
                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                      Required
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveField(idx, -1)}
                    className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600"
                    aria-label="Move field up"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === fields.length - 1}
                    onClick={() => moveField(idx, 1)}
                    className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600"
                    aria-label="Move field down"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateFields(fields.filter((_, i) => i !== idx))}
                    className="p-1 rounded hover:bg-rose-50 text-rose-500"
                    aria-label={`Remove ${field.label}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label required>Field Label</Label>
                  <Input
                    value={field.label}
                    onChange={(e) => patchField(idx, { label: e.target.value })}
                  />
                </div>
                <div>
                  <Label required>Field Type</Label>
                  <Select
                    value={field.fieldType}
                    onChange={(e) => patchField(idx, { fieldType: e.target.value as FieldType })}
                  >
                    {FIELD_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div>
                  <Label>Placeholder</Label>
                  <Input
                    value={field.placeholder || ''}
                    placeholder="Optional helper text"
                    onChange={(e) => patchField(idx, { placeholder: e.target.value })}
                  />
                </div>
                <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={field.required}
                    onChange={(e) => patchField(idx, { required: e.target.checked })}
                    className="rounded accent-indigo-600"
                  />
                  Mandatory field
                </label>
              </div>

              {requiresOptions(field.fieldType) && (
                <div>
                  <Label required>Options (one per line)</Label>
                  <textarea
                    rows={3}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    value={field.options.join('\n')}
                    onChange={(e) =>
                      patchField(idx, {
                        options: e.target.value.split('\n'),
                      })
                    }
                  />
                </div>
              )}

              {(field.fieldType === 'SHORT_TEXT' || field.fieldType === 'LONG_TEXT') && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <Label className="flex items-center gap-1">
                      <ShieldCheck className="h-3 w-3 text-indigo-600" />
                      Min Length
                    </Label>
                    <Input
                      type="number"
                      min={0}
                      value={field.validationRules?.minLength ?? ''}
                      onChange={(e) =>
                        patchField(idx, {
                          validationRules: {
                            ...field.validationRules,
                            minLength: e.target.value ? Number(e.target.value) : null,
                          },
                        })
                      }
                    />
                  </div>
                  <div>
                    <Label>Max Length</Label>
                    <Input
                      type="number"
                      min={1}
                      value={field.validationRules?.maxLength ?? ''}
                      onChange={(e) =>
                        patchField(idx, {
                          validationRules: {
                            ...field.validationRules,
                            maxLength: e.target.value ? Number(e.target.value) : null,
                          },
                        })
                      }
                    />
                  </div>
                </div>
              )}

              {field.fieldType === 'NUMBER' && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <Label>Min Value</Label>
                    <Input
                      type="number"
                      value={field.validationRules?.minValue ?? ''}
                      onChange={(e) =>
                        patchField(idx, {
                          validationRules: {
                            ...field.validationRules,
                            minValue: e.target.value ? Number(e.target.value) : null,
                          },
                        })
                      }
                    />
                  </div>
                  <div>
                    <Label>Max Value</Label>
                    <Input
                      type="number"
                      value={field.validationRules?.maxValue ?? ''}
                      onChange={(e) =>
                        patchField(idx, {
                          validationRules: {
                            ...field.validationRules,
                            maxValue: e.target.value ? Number(e.target.value) : null,
                          },
                        })
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          ))}

          <div className="flex flex-wrap gap-2">
            {FIELD_TYPES.map((t) => (
              <Button
                key={t.value}
                type="button"
                size="sm"
                variant="outline"
                onClick={() => addBlankField(t.value)}
              >
                <Plus className="h-3.5 w-3.5" />
                Add {t.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Live Form Preview */}
        <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 px-1">
            Live Public Form Preview
          </p>
          <DynamicRegistrationForm
            previewMode
            fields={fields}
            ticketCategories={event.ticketCategories}
            remainingSeats={event.remainingSeats}
            onSubmit={() => {}}
          />
        </div>
      </div>
    </div>
  )
}
