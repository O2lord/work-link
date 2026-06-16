import Link from 'next/link'

export default function PendingPage() {
  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center px-4">
      <div className="w-full max-w-sm text-center">
        <div className="text-4xl mb-6">⏳</div>
        <h1 className="text-2xl font-semibold text-white mb-3">Account under review</h1>
        <p className="text-sm text-zinc-400 leading-relaxed mb-8">
          Your account has been submitted and is pending approval by our team.
          You&apos;ll receive an email once you&apos;ve been approved.
        </p>
        <Link
          href="/login"
          className="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
        >
          Back to login
        </Link>
      </div>
    </div>
  )
}