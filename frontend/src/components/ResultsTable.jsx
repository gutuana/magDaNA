import { bestScore, errorLabel, sortRows, trimPercent } from '../experiments.js'

function ResultsTable({ rows }) {
  const best = bestScore(rows)

  return (
    <div className="results-table-block">
      {best && (
        <div className="best-score">
          <span className="highlight-value">{best.bits_per_nucleotide}</span>
          <div>
            <span className="highlight-label">bits per nucleotide with zero decode errors</span>
            <p className="field-hint">
              Best setting: {trimPercent(best.redundancy)} redundancy, {errorLabel(best)}, all{' '}
              {best.trials} trials recovered.
            </p>
          </div>
        </div>
      )}

      <div className="table-scroll">
        <table className="results-table">
          <thead>
            <tr>
              <th>Errors</th>
              <th className="num">Redundancy</th>
              <th className="num">Bits / nt</th>
              <th className="num">Recovered</th>
              <th className="num">Success</th>
            </tr>
          </thead>
          <tbody>
            {sortRows(rows).map((row, i) => {
              const perfect = row.successes === row.trials
              return (
                <tr key={i} className={row === best ? 'best-row' : ''}>
                  <td>{errorLabel(row)}</td>
                  <td className="num">{trimPercent(row.redundancy)}</td>
                  <td className="num">{row.bits_per_nucleotide}</td>
                  <td className="num">
                    {row.successes} / {row.trials}
                  </td>
                  <td className="num">
                    <span className={perfect ? 'pill pill-ok' : 'pill pill-fail'}>
                      {perfect ? '✓ ' : ''}
                      {Math.round((row.successes / row.trials) * 100)}%
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ResultsTable
