import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Suspense, lazy, memo } from 'react'
import Navigation from './components/Navigation'
import SecondaryNavbar from './components/SecondaryNavbar'
import AnimatedTitle from './components/AnimatedTitle'
import ErrorBoundary from './components/ErrorBoundary'
import './App.css'

// Lazy load pages with Three.js components - using dynamic imports for better code splitting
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
