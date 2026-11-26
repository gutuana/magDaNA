import { bestPerSetting, errorLabel, sortRows, trimPercent } from '../experiments.js'

function ResultsTable({ rows }) {
  const scores = bestPerSetting(rows)
  const bestRows = new Set(scores.map((score) => score.best).filter(Boolean))

  return (
    <div className="results-table-block">
      <div className="scores">
        <span className="stat-label">
          Bits per nucleotide with zero decode errors (lowest redundancy where every trial recovered
          the file)
        </span>
        <div className="score-tiles">
          {scores.map(({ label, best }) => (
            <div key={label} className="score-tile">
              <span className="score-setting">{label}</span>
              {best ? (
                <>
                  <span className="score-value">{best.bits_per_nucleotide}</span>
                  <span className="score-detail">at {trimPercent(best.redundancy)} redundancy</span>
                </>
              ) : (
                <span className="score-detail">No tested redundancy recovered every trial</span>
              )}
            </div>
          ))}
        </div>
      </div>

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
                <tr key={i} className={bestRows.has(row) ? 'best-row' : ''}>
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
