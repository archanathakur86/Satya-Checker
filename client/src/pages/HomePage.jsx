export default function HomePage() {
  const isAuthed = typeof window !== 'undefined' && !!localStorage.getItem('token')
  return (
    <div className="space-y-12">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white">
        <div className="p-8 md:p-12 lg:p-16 grid gap-6 md:grid-cols-2 items-center">
          <div className="space-y-4">
            <h1 className="text-4xl md:text-5xl font-extrabold leading-tight">Verify News & Claims with Confidence</h1>
            <p className="text-white/90 text-lg">SatyaChecker scans trusted fact-checkers and authoritative sources to help you separate truth from misinformation—fast.</p>
            <div className="flex gap-3 pt-2">
              <a href="/check" className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white text-blue-700 font-semibold shadow hover:bg-blue-50">
                Start Text Check ↗
              </a>
              <a href="/image-check" className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-blue-500 text-white font-semibold shadow hover:bg-blue-400">
                Verify an Image ↗
              </a>
            </div>
          </div>
          <div className="hidden md:block">
            <div className="rounded-xl bg-white/10 backdrop-blur p-6 shadow-lg">
              <div className="text-sm uppercase tracking-wider text-white/70">How it works</div>
              <ul className="mt-3 space-y-2 text-white/95 list-disc ml-5">
                <li>Extracts keywords from your claim</li>
                <li>Checks fact-check sites for debunks</li>
                <li>Finds matching reliable articles</li>
                <li>Shows a clear verdict and sources</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="grid md:grid-cols-3 gap-5">
        {[{
          title: 'Trusted Sources',
          desc: 'Cross-checks AltNews, BoomLive, Wikipedia, Britannica, and more.',
        }, {
          title: 'Smart Verdicts',
          desc: 'Labels claims as Incorrect, Likely True, or Unsure with context.',
        }, {
          title: 'Image Checks',
          desc: 'Validate viral images and captions with source links.',
        }].map((f, i) => (
          <div key={i} className="rounded-xl bg-white border shadow p-6">
            <div className="text-2xl font-bold text-blue-700">{f.title}</div>
            <p className="mt-2 text-gray-600">{f.desc}</p>
          </div>
        ))}
      </section>

      {/* CTA card */}
      <section className="rounded-2xl border bg-white shadow p-8 flex items-center justify-between flex-col md:flex-row gap-4">
        <div>
          <h2 className="text-2xl font-bold">Ready to check a claim?</h2>
          <p className="text-gray-600">It takes just a few seconds to get a verdict and sources.</p>
        </div>
        <div className="flex gap-3">
          <a href="/check" className="px-5 py-3 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-500">Start Checking</a>
          {!isAuthed && (
            <a href="/login" className="px-5 py-3 rounded-lg bg-slate-100 text-gray-800 font-semibold hover:bg-slate-200">Login</a>
          )}
        </div>
      </section>
    </div>
  )
}
