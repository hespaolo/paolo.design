import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Suspense, lazy, memo, useEffect } from 'react'
import Navigation from './components/Navigation'
import SecondaryNavbar from './components/SecondaryNavbar'
import AnimatedTitle from './components/AnimatedTitle'
import ErrorBoundary from './components/ErrorBoundary'
import './App.css'

// Lazy load pages with Three.js components
const Home = lazy(() => import('./pages/Home'))
const Match = lazy(() => import('./pages/Match'))
const World = lazy(() => import('./pages/World'))

// Optimized loading component
const LoadingFallback = memo(() => (
  <div style={{ 
    display: 'flex', 
    justifyContent: 'center', 
    alignItems: 'center', 
    height: '100vh', 
    color: 'white', 
    fontSize: '18px',
    background: '#000'
  }}>
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '1rem'
    }}>
      <div style={{
        width: '40px',
        height: '40px',
        border: 'var(--stroke)',
        borderTop: '3px solid white',
        borderRadius: '50%',
        animation: 'spin 1s linear infinite'
      }} />
      <span>Loading...</span>
    </div>
  </div>
))

LoadingFallback.displayName = 'LoadingFallback'

const App = memo(() => {
  useEffect(() => {
    // Global WebGL context loss handling
    const handleContextLost = (event: Event) => {
      event.preventDefault()
      console.warn('Global WebGL context lost detected')
    }

    const handleContextRestored = () => {
      console.log('Global WebGL context restored')
      // Force a page refresh to ensure everything is properly restored
      window.location.reload()
    }

    // Listen for global WebGL context events
    document.addEventListener('webglcontextlost', handleContextLost, { passive: false })
    document.addEventListener('webglcontextrestored', handleContextRestored, { passive: true })

    return () => {
      document.removeEventListener('webglcontextlost', handleContextLost)
      document.removeEventListener('webglcontextrestored', handleContextRestored)
    }
  }, [])

  return (
    <ErrorBoundary>
      <Router>
        <div className="app">
          <AnimatedTitle />
          <Navigation />
          <SecondaryNavbar />
          <Suspense fallback={<LoadingFallback />}>
            <Routes>
              <Route path="/" element={<Navigate to="/home" replace />} />
              <Route path="/home" element={<Home />} />
              <Route path="/match" element={<Match />} />
              <Route path="/world" element={<World />} />
            </Routes>
          </Suspense>
        </div>
      </Router>
    </ErrorBoundary>
  )
})

App.displayName = 'App'

export default App
