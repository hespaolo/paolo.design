import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { memo, useEffect } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import Navigation from './components/navigation/Navigation'
import SecondaryNavbar from './components/navigation/SecondaryNavbar'
import AnimatedTitle from './components/navigation/AnimatedTitle'
// import AlphaBanner from './components/common/AlphaBanner'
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

// Animated wrapper component for routes
const AnimatedRouteWrapper = memo(({ children, routeKey }: { children: ReactNode; routeKey: string }) => {
  return (
    <motion.div
      key={routeKey}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      style={routeKey === 'home' ? { position: 'relative', zIndex: tokens.layout.zIndex.base } : undefined}
    >
      {children}
    </motion.div>
  )
})

AnimatedRouteWrapper.displayName = 'AnimatedRouteWrapper'

const AnimatedRoutes = memo(() => {
  const location = useLocation()

  return (
    <Routes location={location}>
      <Route path="/" element={<Navigate to="/home" replace />} />
      <Route 
        path="/home" 
        element={
          <AnimatedRouteWrapper routeKey="home">
            <Home />
          </AnimatedRouteWrapper>
        } 
      />
      <Route 
        path="/match" 
        element={
          <AnimatedRouteWrapper routeKey="match">
            <Match />
          </AnimatedRouteWrapper>
        } 
      />
      <Route 
        path="/world" 
        element={
          <AnimatedRouteWrapper routeKey="world">
            <World />
          </AnimatedRouteWrapper>
        } 
      />
      <Route 
        path="*" 
        element={
          <AnimatedRouteWrapper routeKey="not-found">
            <NotFound />
          </AnimatedRouteWrapper>
        } 
      />
    </Routes>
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
            {/* <AlphaBanner /> */}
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
