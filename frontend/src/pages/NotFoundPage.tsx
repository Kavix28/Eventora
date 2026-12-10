import { Link } from 'react-router-dom'
import { Button } from '@/components/ui'

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="text-center space-y-3 max-w-md">
        <p className="text-sm font-semibold text-indigo-600">404</p>
        <h1 className="text-2xl font-bold text-slate-900">Page not found</h1>
        <p className="text-sm text-slate-600">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link to="/" className="inline-block pt-2">
          <Button variant="outline">Back to Home</Button>
        </Link>
      </div>
    </div>
  )
}
