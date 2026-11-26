import ImagePreview from './ImagePreview.jsx'

function RecoveredFile({ originalUrl, recoveredUrl, filename }) {
  return (
    <div className="recovered-file">
      {originalUrl && (
        <div className="image-comparison">
          <ImagePreview src={originalUrl} caption="Original" />
          <ImagePreview src={recoveredUrl} caption="Decoded from DNA" />
        </div>
      )}
      <a className="button primary download-button" href={recoveredUrl} download={filename}>
        Download recovered file
      </a>
    </div>
  )
}

export default RecoveredFile
