import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { preloadImage } from '../../utils/preload'
import { getResponsiveImageProps } from '../../utils/imageVariants'
import { cardImageUrls } from '../../utils/buildSwipeItem'
import { fitsFrame } from '../../utils/imageRatio'
import { useFrameRatio } from '../../hooks/useFrameRatio'
import MediaBackdrop from '../common/MediaBackdrop'
import { useI18n } from '../../i18n'
import type { ExpandOrigin, SwipeItem } from './types'

interface SwipeCardProps {
  item: SwipeItem
  onImageChange?: (index: number) => void
  onExpand?: (origin: ExpandOrigin) => void
}

const SwipeCard = memo(({ item, onImageChange, onExpand }: SwipeCardProps) => {
  const { t } = useI18n()
  const images = useMemo(
    () => cardImageUrls(item),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the image fields matter
    [item.imageUrl, item.imageUrls, item.thumb],
  )
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [loadedImages, setLoadedImages] = useState<Set<number>>(new Set())
  const imageContainerRef = useRef<HTMLDivElement>(null)
  const frameRatio = useFrameRatio(imageContainerRef)
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null)

  useEffect(() => {
    let isMounted = true

    const loadImages = async () => {
      const indicesToPreload = new Set<number>([currentImageIndex])
      if (currentImageIndex < images.length - 1) {
        indicesToPreload.add(currentImageIndex + 1)
      }
      if (currentImageIndex > 0) {
        indicesToPreload.add(currentImageIndex - 1)
      }

      const preloadTargets = Array.from(indicesToPreload)
      await Promise.all(preloadTargets.map(index => preloadImage(images[index])))

      if (!isMounted) {
        return
      }

      setLoadedImages(previous => new Set([...previous, ...preloadTargets]))
    }

    if (images.length > 0) {
      loadImages()
    }

    return () => {
      isMounted = false
    }
  }, [currentImageIndex, images])

  const goToNextImage = useCallback(() => {
    if (currentImageIndex < images.length - 1) {
      const newIndex = currentImageIndex + 1
      setCurrentImageIndex(newIndex)
      onImageChange?.(newIndex)
    }
  }, [currentImageIndex, images.length, onImageChange])

  const goToPreviousImage = useCallback(() => {
    if (currentImageIndex > 0) {
      const newIndex = currentImageIndex - 1
      setCurrentImageIndex(newIndex)
      onImageChange?.(newIndex)
    }
  }, [currentImageIndex, onImageChange])

  const handleTouchStart = useCallback(
    (event: React.TouchEvent<HTMLDivElement>) => {
      if (images.length <= 1) return

      const touch = event.touches[0]
      if (touch) {
        touchStartRef.current = {
          x: touch.clientX,
          y: touch.clientY,
          time: Date.now(),
        }
      }
    },
    [images.length],
  )

  const handleTouchMove = useCallback((event: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current) return

    const touch = event.touches[0]
    if (!touch) return

    const deltaX = Math.abs(touch.clientX - touchStartRef.current.x)
    const deltaY = Math.abs(touch.clientY - touchStartRef.current.y)
    if (deltaX > 15 || deltaY > 15) {
      touchStartRef.current = null
    }
  }, [])

  const handleTouchEnd = useCallback(
    (event: React.TouchEvent<HTMLDivElement>) => {
      if (images.length <= 1 || !touchStartRef.current) return

      const touch = event.changedTouches[0]
      if (!touch) return

      const rect = imageContainerRef.current?.getBoundingClientRect()
      if (!rect) return

      const deltaX = Math.abs(touch.clientX - touchStartRef.current.x)
      const deltaY = Math.abs(touch.clientY - touchStartRef.current.y)
      const deltaTime = Date.now() - touchStartRef.current.time

      if (deltaX < 15 && deltaY < 15 && deltaTime < 300) {
        event.stopPropagation()
        event.preventDefault()

        const clickX = touch.clientX - rect.left
        if (clickX > rect.width / 2) {
          goToNextImage()
        } else {
          goToPreviousImage()
        }
      }

      touchStartRef.current = null
    },
    [goToNextImage, goToPreviousImage, images.length],
  )

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (images.length <= 1) return

      event.stopPropagation()

      const rect = imageContainerRef.current?.getBoundingClientRect()
      if (!rect) return

      const clickX = event.clientX - rect.left
      if (clickX > rect.width / 2) {
        goToNextImage()
      } else {
        goToPreviousImage()
      }
    },
    [goToNextImage, goToPreviousImage, images.length],
  )

  useEffect(() => {
    setCurrentImageIndex(0)
    setLoadedImages(new Set())
  }, [item.id])

  return (
    <div
      id={`swipe-card-${item.id}`}
      ref={imageContainerRef}
      className="swipe-card relative w-full h-full rounded-xl overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.12)] bg-white"
    >
      {images.length > 1 && (
        <div
          id={`swipe-card-${item.id}-progress-pills`}
          className="absolute top-3 left-3 right-3 z-20 flex gap-2 pointer-events-none"
        >
          {images.map((_, index) => (
            <div key={index} className="flex-1 h-1 rounded-full overflow-hidden bg-white/30">
              {/* scaleX from the left edge, not width: a transform stays on
                  the compositor, width relayouts the row every frame. */}
              <motion.div
                className="h-full w-full bg-white rounded-full"
                style={{ originX: 0 }}
                initial={{ scaleX: index === 0 ? 1 : 0 }}
                animate={{ scaleX: index <= currentImageIndex ? 1 : 0 }}
                transition={{ duration: 0.2 }}
              />
            </div>
          ))}
        </div>
      )}

      <div
        id={`swipe-card-${item.id}-image-container`}
        className="relative w-full h-full overflow-hidden pointer-events-none"
      >
        {(() => {
          const indicesToRender = new Set<number>([currentImageIndex])
          if (currentImageIndex > 0) indicesToRender.add(currentImageIndex - 1)
          if (currentImageIndex < images.length - 1) indicesToRender.add(currentImageIndex + 1)

          return Array.from(indicesToRender).map(index => {
            const imageUrl = images[index]
            const isCurrent = index === currentImageIndex
            // A landscape screenshot in this tall card would keep a third of
            // itself: show it whole, over its own blur, like the case study hero.
            const contained = !fitsFrame(imageUrl, frameRatio)

            return (
              <div key={`${item.id}-${index}`} className="absolute inset-0 overflow-hidden">
                {loadedImages.has(index) && contained && (
                  // Fades with its own image: the neighbouring slides stay
                  // mounted, and an opaque backdrop would cover the current one.
                  <motion.div
                    className="absolute inset-0"
                    initial={{ opacity: isCurrent ? 1 : 0 }}
                    animate={{ opacity: isCurrent ? 1 : 0 }}
                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                  >
                    <MediaBackdrop src={imageUrl} />
                  </motion.div>
                )}
                {loadedImages.has(index) ? (
                  <motion.img
                    {...getResponsiveImageProps(imageUrl)}
                    alt={`${item.title} - ${t('aria.image_number').replace('{number}', (index + 1).toString())}`}
                    className={`relative w-full h-full pointer-events-none ${
                      contained ? 'object-contain' : 'object-cover'
                    }`}
                    // The first photo is the page's largest paint: lazy-loading it
                    // pushed LCP out by seconds on mobile.
                    loading={index === 0 ? 'eager' : 'lazy'}
                    fetchPriority={index === 0 ? 'high' : undefined}
                    draggable={false}
                    initial={{ opacity: isCurrent ? 1 : 0 }}
                    animate={{
                      opacity: isCurrent ? 1 : 0,
                      scale: isCurrent ? 1 : 1.05,
                    }}
                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                  />
                ) : (
                  isCurrent && (
                    <div className="w-full h-full bg-gradient-to-br from-gray-100 to-gray-200 animate-pulse" />
                  )
                )}
              </div>
            )
          })
        })()}
      </div>

      <div
        id={`swipe-card-${item.id}-gradient-overlay`}
        className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/0 to-black/0 pointer-events-none"
      />

      {images.length > 1 && (
        <>
          <div
            className="absolute left-0 top-0 bottom-0 w-1/2 z-10 cursor-pointer"
            style={{ touchAction: 'none' }}
            onClick={handleClick}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          />
          <div
            className="absolute right-0 top-0 bottom-0 w-1/2 z-10 cursor-pointer"
            style={{ touchAction: 'none' }}
            onClick={handleClick}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          />
        </>
      )}

      <div
        id={`swipe-card-${item.id}-content-overlay`}
        className="swipe-card-content absolute bottom-0 left-0 right-0 p-4 text-white pointer-events-none z-10"
      >
        <div className="swipe-card-title-row text-dt-xl leading-8 font-semibold drop-shadow-sm flex items-center gap-2">
          <span>{item.title}</span>
          {item.year && (
            <>
              <span className="opacity-90 font-light">{item.year}</span>
              <img
                src="/icons-match/verified-icon.svg"
                alt={t('aria.verified')}
                className="w-5 h-5"
              />
            </>
          )}
        </div>
        {item.context && item.id !== 1 && (
          <div className="swipe-card-context mt-1">
            <span className="inline-block rounded-full border border-white/40 bg-black/20 px-2 py-0.5 text-dt-xs leading-4 font-semibold uppercase tracking-wide">
              {t(`project.context.${item.context}`)}
            </span>
          </div>
        )}
        {item.subtitle && (
          <div className="swipe-card-subtitle text-dt-xs leading-5 opacity-90 mt-1">
            {item.subtitle}
          </div>
        )}
        {item.description && (
          <div className="swipe-card-description text-dt-xs leading-4 opacity-80 mt-1">
            {item.description}
          </div>
        )}
      </div>

      {onExpand && (
        <button
          onClick={event => {
            event.stopPropagation()
            // The button's centre rather than the pointer: keyboard activation
            // has no pointer, and the detail view should grow from the control
            // either way.
            const rect = event.currentTarget.getBoundingClientRect()
            onExpand({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
          }}
          className="swipe-card-expand-button absolute bottom-24 right-4 z-30 bg-white/90 hover:bg-white text-gray-900 rounded-full px-3 py-2 shadow-lg border border-gray-200 transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
          aria-label={t('aria.expand_project')}
        >
          <span className="text-dt-xs leading-5 font-medium">{t('match.open_project')}</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
            className="w-4 h-4"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15"
            />
          </svg>
        </button>
      )}
    </div>
  )
})

SwipeCard.displayName = 'SwipeCard'

export default SwipeCard
