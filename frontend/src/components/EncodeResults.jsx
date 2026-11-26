import { formatNumber, formatSize } from '../format.js'
import StrandPreview from './StrandPreview.jsx'

function Stat({ label, value }) {
  return (
    <div className="stat">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
    </div>
  )
}

function EncodeResults({ result }) {
  return (
    <div className="encode-results">
      <div className="highlight">
        <span className="highlight-value">{result.bits_per_nucleotide}</span>
        <span className="highlight-label">bits per nucleotide</span>
      </div>
      <div className="stats">
        <Stat label="File size" value={formatSize(result.file_size)} />
        <Stat label="Strands" value={formatNumber(result.strand_count)} />
        <Stat label="Strand length" value={`${result.strand_length} nt`} />
        <Stat label="Total nucleotides" value={formatNumber(result.total_nucleotides)} />
      </div>
      <div className="hash">
        <span className="stat-label">SHA-256 of the original file</span>
        <code>{result.sha256}</code>
      </div>
      <StrandPreview strands={result.preview} total={result.strand_count} />
    </div>
  )
}

export default EncodeResults
