import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { memo, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Navigation from './components/navigation/Navigation'
import SecondaryNavbar from './components/navigation/SecondaryNavbar'
import AnimatedTitle from './components/navigation/AnimatedTitle'
import ErrorBoundary from './components/common/ErrorBoundary'
import { ExpansionProvider } from './contexts/ExpansionContext'
import tokens from './utils/designTokens'
import './App.css'
import { useI18n } from './i18n'

// Eager imports to avoid Suspense hanging during initial load
import Home from './pages/Home'
import Match from './pages/Match'
import World from './pages/World'
import NotFound from './pages/NotFound'

// Optimized loading component
const LoadingFallback = memo(() => {
  const { t } = useI18n()
  return (
    <div style={{ 
      display: 'flex', 
      justifyContent: 'center', 
      alignItems: 'center', 
      height: '100vh', 
      color: tokens.color.base.white, 
      fontSize: tokens.typography.fontSize.lg,
      background: tokens.color.base.black
    }}>
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: tokens.spacing.scale['5']
      }}>
        <div style={{
          width: tokens.spacing.scale['12'],
          height: tokens.spacing.scale['12'],
          border: 'var(--stroke)',
          borderTop: `${tokens.border.width.thick} solid ${tokens.color.base.white}`,
          borderRadius: tokens.border.radius.circle,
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

  // Render route component based on pathname - AnimatePresence tracks these directly
  const getRouteComponent = () => {
    const path = location.pathname
    
    if (path === '/home') {
      return (
        <motion.div 
          key="home"
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          style={{ position: 'relative', zIndex: tokens.layout.zIndex.base }}
        >
          <Home />
        </motion.div>
      )
    }
    
    if (path === '/match') {
      return (
        <motion.div 
          key="match"
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Match />
        </motion.div>
      )
    }
    
    if (path === '/world') {
      return (
        <motion.div 
          key="world"
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          <World />
        </motion.div>
      )
    }
    
    return (
      <motion.div 
        key="not-found"
        initial={{ opacity: 0 }} 
        animate={{ opacity: 1 }} 
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
      >
        <NotFound />
      </motion.div>
    )
  }

  return (
    <>
      <Routes location={location}>
        <Route path="/" element={<Navigate to="/match" replace />} />
      </Routes>
      <AnimatePresence mode="popLayout" initial={false}>
        {getRouteComponent()}
      </AnimatePresence>
    </>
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
