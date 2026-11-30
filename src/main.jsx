import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import "@fontsource-variable/fredoka";
import "@fontsource-variable/dm-sans";
import './index.css'
import "./booth.css";
import "./guest.css";
import "./admin.css";
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
