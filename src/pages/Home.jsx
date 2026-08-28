import RegistrationClosedNotice from '../components/RegistrationClosedNotice'

function Home() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-neutral-950 px-4 py-12 text-neutral-100">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/10 blur-[120px]" />

      <div className="relative flex w-full flex-col items-center gap-7">
        <h1 className="text-center text-4xl font-semibold tracking-tight sm:text-5xl">
          ALPHA Recruitment <span className="text-emerald-400">2026</span>
        </h1>

        <p className="max-w-md text-center text-neutral-400">
          Finance &amp; Investment Cell recruitment portal.
        </p>

        <RegistrationClosedNotice />
      </div>
    </main>
  )
}

export default Home
