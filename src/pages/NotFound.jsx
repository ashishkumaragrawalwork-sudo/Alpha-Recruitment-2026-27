import { Link } from 'react-router-dom'

function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-neutral-950 px-4 text-center text-neutral-100">
      <p className="font-mono text-sm text-emerald-400">404</p>
      <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="max-w-sm text-neutral-400">
        The page you're looking for doesn't exist or may have moved.
      </p>
      <Link
        to="/"
        className="mt-2 rounded-full bg-emerald-400 px-6 py-2.5 text-sm font-medium text-neutral-950 shadow-[0_0_20px_rgba(52,211,153,0.3)] transition hover:bg-emerald-300"
      >
        Back to home
      </Link>
    </main>
  )
}

export default NotFound
