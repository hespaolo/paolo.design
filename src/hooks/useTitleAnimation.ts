import { useEffect, useState, useMemo, useCallback, useRef } from 'react'

// Exact frame data from the provided animation sequence
const animationFrames = [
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
  '__________PAOLO.DESIGN__________'
] as const

export const useTitleAnimation = (interval: number = 1000) => {
  const [currentTitle, setCurrentTitle] = useState('')
  const frameIndexRef = useRef(0)

  const memoizedFrames = useMemo(() => animationFrames, [])

  const updateTitle = useCallback(() => {
    setCurrentTitle(memoizedFrames[frameIndexRef.current])
    frameIndexRef.current = (frameIndexRef.current + 1) % memoizedFrames.length
  }, [memoizedFrames])

  useEffect(() => {
    setCurrentTitle(memoizedFrames[0])

    let timer: ReturnType<typeof setInterval> | null = null

    const start = () => {
      if (timer === null) {
        timer = setInterval(updateTitle, interval)
      }
    }

    const stop = () => {
      if (timer !== null) {
        clearInterval(timer)
        timer = null
      }
    }

    // Skip wakeups while the tab is hidden — saves CPU/battery on background tabs.
    const onVisibility = () => {
      if (document.hidden) {
        stop()
      } else {
        start()
      }
    }

    if (!document.hidden) {
      start()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      stop()
    }
  }, [interval, updateTitle, memoizedFrames])

  return { currentTitle }
}