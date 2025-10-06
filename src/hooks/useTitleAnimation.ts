import { useEffect, useState } from 'react'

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
]

export const useTitleAnimation = (interval: number = 1000) => {
  const [currentTitle, setCurrentTitle] = useState('')

  useEffect(() => {
    let frameIndex = 0
    
    const timer = setInterval(() => {
      // Use the exact frame from the animation sequence
      setCurrentTitle(animationFrames[frameIndex])
      
      // Move to next frame, looping back to start
      frameIndex = (frameIndex + 1) % animationFrames.length
    }, interval)

    return () => clearInterval(timer)
  }, [interval])

  return { currentTitle }
}