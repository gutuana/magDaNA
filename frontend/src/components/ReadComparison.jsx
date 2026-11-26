import { alignStrands, countErrors } from '../align.js'

const ERROR_NAMES = {
  substitution: ['substitution', 'substitutions'],
  insertion: ['insertion', 'insertions'],
  deletion: ['deletion', 'deletions'],
}

function describe(counts) {
  const parts = Object.entries(counts)
    .filter(([, count]) => count > 0)
    .map(([type, count]) => `${count} ${ERROR_NAMES[type][count === 1 ? 0 : 1]}`)
  return parts.length ? parts.join(', ') : 'no errors'
}

function Row({ label, steps, side }) {
  return (
    <div className="strand-row">
      <span className="read-label">{label}</span>
      <span className="strand">
        {steps.map((step, i) => {
          const base = step[side]
          const marked = step.type !== 'match'
          const className = [
            'base',
            base ? `base-${base}` : 'gap',
            marked ? `mark mark-${step.type}` : '',
          ].join(' ')
          return (
            <span key={i} className={className}>
              {base ?? '-'}
            </span>
          )
        })}
      </span>
    </div>
  )
}

function ReadComparison({ original, corrupted, index }) {
  const steps = alignStrands(original, corrupted)
  return (
    <div className="read-comparison">
      <span className="stat-label">
        Read {index}: {describe(countErrors(steps))}
      </span>
      <div className="strand-list">
        <Row label="Original" steps={steps} side="original" />
        <Row label="Read" steps={steps} side="read" />
      </div>
    </div>
  )
}

export default ReadComparison
