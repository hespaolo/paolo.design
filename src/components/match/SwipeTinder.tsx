import { memo, useCallback, useMemo, useRef, useState, useEffect } from 'react'
import { motion, useMotionValue, useTransform, useSpring, animate, type PanInfo } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { preloadImage } from '../../utils/preload'
import { getMailtoUrl } from '../../config/contact'
import { useI18n } from '../../i18n'

// Spacing constants in 4px increments
const SPACING = {
  xs: '4px',    // 1 * 4px
  sm: '8px',    // 2 * 4px
  md: '12px',   // 3 * 4px
  lg: '16px',   // 4 * 4px
  xl: '20px',   // 5 * 4px
  '2xl': '24px', // 6 * 4px
  '3xl': '32px', // 8 * 4px
  '4xl': '40px', // 10 * 4px
} as const

// Card positioning constants (all in 4px increments)
const CARD_TOP_MOBILE = '80px'  // 20 * 4px (navbar ~60px + 20px spacing)

export interface SwipeItem {
  id: string | number
  title: string
  imageUrl?: string // Deprecated, use imageUrls instead
  imageUrls?: string[] // Array of image URLs for story-like navigation
  subtitle?: string
  description?: string
  // Project-specific fields
  year?: string | number
  company?: string
  companyLink?: string
  projectDetails?: {
    description?: string
    technologies?: string[]
    achievements?: string[]
    hobbies?: string[]
    role?: string
  }
}

interface SwipeTinderProps {
  items: SwipeItem[]
  onSwipeLeft?: (item: SwipeItem) => void
  onSwipeRight?: (item: SwipeItem) => void
  onExpand?: (item: SwipeItem) => void
  threshold?: number
  stackSize?: number
  className?: string
}

