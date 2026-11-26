import { useState } from 'react'
import Header from './components/Header.jsx'
import Section from './components/Section.jsx'
import UploadForm from './components/UploadForm.jsx'
import ImagePreview from './components/ImagePreview.jsx'
import './App.css'

function App() {
  const [file, setFile] = useState(null)
  const [redundancy, setRedundancy] = useState(10)
  const [previewUrl, setPreviewUrl] = useState(null)

  function handleFileChange(newFile) {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setFile(newFile)
    setPreviewUrl(newFile?.type.startsWith('image/') ? URL.createObjectURL(newFile) : null)
  }

  return (
    <>
      <Header />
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
            onRedundancyChange={setRedundancy}
          />
          {previewUrl && <ImagePreview src={previewUrl} caption="Original" />}
        </Section>
        <Section
          step={2}
          title="Encode results"
          description="How the file was turned into DNA strands."
        >
          <p className="placeholder">Encoding stats and strand preview go here.</p>
        </Section>
        <Section
          step={3}
          title="Simulate errors"
          description="Lose strands and add mutations like a real lab would."
        >
          <p className="placeholder">Error sliders and corrupted reads go here.</p>
        </Section>
        <Section
          step={4}
          title="Decode results"
          description="Try to recover the original file from the damaged DNA."
        >
          <p className="placeholder">Recovery result and decoded file go here.</p>
        </Section>
      </main>
    </>
  )
}

export default App
