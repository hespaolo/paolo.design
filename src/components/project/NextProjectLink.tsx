import LangLink from '../common/LangLink'
import Eyebrow from '../ui/Eyebrow'

export interface NextProjectLinkProps {
  nextId: number
  title: string
  label: string
}

/** Footer navigation to the next case study (cyclic). */
const NextProjectLink = ({ nextId, title, label }: NextProjectLinkProps) => (
  <LangLink to={`/project/${nextId}`} className="pp-next reveal">
    <Eyebrow variant="meta" className="pp-next-k">
      {label}
    </Eyebrow>
    <span className="pp-next-title">
      {title}
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M5 12h14" />
        <path d="m13 6 6 6-6 6" />
      </svg>
    </span>
  </LangLink>
)

export default NextProjectLink
