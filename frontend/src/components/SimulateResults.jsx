import ReadComparison from './ReadComparison.jsx'
import { formatNumber } from '../format.js'

function SimulateResults({ result }) {
  const total = result.reads_count + result.lost_strands
  const lostPercent = total ? ((result.lost_strands / total) * 100).toFixed(1) : '0.0'
  return (
    <div className="simulate-results">
      <div className="stats">
        <div className="stat">
          <span className="stat-label">Reads received</span>
          <span className="stat-value">{formatNumber(result.reads_count)}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Strands lost</span>
          <span className="stat-value">
            {formatNumber(result.lost_strands)} <small>({lostPercent}%)</small>
          </span>
        </div>
      </div>

      {result.examples.length > 0 ? (
        <>
          <div className="legend">
            <span className="legend-item">
              <span className="mark mark-substitution">X</span> Substitution
            </span>
            <span className="legend-item">
              <span className="mark mark-insertion">X</span> Insertion
            </span>
            <span className="legend-item">
              <span className="mark mark-deletion">X</span> Deletion
            </span>
          </div>
          {result.examples.map((example, i) => (
            <ReadComparison
              key={i}
              index={i + 1}
              original={example.original}
              corrupted={example.corrupted}
            />
          ))}
        </>
      ) : (
        <p className="field-hint">None of the received reads had errors.</p>
      )}
    </div>
  )
}

export default SimulateResults