const Card = memo(({ item, onImageChange, onExpand }: { item: SwipeItem; onImageChange?: (index: number) => void; onExpand?: () => void }) => {
  const { t } = useI18n()
  // Support both imageUrls array and legacy imageUrl
  const images = item.imageUrls || (item.imageUrl ? [item.imageUrl] : [])
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [loadedImages, setLoadedImages] = useState<Set<number>>(new Set())
  const imageContainerRef = useRef<HTMLDivElement>(null)
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null)

  // Progressive image preloading: preload current, next, and previous images only
  useEffect(() => {
    const loadImages = async () => {
      const indicesToPreload = new Set<number>()
      
      // Always preload current image
      indicesToPreload.add(currentImageIndex)
      
      // Preload next image if exists
      if (currentImageIndex < images.length - 1) {
        indicesToPreload.add(currentImageIndex + 1)
      }
      
      // Preload previous image if exists
      if (currentImageIndex > 0) {
        indicesToPreload.add(currentImageIndex - 1)
      }
      
      // Preload only the needed images
      const promises = Array.from(indicesToPreload).map((index) => 
        preloadImage(images[index]).then(() => {
          setLoadedImages(prev => new Set([...prev, index]))
        })
      )
      
      await Promise.all(promises)
    }
    loadImages()
  }, [images, item.id, currentImageIndex])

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

  // Handle touch start to track position
  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (images.length <= 1) return
    const touch = e.touches[0]
    if (touch) {
      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now()
      }
    }
  }, [images.length])

  // Handle touch move to track if it's a drag
  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current) return
    const touch = e.touches[0]
    if (!touch) return
    
    const deltaX = Math.abs(touch.clientX - touchStartRef.current.x)
    const deltaY = Math.abs(touch.clientY - touchStartRef.current.y)
    
    // If movement is significant, it's a drag, not a tap
    if (deltaX > 15 || deltaY > 15) {
      touchStartRef.current = null // Cancel tap detection
    }
  }, [])

  // Handle touch end to detect taps (not drags)
  const handleTouchEnd = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (images.length <= 1 || !touchStartRef.current) return
    
    const touch = e.changedTouches[0]
    if (!touch) return

    const rect = imageContainerRef.current?.getBoundingClientRect()
    if (!rect) return

    const deltaX = Math.abs(touch.clientX - touchStartRef.current.x)
    const deltaY = Math.abs(touch.clientY - touchStartRef.current.y)
    const deltaTime = Date.now() - touchStartRef.current.time
    
    // Only treat as tap if movement is small and time is short (tap, not drag)
    if (deltaX < 15 && deltaY < 15 && deltaTime < 300) {
      e.stopPropagation() // Prevent drag from completing
      e.preventDefault()
      
      const clickX = touch.clientX - rect.left
      const cardWidth = rect.width
      const isRightHalf = clickX > cardWidth / 2

      if (isRightHalf) {
        goToNextImage()
      } else {
        goToPreviousImage()
      }
    }
    
    touchStartRef.current = null
  }, [images.length, goToNextImage, goToPreviousImage])

  // Handle mouse click
  const handleClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (images.length <= 1) return
    e.stopPropagation() // Prevent any parent handlers
    
    const rect = imageContainerRef.current?.getBoundingClientRect()
    if (!rect) return

    const clickX = e.clientX - rect.left
    const cardWidth = rect.width
    const isRightHalf = clickX > cardWidth / 2

    if (isRightHalf) {
      goToNextImage()
    } else {
      goToPreviousImage()
    }
  }, [images.length, goToNextImage, goToPreviousImage])

  // Reset image index and loaded images when item changes
  useEffect(() => {
    setCurrentImageIndex(0)
    setLoadedImages(new Set())
  }, [item.id])

  return (
    <div 
      id={`swipe-card-${item.id}`}
      ref={imageContainerRef}
      className="relative w-full h-full rounded-xl overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.12)] bg-white"
    >
      {/* Progress pills at the top */}
      {images.length > 1 && (
        <div id={`swipe-card-${item.id}-progress-pills`} className="absolute top-3 left-3 right-3 z-20 flex gap-2 pointer-events-none">
          {images.map((_, index) => (
            <div
              key={index}
              className="flex-1 h-1 rounded-full overflow-hidden bg-white/30"
            >
              <motion.div
                className="h-full bg-white rounded-full"
                initial={{ width: index === 0 ? '100%' : '0%' }}
                animate={{ width: index === currentImageIndex ? '100%' : index < currentImageIndex ? '100%' : '0%' }}
                transition={{ duration: 0.2 }}
              />
            </div>
          ))}
        </div>
      )}

      {/* Image container with transitions - only render visible images */}
      <div id={`swipe-card-${item.id}-image-container`} className="relative w-full h-full overflow-hidden pointer-events-none">
        {(() => {
          // Determine which images to render: current, previous, and next only
          const indicesToRender = new Set<number>()
          indicesToRender.add(currentImageIndex)
          if (currentImageIndex > 0) indicesToRender.add(currentImageIndex - 1)
          if (currentImageIndex < images.length - 1) indicesToRender.add(currentImageIndex + 1)
          
          return Array.from(indicesToRender).map((index) => {
            const imageUrl = images[index]
            const isLoaded = loadedImages.has(index)
            const isCurrent = index === currentImageIndex
            
            return (
              <div key={`${item.id}-${index}`} className="absolute inset-0">
                {isLoaded ? (
                  <motion.img
                    src={imageUrl}
                    alt={`${item.title} - ${t('aria.image_number').replace('{number}', (index + 1).toString())}`}
                    className="w-full h-full object-cover pointer-events-none"
                    draggable={false}
                    initial={{ opacity: index === currentImageIndex ? 1 : 0 }}
                    animate={{ 
                      opacity: isCurrent ? 1 : 0,
                      scale: isCurrent ? 1 : 1.05
                    }}
                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                  />
                ) : (
                  // Loading placeholder - only show for current image
                  isCurrent && (
                    <div className="w-full h-full bg-gradient-to-br from-gray-100 to-gray-200 animate-pulse" />
                  )
                )}
              </div>
            )
          })
        })()}
      </div>

      {/* Gradient overlay */}
      <div id={`swipe-card-${item.id}-gradient-overlay`} className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/0 to-black/0 pointer-events-none" />
      
      {/* Touch targets - invisible but clickable for image navigation */}
      {images.length > 1 && (
        <>
          <div 
            className="absolute left-0 top-0 bottom-0 w-1/2 z-10 cursor-pointer"
            onClick={handleClick}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          />
          <div 
            className="absolute right-0 top-0 bottom-0 w-1/2 z-10 cursor-pointer"
            onClick={handleClick}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          />
        </>
      )}

      {/* Content overlay */}
      <div id={`swipe-card-${item.id}-content-overlay`} className="absolute bottom-0 left-0 right-0 p-4 text-white pointer-events-none z-10">
        {/* Title and Year on first line */}
        <div className="text-2xl font-semibold drop-shadow-sm flex items-center gap-2">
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
        {/* Subtitle (description) on second line */}
        {item.subtitle && <div className="text-sm opacity-90 mt-1">{item.subtitle}</div>}
        {/* Company info on third line if exists */}
        
        {item.description && <div className="text-xs opacity-80 mt-1">{item.description}</div>}
      </div>

      {/* Expand button */}
      {onExpand && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            onExpand()
          }}
          className="absolute top-8 right-4 z-30 bg-white/90 hover:bg-white text-gray-900 rounded-full px-3 py-2 shadow-lg border border-gray-200 transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
          aria-label={t('aria.expand_project')}
        >
          <span className="text-sm font-medium">{t('match.open_project')}</span>
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            fill="none" 
            viewBox="0 0 24 24" 
            strokeWidth={2} 
            stroke="currentColor" 
            className="w-4 h-4"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
          </svg>
        </button>
      )}
    </div>
  )
})

