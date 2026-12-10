import { useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  Laptop,
  Palette,
  Plus,
  Save,
  Smartphone,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { EventLandingRenderer } from '@/components/EventLandingRenderer'
import { Button, ImageUploadField, Input, Label, Select, Textarea } from '@/components/ui'
import { eventsApi, getApiErrorMessage } from '@/services/api'
import type {
  EventDetail,
  LandingPageConfig,
  LandingSection,
  LandingTemplate,
  SectionType,
} from '@/types/api'

const SECTION_CATALOG: { type: SectionType; label: string; defaultTitle: string }[] = [
  { type: 'ABOUT', label: 'About the Event', defaultTitle: 'About the Event' },
  { type: 'SCHEDULE', label: 'Event Schedule', defaultTitle: 'Event Schedule' },
  { type: 'SPEAKERS', label: 'Speakers / Guests', defaultTitle: 'Speakers & Guests' },
  { type: 'SPONSORS', label: 'Sponsors', defaultTitle: 'Our Sponsors' },
  { type: 'VENUE', label: 'Venue Details', defaultTitle: 'Venue & Access' },
  { type: 'FAQS', label: 'FAQs', defaultTitle: 'Frequently Asked Questions' },
  { type: 'CONTACT', label: 'Contact Info', defaultTitle: 'Contact Information' },
]

const COLOR_SWATCHES = ['#4f46e5', '#7c3aed', '#0284c7', '#059669', '#d97706', '#e11d48', '#0f172a']

function createStarterSection(type: SectionType, event: EventDetail): LandingSection {
  const id = `sec-${type.toLowerCase()}-${Date.now().toString(36)}`
  const catalog = SECTION_CATALOG.find((c) => c.type === type)
  const title = catalog?.defaultTitle || type

  switch (type) {
    case 'ABOUT':
      return {
        id,
        type,
        title,
        enabled: true,
        data: { summary: event.description, highlights: ['Curated sessions', 'Community networking'] },
      }
    case 'SCHEDULE':
      return {
        id,
        type,
        title,
        enabled: true,
        data: {
          items: [
            {
              time: event.startTime.slice(0, 5),
              title: 'Opening Keynote',
              speaker: event.organizerDetails,
              description: 'Kickoff and welcome briefing.',
            },
          ],
        },
      }
    case 'SPEAKERS':
      return {
        id,
        type,
        title,
        enabled: true,
        data: {
          speakers: [{ name: 'Featured Speaker', role: 'Keynote Guest', bio: '', imageUrl: '' }],
        },
      }
    case 'SPONSORS':
      return {
        id,
        type,
        title,
        enabled: true,
        data: {
          sponsors: [{ name: 'Partner Organization', tier: 'Gold Sponsor', logoUrl: '', website: '' }],
        },
      }
    case 'VENUE':
      return {
        id,
        type,
        title,
        enabled: true,
        data: {
          venueName: event.venue,
          address: event.venue,
          instructions:
            event.mode === 'ONLINE'
              ? 'Access link will be shared via confirmation email.'
              : 'Bring your registration code to the welcome desk.',
          mapUrl: '',
        },
      }
    case 'FAQS':
      return {
        id,
        type,
        title,
        enabled: true,
        data: {
          items: [
            {
              question: 'Is there a registration fee?',
              answer: 'No, admission is completely free upon registration.',
            },
          ],
        },
      }
    case 'CONTACT':
      return {
        id,
        type,
        title,
        enabled: true,
        data: {
          organizer: event.organizerDetails,
          contact: event.contactInfo,
          note: 'Reach out for event support or accessibility requests.',
        },
      }
  }
}

export function LandingPageBuilder({
  event,
  onSaved,
  onNextStep,
}: {
  event: EventDetail
  onSaved: () => Promise<void> | void
  onNextStep?: () => void
}) {
  const [template, setTemplate] = useState<LandingTemplate>(event.landingPage.template || 'MODERN')
  const [config, setConfig] = useState<LandingPageConfig>(() => structuredClone(event.landingPage.config))
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
    event.landingPage.config.sections[0]?.id ?? null,
  )
  const [inspectorTab, setInspectorTab] = useState<'SECTION' | 'THEME'>('SECTION')
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop')
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    setTemplate(event.landingPage.template || 'MODERN')
    setConfig(structuredClone(event.landingPage.config))
    setDirty(false)
  }, [event.id, event.landingPage.updatedAt])

  const selectedSection = config.sections.find((s) => s.id === selectedSectionId) || null

  function updateConfig(updater: (prev: LandingPageConfig) => LandingPageConfig) {
    setConfig((prev) => updater(prev))
    setDirty(true)
  }

  function addSection(type: SectionType) {
    const newSec = createStarterSection(type, event)
    updateConfig((prev) => ({ ...prev, sections: [...prev.sections, newSec] }))
    setSelectedSectionId(newSec.id)
    setInspectorTab('SECTION')
  }

  function removeSection(id: string) {
    updateConfig((prev) => ({
      ...prev,
      sections: prev.sections.filter((s) => s.id !== id),
    }))
    if (selectedSectionId === id) {
      setSelectedSectionId(null)
    }
  }

  function moveSection(index: number, delta: number) {
    const target = index + delta
    if (target < 0 || target >= config.sections.length) return
    updateConfig((prev) => {
      const next = [...prev.sections]
      const [moved] = next.splice(index, 1)
      next.splice(target, 0, moved)
      return { ...prev, sections: next }
    })
  }

  function handleDrop(targetIndex: number) {
    if (dragIndex === null || dragIndex === targetIndex) return
    updateConfig((prev) => {
      const next = [...prev.sections]
      const [moved] = next.splice(dragIndex, 1)
      next.splice(targetIndex, 0, moved)
      return { ...prev, sections: next }
    })
    setDragIndex(null)
  }

  function updateSection(id: string, patch: Partial<LandingSection>) {
    updateConfig((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }))
  }

  function updateSectionData(id: string, key: string, value: unknown) {
    updateConfig((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id === id ? { ...s, data: { ...s.data, [key]: value } } : s,
      ),
    }))
  }

  async function handleSave(advance = false) {
    setSaving(true)
    try {
      await eventsApi.updateLandingPage(event.id, { template, config })
      setDirty(false)
      await onSaved()
      toast.success('Landing page configuration saved')
      if (advance && onNextStep) onNextStep()
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to save landing page'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            {(['MODERN', 'CLASSIC'] as LandingTemplate[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTemplate(t)
                  setDirty(true)
                }}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  template === t ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t === 'MODERN' ? 'Modern Split' : 'Classic Editorial'}
              </button>
            ))}
          </div>

          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setPreviewDevice('desktop')}
              className={`p-1.5 rounded-md cursor-pointer ${
                previewDevice === 'desktop' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-slate-500'
              }`}
              aria-label="Desktop preview"
            >
              <Laptop className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setPreviewDevice('mobile')}
              className={`p-1.5 rounded-md cursor-pointer ${
                previewDevice === 'mobile' ? 'bg-white text-indigo-600 shadow-2xs' : 'text-slate-500'
              }`}
              aria-label="Mobile preview"
            >
              <Smartphone className="h-4 w-4" />
            </button>
          </div>
          {dirty && <span className="text-xs font-medium text-amber-600">Unsaved changes</span>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={`/dashboard/events/${event.id}/preview`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Eye className="h-3.5 w-3.5" />
            Full Preview
          </a>
          <Button size="sm" variant="outline" loading={saving} onClick={() => handleSave(false)}>
            <Save className="h-3.5 w-3.5" />
            Save Page
          </Button>
          {onNextStep && (
            <Button size="sm" loading={saving} onClick={() => handleSave(true)}>
              Save &amp; Continue
            </Button>
          )}
        </div>
      </div>

      {/* 3-Panel Studio */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT PANEL: Sections & Ordering */}
        <div className="xl:col-span-3 rounded-xl border border-slate-200 bg-white p-4 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Page Sections</h3>
            <p className="text-xs text-slate-500">Reorder via arrows or drag &amp; drop.</p>
          </div>

          <div className="space-y-2">
            {config.sections.map((sec, idx) => {
              const active = sec.id === selectedSectionId
              return (
                <div
                  key={sec.id}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDrop(idx)}
                  onClick={() => {
                    setSelectedSectionId(sec.id)
                    setInspectorTab('SECTION')
                  }}
                  className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 text-xs transition-colors cursor-pointer ${
                    active
                      ? 'border-indigo-500 bg-indigo-50/50'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <GripVertical className="h-3.5 w-3.5 text-slate-400 shrink-0 cursor-grab" />
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">{sec.title}</p>
                      <p className="text-[10px] uppercase tracking-wider text-slate-400">{sec.type}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => moveSection(idx, -1)}
                      disabled={idx === 0}
                      className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600"
                      aria-label={`Move ${sec.title} up`}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(idx, 1)}
                      disabled={idx === config.sections.length - 1}
                      className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600"
                      aria-label={`Move ${sec.title} down`}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSection(sec.id, { enabled: !sec.enabled })}
                      className="p-1 rounded hover:bg-slate-100 text-slate-600"
                      aria-label={`Toggle ${sec.title} visibility`}
                    >
                      {sec.enabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSection(sec.id)}
                      className="p-1 rounded hover:bg-rose-50 text-rose-500"
                      aria-label={`Remove ${sec.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="border-t border-slate-200 pt-3">
            <p className="text-xs font-semibold text-slate-700 mb-2">Add Section</p>
            <div className="grid grid-cols-1 gap-1.5">
              {SECTION_CATALOG.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => addSection(item.type)}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40 cursor-pointer"
                >
                  <span>{item.label}</span>
                  <Plus className="h-3.5 w-3.5 text-indigo-600" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* CENTER PANEL: Shared Live Preview */}
        <div className="xl:col-span-6 rounded-xl border border-slate-200 bg-slate-100 p-3 overflow-hidden">
          <div
            className={`mx-auto rounded-xl border border-slate-200 bg-white overflow-y-auto max-h-[760px] shadow-xs transition-all ${
              previewDevice === 'mobile' ? 'max-w-[390px]' : 'w-full'
            }`}
          >
            <EventLandingRenderer
              isPreview
              template={template}
              config={config}
              selectedSectionId={selectedSectionId}
              onSelectSection={(id) => {
                setSelectedSectionId(id)
                setInspectorTab('SECTION')
              }}
              meta={{
                name: event.name,
                category: event.category,
                eventDate: event.eventDate,
                startTime: event.startTime,
                endTime: event.endTime,
                mode: event.mode,
                venue: event.venue,
                organizationName: event.organizationName,
                organizationLogoUrl: event.organizationLogoUrl,
                bannerUrl: event.bannerUrl,
                logoUrl: event.logoUrl,
                promoVideoUrl: event.promoVideoUrl,
                galleryUrls: event.galleryUrls,
              }}
            />
          </div>
        </div>

        {/* RIGHT PANEL: Section Editor & Appearance */}
        <div className="xl:col-span-3 rounded-xl border border-slate-200 bg-white p-4 space-y-4">
          <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setInspectorTab('SECTION')}
              className={`rounded-md py-1.5 text-xs font-medium cursor-pointer ${
                inspectorTab === 'SECTION' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Section Content
            </button>
            <button
              type="button"
              onClick={() => setInspectorTab('THEME')}
              className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium cursor-pointer ${
                inspectorTab === 'THEME' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              Hero &amp; Theme
            </button>
          </div>

          {inspectorTab === 'THEME' ? (
            <div className="space-y-4">
              <div>
                <Label>Primary Accent Color</Label>
                <div className="flex flex-wrap items-center gap-2">
                  {COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() =>
                        updateConfig((prev) => ({
                          ...prev,
                          theme: { ...prev.theme, primaryColor: hex },
                        }))
                      }
                      style={{ backgroundColor: hex }}
                      className={`h-6 w-6 rounded-full border-2 cursor-pointer ${
                        config.theme.primaryColor === hex ? 'border-slate-900 scale-110' : 'border-white'
                      }`}
                      aria-label={`Select color ${hex}`}
                    />
                  ))}
                  <input
                    type="color"
                    value={config.theme.primaryColor}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        theme: { ...prev.theme, primaryColor: e.target.value },
                      }))
                    }
                    className="h-7 w-10 rounded border border-slate-300 cursor-pointer"
                    aria-label="Custom primary color"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Background Color</Label>
                  <input
                    type="color"
                    value={config.theme.backgroundColor}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        theme: { ...prev.theme, backgroundColor: e.target.value },
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-slate-300 cursor-pointer"
                  />
                </div>
                <div>
                  <Label>Text Color</Label>
                  <input
                    type="color"
                    value={config.theme.textColor}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        theme: { ...prev.theme, textColor: e.target.value },
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-slate-300 cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <Label>Typography</Label>
                <Select
                  value={config.theme.fontFamily}
                  onChange={(e) =>
                    updateConfig((prev) => ({
                      ...prev,
                      theme: { ...prev.theme, fontFamily: e.target.value },
                    }))
                  }
                >
                  <option value="Inter">Inter (Clean Sans)</option>
                  <option value="'Plus Jakarta Sans', sans-serif">Plus Jakarta Sans</option>
                  <option value="Georgia, serif">Georgia (Editorial Serif)</option>
                  <option value="ui-monospace, SFMono-Regular, monospace">Monospace (Tech)</option>
                </Select>
              </div>

              <div>
                <Label>Button Style</Label>
                <Select
                  value={config.theme.buttonStyle}
                  onChange={(e) =>
                    updateConfig((prev) => ({
                      ...prev,
                      theme: {
                        ...prev.theme,
                        buttonStyle: e.target.value as 'ROUNDED' | 'PILL' | 'SHARP',
                      },
                    }))
                  }
                >
                  <option value="ROUNDED">Rounded</option>
                  <option value="PILL">Pill</option>
                  <option value="SHARP">Sharp</option>
                </Select>
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-3">
                <p className="text-xs font-semibold text-slate-800">Hero Content</p>
                <div>
                  <Label>Hero Heading</Label>
                  <Input
                    value={config.hero.heading}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, heading: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <Label>Subheading</Label>
                  <Input
                    value={config.hero.subheading}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, subheading: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <Label>CTA Button Text</Label>
                  <Input
                    value={config.hero.ctaText}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        hero: { ...prev.hero, ctaText: e.target.value },
                      }))
                    }
                  />
                </div>
                <ImageUploadField
                  label="Custom Hero Banner"
                  value={config.hero.bannerUrl}
                  onChange={(url) =>
                    updateConfig((prev) => ({ ...prev, hero: { ...prev.hero, bannerUrl: url } }))
                  }
                />
                <div>
                  <Label>Hero Highlights (one per line)</Label>
                  <Textarea
                    rows={3}
                    value={(config.hero.highlights || []).join('\n')}
                    onChange={(e) =>
                      updateConfig((prev) => ({
                        ...prev,
                        hero: {
                          ...prev.hero,
                          highlights: e.target.value
                            .split('\n')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        },
                      }))
                    }
                  />
                </div>
              </div>
            </div>
          ) : selectedSection ? (
            <SectionInspector
              section={selectedSection}
              onUpdate={(patch) => updateSection(selectedSection.id, patch)}
              onUpdateData={(key, val) => updateSectionData(selectedSection.id, key, val)}
            />
          ) : (
            <p className="text-xs text-slate-500 py-8 text-center">
              Select a section from the left panel or preview to edit its content.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

function SectionInspector({
  section,
  onUpdate,
  onUpdateData,
}: {
  section: LandingSection
  onUpdate: (patch: Partial<LandingSection>) => void
  onUpdateData: (key: string, val: unknown) => void
}) {
  const data = section.data || {}

  return (
    <div className="space-y-4">
      <div>
        <Label>Section Heading</Label>
        <Input
          value={section.title}
          onChange={(e) => onUpdate({ title: e.target.value })}
        />
      </div>

      <ImageUploadField
        label="Section Image (Optional)"
        value={(data.imageUrl as string) || null}
        onChange={(url) => onUpdateData('imageUrl', url)}
      />

      {section.type === 'ABOUT' && (
        <>
          <div>
            <Label>Event Summary</Label>
            <Textarea
              rows={4}
              value={String(data.summary || '')}
              onChange={(e) => onUpdateData('summary', e.target.value)}
            />
          </div>
          <div>
            <Label>Key Highlights (one per line)</Label>
            <Textarea
              rows={3}
              value={Array.isArray(data.highlights) ? data.highlights.join('\n') : ''}
              onChange={(e) =>
                onUpdateData(
                  'highlights',
                  e.target.value.split('\n').map((s) => s.trim()).filter(Boolean),
                )
              }
            />
          </div>
        </>
      )}

      {section.type === 'SCHEDULE' && (
        <ArrayItemsEditor
          label="Schedule Sessions"
          items={Array.isArray(data.items) ? data.items : []}
          emptyTemplate={{ time: '10:00', title: '', speaker: '', description: '' }}
          fields={[
            { key: 'time', label: 'Time' },
            { key: 'title', label: 'Session Title' },
            { key: 'speaker', label: 'Speaker / Host' },
            { key: 'description', label: 'Details', multiline: true },
          ]}
          onChange={(items) => onUpdateData('items', items)}
        />
      )}

      {section.type === 'SPEAKERS' && (
        <ArrayItemsEditor
          label="Speakers & Guests"
          items={Array.isArray(data.speakers) ? data.speakers : []}
          emptyTemplate={{ name: '', role: '', bio: '', imageUrl: '' }}
          fields={[
            { key: 'name', label: 'Name' },
            { key: 'role', label: 'Role / Organization' },
            { key: 'bio', label: 'Bio', multiline: true },
            { key: 'imageUrl', label: 'Photo', isImage: true },
          ]}
          onChange={(items) => onUpdateData('speakers', items)}
        />
      )}

      {section.type === 'SPONSORS' && (
        <ArrayItemsEditor
          label="Sponsors"
          items={Array.isArray(data.sponsors) ? data.sponsors : []}
          emptyTemplate={{ name: '', tier: 'Gold Sponsor', logoUrl: '', website: '' }}
          fields={[
            { key: 'name', label: 'Sponsor Name' },
            { key: 'tier', label: 'Tier' },
            { key: 'website', label: 'Website URL' },
            { key: 'logoUrl', label: 'Logo', isImage: true },
          ]}
          onChange={(items) => onUpdateData('sponsors', items)}
        />
      )}

      {section.type === 'VENUE' && (
        <div className="space-y-3">
          <div>
            <Label>Venue / Platform Name</Label>
            <Input
              value={String(data.venueName || '')}
              onChange={(e) => onUpdateData('venueName', e.target.value)}
            />
          </div>
          <div>
            <Label>Address / Join Info</Label>
            <Textarea
              rows={2}
              value={String(data.address || '')}
              onChange={(e) => onUpdateData('address', e.target.value)}
            />
          </div>
          <div>
            <Label>Arrival / Access Instructions</Label>
            <Textarea
              rows={2}
              value={String(data.instructions || '')}
              onChange={(e) => onUpdateData('instructions', e.target.value)}
            />
          </div>
          <div>
            <Label>Map / Meeting URL (Optional)</Label>
            <Input
              type="url"
              placeholder="https://maps.google.com/..."
              value={String(data.mapUrl || '')}
              onChange={(e) => onUpdateData('mapUrl', e.target.value)}
            />
          </div>
        </div>
      )}

      {section.type === 'FAQS' && (
        <ArrayItemsEditor
          label="FAQ Items"
          items={Array.isArray(data.items) ? data.items : []}
          emptyTemplate={{ question: '', answer: '' }}
          fields={[
            { key: 'question', label: 'Question' },
            { key: 'answer', label: 'Answer', multiline: true },
          ]}
          onChange={(items) => onUpdateData('items', items)}
        />
      )}

      {section.type === 'CONTACT' && (
        <div className="space-y-3">
          <div>
            <Label>Organizer Name</Label>
            <Input
              value={String(data.organizer || '')}
              onChange={(e) => onUpdateData('organizer', e.target.value)}
            />
          </div>
          <div>
            <Label>Email / Phone Contact</Label>
            <Input
              value={String(data.contact || '')}
              onChange={(e) => onUpdateData('contact', e.target.value)}
            />
          </div>
          <div>
            <Label>Additional Note</Label>
            <Textarea
              rows={2}
              value={String(data.note || '')}
              onChange={(e) => onUpdateData('note', e.target.value)}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function ArrayItemsEditor({
  label,
  items,
  emptyTemplate,
  fields,
  onChange,
}: {
  label: string
  items: Record<string, string>[]
  emptyTemplate: Record<string, string>
  fields: { key: string; label: string; multiline?: boolean; isImage?: boolean }[]
  onChange: (next: Record<string, string>[]) => void
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="mb-0">{label}</Label>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onChange([...items, { ...emptyTemplate }])}
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </Button>
      </div>
      <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
        {items.map((item, idx) => (
          <div key={idx} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500">Item #{idx + 1}</span>
              <button
                type="button"
                onClick={() => onChange(items.filter((_, i) => i !== idx))}
                className="text-rose-500 hover:text-rose-700 p-0.5"
                aria-label="Delete item"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            {fields.map((f) =>
              f.isImage ? (
                <ImageUploadField
                  key={f.key}
                  label={f.label}
                  aspect="square"
                  value={item[f.key] || null}
                  onChange={(url) =>
                    onChange(items.map((it, i) => (i === idx ? { ...it, [f.key]: url || '' } : it)))
                  }
                />
              ) : f.multiline ? (
                <div key={f.key}>
                  <Label>{f.label}</Label>
                  <Textarea
                    rows={2}
                    value={item[f.key] || ''}
                    onChange={(e) =>
                      onChange(
                        items.map((it, i) => (i === idx ? { ...it, [f.key]: e.target.value } : it)),
                      )
                    }
                  />
                </div>
              ) : (
                <div key={f.key}>
                  <Label>{f.label}</Label>
                  <Input
                    value={item[f.key] || ''}
                    onChange={(e) =>
                      onChange(
                        items.map((it, i) => (i === idx ? { ...it, [f.key]: e.target.value } : it)),
                      )
                    }
                  />
                </div>
              ),
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
