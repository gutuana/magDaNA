const MAX_FILE_SIZE = 50 * 1024

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024).toFixed(1)} KB`
}

function UploadForm({ file, onFileChange, redundancy, onRedundancyChange }) {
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
          Extra strands added so the file survives errors. 10% is a good start.
        </p>
      </div>
    </div>
  )
}

export default UploadForm
