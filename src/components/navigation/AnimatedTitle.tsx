import { memo, useEffect, useRef } from 'react'

// Sliding "PAOLO.DESIGN" frames — runs continuously (foreground + background)
// and takes over the tab title as soon as the component mounts. Prerender visits
// skip the animation entirely, keeping the title search engines and AI crawlers
// read intact.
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
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const frameIndexRef = useRef(0)

  useEffect(() => {
    // Prerender visits never see the animation — they must record the real
    // Helmet title.
    if (typeof window !== 'undefined' && window.location.search.includes('prerender=1')) {
      return
    }

    timerRef.current = setInterval(() => {
      document.title = ANIMATION_FRAMES[frameIndexRef.current]
      frameIndexRef.current = (frameIndexRef.current + 1) % ANIMATION_FRAMES.length
    }, FRAME_INTERVAL_MS)

    return () => {
      if (timerRef.current !== null) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
    }
  }, [])

  return null
})

AnimatedTitle.displayName = 'AnimatedTitle'

export default AnimatedTitle
