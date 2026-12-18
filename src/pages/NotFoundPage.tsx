import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <div className="py-20 text-center">
      <p className="text-sm text-muted">Page not found</p>
      <Link to="/today" className="mt-3 inline-block text-sm font-medium text-[#52e6a3]">Go to Today</Link>
    </div>
  )
}
