import { memo, useCallback, useState, useRef } from 'react'
import './BuzzerButton.css'

const PRESS_ANIMATION_MS = 300

interface BuzzerButtonProps {
  onPress?: () => void
}

const BuzzerButton = memo(({ onPress }: BuzzerButtonProps) => {
  const [pressed, setPressed] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const handlePointerDown = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current)

    setPressed(true)
    onPress?.()

    timerRef.current = setTimeout(() => {
      setPressed(false)
      timerRef.current = undefined
    }, PRESS_ANIMATION_MS)
  }, [onPress])

  return (
    <button
      type="button"
      className={`buzzer-button${pressed ? ' buzzer-button--pressed' : ''}`}
      onPointerDown={handlePointerDown}
    >
      {/* The visible label is the accessible name: hiding this span left the button nameless. */}
      <span className="button-outer">
        <span className="button-inner">
          <span>suona l'allarme</span>
        </span>
      </span>
    </button>
  )
})

BuzzerButton.displayName = 'BuzzerButton'

export default BuzzerButton
