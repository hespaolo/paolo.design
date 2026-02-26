import { memo, useCallback, useState, useRef } from 'react'
import './BuzzerButton.css'

const PRESS_ANIMATION_MS = 300

interface BuzzerButtonProps {
  onPress?: () => void
  size?: number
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
      style={{ fontSize: 'clamp(0.875rem, 2vw, 1.25rem)' }}
    >
      <span className="button-outer" aria-hidden>
        <span className="button-inner">
          <span>suona l'allarme</span>
        </span>
      </span>
    </button>
  )
})

BuzzerButton.displayName = 'BuzzerButton'

export default BuzzerButton
