import { useRef } from 'react'
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion'
import { getResponsiveImageProps } from '../../utils/imageVariants'

export interface ProjectFigureProps {
  /** Raw (un-encoded) URL — getResponsiveImageProps encodes the srcSet itself. */
  src: string
  caption: string
  /** What the image shows. The button's aria-label names it for assistive tech;
   *  this is for the image itself, which image search indexes by its alt. */
  alt?: string
  onOpen?: () => void
  className?: string
  sizes?: string
}

/**
 * Clipped media frame with a gentle internal y-parallax (the img is taller
 * than the frame so the movement never reveals gaps). Click opens the lightbox.
 */
const ProjectFigure = ({
  src,
  caption,
  alt = '',
  onOpen,
  className,
  sizes,
}: ProjectFigureProps) => {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], ['-8%', '8%'])

  return (
    <figure ref={ref} className={`pp-figure${className ? ` ${className}` : ''}`}>
      <button type="button" className="pp-figure-btn" onClick={onOpen} aria-label={caption}>
        <motion.img
          {...getResponsiveImageProps(src, sizes ? { sizes } : {})}
          alt={alt}
          loading="lazy"
          decoding="async"
          style={reduce ? undefined : { y }}
        />
      </button>
      <figcaption className="cap">{caption}</figcaption>
    </figure>
  )
}

export default ProjectFigure
