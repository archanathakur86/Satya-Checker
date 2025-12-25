import { useState } from 'react'
import { apiPost } from '../lib/api'
import ResultCard from '../components/ResultCard'

export default function CheckPage() {
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const hasToken = typeof window !== 'undefined' && !!localStorage.getItem('token')

  async function handleVerify() {
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const token = localStorage.getItem('token') || ''
      const resp = await apiPost(
        '/api/check',
        { text },
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: token ? `Bearer ${token}` : '',
          },
        }
      )
      setResult(resp.data)
    } catch (e) {
      const msg = e.response?.data?.message || e.message || 'Something went wrong'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto grid gap-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Text Claim Verification</h1>
        <p className="text-gray-600">Paste a claim below to verify it against trusted sources.</p>
      </div>

      <div className="bg-white border rounded-xl shadow p-5 grid gap-4">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste the claim text here..."
          className="w-full h-40 p-4 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <div className="flex items-center gap-3">
          <button
            onClick={handleVerify}
            disabled={loading || !text.trim() || !hasToken}
            className="px-5 py-3 rounded-lg bg-blue-600 text-white font-semibold disabled:opacity-50"
          >
            {loading ? 'Verifying...' : hasToken ? 'Verify Claim' : 'Login to Verify'}
          </button>
          {!hasToken && (
            <div className="text-sm text-gray-600">You must <a className="text-blue-600 hover:underline" href="/login">login</a> to use the verification engine.</div>
          )}
        </div>
        {error && (
          <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded">{error}</div>
        )}
      </div>

      {result && (
        <div className="grid gap-4">
          <ResultCard
            verdict={result.verdict}
            claimText={text}
            clarification={result.clarification || result.summary}
            reliableUrl={result.correctiveSource?.url || result.contextArticles?.[0]?.url || ''}
            reliableTitle={result.correctiveSource?.title || result.contextArticles?.[0]?.title || 'Reliable Source'}
          />

          <div className="p-5 bg-white border rounded-xl shadow">
            <h2 className="text-xl font-semibold mb-3">Details</h2>
            <div className="space-y-2 text-sm">
              <div><span className="font-semibold">Verdict:</span> {result.verdict}</div>
              {result.keywords?.length ? (
                <div>
                  <span className="font-semibold">Keywords:</span> {result.keywords.join(', ')}
                </div>
              ) : null}
              {result.articles?.length ? (
                <div>
                  <span className="font-semibold">Debunks:</span>
                  <ul className="list-disc ml-6">
                    {result.articles.map((a, i) => (
                      <li key={i}><a className="text-blue-600" href={a.url} target="_blank" rel="noreferrer">{a.site || 'Source'}</a></li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {result.contextArticles?.length ? (
                <div>
                  <span className="font-semibold">Context:</span>
                  <ul className="list-disc ml-6">
                    {result.contextArticles.map((a, i) => (
                      <li key={i}><a className="text-blue-600" href={a.url} target="_blank" rel="noreferrer">{a.site || 'Source'}</a></li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {result.correctiveSource?.url ? (
                <div>
                  <span className="font-semibold">Corrective Source:</span>
                  <a className="ml-2 text-blue-600" href={result.correctiveSource.url} target="_blank" rel="noreferrer">{result.correctiveSource.site || 'Source'}</a>
                </div>
              ) : null}
              {result.clarification || result.summary ? (
                <div>
                  <span className="font-semibold">Summary:</span>
                  <p className="mt-1 whitespace-pre-wrap">{result.clarification || result.summary}</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
