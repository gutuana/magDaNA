import Spinner from './Spinner.jsx'

const SLIDERS = [
  {
    key: 'loss',
    label: 'Strand loss',
    hint: 'Whole strands that never get read.',
    max: 50,
    step: 1,
  },
  {
    key: 'substitution',
    label: 'Substitution',
    hint: 'A letter is read as a different letter.',
    max: 5,
    step: 0.05,
  },
  {
    key: 'insertion',
    label: 'Insertion',
    hint: 'An extra letter appears in a read.',
    max: 5,
    step: 0.05,
  },
  {
    key: 'deletion',
    label: 'Deletion',
    hint: 'A letter goes missing from a read.',
    max: 5,
    step: 0.05,
  },
]

function formatPercent(value, step) {
  return `${Number(value.toFixed(step < 1 ? 2 : 0))}%`
}

function ErrorSettings({ settings, onChange, onCorrupt, canCorrupt, corrupting }) {
  function update(key, value) {
    onChange({ ...settings, [key]: value })
  }

  return (
    <div className="error-settings">
      <div className="sliders">
        {SLIDERS.map(({ key, label, hint, max, step }) => (
          <div key={key} className="slider-field">
            <div className="slider-top">
              <label className="field-label" htmlFor={key}>
                {label}
              </label>
              <span className="slider-value">{formatPercent(settings[key], step)}</span>
            </div>
            <input
              id={key}
              className="slider"
              type="range"
              min="0"
              max={max}
              step={step}
              value={settings[key]}
              onChange={(event) => update(key, Number(event.target.value))}
            />
            <p className="field-hint">{hint}</p>
          </div>
        ))}
      </div>

      <div className="field seed-field">
        <label className="field-label" htmlFor="seed">
          Random seed
        </label>
        <input
          id="seed"
          className="number-input"
          type="number"
          min="0"
          step="1"
          value={settings.seed}
          onChange={(event) =>
            update('seed', event.target.value === '' ? '' : Number(event.target.value))
          }
        />
        <p className="field-hint">The same seed gives the same errors, so runs can be repeated.</p>
      </div>

      <div>
        <button
          type="button"
          className="button primary"
          onClick={onCorrupt}
          disabled={!canCorrupt || corrupting}
        >
          {corrupting ? (
            <>
              <Spinner /> Corrupting…
            </>
          ) : (
            'Corrupt it'
          )}
        </button>
        {!canCorrupt && !corrupting && (
          <p className="field-hint button-hint">Encode a file first.</p>
        )}
      </div>
    </div>
  )
}

export default ErrorSettings
