import { useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { getPageType, isStandaloneMatch, shouldHideChrome } from '../utils/routeState'

export function useRoutePageState() {
  const location = useLocation()

  return useMemo(() => {
    const standalone = isStandaloneMatch(location.search)

    return {
      location,
      standalone,
      pageType: getPageType(location.pathname, location.search),
      hideChrome: shouldHideChrome(location.pathname, location.search),
    }
  }, [location])
}
