import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import App from './App.jsx'
import './index.css'

/** Lindungi privasi token invoice (?t=...) & route admin agar tidak tercatat ke analitik. */
function sanitizeTelemetryEvent(event) {
  if (!event?.url) return event
  try {
    const parsed = new URL(event.url)
    if (parsed.pathname.startsWith('/admin')) return null
    if (parsed.searchParams.has('t')) {
      parsed.searchParams.delete('t')
      return { ...event, url: parsed.toString() }
    }
  } catch {
    // Biarkan event standar bila URL tidak dapat diparse
  }
  return event
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Analytics beforeSend={sanitizeTelemetryEvent} />
      <SpeedInsights beforeSend={sanitizeTelemetryEvent} />
    </BrowserRouter>
  </React.StrictMode>
)
