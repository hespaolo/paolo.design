import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { memo, useEffect, useLayoutEffect } from 'react'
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

// Styled console log for PAOLO.DESIGN
/*
Source - https://stackoverflow.com/a
Posted by Jesus Africano
Retrieved 2026-01-16, License - CC BY-SA 4.0
*/
console.log(
  "%cPAOLO.DESIGN",
  "font-family: 'Futura', 'Futura-Bold', sans-serif; font-weight: bold; font-size: 72px; background: linear-gradient(90deg, #ff0000, #ff7f00, #ffff00, #00ff00, #0000ff, #4b0082, #9400d3); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;"
)

// Eager imports to avoid Suspense hanging during initial load
import Home from './pages/Home'
import Match from './pages/Match'
import World from './pages/World'
import NotFound from './pages/NotFound'
import DesignSystem from './pages/DesignSystem'
import AllarmeRegio from './pages/AllarmeRegio'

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
  const location = useLocation()
  
  // Reset scroll position when navigating to match page
  // This runs before paint to prevent scroll position from being preserved
  useLayoutEffect(() => {
    if (routeKey === 'match' && location.pathname === '/match') {
      // Reset all scroll positions immediately and synchronously
      window.scrollTo(0, 0)
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
    }
  }, [routeKey, location.pathname])
  
  // Additional scroll reset after mount using requestAnimationFrame
  useEffect(() => {
    if (routeKey === 'match' && location.pathname === '/match') {
      const resetScroll = () => {
        window.scrollTo(0, 0)
        document.documentElement.scrollTop = 0
        document.body.scrollTop = 0
      }
      
      // Reset on next frame to catch late browser scroll restoration
      requestAnimationFrame(() => {
        resetScroll()
        // Also reset after a short delay as fallback
        setTimeout(() => resetScroll(), 0)
      })
    }
  }, [routeKey, location.pathname])
  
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
        path="/design-system" 
        element={
          <AnimatedRouteWrapper routeKey="design-system">
            <DesignSystem />
          </AnimatedRouteWrapper>
        } 
      />
      <Route 
        path="/allarme-regio" 
        element={
          <AnimatedRouteWrapper routeKey="allarme-regio">
            <AllarmeRegio />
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

const AppShell = memo(() => {
  const location = useLocation()
  const standalone = new URLSearchParams(location.search).get('standalone') === 'true'
  const hideChrome = !standalone && (location.pathname === '/design-system' || location.pathname === '/allarme-regio')

  return (
    <div className="app">
      {/* <AlphaBanner /> */}
      <AnimatedTitle />
      {!hideChrome && <Navigation />}
      {!hideChrome && <SecondaryNavbar />}
      <AnimatedRoutes />
    </div>
  )
})

AppShell.displayName = 'AppShell'

const App = memo(() => {
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual'
    }
  }, [])
  
  return (
    <ErrorBoundary>
      <ExpansionProvider>
        <Router>
          <AppShell />
        </Router>
      </ExpansionProvider>
    </ErrorBoundary>
  )
})

App.displayName = 'App'

export default App
