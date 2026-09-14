import { renderRichText } from '../../utils/renderRichText'
import ProjectFigure from './ProjectFigure'

export interface ProjectChapterProps {
  index: number
  title: string
  content: string
  /** Raw image URL; chapters without one render as a centered text block. */
  image?: string
  imageAlt?: string
  /** Alternates the media side on desktop (media-left when true). */
  flip?: boolean
  caption?: string
  onOpenImage?: () => void
  /** Optional external link rendered under the body text. */
  link?: string
  linkLabel?: string
}

/**
 * One narrative step of the case study: oversized ghost index, display title,
 * rich-text body and (when the project has enough images) an alternating
 * parallax figure.
 */
const ProjectChapter = ({
  index,
  title,
  content,
  image,
  imageAlt,
  flip,
  caption,
  onOpenImage,
  link,
  linkLabel,
}: ProjectChapterProps) => (
  <section className={`pp-chapter${image ? (flip ? ' is-flip' : '') : ' is-textonly'}`}>
    <div className="pp-chapter-text">
      <span className="pp-chapter-index reveal reveal--x" aria-hidden="true">
        {String(index + 1).padStart(2, '0')}
      </span>
      <h2 className="reveal" data-d="1">
        {title}
      </h2>
      <p className="reveal" data-d="2">
        {renderRichText(content)}
      </p>
      {link && (
        <a
          className="pp-chapter-link reveal"
          data-d="3"
          href={link}
          target="_blank"
          rel="noopener noreferrer"
        >
          {linkLabel ?? link} ↗
        </a>
      )}
    </div>
    {image && (
      <ProjectFigure
        src={image}
        caption={caption ?? title}
        alt={imageAlt}
        onOpen={onOpenImage}
        className="reveal"
        sizes="(max-width: 860px) 92vw, 46vw"
      />
    )}
  </section>
)

export default ProjectChapter
