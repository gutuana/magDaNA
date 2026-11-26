import { formatNumber } from '../format.js'

function DecodeResults({ result }) {
  const { success, recovered_chunks, chunk_count, rejected_reads } = result
  const percent = chunk_count ? (recovered_chunks / chunk_count) * 100 : 0
  const hashesMatch = success && result.sha256_recovered === result.sha256_original

  return (
    <div className="decode-results">
      <div className={`verdict ${success ? 'verdict-ok' : 'verdict-fail'}`}>
        <span className="verdict-icon">{success ? '✅' : '❌'}</span>
        <div>
          <span className="verdict-title">{success ? 'File recovered' : 'Recovery failed'}</span>
          <p className="verdict-text">
            {success
              ? 'Every chunk was rebuilt and the file is identical to the original.'
              : 'Too much DNA was lost or damaged. Try more redundancy or fewer errors.'}
          </p>
        </div>
      </div>

      <div className="progress-block">
        <div className="progress-top">
          <span className="stat-label">Chunks recovered</span>
          <span className="progress-count">
            {formatNumber(recovered_chunks)} / {formatNumber(chunk_count)}
          </span>
        </div>
        <div className="progress-bar">
          <div
            className={`progress-fill ${success ? 'fill-ok' : 'fill-fail'}`}
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <div className="stats">
        <div className="stat">
          <span className="stat-label">Reads rejected</span>
          <span className="stat-value">{formatNumber(rejected_reads)}</span>
        </div>
        <div className="stat">
          <span className="stat-label">SHA-256 match</span>
          <span className="stat-value">{hashesMatch ? 'Yes' : 'No'}</span>
        </div>
      </div>

      <div className="hash">
        <span className="stat-label">SHA-256 of the original file</span>
        <code>{result.sha256_original}</code>
      </div>
      <div className="hash">
        <span className="stat-label">SHA-256 of the recovered file</span>
        <code className={hashesMatch ? 'hash-ok' : 'hash-fail'}>
          {result.sha256_recovered ?? 'No file was recovered'}
        </code>
      </div>
    </div>
  )
}

export default DecodeResults
