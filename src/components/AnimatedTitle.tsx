import { useEffect } from 'react'
import { useTitleAnimation } from '../hooks/useTitleAnimation'

const AnimatedTitle = () => {
  const { currentTitle } = useTitleAnimation(1000)

  useEffect(() => {
    document.title = currentTitle
  }, [currentTitle])

  return null // This component doesn't render anything visible
}

export default AnimatedTitle









