import { useState, type CSSProperties } from 'react'
import { getResponsiveImageProps } from '../../utils/imageVariants'
import imageSizes from '../../data/imageSizes.json'

const SIZES: Record<string, number[]> = imageSizes

/** [width, height] of a project image, from src/data/imageSizes.json (generated). */
export function imageRatio(src: string): number | undefined {
  const size = SIZES[src]
  return size ? size[0] / size[1] : undefined
}

export interface ProjectFigureProps {
  /** Raw (un-encoded) URL — getResponsiveImageProps encodes the srcSet itself. */
  src: string
  /** Names the image for assistive tech on the zoom button. */
  label: string
  /** What the image shows, for the image itself: image search indexes it. */
  alt?: string
  onOpen?: () => void
  sizes?: string
  className?: string
}

/**
 * A case-study image at its own ratio. The frame is sized from the generated
 * dimensions before the file arrives, so nothing is cropped and nothing jumps;
 * the picture fades in over the placeholder once it has decoded. It used to be
 * forced into a 4:5 box and pushed around by a scroll parallax, which cut
 * landscape screenshots down to a strip and left the frame half empty
 * whenever the scroll outran the transform.
 */
const ProjectFigure = ({ src, label, alt = '', onOpen, sizes, className }: ProjectFigureProps) => {
  const [loaded, setLoaded] = useState(false)
  const ratio = imageRatio(src)
  const style = ratio ? ({ '--ratio': ratio } as CSSProperties) : undefined

  return (
    <figure className={`pp-figure${className ? ` ${className}` : ''}`} style={style}>
      <button type="button" className="pp-figure-btn" onClick={onOpen} aria-label={label}>
        <img
          {...getResponsiveImageProps(src, sizes ? { sizes } : {})}
          alt={alt}
          loading="lazy"
          decoding="async"
          className={loaded ? 'is-loaded' : undefined}
          onLoad={() => setLoaded(true)}
          ref={img => {
            // Already decoded (cache, or before hydration attached onLoad).
            if (img?.complete && img.naturalWidth > 0 && !loaded) setLoaded(true)
          }}
        />
      </button>
    </figure>
  )
}

export default ProjectFigure
