/**
 * Projects that shipped more than one live thing.
 *
 * NOBS is one case study covering three deliveries, so a single "open the site"
 * button had to pick one of them and quietly drop the other two. Where this map
 * has an entry, the button opens a chooser instead.
 *
 * URLs live here rather than in the project markdown for the same reason the
 * employer links on the about page do: a URL is not copy, and keeping it out of
 * the language files stops the same address from drifting across three of them.
 * The labels are copy, and those are in i18n under `project.site_choice.*`.
 */
export interface ProjectSiteLink {
  /** Also the i18n suffix: `project.site_choice.<id>`. */
  id: string
  url: string
}

const PROJECT_SITE_LINKS: Record<number, ProjectSiteLink[]> = {
  3: [
    { id: 'kiosk', url: 'https://teal-english-661720.framer.app/' },
    { id: 'thanks', url: 'https://thankyou-5jcj.onrender.com' },
    { id: 'one', url: 'https://www.instagram.com/p/DSYOr3OCPo5' },
  ],
}

/** The alternatives for a project, or undefined when it shipped just the one. */
export function getProjectSiteLinks(
  id: number | string | undefined,
): ProjectSiteLink[] | undefined {
  const numeric = typeof id === 'string' ? Number(id) : id
  return numeric === undefined || Number.isNaN(numeric) ? undefined : PROJECT_SITE_LINKS[numeric]
}