Card.displayName = 'Card'

interface DraggableCardProps {
  item: SwipeItem
  onSwipeLeft: () => void
  onSwipeRight: () => void
  onExpand: () => void
  effectiveThreshold: number
}

const DraggableCard = memo(({ item, onSwipeLeft, onSwipeRight, onExpand, effectiveThreshold }: DraggableCardProps) => {
  const { t } = useI18n()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotate = useMotionValue(0)
  const [isDragging, setIsDragging] = useState(false)
  const inFlight = useRef(false)
  
  // Use spring for smooth snap-back animations (not during drag for immediate response)
  const springConfig = { 
    stiffness: 300, 
    damping: 28,
    mass: 0.6
  }
  const xSpring = useSpring(x, springConfig)
  const ySpring = useSpring(y, springConfig)
  const rotateSpring = useSpring(rotate, springConfig)
  
  // Opacity for badges based on horizontal movement (like/nope still based on X)
  // Use direct x value for immediate response during drag
  const opacityLike = useTransform(x, [0, 100], [0, 1])
  const opacityNope = useTransform(x, [-100, 0], [1, 0])

  const onDragStart = useCallback(() => {
    setIsDragging(true)
  }, [])

  const onDrag = useCallback((_e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    // Update motion values directly during drag for immediate response
    const offsetX = info.offset.x
    const offsetY = info.offset.y
    
    x.set(offsetX)
    y.set(offsetY)
    
    // Simple rotation based on X position: clockwise (positive) when going right, counterclockwise (negative) when going left
    // Max rotation of 20 degrees, smoothly proportional to X distance
    const maxRotation = 20
    const rotationFactor = 0.15 // Adjust this to control rotation sensitivity
    const rotationValue = Math.max(-maxRotation, Math.min(maxRotation, offsetX * rotationFactor))
    rotate.set(rotationValue)
  }, [x, y, rotate])

  const handleSwipe = useCallback((dir: 'left' | 'right') => {
    if (inFlight.current) return
    inFlight.current = true

    const toX = dir === 'right' ? 1000 : -1000
    const toY = y.get() // Keep current Y position for natural exit
    
    // Smooth animate out with spring physics
    animate(x, toX, {
      type: 'spring',
      stiffness: 200,
      damping: 25,
      restDelta: 1,
      restSpeed: 1
    })
    
    animate(y, toY, {
      type: 'spring',
      stiffness: 200,
      damping: 25,
      restDelta: 1,
      restSpeed: 1
    })

    setTimeout(() => {
      if (dir === 'right') onSwipeRight()
      else onSwipeLeft()
      inFlight.current = false
    }, 400)
  }, [x, y, onSwipeLeft, onSwipeRight])

  const onDragEnd = useCallback((_e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (inFlight.current) return
    
    setIsDragging(false)
    
    const offsetX = info.offset.x
    const velocityX = info.velocity.x
    
    // Tinder-like swipe detection: require significant horizontal distance OR high velocity
    const velocityThreshold = 500
    const distanceThreshold = effectiveThreshold
    
    // Check if swipe is decisive enough
    const isDecisiveRight = (offsetX > distanceThreshold) || (velocityX > velocityThreshold && offsetX > 50)
    const isDecisiveLeft = (offsetX < -distanceThreshold) || (velocityX < -velocityThreshold && offsetX < -50)
    
    if (isDecisiveRight) {
      return handleSwipe('right')
    }
    if (isDecisiveLeft) {
      return handleSwipe('left')
    }
    
    // Always snap back to center when finger is lifted (Tinder behavior)
    // Use smoother spring animations for natural bounce-back
    const snapBackConfig = {
      type: 'spring' as const,
      stiffness: 350,
      damping: 28,
      mass: 0.6,
      restDelta: 0.5,
      restSpeed: 0.5
    }
    
    // Animate all values back with synchronized spring physics
    animate(rotate, 0, snapBackConfig)
    animate(x, 0, snapBackConfig)
    animate(y, 0, snapBackConfig)
  }, [handleSwipe, effectiveThreshold, x, y, rotate])

  // Reset position when item changes
  useEffect(() => {
    x.set(0)
    y.set(0)
    rotate.set(0)
  }, [item.id, x, y, rotate])

  return (
    <motion.div
      className="absolute inset-0 cursor-grab active:cursor-grabbing"
      style={{ 
        // Use direct values during drag for immediate response, springs for smooth snap-back
        x: isDragging ? x : xSpring,
        y: isDragging ? y : ySpring,
        rotate: isDragging ? rotate : rotateSpring, 
        zIndex: 10,
        touchAction: 'none',
      }}
      drag={true}
      dragConstraints={{ 
        left: -600, 
        right: 600,
        top: -600,
        bottom: 600
      }}
      dragElastic={0.9}
      dragMomentum={false}
      dragTransition={{
        bounceStiffness: 300,
        bounceDamping: 25,
        power: 0.2,
        timeConstant: 150
      }}
      onDragStart={onDragStart}
      onDrag={onDrag}
      onDragEnd={onDragEnd}
      whileDrag={{ 
        scale: 1.02,
        cursor: 'grabbing',
        transition: { type: 'spring', stiffness: 400, damping: 30 }
      }}
      whileTap={{ scale: 0.98 }}
      initial={{ scale: 0.98, opacity: 0 }}
      animate={{ 
        scale: 1, 
        opacity: 1
      }}
      exit={{ 
        opacity: 0, 
        scale: 0.8,
        transition: { duration: 0.2, ease: 'easeInOut' }
      }}
      transition={{ 
        type: 'spring', 
        damping: 28, 
        stiffness: 350,
        mass: 0.6
      }}
    >
      <Card item={item} onExpand={onExpand} />

      {/* Badges */}
      <div id={`swipe-card-${item.id}-badges`} className="pointer-events-none absolute top-4 left-4 right-4 flex justify-between z-10">
        <motion.div
          className="text-emerald-500 font-bold text-xl tracking-widest bg-white/80 rounded px-3 py-1 border border-gray-200"
          style={{ opacity: opacityLike }}
        >
          {t('match.badge.like')}
        </motion.div>
        <motion.div
          className="text-rose-500 font-bold text-xl tracking-widest bg-white/80 rounded px-3 py-1 border border-gray-200"
          style={{ opacity: opacityNope }}
        >
          {t('match.badge.nope')}
        </motion.div>
      </div>
    </motion.div>
  )
})

