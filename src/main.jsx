import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { reportReactError } from './monitoring.js'

createRoot(document.getElementById('root'), {
  onUncaughtError: reportReactError,
  onCaughtError: reportReactError,
}).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
