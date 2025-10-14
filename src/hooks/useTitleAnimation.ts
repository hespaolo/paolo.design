import { useEffect, useState, useCallback, useRef, useMemo } from 'react'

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
  const [currentTitle, setCurrentTitle] = useState<string>(animationFrames[0])
  const frameIndexRef = useRef(0)
  const intervalRef = useRef<number | null>(null)

  const updateTitle = useCallback(() => {
    const newIndex = (frameIndexRef.current + 1) % animationFrames.length
    const newTitle = animationFrames[newIndex]
    
    // Only update if the title actually changed
    if (newTitle !== currentTitle) {
      frameIndexRef.current = newIndex
      setCurrentTitle(newTitle)
    }
  }, [currentTitle])

  useEffect(() => {
    // Clear any existing interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
    }
    
    // Set up new interval
    intervalRef.current = window.setInterval(updateTitle, interval)
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [interval, updateTitle])

  // Memoize the return value to prevent unnecessary re-renders
  return useMemo(() => ({ currentTitle }), [currentTitle])
}