import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Sparkles, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/hooks/useAuth'
import { getApiErrorMessage } from '@/services/api'
import { Button, Card, Input, Label, Textarea } from '@/components/ui'

const registerSchema = z.object({
  name: z.string().min(2, 'Organization name must be at least 2 characters').max(150),
  email: z.string().email('Enter a valid email address'),
  phone: z
    .string()
    .regex(/^[+0-9\s()-]{7,25}$/, 'Enter a valid phone number'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  description: z.string().max(2000).optional(),
})

type RegisterForm = z.infer<typeof registerSchema>

export function RegisterPage() {
  const { register: registerOrg } = useAuth()
  const navigate = useNavigate()
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) })

  function handleLogoPick(file: File | undefined) {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Logo must be 5MB or smaller')
      return
    }
    setLogoFile(file)
    setLogoPreview(URL.createObjectURL(file))
  }

  async function onSubmit(values: RegisterForm) {
    setServerError(null)
    try {
      await registerOrg(
        {
          name: values.name,
          email: values.email,
          phone: values.phone,
          password: values.password,
          description: values.description || null,
        },
        logoFile,
      )
      toast.success('Organization account created!')
      navigate('/dashboard')
    } catch (err) {
      setServerError(getApiErrorMessage(err, 'Registration failed'))
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-lg space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-xl font-bold text-slate-900">Eventora</span>
          </Link>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Create your organization</h1>
          <p className="mt-1 text-sm text-slate-600">
            Set up your organizer workspace in under a minute.
          </p>
        </div>

        <Card className="p-6">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            {serverError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {serverError}
              </div>
            )}

            <div>
              <Label required htmlFor="org-name">
                Organization Name
              </Label>
              <Input id="org-name" placeholder="Acme Tech Community" {...register('name')} />
              {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label required htmlFor="org-email">
                  Email
                </Label>
                <Input
                  id="org-email"
                  type="email"
                  placeholder="hello@acme.org"
                  {...register('email')}
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>
                )}
              </div>
              <div>
                <Label required htmlFor="org-phone">
                  Phone
                </Label>
                <Input id="org-phone" placeholder="+91 98765 43210" {...register('phone')} />
                {errors.phone && (
                  <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>
                )}
              </div>
            </div>

            <div>
              <Label required htmlFor="org-password">
                Password
              </Label>
              <Input
                id="org-password"
                type="password"
                placeholder="At least 8 characters"
                {...register('password')}
              />
              {errors.password && (
                <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="org-logo">Organization Logo (Optional)</Label>
              <div className="flex items-center gap-3">
                {logoPreview && (
                  <img
                    src={logoPreview}
                    alt="Selected logo"
                    className="h-12 w-12 rounded-lg border border-slate-200 object-cover"
                  />
                )}
                <label className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  {logoFile ? logoFile.name : 'Upload PNG / JPG / WEBP'}
                  <input
                    id="org-logo"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => handleLogoPick(e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>

            <div>
              <Label htmlFor="org-description">Organization Description</Label>
              <Textarea
                id="org-description"
                rows={3}
                placeholder="Tell attendees about your community, university club, or company..."
                {...register('description')}
              />
            </div>

            <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
              Create Organization Account
            </Button>
          </form>
        </Card>

        <p className="text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
