import { useEffect, useState } from 'react'
import { Plus, Save, Ticket, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button, Card, Input, Label } from '@/components/ui'
import { eventsApi, getApiErrorMessage } from '@/services/api'
import type { EventDetail } from '@/types/api'
import { toDatetimeLocalValue } from '@/utils/format'

interface CategoryDraft {
  id?: string
  name: string
  description: string
  quantity: number
  registeredCount: number
}

export function TicketCategoriesEditor({
  event,
  onSaved,
  onNextStep,
}: {
  event: EventDetail
  onSaved: () => Promise<void> | void
  onNextStep?: () => void
}) {
  const [maxRegistrations, setMaxRegistrations] = useState<string>(
    event.maxRegistrations != null ? String(event.maxRegistrations) : '',
  )
  const [startAt, setStartAt] = useState<string>(toDatetimeLocalValue(event.registrationStartAt))
  const [endAt, setEndAt] = useState<string>(toDatetimeLocalValue(event.registrationEndAt))
  const [categories, setCategories] = useState<CategoryDraft[]>(() =>
    event.ticketCategories.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description || '',
      quantity: c.quantity,
      registeredCount: c.registeredCount,
    })),
  )
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setMaxRegistrations(event.maxRegistrations != null ? String(event.maxRegistrations) : '')
    setStartAt(toDatetimeLocalValue(event.registrationStartAt))
    setEndAt(toDatetimeLocalValue(event.registrationEndAt))
    setCategories(
      event.ticketCategories.map((c) => ({
        id: c.id,
        name: c.name,
        description: c.description || '',
        quantity: c.quantity,
        registeredCount: c.registeredCount,
      })),
    )
  }, [event.id, event.updatedAt])

  function addCategory() {
    setCategories((prev) => [
      ...prev,
      { name: '', description: '', quantity: 50, registeredCount: 0 },
    ])
  }

  async function handleSave(advance = false) {
    if (categories.length === 0) {
      toast.error('Define at least one ticket category')
      return
    }
    for (const c of categories) {
      if (!c.name.trim()) {
        toast.error('Every ticket category needs a name')
        return
      }
      if (c.quantity < 1 || c.quantity < c.registeredCount) {
        toast.error(`Quantity for "${c.name}" must be at least ${Math.max(1, c.registeredCount)}`)
        return
      }
    }

    const parsedMax = maxRegistrations.trim() ? Number(maxRegistrations) : null
    if (parsedMax !== null && (Number.isNaN(parsedMax) || parsedMax < Math.max(1, event.registeredCount))) {
      toast.error(`Maximum event limit must be at least ${Math.max(1, event.registeredCount)}`)
      return
    }

    setSaving(true)
    try {
      await eventsApi.updateTickets(event.id, {
        maxRegistrations: parsedMax,
        registrationStartAt: startAt ? new Date(startAt).toISOString() : null,
        registrationEndAt: endAt ? new Date(endAt).toISOString() : null,
        categories: categories.map((c) => ({
          id: c.id,
          name: c.name.trim(),
          description: c.description.trim() || null,
          quantity: c.quantity,
        })),
      })
      await onSaved()
      toast.success('Ticket categories & registration window saved')
      if (advance && onNextStep) onNextStep()
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save ticket categories'))
    } finally {
      setSaving(false)
    }
  }

  const totalCategorySeats = categories.reduce((acc, c) => acc + (Number(c.quantity) || 0), 0)

  return (
    <div className="space-y-6">
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Registration Limits &amp; Window</h3>
            <p className="text-xs text-slate-500">
              All passes are free. Registration closes automatically when seats fill or the deadline passes.
            </p>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            Category sum: {totalCategorySeats} seats • Registered: {event.registeredCount}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="maxRegistrations">Overall Event Capacity (Optional)</Label>
            <Input
              id="maxRegistrations"
              type="number"
              min={Math.max(1, event.registeredCount)}
              placeholder="Unlimited (sum of categories)"
              value={maxRegistrations}
              onChange={(e) => setMaxRegistrations(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="regStartAt">Registration Opens (Optional)</Label>
            <Input
              id="regStartAt"
              type="datetime-local"
              value={startAt}
              onChange={(e) => setStartAt(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="regEndAt">Registration Closes (Optional)</Label>
            <Input
              id="regEndAt"
              type="datetime-local"
              value={endAt}
              onChange={(e) => setEndAt(e.target.value)}
            />
          </div>
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Free Ticket Categories</h3>
            <p className="text-xs text-slate-500">e.g., General, Student Pass, VIP.</p>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={addCategory}>
            <Plus className="h-3.5 w-3.5" />
            Add Category
          </Button>
        </div>

        <div className="space-y-3">
          {categories.map((cat, idx) => (
            <div
              key={cat.id || `new-${idx}`}
              className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <div className="md:col-span-4">
                <Label required>Category Name</Label>
                <div className="relative">
                  <Input
                    placeholder="General / Student Pass / VIP"
                    value={cat.name}
                    onChange={(e) =>
                      setCategories((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, name: e.target.value } : c)),
                      )
                    }
                  />
                </div>
              </div>
              <div className="md:col-span-4">
                <Label>Description</Label>
                <Input
                  placeholder="Who this pass is for"
                  value={cat.description}
                  onChange={(e) =>
                    setCategories((prev) =>
                      prev.map((c, i) => (i === idx ? { ...c, description: e.target.value } : c)),
                    )
                  }
                />
              </div>
              <div className="md:col-span-2">
                <Label required>Quantity</Label>
                <Input
                  type="number"
                  min={Math.max(1, cat.registeredCount)}
                  value={cat.quantity}
                  onChange={(e) =>
                    setCategories((prev) =>
                      prev.map((c, i) => (i === idx ? { ...c, quantity: Number(e.target.value) } : c)),
                    )
                  }
                />
              </div>
              <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-2">
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Ticket className="h-3.5 w-3.5" />
                  {cat.registeredCount} sold
                </span>
                <button
                  type="button"
                  disabled={cat.registeredCount > 0 || categories.length === 1}
                  title={
                    cat.registeredCount > 0
                      ? 'Cannot delete category with existing registrations'
                      : 'Remove category'
                  }
                  onClick={() => setCategories((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 disabled:opacity-30 cursor-pointer"
                  aria-label="Remove ticket category"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <Button type="button" variant="outline" loading={saving} onClick={() => handleSave(false)}>
            <Save className="h-4 w-4" />
            Save Ticket Setup
          </Button>
          {onNextStep && (
            <Button type="button" loading={saving} onClick={() => handleSave(true)}>
              Save &amp; Review
            </Button>
          )}
        </div>
      </Card>
    </div>
  )
}
