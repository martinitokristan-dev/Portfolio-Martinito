import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/tektur'
import '@fontsource/chakra-petch/400.css'
import '@fontsource/chakra-petch/600.css'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
