import Spinner from './Spinner.jsx'
import { MAX_FILE_SIZE, formatSize } from '../format.js'

function UploadForm({
  file,
  onFileChange,
  redundancy,
  onRedundancyChange,
  onEncode,
  canEncode,
  encoding,
}) {
  const tooBig = file && file.size > MAX_FILE_SIZE

  function handleFile(event) {
    onFileChange(event.target.files[0] ?? null)
  }

  function handleRedundancy(event) {
    onRedundancyChange(event.target.value === '' ? '' : Number(event.target.value))
  }

  return (
    <div className="upload-form">
      <div className="field">
        <span className="field-label">File</span>
        <label className="file-picker">
          <input type="file" onChange={handleFile} />
          <span className="button">Choose file</span>
          <span className="file-name">
            {file ? `${file.name} (${formatSize(file.size)})` : 'No file selected'}
          </span>
        </label>
        {tooBig && (
          <p className="field-error">This file is larger than 50 KB. Pick a smaller one.</p>
        )}
      </div>

      <div className="field">
        <label className="field-label" htmlFor="redundancy">
          Redundancy %
        </label>
        <input
          id="redundancy"
          className="number-input"
          type="number"
          min="0"
          max="300"
          step="5"
          value={redundancy}
          onChange={handleRedundancy}
        />
        <p className="field-hint">
          Extra strands added so the file survives errors. 30% recovers every time with light errors.
        </p>
      </div>

      <div className="form-actions">
        <button
          type="button"
          className="button primary"
          onClick={onEncode}
          disabled={!canEncode || encoding}
        >
          {encoding ? (
            <>
              <Spinner /> Encoding…
            </>
          ) : (
            'Encode to DNA'
          )}
        </button>
      </div>
    </div>
  )
}

export default UploadForm
