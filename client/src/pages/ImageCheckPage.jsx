import { useState } from 'react'
import { apiPost } from '../lib/api'

export default function ImageCheckPage() {
  const [imageUrl, setImageUrl] = useState('')
  const [claimText, setClaimText] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  async function onVerify() {
    setLoading(true); setError(''); setResult(null)
    try {
      const token = localStorage.getItem('token') || ''
      const resp = await apiPost('/api/image-check', { imageUrl, claimText }, {
        headers: { 'Content-Type': 'application/json', Authorization: token ? `Bearer ${token}` : '' }
      })
      setResult(resp.data)
    } catch (e) {
      setError(e.response?.data?.message || e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto grid gap-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Image Verification</h1>
        <p className="text-gray-600">Paste an image URL and optional caption/claim to check if the image is misleading or out of context.</p>
      </div>

      <div className="grid gap-4 bg-white border rounded-xl shadow p-5">
        <div className="grid gap-2">
          <label className="text-sm font-medium">Image URL</label>
          <input value={imageUrl} onChange={e=>setImageUrl(e.target.value)} placeholder="https://..." className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <div className="grid gap-2">
          <label className="text-sm font-medium">Caption or Claim (optional)</label>
          <textarea value={claimText} onChange={e=>setClaimText(e.target.value)} placeholder="Describe the claim about this image..." className="w-full h-28 border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>

        <div className="flex items-center gap-3">
          <button onClick={onVerify} disabled={loading || !imageUrl.trim()} className="px-4 py-2 rounded-md bg-blue-600 text-white disabled:opacity-50">
            {loading ? 'Verifying...' : 'Verify Image'}
          </button>
          {imageUrl && (
            <a href={imageUrl} target="_blank" rel="noreferrer" className="text-sm text-blue-600 hover:underline">Open image ↗</a>
          )}
        </div>
        {error && <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded">{error}</div>}
      </div>

      {result && (
        <div className="bg-white border rounded-xl shadow p-5 grid gap-4">
          <div className="flex items-center gap-3">
            <div className={`px-2 py-1 rounded text-sm font-semibold ${result.verdict==='FALSE' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
              {result.verdict==='FALSE' ? '🔴 INCORRECT' : '⚠️ UNKNOWN'}
            </div>
            {result.correctiveSource?.url && (
              <a className="text-blue-600 hover:underline" href={result.correctiveSource.url} target="_blank" rel="noreferrer">Reliable Source ↗</a>
            )}
          </div>
          {result.clarification && (
            <div>
              <div className="text-sm font-medium text-gray-500">Clarification</div>
              <p className="mt-1 whitespace-pre-wrap">{result.clarification}</p>
            </div>
          )}
          {result.articles?.length ? (
            <div>
              <div className="text-sm font-medium text-gray-500">Related Debunks</div>
              <ul className="list-disc ml-5">
                {result.articles.map((a,i)=>(
                  <li key={i}><a className="text-blue-600" href={a.url} target="_blank" rel="noreferrer">{a.site || 'Source'}</a></li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
