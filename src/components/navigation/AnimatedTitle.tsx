import { memo, useEffect, useRef } from 'react'

// Sliding "PAOLO.DESIGN" frames — runs only while the tab is hidden, so the
// foreground title remains whatever react-helmet-async set for the active route.
// This keeps the playful "come back!" effect without polluting the title that
// search engines and AI crawlers actually read.
const ANIMATION_FRAMES = [
  '__________PAOLO.DESIGN__________',
  '_________PAOLO.DESIGN___________',
  '________PAOLO.DESIGN____________',
  '_______PAOLO.DESIGN_____________',
  '______PAOLO.DESIGN______________',
  '_____PAOLO.DESIGN_______________',
  '____PAOLO.DESIGN________________',
  '___PAOLO.DESIGN_________________',
  '__PAOLO.DESIGN__________________',
  '_PAOLO.DESIGN___________________',
  'AOLO.DESIGN____________________P',
  'OLO.DESIGN____________________PA',
  'LO.DESIGN____________________PAO',
  'O.DESIGN____________________PAOL',
  '.DESIGN____________________PAOLO',
  'DESIGN____________________PAOLO.',
  'ESIGN____________________PAOLO.D',
  'SIGN____________________PAOLO.DE',
  'IGN____________________PAOLO.DES',
  'GN____________________PAOLO.DESI',
  'N____________________PAOLO.DESIG',
  '____________________PAOLO.DESIGN',
  '___________________PAOLO.DESIGN_',
  '__________________PAOLO.DESIGN__',
  '_________________PAOLO.DESIGN___',
  '________________PAOLO.DESIGN____',
  '_______________PAOLO.DESIGN_____',
  '______________PAOLO.DESIGN______',
  '_____________PAOLO.DESIGN_______',
  '____________PAOLO.DESIGN________',
  '___________PAOLO.DESIGN_________',
  '__________PAOLO.DESIGN__________',
] as const

const FRAME_INTERVAL_MS = 1000

const AnimatedTitle = memo(() => {
  const savedTitleRef = useRef<string>('')
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const frameIndexRef = useRef(0)

  useEffect(() => {
    // Crawlers / prerender visits never see the animation — they must record
    // the real Helmet title.
    if (typeof window !== 'undefined' && window.location.search.includes('prerender=1')) {
      return
    }

    const start = () => {
      if (timerRef.current !== null) return
      savedTitleRef.current = document.title
      frameIndexRef.current = 0
      timerRef.current = setInterval(() => {
        document.title = ANIMATION_FRAMES[frameIndexRef.current]
        frameIndexRef.current = (frameIndexRef.current + 1) % ANIMATION_FRAMES.length
      }, FRAME_INTERVAL_MS)
    }

    const stop = () => {
      if (timerRef.current !== null) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
      if (savedTitleRef.current) {
        document.title = savedTitleRef.current
      }
    }

    const onVisibility = () => {
      if (document.hidden) {
        start()
      } else {
        stop()
      }
    }

    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      stop()
    }
  }, [])

  return null
})

AnimatedTitle.displayName = 'AnimatedTitle'

export default AnimatedTitle
