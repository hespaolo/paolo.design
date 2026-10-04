# paolo.design (v2)

Portfolio of Paolo Frassato, live at [www.paolo.design](https://www.paolo.design).
React 19 + Vite + TypeScript, trilingual (EN, IT, DK), every route prerendered to
static HTML for crawlers and link previews.

> Working on the code? Read `CLAUDE.md` (rules and commands) and the "Panoramica" and
> "Stato attuale del progetto" sections of `technical-decisions.md` (why the code looks
> the way it does) first. This README is the map, those two files are the manual.

## Stack

- **React 19, TypeScript, Vite 7**, React Router 7, `react-helmet-async` for `<head>`
- **Three.js / React Three Fiber / Drei**: the sphere on the home, the 3D room on `/art`
- **GSAP + ScrollTrigger** for scroll animation, **Framer Motion** for gestures and
  presence, `src/utils/springs.ts` for anything a finger can drag
- **Tailwind** plus plain CSS on design tokens (`src/index.css` `:root` is the source)
- **Vitest + Testing Library** (unit), **Playwright + axe** (e2e, a11y)
- **Express** (`server/index.js`): redirects, security headers, `POST /api/contact`
  (Resend), the Allarme Regio API. See "Deploy" for why it does not run in production.

## Routes

Every page lives under a language prefix: `/:lang/...` with `lang` = `en | it | dk`.
Paths without a prefix (`/home`, `/match`...) redirect to the visitor's language.

| Path                                     | Page                                                                               |
| ---------------------------------------- | ---------------------------------------------------------------------------------- |
| `/:lang/home`                            | Home: hero sphere, selected works, who I am, art, contacts                         |
| `/:lang/project/:id`                     | Case study, generated from `content/projects/`                                     |
| `/:lang/services`                        | Services and price list                                                            |
| `/:lang/about`                           | About, with timeline                                                               |
| `/:lang/manifesto`                       | Manifesto                                                                          |
| `/:lang/match`                           | "Do we match": swipeable project cards                                             |
| `/:lang/art`                             | 3D room (`/world` redirects here)                                                  |
| `/:lang/contemporary`, `/:lang/queer`    | Side landings (noindex)                                                            |
| `/:lang/design-system`                   | Tokens and components showcase                                                     |
| `/:lang/allarme-regio`                   | Buzzer that calls the Telegram alarm API                                           |
| `/:lang/privacy`, `/:lang/cookie-policy` | Legal                                                                              |
| `/:lang/contact`, `/:lang/thank-you`     | Contact form, **switched off** (`CONTACT_FORM_ENABLED` in `src/config/contact.ts`) |

## Getting started

Node 22.12+ (Vite 7 minimum is 20.19).

```bash
npm install
cp .env.example .env      # only needed for the server: Telegram, Resend
npm run dev               # http://localhost:5173
```

Kill any stale process on :5173 first, otherwise Vite moves to :5174 silently.

## Content

- **Projects**: one markdown file per project in `content/projects/NN-slug.md`, all
  three languages in the same file (format in `_TEMPLATE.md`). `npm run projects:build`
  generates `src/data/matchItems.json`, `src/data/imageSizes.json` and the
  `match.items.*` keys of the i18n files. Never edit those by hand.
- **Interface copy**: `src/i18n/{en,it,dk}.json`, kept in key parity by a test.
- **Images**: `public/matchprojects/`, then `npm run images:webp` and
  `npm run images:mobile`; preview images with `npm run images:og`.
- **Generated files** (each has a `:check` twin that fails on drift):
  `src/design-tokens.json` (`tokens:generate` from `index.css`), `public/sitemap.xml`
  (`sitemap:build`), `public/llms.txt` + `llms-full.txt` (`llms:build`, hand-written
  part in `content/llms/profile.md`).

## Commands

| Command                                                                                         | What it does                                                                  |
| ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `npm run dev`                                                                                   | Vite dev server                                                               |
| `npm run build`                                                                                 | Typecheck, build, prerender every route into `dist/<lang>/<route>/index.html` |
| `npm run build:no-prerender`                                                                    | Same without the prerender, to check it compiles                              |
| `npm test` / `npm run test:run`                                                                 | Vitest (watch / single run)                                                   |
| `npm run test:e2e`                                                                              | Playwright, boots `vite preview` itself                                       |
| `npm run lint`, `npm run format`                                                                | ESLint, Prettier (`content/projects/` is excluded)                            |
| `npm run projects:check && npm run tokens:check && npm run sitemap:check && npm run llms:check` | The four drift checks, run them before committing                             |
| `npm run seo:check`                                                                             | SEO checks on a served build                                                  |
| `PORT=4180 node server/index.js`                                                                | Serve the build to measure it (never `vite preview`, it serves the SPA shell) |
| `node scripts/vrt-screenshots.mjs <dir>` + `node scripts/vrt-diff.mjs`                          | Visual regression at 7 widths                                                 |

## Project structure

```
content/
  projects/          one markdown per case study (source of truth)
  llms/profile.md    hand-written part of llms.txt
src/
  pages/             one component (+ css) per route
  components/
    home/ match/ project/ art/ navigation/ legal/ seo/
    common/          Button, ButtonLink, FloatingActionBar, LangLink...
    ui/              atoms: Eyebrow, Chip, SegmentedControl, PriceRoll, icons
  hooks/ contexts/ utils/
  i18n/              en, it, dk + provider
  data/              generated JSON (matchItems, imageSizes) + orbs
  index.css          design tokens (:root) and shared layers
server/index.js      Express: static, redirects, headers, /api/contact, alarm API
scripts/             build pipeline (prerender, projects, tokens, sitemap, llms,
                     images, fonts, indexnow) and VRT tools
e2e/                 Playwright specs
docs/                plans and notes (portfolio plan 2026, GEO, video setup)
seo-audit/           SEO audit reports, with dated archive
```

## Deploy

`www.paolo.design` is a **Render Static Site** serving `dist/`, behind Cloudflare.
`server/index.js` does **not** run there: no server-side redirects, no security
headers, no `/api/contact` (the static host answers it with an empty 200, which is
why the contact form is off). `render.yaml` describes the Web Service the site
should move to before the form comes back. The Allarme Regio API already runs
from `server/index.js` on a separate Render Web Service
(`paolo-design-v2-react-api.onrender.com`), set through `VITE_ALARM_API_URL`.

`npm run build` pings IndexNow after the build, only when running on Render.
