import Strand from './Strand.jsx'
import { formatNumber } from '../format.js'

const BASES = [
  { letter: 'A', name: 'Adenine' },
  { letter: 'C', name: 'Cytosine' },
  { letter: 'G', name: 'Guanine' },
  { letter: 'T', name: 'Thymine' },
]

function StrandPreview({ strands, total }) {
  return (
    <div className="strand-preview">
      <div className="strand-preview-header">
        <span className="stat-label">
          First {strands.length} of {formatNumber(total)} strands
        </span>
        <div className="legend">
          {BASES.map(({ letter, name }) => (
            <span key={letter} className="legend-item">
              <span className={`base base-${letter}`}>{letter}</span> {name}
            </span>
          ))}
        </div>
      </div>
      <div className="strand-list">
        {strands.map((sequence, i) => (
          <div key={i} className="strand-row">
            <span className="strand-index">{i + 1}</span>
            <Strand sequence={sequence} />
          </div>
        ))}
      </div>
    </div>
  )
}

export default StrandPreview
