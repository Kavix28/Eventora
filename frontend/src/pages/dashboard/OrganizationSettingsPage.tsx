import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { useAuth } from '@/hooks/useAuth'
import { getApiErrorMessage, orgApi } from '@/services/api'
import { Button, Card, ImageUploadField, Input, Label, Textarea } from '@/components/ui'

const settingsSchema = z.object({
  name: z.string().min(2, 'Name is required').max(150),
  phone: z.string().regex(/^[+0-9\s()-]{7,25}$/, 'Enter a valid phone number'),
  description: z.string().max(2000).optional(),
})

type SettingsForm = z.infer<typeof settingsSchema>

export function OrganizationSettingsPage() {
  const { organization, setOrganization } = useAuth()
  const [logoUrl, setLogoUrl] = useState<string | null>(organization?.logoUrl || null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SettingsForm>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      name: organization?.name || '',
      phone: organization?.phone || '',
      description: organization?.description || '',
    },
  })

  useEffect(() => {
    if (organization) {
      reset({
        name: organization.name,
        phone: organization.phone,
        description: organization.description || '',
      })
      setLogoUrl(organization.logoUrl || null)
    }
  }, [organization, reset])

  async function onSubmit(values: SettingsForm) {
    try {
      const updated = await orgApi.updateMe({
        name: values.name,
        phone: values.phone,
        description: values.description || null,
        logoUrl,
      })
      setOrganization(updated)
      toast.success('Organization profile updated')
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Failed to update profile'))
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Organization Settings</h1>
        <p className="text-sm text-slate-600">
          Update the public identity displayed across your event landing pages.
        </p>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label required>Organization Name</Label>
            <Input {...register('name')} />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Email (Account ID)</Label>
              <Input value={organization?.email || ''} disabled />
            </div>
            <div>
              <Label required>Phone</Label>
              <Input {...register('phone')} />
              {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>}
            </div>
          </div>

          <ImageUploadField
            label="Organization Logo"
            aspect="square"
            value={logoUrl}
            onChange={setLogoUrl}
          />

          <div>
            <Label>Description</Label>
            <Textarea rows={4} {...register('description')} />
          </div>

          <Button type="submit" loading={isSubmitting}>
            Save Profile
          </Button>
        </form>
      </Card>
    </div>
  )
}
