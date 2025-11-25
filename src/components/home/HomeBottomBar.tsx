import { memo } from 'react'
import { Link } from 'react-router-dom'
import Button from '../common/Button'
import './HomeBottomBar.css'

interface HomeBottomBarProps {
  leftText: string
  buttonLabel: string
  buttonTo?: string
  onButtonClick?: () => void
  buttonHighlight?: boolean
}

const HomeBottomBar = memo(({ leftText, buttonLabel, buttonTo = '/world', onButtonClick, buttonHighlight = false }: HomeBottomBarProps) => {
  return (
    <div className="home-bottom-bar" role="contentinfo">
      <p className="home-bottom-text">{leftText}</p>
      {onButtonClick ? (
        <Button onClick={onButtonClick} showHighlight={buttonHighlight}>{buttonLabel}</Button>
      ) : (
        <Link to={buttonTo} aria-label={buttonLabel} style={{ textDecoration: 'none' }}>
          <Button showHighlight={buttonHighlight}>{buttonLabel}</Button>
        </Link>
      )}
    </div>
  )}
)

HomeBottomBar.displayName = 'HomeBottomBar'

export default HomeBottomBar
