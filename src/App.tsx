import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { memo, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Navigation from './components/Navigation'
import SecondaryNavbar from './components/SecondaryNavbar'
import AnimatedTitle from './components/AnimatedTitle'
import ErrorBoundary from './components/ErrorBoundary'
import { ExpansionProvider } from './contexts/ExpansionContext'
import './App.css'
import { useI18n } from './i18n'

// Eager imports to avoid Suspense hanging during initial load
import Home from './pages/Home'
import Match from './pages/Match'
import World from './pages/World'

// Optimized loading component
const LoadingFallback = memo(() => {
  const { t } = useI18n()
  return (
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
        <span>{t('common.loading')}</span>
      </div>
    </div>
  )
})

LoadingFallback.displayName = 'LoadingFallback'

const AnimatedRoutes = memo(() => {
  const location = useLocation()

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Navigate to="/match" replace />} />
        <Route
          path="/home"
          element={
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              style={{ position: 'relative', zIndex: 1 }}
            >
              <Home />
            </motion.div>
          }
        />
        <Route
          path="/match"
          element={
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <Match />
            </motion.div>
          }
        />
        <Route
          path="/world"
          element={
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <World />
            </motion.div>
          }
        />
      </Routes>
    </AnimatePresence>
  )
})

AnimatedRoutes.displayName = 'AnimatedRoutes'

const App = memo(() => {
  useEffect(() => {
    // Removed global WebGL context listeners to avoid interfering with initial render
  }, [])

  return (
    <ErrorBoundary>
      <ExpansionProvider>
        <Router>
          <div className="app">
            <AnimatedTitle />
            <Navigation />
            <SecondaryNavbar />
            <AnimatedRoutes />
          </div>
        </Router>
      </ExpansionProvider>
    </ErrorBoundary>
  )
})

App.displayName = 'App'

export default App
