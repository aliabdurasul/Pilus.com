export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight text-slate-900">
          Pilus.ai
        </h1>
        <p className="mt-4 text-lg text-slate-600 max-w-2xl mx-auto">
          Yeni nesil AI platformuna hoş geldiniz. Fresh başlangıç yapıldı.
        </p>
        <div className="mt-8 flex items-center justify-center gap-4">
          <a
            href="/api/hello"
            className="rounded-md bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            API'yi dene
          </a>
        </div>
      </div>
    </main>
  )
}
