import { useEffect, memo } from 'react'
import { useTitleAnimation } from '../hooks/useTitleAnimation.ts'

const AnimatedTitle = memo(() => {
  const { currentTitle } = useTitleAnimation(1000)

  useEffect(() => {
    document.title = currentTitle
  }, [currentTitle])

  return null // This component doesn't render anything visible
})

AnimatedTitle.displayName = 'AnimatedTitle'

export default AnimatedTitle









