import Header from './components/Header.jsx'
import Section from './components/Section.jsx'
import './App.css'

function App() {
  return (
    <>
      <Header />
      <main className="sections">
        <Section
          step={1}
          title="Upload"
          description="Pick a file and choose how much redundancy to add."
        >
          <p className="placeholder">File picker and redundancy input go here.</p>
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
