import { useRef, useState } from 'react'
import { exportStatsJson, importStatsJson } from '../store/stats'
import './ImportExport.css'

/**
 * Manual backup story for a static site: localStorage is per-browser and
 * per-device, and one cleared cache away from gone.
 */
export default function ImportExport({ onImport, onReset }) {
  const fileInputRef = useRef(null)
  const [message, setMessage] = useState(null)

  function handleExport() {
    const json = exportStatsJson()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `footsteps-stats-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleImportClick() {
    fileInputRef.current?.click()
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const stats = importStatsJson(text)
      onImport(stats.attempts)
      setMessage(`Imported ${stats.attempts.length} attempts.`)
    } catch (err) {
      setMessage(`Import failed: ${err.message}`)
    } finally {
      e.target.value = ''
    }
  }

  function handleReset() {
    if (window.confirm('Clear all recorded stats? This cannot be undone (export first if you want a backup).')) {
      onReset()
      setMessage('Stats cleared.')
    }
  }

  return (
    <div className="import-export">
      <button type="button" onClick={handleExport}>
        Export JSON
      </button>
      <button type="button" onClick={handleImportClick}>
        Import JSON
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />
      <button type="button" className="reset-button" onClick={handleReset}>
        Clear stats
      </button>
      {message && <span className="import-export-message">{message}</span>}
    </div>
  )
}
