import { USE_MOCK } from '../api.js'

function BackendBanner({ status, onRetry }) {
  if (USE_MOCK) {
    return (
      <div className="banner banner-info">
        <strong>Mock mode.</strong> The page uses fake data. Set <code>USE_MOCK</code> to{' '}
        <code>false</code> in <code>src/api.js</code> to use the real backend.
      </div>
    )
  }

  if (status !== 'down') return null

  return (
    <div className="banner banner-error" role="alert">
      <div className="banner-text">
        <strong>The backend is not running.</strong> Encoding, corrupting and decoding won't work
        until it starts. In a second terminal, from the project folder, run:
        <code className="banner-command">
          cd backend && .venv/bin/python -m uvicorn app.main:app --reload --port 8000
        </code>
        <span className="banner-hint">This message disappears by itself a few seconds after it starts.</span>
      </div>
      <button type="button" className="button" onClick={onRetry}>
        Check again
      </button>
    </div>
  )
}

export default BackendBanner
