import { renderRichText } from '../../utils/renderRichText'
import ProjectFigure from './ProjectFigure'
import { imageRatio } from '../../utils/imageRatio'

export interface ProjectChapterProps {
  index: number
  title: string
  content: string
  /** Raw image URL; chapters without one are text only. */
  image?: string
  imageAlt?: string
  onOpenImage?: () => void
  /** Optional external link rendered under the body text. */
  link?: string
  linkLabel?: string
}

/**
 * One narrative step of the case study. Every chapter sits on the same two
 * columns, number and title on the left, prose on the right, so the eye starts
 * each one at the same place. They used to alternate sides around a 4:5 image,
 * and the text jumped from one edge of the page to the other.
 *
 * The image follows the prose at its own ratio: a landscape shot takes the full
 * width, a portrait one stays in the prose column instead of towering over it.
 */
const ProjectChapter = ({
  index,
  title,
  content,
  image,
  imageAlt,
  onOpenImage,
  link,
  linkLabel,
}: ProjectChapterProps) => {
  const ratio = image ? imageRatio(image) : undefined
  const wide = ratio === undefined || ratio >= 1

  return (
    <section className="pp-chapter pp-split">
      <header className="pp-split-head">
        <span className="pp-chapter-index">{String(index + 1).padStart(2, '0')}</span>
        <h2>{title}</h2>
      </header>
      <div className="pp-split-body">
        <p>{renderRichText(content)}</p>
        {link && (
          <a className="pp-chapter-link" href={link} target="_blank" rel="noopener noreferrer">
            {linkLabel ?? link} ↗
          </a>
        )}
      </div>
      {image && (
        <ProjectFigure
          src={image}
          label={title}
          alt={imageAlt}
          onOpen={onOpenImage}
          className={wide ? 'is-wide' : 'is-tall'}
          sizes={wide ? '(max-width: 860px) 92vw, 1100px' : '(max-width: 860px) 92vw, 640px'}
        />
      )}
    </section>
  )
}

export default ProjectChapter
