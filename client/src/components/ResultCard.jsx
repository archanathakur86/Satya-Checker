export default function ResultCard({
  verdict = 'UNKNOWN',
  claimText = '',
  clarification = '',
  reliableUrl = '',
  reliableTitle = 'Reliable Source',
}) {
  const isFalse = verdict === 'FALSE'
  const isTrue = verdict === 'TRUE'

  const header = isFalse
    ? { color: 'bg-red-600', icon: '🔴', text: 'INCORRECT' }
    : isTrue
    ? { color: 'bg-green-600', icon: '🟢', text: 'LIKELY TRUE' }
    : { color: 'bg-yellow-500', icon: '🟡', text: 'UNSURE' }

  return (
    <div className="rounded-lg border shadow bg-white overflow-hidden">
      <div className={`${header.color} text-white px-4 py-3 text-lg font-semibold flex items-center gap-2`}>
        <span role="img" aria-label="status">{header.icon}</span>
        {header.text}
      </div>

      <div className="p-4 space-y-4">
        {claimText ? (
          <div>
            <div className="text-sm font-medium text-gray-500">User's Claim</div>
            <p className="mt-1 whitespace-pre-wrap">{claimText}</p>
          </div>
        ) : null}

        {isFalse ? (
          <div>
            <h3 className="text-base font-semibold">The Correct Information:</h3>
            {clarification ? (
              <p className="mt-1 whitespace-pre-wrap">{clarification}</p>
            ) : (
              <p className="mt-1 text-gray-600">A concise correction is not available.</p>
            )}
          </div>
        ) : (
          <p className="text-gray-700">{isTrue ? 'Trusted sources match this claim.' : 'No clear debunk or confirmation found.'}</p>
        )}

        {reliableUrl ? (
          <div>
            <a
              className="inline-flex items-center gap-2 text-blue-600 hover:underline"
              href={reliableUrl}
              target="_blank"
              rel="noreferrer"
            >
              {reliableTitle}
              <span aria-hidden>↗</span>
            </a>
          </div>
        ) : null}
      </div>
    </div>
  )
}
