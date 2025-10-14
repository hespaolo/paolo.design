import { useEffect, memo, useRef } from 'react'
import { useTitleAnimation } from '../hooks/useTitleAnimation'

const AnimatedTitle = memo(() => {
  const { currentTitle } = useTitleAnimation(1000)
  const lastTitleRef = useRef<string>('')

  useEffect(() => {
    // Only update title if it actually changed to prevent unnecessary reflows
    if (currentTitle !== lastTitleRef.current) {
      lastTitleRef.current = currentTitle
      // Use requestAnimationFrame to batch DOM updates and prevent forced reflows
      requestAnimationFrame(() => {
        document.title = currentTitle
      })
    }
  }, [currentTitle])

  return null
})

AnimatedTitle.displayName = 'AnimatedTitle'

export default AnimatedTitle