DraggableCard.displayName = 'DraggableCard'

const SwipeTinder = memo(({ items, onSwipeLeft, onSwipeRight, onExpand, threshold, stackSize = 3, className = '' }: SwipeTinderProps) => {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [index, setIndex] = useState(0)
  const canSwipe = index < items.length
  const stack = useMemo(() => items.slice(index, index + stackSize), [items, index, stackSize])

  const containerRef = useRef<HTMLDivElement | null>(null)
  const [effectiveThreshold, setEffectiveThreshold] = useState<number>(threshold ?? 200)

  // Progressive preload: only first image of current card and next card
  useEffect(() => {
    const preloadCardImages = async () => {
      // Preload only first image of current card (Card component handles the rest progressively)
      if (items[index]) {
        const currentImages = items[index].imageUrls || (items[index].imageUrl ? [items[index].imageUrl] : [])
        if (currentImages.length > 0) {
          await preloadImage(currentImages[0])
        }
      }
      
      // Preload only first image of next card in background (non-blocking)
      if (items[index + 1]) {
        const nextImages = items[index + 1].imageUrls || (items[index + 1].imageUrl ? [items[index + 1].imageUrl] : [])
        const firstImage = nextImages[0]
        if (firstImage) {
          preloadImage(firstImage).catch(() => {}) // Non-blocking
        }
      }
    }
    
    preloadCardImages()
  }, [index, items])

  // Measure container to adapt threshold to width (approx 40-50% of width for decisive swipe)
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        const w = entry.contentRect.width
        // Require 40% of card width for a decisive swipe (iOS Tinder-like)
        const dynamic = Math.max(150, Math.min(300, Math.round(w * 0.4)))
        setEffectiveThreshold(typeof threshold === 'number' ? threshold : dynamic)
      }
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [threshold])

  const handleSwipe = useCallback((dir: 'left' | 'right') => {
    if (!canSwipe) return
    const item = items[index]
    
    if (dir === 'right') onSwipeRight?.(item)
    else onSwipeLeft?.(item)
    
    setIndex(prev => prev + 1)
  }, [canSwipe, index, items, onSwipeLeft, onSwipeRight])

  const handleGoBack = useCallback(() => {
    if (index > 0) {
      setIndex(prev => prev - 1)
    }
  }, [index])

  // Basic keyboard support
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!canSwipe) return
      if (e.key === 'ArrowRight') handleSwipe('right')
      if (e.key === 'ArrowLeft') handleSwipe('left')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [canSwipe, handleSwipe])

  return (
    <div 
      id="swipe-tinder-container" 
      className={`relative w-full h-full ${className}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: SPACING.md,
        paddingTop: CARD_TOP_MOBILE,
        paddingBottom: SPACING.lg,
      }}
    >
      <div 
        id="swipe-tinder-card-wrapper"
        className="flex justify-center items-center md:px-0"
        style={{ 
          flex: 1,
          minHeight: 0,
        }}
      >
        {/* Stack container - fills available space while maintaining 3:4 aspect ratio */}
        <div 
          id="swipe-tinder-stack-container"
          ref={containerRef} 
          className="relative mx-auto"
          style={{
            height: '100%',
            aspectRatio: '3/4',
            width: 'auto',
            maxWidth: '100%',
          }}
        >
          {stack
            .filter((_, i) => i === 0)
            .map((item) => (
              <DraggableCard
                key={item.id}
                item={item}
                onSwipeLeft={() => handleSwipe('left')}
                onSwipeRight={() => handleSwipe('right')}
                onExpand={() => onExpand?.(item)}
                effectiveThreshold={effectiveThreshold}
              />
            ))}
        </div>
      </div>

      {/* Controls (optional) */}
      {canSwipe && (
        <div 
          id="swipe-tinder-controls"
          className="flex items-center z-20 mx-auto"
          style={{ 
            flexShrink: 0,
            position: 'relative',
            minWidth: '300px',
            maxWidth: '430px',
            width: '100%',
          }}
        >
          {/* Back button - left aligned */}
          <div className="flex-1 flex justify-start pl-4">
            <button
              id="back-button"
              type="button"
              onClick={handleGoBack}
              disabled={index === 0}
              className="rounded-full border border-gray-200 shadow-lg  active:scale-95 transition-all flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ backgroundColor: 'rgba(36, 36, 36, 0.9)', width: '44px', height: '44px' }}
              aria-label={t('aria.back')}
            >
              <img 
                src="/icons-match/back-icon.svg" 
                alt={t('aria.back')} 
                className="w-5 h-5"
              />
            </button>
          </div>
          
          {/* Center controls */}
          <div 
            className="flex items-center justify-center"
            style={{ gap: '12px' }}
          >
            <button
              id="swipe-dislike-button"
              type="button"
              onClick={() => handleSwipe('left')}
              className="w-14 h-14 rounded-full border border-gray-200 shadow-lg  active:scale-95 transition-all flex items-center justify-center"
              style={{ backgroundColor: 'rgba(36, 36, 36, 0.9)' }}
              aria-label={t('aria.nope')}
            >
              <img 
                src="/icons-match/x-icon-dislike.svg" 
                alt={t('aria.dislike')} 
                className="w-8 h-8"
              />
            </button>
            <button
              id="swipe-email-button"
              type="button"
              onClick={() => window.location.href = getMailtoUrl()}
              className="rounded-full border border-gray-200 shadow-lg  active:scale-95 transition-all flex items-center justify-center"
              style={{ backgroundColor: 'rgba(36, 36, 36, 0.9)', width: '44px', height: '44px' }}
              aria-label={t('aria.email')}
            >
              <img 
                src="/icons-match/email-icon.svg" 
                alt={t('aria.email')} 
                className="w-5 h-5"
              />
            </button>
            <button
              id="swipe-like-button"
              type="button"
              onClick={() => handleSwipe('right')}
              className="w-14 h-14 rounded-full border border-gray-200 shadow-lg  active:scale-95 transition-all flex items-center justify-center"
              style={{ backgroundColor: 'rgba(36, 36, 36, 0.9)' }}
              aria-label={t('aria.like')}
            >
              <img 
                src="/icons-match/heart-icon-like.svg" 
                alt={t('aria.like')} 
                className="w-8 h-8"
              />
            </button>
          </div>
          
          {/* Right spacer for balance */}
          <div className="flex-1"></div>
        </div>
      )}

      {!canSwipe && (
        <div id="swipe-tinder-empty-state" className="absolute inset-0 flex items-center justify-center px-6">
          <motion.div 
            id="swipe-tinder-empty-message" 
            className="bg-white rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.12)] p-8 max-w-sm w-full text-center"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          >
            <div className="text-4xl mb-4">✨</div>
            <h3 className="text-xl font-semibold text-slate-800 mb-2">{t('match.empty_state.title')}</h3>
            <p className="text-slate-600 text-sm leading-relaxed mb-6">{t('match.empty_state.message')}</p>
            <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => window.location.href = getMailtoUrl()}
              className="w-full py-3 px-6 rounded-full font-medium text-white transition-all hover:opacity-90 active:scale-95 flex items-center justify-center gap-2"
              style={{ backgroundColor: 'rgba(36, 36, 36, 0.95)' }}
            >
              <img 
                src="/icons-match/email-icon.svg" 
                alt="" 
                className="w-5 h-5"
              />
              {t('match.empty_state.cta')}
            </button>
            <button
              type="button"
              onClick={() => navigate('/home')}
              className="w-full py-3 px-6 rounded-full font-medium transition-all hover:opacity-90 active:scale-95 flex items-center justify-center gap-2 border-2"
              style={{ 
                backgroundColor: 'white',
                color: 'rgba(36, 36, 36, 0.95)',
                borderColor: 'rgba(36, 36, 36, 0.95)'
              }}
              aria-label={t('aria.go_to_homepage')}
            >
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                fill="none" 
                viewBox="0 0 24 24" 
                strokeWidth={2} 
                stroke="currentColor" 
                className="w-5 h-5"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
              </svg>
              {t('match.empty_state.go_home')}
            </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
})

SwipeTinder.displayName = 'SwipeTinder'

export default SwipeTinder
