import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

const popupElement = document.getElementById('popup')

if (!popupElement) {
  throw new Error('No se encontró el elemento con id="popup"')
}

createRoot(popupElement).render(
  <StrictMode>
    <App />
  </StrictMode>
)
