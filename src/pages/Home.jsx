function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-950 px-6 text-neutral-100">
      <section className="w-full max-w-xl rounded-3xl border border-neutral-800 bg-neutral-900/70 p-8 text-center shadow-2xl sm:p-12">
        <p className="mb-4 text-sm font-medium uppercase tracking-[0.2em] text-emerald-400">
          ALPHA Recruitment 2026
        </p>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Results are out!</h1>
        <p className="mx-auto mt-4 max-w-md text-base leading-7 text-neutral-400">
          The ALPHA Recruitment 2026 results have been announced. View the official result post on Instagram.
        </p>
        <a
          href="https://www.instagram.com/p/Dc-fzUYET0Z/?img_index=1&stkn=MW9pY3F1ZTFkODVocw=="
          target="_blank"
          rel="noopener noreferrer"
          className="mt-8 inline-flex rounded-full bg-emerald-400 px-6 py-3 text-sm font-semibold text-neutral-950 transition hover:bg-emerald-300"
        >
          View results on Instagram
        </a>
      </section>
    </main>
  )
}

export default Home
