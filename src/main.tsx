import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { preloadCriticalAssets } from './utils/preload'

// Preload critical assets for better performance (non-blocking)
preloadCriticalAssets()

// Render immediately to ensure mount-time CSS transitions fire reliably
createRoot(document.getElementById('root')!).render(<App />)
