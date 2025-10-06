import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { Suspense, lazy } from 'react'
import Navigation from './components/Navigation'
import AnimatedTitle from './components/AnimatedTitle'
import './App.css'

// Lazy load pages with Three.js components
const Home = lazy(() => import('./pages/Home'))
const Match = lazy(() => import('./pages/Match'))
const World = lazy(() => import('./pages/World'))

function App() {
  return (
    <Router>
      <div className="app">
        <AnimatedTitle />
        <Navigation />
        <Suspense fallback={<div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          height: '100vh', 
          color: 'white', 
          fontSize: '18px' 
        }}>Loading...</div>}>
          <Routes>
            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route path="/home" element={<Home />} />
            <Route path="/match" element={<Match />} />
            <Route path="/world" element={<World />} />
          </Routes>
        </Suspense>
      </div>
    </Router>
  )
}

export default App
