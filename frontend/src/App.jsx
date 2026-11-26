import { useEffect, useState } from 'react'
import Header from './components/Header.jsx'
import Section from './components/Section.jsx'
import UploadForm from './components/UploadForm.jsx'
import ImagePreview from './components/ImagePreview.jsx'
import EncodeResults from './components/EncodeResults.jsx'
import ErrorSettings from './components/ErrorSettings.jsx'
import SimulateResults from './components/SimulateResults.jsx'
import DecodeResults from './components/DecodeResults.jsx'
import RecoveredFile from './components/RecoveredFile.jsx'
import ResultsChart from './components/ResultsChart.jsx'
import ResultsTable from './components/ResultsTable.jsx'
import { decode, downloadRecovered, encode, errorMessage, results, simulate } from './api.js'
import { mockResults } from './mock.js'
import { useBackendStatus } from './useBackendStatus.js'
import BackendBanner from './components/BackendBanner.jsx'
import Spinner from './components/Spinner.jsx'
import { MAX_FILE_SIZE } from './format.js'
import './App.css'

function App() {
  const [file, setFile] = useState(null)
  const [redundancy, setRedundancy] = useState(30)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [encodeResult, setEncodeResult] = useState(null)
  const [encoding, setEncoding] = useState(false)
  const [encodeError, setEncodeError] = useState(null)
  const [errorSettings, setErrorSettings] = useState({
    loss: 2,
    substitution: 0.1,
    insertion: 0.05,
    deletion: 0.05,
    seed: 1,
  })
  const [simulateResult, setSimulateResult] = useState(null)
  const [simulating, setSimulating] = useState(false)
  const [simulateError, setSimulateError] = useState(null)
  const [decodeResult, setDecodeResult] = useState(null)
  const [decoding, setDecoding] = useState(false)
  const [decodeError, setDecodeError] = useState(null)
  const [recoveredUrl, setRecoveredUrl] = useState(null)
  const [experimentRows, setExperimentRows] = useState([])
  const backend = useBackendStatus()

  useEffect(() => {
    if (backend.status !== 'up') return
    results()
      .then((rows) => setExperimentRows(Array.isArray(rows) ? rows : []))
      .catch(() => {})
  }, [backend.status])

  const usingExampleData = experimentRows.length === 0
  const chartRows = usingExampleData ? mockResults : experimentRows

  const redundancyValid = redundancy !== '' && redundancy >= 0 && redundancy <= 300
  const canEncode = file !== null && file.size <= MAX_FILE_SIZE && redundancyValid

  const canCorrupt = encodeResult !== null && errorSettings.seed !== ''

  function clearDecode() {
    if (recoveredUrl) URL.revokeObjectURL(recoveredUrl)
    setRecoveredUrl(null)
    setDecodeResult(null)
    setDecodeError(null)
  }

  function clearSimulate() {
    setSimulateResult(null)
    setSimulateError(null)
    clearDecode()
  }

  function clearEncode() {
    setEncodeResult(null)
    setEncodeError(null)
    clearSimulate()
  }

  function handleErrorSettingsChange(settings) {
    setErrorSettings(settings)
    clearSimulate()
  }

  async function handleDecode() {
    setDecoding(true)
    clearDecode()
    try {
      const result = await decode({ job_id: encodeResult.job_id, loss: errorSettings.loss / 100 })
      if (result.success) {
        const blob = await downloadRecovered(result.download_url, file)
        const typed = new Blob([blob], { type: file.type || 'application/octet-stream' })
        setRecoveredUrl(URL.createObjectURL(typed))
      }
      setDecodeResult(result)
    } catch (err) {
      setDecodeError(errorMessage(err))
    } finally {
      setDecoding(false)
    }
  }

  async function handleCorrupt() {
    setSimulating(true)
    clearSimulate()
    try {
      setSimulateResult(
        await simulate({
          job_id: encodeResult.job_id,
          loss: errorSettings.loss / 100,
          substitution: errorSettings.substitution / 100,
          insertion: errorSettings.insertion / 100,
          deletion: errorSettings.deletion / 100,
          seed: errorSettings.seed,
        }),
      )
    } catch (err) {
      setSimulateError(errorMessage(err))
    } finally {
      setSimulating(false)
    }
  }

  function handleFileChange(newFile) {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setFile(newFile)
    setPreviewUrl(newFile?.type.startsWith('image/') ? URL.createObjectURL(newFile) : null)
    clearEncode()
  }

  function handleRedundancyChange(value) {
    setRedundancy(value)
    clearEncode()
  }

  async function handleEncode() {
    setEncoding(true)
    clearEncode()
    try {
      setEncodeResult(await encode(file, redundancy / 100))
    } catch (err) {
      setEncodeError(errorMessage(err))
    } finally {
      setEncoding(false)
    }
  }

  return (
    <>
      <Header />
      <BackendBanner status={backend.status} onRetry={backend.check} />
      <main className="sections">
        <Section
          step={1}
          title="Upload"
          description="Pick a file and choose how much redundancy to add."
        >
          <UploadForm
            file={file}
            onFileChange={handleFileChange}
            redundancy={redundancy}
            onRedundancyChange={handleRedundancyChange}
            onEncode={handleEncode}
            canEncode={canEncode}
            encoding={encoding}
          />
          {previewUrl && <ImagePreview src={previewUrl} caption="Original" />}
        </Section>
        <Section
          step={2}
          title="Encode results"
          description="How the file was turned into DNA strands."
        >
          {encodeError && <p className="error-box">{encodeError}</p>}
          {encodeResult ? (
            <EncodeResults result={encodeResult} />
          ) : (
            !encodeError && (
              <p className="placeholder">Pick a file and press Encode to see the results.</p>
            )
          )}
        </Section>
        <Section
          step={3}
          title="Simulate errors"
          description="Lose strands and add mutations like a real lab would."
        >
          <ErrorSettings
            settings={errorSettings}
            onChange={handleErrorSettingsChange}
            onCorrupt={handleCorrupt}
            canCorrupt={canCorrupt}
            corrupting={simulating}
          />
          {simulateError && <p className="error-box">{simulateError}</p>}
          {simulateResult && (
            <SimulateResults result={simulateResult} />
          )}
        </Section>
        <Section
          step={4}
          title="Decode results"
          description="Try to recover the original file from the damaged DNA."
        >
          <button
            type="button"
            className="button primary"
            onClick={handleDecode}
            disabled={!simulateResult || decoding}
          >
            {decoding ? (
              <>
                <Spinner /> Decoding…
              </>
            ) : (
              'Decode'
            )}
          </button>
          {!simulateResult && !decoding && (
            <p className="field-hint button-hint">Corrupt the DNA first.</p>
          )}
          {decodeError && <p className="error-box">{decodeError}</p>}
          {decodeResult && <DecodeResults result={decodeResult} />}
          {recoveredUrl && (
            <RecoveredFile
              originalUrl={previewUrl}
              recoveredUrl={recoveredUrl}
              filename={encodeResult.filename}
            />
          )}
        </Section>
        <Section
          step={5}
          title="Experiment results"
          description="How often the file comes back perfectly at each redundancy level."
        >
          {usingExampleData && (
            <p className="example-note">
              Example data. The real numbers appear here once the experiment sweep has run.
            </p>
          )}
          <ResultsChart rows={chartRows} />
          <ResultsTable rows={chartRows} />
        </Section>
      </main>
    </>
  )
}

export default App
