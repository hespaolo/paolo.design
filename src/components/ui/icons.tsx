/* Shared line icons.

   These were duplicated inline in ProjectPage, ProjectsSection and the home
   action bar, each with its own stroke width. One copy each, sized by the CSS
   of whatever hosts them (the FloatingActionBar gives its icons 17px), coloured
   by `currentColor`, and always aria-hidden: every one of them sits next to a
   real label or inside a control that carries its own accessible name. */

const BASE = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

/** Envelope — "write to me". */
export const MailIcon = () => (
  <svg {...BASE}>
    <path d="M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
    <path d="m3.5 6.5 8.5 6 8.5-6" />
  </svg>
)

/** Arrow leaving the box — "opens somewhere else". */
export const ExternalArrowIcon = () => (
  <svg {...BASE}>
    <path d="M7 17 17 7" />
    <path d="M7 7h10v10" />
  </svg>
)
