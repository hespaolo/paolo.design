import { memo, useMemo, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import Button from '../components/common/Button'
import ButtonLink from '../components/common/ButtonLink'
import type { ButtonSize, ButtonVariant } from '../components/common/Button'
import BuzzerButton from '../components/common/BuzzerButton'
import FloatingActionBar from '../components/common/FloatingActionBar'
import type { FloatingAction } from '../components/common/FloatingActionBar'
import LogoButton from '../components/navigation/LogoButton'
import Chip from '../components/ui/Chip'
import type { ChipVariant } from '../components/ui/Chip'
import Eyebrow from '../components/ui/Eyebrow'
import type { EyebrowVariant } from '../components/ui/Eyebrow'
import SegmentedControl from '../components/ui/SegmentedControl'
import type { SegmentedItem } from '../components/ui/SegmentedControl'
import Footer from '../components/home/Footer'
import Seo from '../components/seo/Seo'
import tokens from '../utils/designTokens'
import './DesignSystem.css'

/**
 * The reference for everything the site is built from.
 *
 * Rewritten from scratch. The old page hard-coded its own colours as inline
 * style objects and listed six button variants by hand, so it had already
 * fallen out of step with the component it was supposed to document. This one
 * derives every specimen from `src/design-tokens.json` — which
 * `npm run tokens:generate` produces from the `:root` block in `index.css` —
 * so a token that changes there changes here, and `npm run tokens:check` fails
 * the build if the two ever disagree.
 */

/** Flattens a nested token group into ordered `path -> value` leaves. */
type Leaf = { path: string; value: string }

function leaves(node: unknown, prefix = ''): Leaf[] {
  if (node === null || node === undefined) return []
  if (typeof node !== 'object') {
    return [{ path: prefix, value: String(node) }]
  }
  return Object.entries(node as Record<string, unknown>).flatMap(([k, v]) =>
    leaves(v, prefix ? `${prefix}.${k}` : k),
  )
}

/* Which surface each variant was drawn for. Shown on the wrong one they read as
   broken — `secondary` is ink-on-nothing and simply disappears on black — so
   each swatch carries its own tile rather than sharing one background. */
const VARIANTS: { name: ButtonVariant; on: 'light' | 'dark' }[] = [
  { name: 'primary', on: 'light' },
  { name: 'secondary', on: 'light' },
  { name: 'match', on: 'light' },
  { name: 'accent', on: 'dark' },
  { name: 'match-light', on: 'dark' },
  { name: 'light', on: 'dark' },
  { name: 'outline-light', on: 'dark' },
  { name: 'outline-dark', on: 'dark' },
  { name: 'ghost', on: 'dark' },
]

const SIZES: ButtonSize[] = ['sm', 'md', 'lg']

const STATES = [
  { key: 'default', className: '' },
  { key: 'hover', className: 'ds-state-hover' },
  { key: 'active', className: 'ds-state-active' },
  { key: 'focus', className: 'ds-state-focus' },
  { key: 'disabled', className: '' },
] as const

const SECTIONS = [
  { id: 'buttons', label: 'Button' },
  { id: 'tap', label: 'Tap target' },
  { id: 'floating-bar', label: 'Floating bar' },
  { id: 'colour', label: 'Colour' },
  { id: 'type', label: 'Typography' },
  { id: 'space', label: 'Spacing' },
  { id: 'shape', label: 'Radius & border' },
  { id: 'depth', label: 'Shadow & blur' },
  { id: 'motion', label: 'Motion' },
  { id: 'atoms', label: 'Chip & Eyebrow' },
  { id: 'segmented', label: 'Segmented control' },
  { id: 'cage', label: 'Editorial cage' },
  { id: 'components', label: 'Components' },
] as const

/* The two Tailwind atoms. Each owns geometry and type only; the caller brings
   the colours, so the descriptions name the size and tracking tokens they use
   and where on the site that variant lives. */
const { fontSize, letterSpacing } = tokens.typography

const CHIPS: { name: ChipVariant; sample: string; desc: string }[] = [
  {
    name: 'card',
    sample: 'Branding',
    desc: `Compact bordered capsule, ${fontSize.xs} bold. The tag row on the triptych cards.`,
  },
  {
    name: 'tech',
    sample: 'React',
    desc: `Roomy glass capsule, ${fontSize.xs} semibold with a backdrop blur. The tech stack on a project page.`,
  },
  {
    name: 'tag',
    sample: 'Web',
    desc: `Soft tag on the ${tokens.border.radius.chip} chip radius, ${fontSize.xs} medium. The type and context labels on the bento cards.`,
  },
]

const EYEBROWS: { name: EyebrowVariant; sample: string; desc: string }[] = [
  {
    name: 'default',
    sample: 'Selected work',
    desc: `The canonical overline, ${fontSize.xs} bold, ${letterSpacing.eyebrow} tracking.`,
  },
  {
    name: 'card',
    sample: 'Case study',
    desc: `Compact ${fontSize['2xs']} extrabold at the same tracking. The overline on a triptych card.`,
  },
  {
    name: 'meta',
    sample: 'Client',
    desc: `${fontSize.xs} bold, ${letterSpacing.meta} tracking. The metadata keys on a project hero.`,
  },
  {
    name: 'tag',
    sample: '2024',
    desc: `${fontSize.xs} semibold with a looser 0.08em tracking. The year on a bento card.`,
  },
  {
    name: 'quiet',
    sample: 'Timeline',
    desc: `${fontSize.xs} regular, ${letterSpacing.meta} tracking. The key of a facts list, the year on an About card, the title of a small tray.`,
  },
]

/* The two live uses of the segmented control, as specimens: the inline pill on
   the cream home (a count per option) and the full-width tier row on the dark
   services page (a badge on the rim, the accent ring on the featured tier). */
const SEG_LIGHT: SegmentedItem[] = [
  { id: 'websites', label: 'Websites', count: 8 },
  { id: 'other', label: 'Everything else', count: 8 },
]

const SEG_DARK: SegmentedItem[] = [
  { id: '0', label: 'Branding' },
  { id: '1', label: 'Simple site', badge: 'Most chosen', accent: true },
  { id: '2', label: 'Advanced website' },
]

const COLOUR_GROUPS = [
  { key: 'base', title: 'Base', node: tokens.color.base },
  { key: 'text', title: 'Text', node: tokens.color.semantic.text },
  { key: 'background', title: 'Background', node: tokens.color.semantic.background },
  { key: 'border', title: 'Border', node: tokens.color.semantic.border },
] as const

const Section = ({
  id,
  title,
  source,
  children,
}: {
  id: string
  title: string
  source: string
  children: ReactNode
}) => (
  <section className="ds-section" id={id}>
    <h2 className="ds-h2">{title}</h2>
    <p className="ds-source">{source}</p>
    {children}
  </section>
)

const Row = ({ path, value, children }: { path: string; value: string; children: ReactNode }) => (
  <div className="ds-row">
    <div className="ds-row-label">
      <span className="ds-key">{path}</span>
      <span className="ds-val">{value}</span>
    </div>
    {children}
  </div>
)

const DesignSystem = memo(() => {
  const [surface, setSurface] = useState<'dark' | 'light'>('dark')
  const [fabExtra, setFabExtra] = useState(false)
  const [segLight, setSegLight] = useState('websites')
  const [segDark, setSegDark] = useState('1')

  const fontSizes = useMemo(() => leaves(tokens.typography.fontSize), [])
  const fontWeights = useMemo(() => leaves(tokens.typography.fontWeight), [])
  const lineHeights = useMemo(() => leaves(tokens.typography.lineHeight), [])
  const letterSpacings = useMemo(() => leaves(tokens.typography.letterSpacing), [])
  const fontFamilies = useMemo(() => leaves(tokens.typography.fontFamily), [])
  const spacing = useMemo(
    () => leaves(tokens.spacing.scale).sort((a, b) => parseFloat(a.value) - parseFloat(b.value)),
    [],
  )
  const radii = useMemo(() => leaves(tokens.border.radius), [])
  const widths = useMemo(() => leaves(tokens.border.width), [])
  const shadows = useMemo(() => leaves(tokens.shadow), [])
  const blurs = useMemo(() => leaves(tokens.effect.blur), [])
  const durations = useMemo(() => leaves(tokens.transition.duration), [])
  const easings = useMemo(() => leaves(tokens.transition.easing), [])
  const buttonSizes = useMemo(() => leaves(tokens.size), [])
  const pageLayout = useMemo(() => leaves(tokens.layout.page), [])

  // Two actions or three, on demand: the tray animates its own width, so the
  // add/remove transition is the thing worth showing rather than describing.
  const fabActions = useMemo<FloatingAction[]>(() => {
    const items: FloatingAction[] = [
      { id: 'secondary', label: 'Secondary', onClick: () => {} },
      { id: 'primary', label: 'Primary', tone: 'primary', onClick: () => {} },
    ]
    if (fabExtra) {
      items.unshift({ id: 'extra', label: 'Third', onClick: () => {} })
    }
    return items
  }, [fabExtra])

  return (
    <div className="ds" data-surface={surface}>
      <Seo routeKey="design-system" />

      <div className="ds-inner">
        <header>
          <h1 className="ds-title">DESIGN SYSTEM</h1>
          <p className="ds-lede">
            Every value below is read from <code>src/design-tokens.json</code>, generated from the{' '}
            <code>:root</code> block in <code>src/index.css</code>. That file is the single source
            of truth — nothing on this page holds its own copy of a colour or a size.
          </p>

          <div className="ds-toolbar">
            <div className="ds-surface-switch" role="group" aria-label="Page surface">
              <button
                type="button"
                aria-pressed={surface === 'dark'}
                onClick={() => setSurface('dark')}
              >
                Dark
              </button>
              <button
                type="button"
                aria-pressed={surface === 'light'}
                onClick={() => setSurface('light')}
              >
                Light
              </button>
            </div>
          </div>

          <nav className="ds-nav" aria-label="Sections">
            {SECTIONS.map(s => (
              <a key={s.id} href={`#${s.id}`}>
                {s.label}
              </a>
            ))}
          </nav>
        </header>

        {/* ------------------------------- Button ------------------------------- */}
        <Section
          id="buttons"
          title="Button"
          source="src/components/common/Button.tsx · ButtonLink.tsx · Button.css"
        >
          <p className="ds-note">
            One component. Each variant sets six custom properties — <code>--btn-bg</code>,{' '}
            <code>--btn-fg</code>, <code>--btn-border</code>, <code>--btn-bg-hover</code>,{' '}
            <code>--btn-border-hover</code>, <code>--btn-ring</code> — and inherits every state from
            the base rule, so adding a variant is a colour decision and never a new block of
            behaviour.
          </p>
          <p className="ds-note">
            A call to action that navigates uses <code>ButtonLink</code>, same classes on an anchor.
            Nothing draws its own capsule: <code>--dt-border-radius-button</code> (999px) is the
            only pill, and <code>--dt-border-radius-circle</code> (50%) belongs on square elements
            alone, because a percentage radius on a wide box paints an ellipse. The e2e spec{' '}
            <code>design-system.spec.ts</code> fails the build if one shows up.
          </p>

          <h3 className="ds-h3">Link that is a button</h3>
          <div className="ds-matrix ds-matrix--variants ds-matrix--plain">
            <div className="ds-variant-cell" data-on="light">
              <span className="ds-matrix-label">primary</span>
              <ButtonLink to="/services">ButtonLink</ButtonLink>
            </div>
            <div className="ds-variant-cell" data-on="light">
              <span className="ds-matrix-label">outline-dark</span>
              <ButtonLink to="/services" variant="outline-dark">
                ButtonLink
              </ButtonLink>
            </div>
          </div>

          <h3 className="ds-h3">Variants</h3>
          <div className="ds-matrix ds-matrix--variants ds-matrix--plain">
            {VARIANTS.map(v => (
              <div className="ds-variant-cell" key={v.name} data-on={v.on}>
                <span className="ds-matrix-label">{v.name}</span>
                <Button variant={v.name} size="md">
                  Button
                </Button>
              </div>
            ))}
            <div className="ds-variant-cell" data-on="dark">
              <span className="ds-matrix-label">circle</span>
              <Button variant="circle" size="md" aria-label="Circle">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M7 17 17 7" />
                  <path d="M7 7h10v10" />
                </svg>
              </Button>
            </div>
            <div className="ds-variant-cell" data-on="light">
              <span className="ds-matrix-label">match + highlight</span>
              <Button variant="match" size="md" showHighlight>
                Button
              </Button>
            </div>
          </div>

          <h3 className="ds-h3">Sizes</h3>
          <div className="ds-matrix ds-matrix--sizes">
            <Eyebrow as="span" variant="tag" className="ds-matrix-head">
              variant
            </Eyebrow>
            {SIZES.map(s => (
              <Eyebrow as="span" variant="tag" className="ds-matrix-head" key={s}>
                {s} · {tokens.size.button[s]}
              </Eyebrow>
            ))}
            {(['primary', 'outline-light', 'accent'] as ButtonVariant[]).map(v => (
              <SizeRow key={v} variant={v} />
            ))}
          </div>

          <h3 className="ds-h3">States</h3>
          <p className="ds-note">
            Hover and active are replayed here with a class that reuses the variant&apos;s own
            custom properties, because a screenshot of a pseudo-class is a value waiting to go
            stale. Disabled is the real attribute.
          </p>
          <div className="ds-matrix ds-matrix--states">
            <Eyebrow as="span" variant="tag" className="ds-matrix-head">
              variant
            </Eyebrow>
            {STATES.map(s => (
              <Eyebrow as="span" variant="tag" className="ds-matrix-head" key={s.key}>
                {s.key}
              </Eyebrow>
            ))}
            {(['primary', 'match-light', 'outline-light'] as ButtonVariant[]).map(v => (
              <StateRow key={v} variant={v} />
            ))}
          </div>
        </Section>

        {/* ------------------------------ Tap target ------------------------------ */}
        <Section id="tap" title="Tap target" source="src/index.css · .tap-44">
          <p className="ds-note">
            The floor is <code>--dt-size-button-sm</code>, 44px — the same token the small button
            size uses, so a control and a button agree on what &ldquo;small enough to still be
            pressable&rdquo; means. Anything drawn smaller carries <code>.tap-44</code>, which grows
            the tappable area with a centred pseudo-element and leaves the layout untouched. Padding
            would have pushed the design around; this doesn&apos;t move a pixel.
          </p>
          <p className="ds-note">
            Where neighbours sit close together, <code>--tap-min</code> caps the width to the
            spacing between them: the three language chips are 28px apart, and at a full 44 their
            areas overlapped by 16px, so a thumb aiming at one could land on the next. Inline links
            inside running text are left alone — WCAG 2.5.8 exempts them, and padding them out
            breaks the sentence they live in.
          </p>
          <div className="ds-demo ds-demo-row">
            <span className="ds-tap-demo">
              <span className="ds-tap-visual">menu</span>
            </span>
            <span className="ds-tap-demo" data-capped>
              <span className="ds-tap-visual">it</span>
            </span>
            <span className="ds-matrix-label">dashed = the area a finger can hit</span>
          </div>
          <p className="ds-note" style={{ marginTop: 'var(--dt-spacing-5)' }}>
            <code>e2e/a11y.spec.ts</code> fails the build if any control on the home, services or
            about page drops below it. That guard exists because the menu button shipped at
            100&times;22 and nobody noticed until it was hard to press on a real phone.
          </p>
        </Section>

        {/* ---------------------------- FloatingActionBar ---------------------------- */}
        <Section
          id="floating-bar"
          title="Floating action bar"
          source="src/components/common/FloatingActionBar.tsx"
        >
          <p className="ds-note">
            The glass tray from the project page, made transversal. The tray is layout-animated and
            each action enters and leaves through AnimatePresence, so adding or removing a button
            makes the glass grow or shrink around it instead of snapping to a new width. Used on the
            project pages and in the 3D room, where it morphs between the tilt arrows and the
            selected object&apos;s actions.
          </p>
          <div className="ds-demo-controls">
            <button
              type="button"
              className="ds-chip-btn"
              aria-pressed={fabExtra}
              onClick={() => setFabExtra(v => !v)}
            >
              {fabExtra ? 'Remove the third action' : 'Add a third action'}
            </button>
          </div>
          <div className="ds-demo ds-demo-fab">
            <FloatingActionBar actions={fabActions} ariaLabel="Demo actions" />
          </div>
        </Section>

        {/* ------------------------------- Colour ------------------------------- */}
        <Section id="colour" title="Colour" source="tokens.color · --dt-color-*">
          {COLOUR_GROUPS.map(group => (
            <div key={group.key}>
              <h3 className="ds-h3">{group.title}</h3>
              <div className="ds-grid">
                {leaves(group.node).map(({ path, value }) => (
                  <div className="ds-swatch" key={`${group.key}.${path}`}>
                    <div className="ds-swatch-chip">
                      <span style={{ background: value }} />
                    </div>
                    <div className="ds-swatch-meta">
                      <span className="ds-key">{path}</span>
                      <span className="ds-val">{value}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </Section>

        {/* ----------------------------- Typography ----------------------------- */}
        <Section id="type" title="Typography" source="tokens.typography · --dt-typography-*">
          <h3 className="ds-h3">Families</h3>
          <div className="ds-rows">
            {fontFamilies.map(({ path, value }) => (
              <Row key={path} path={path} value={value}>
                <p
                  className="ds-sample"
                  style={{
                    fontFamily: value,
                    fontSize: 'var(--dt-typography-fontSize-xl)',
                    margin: 0,
                  }}
                >
                  Tre lati, un solo Paolo
                </p>
              </Row>
            ))}
          </div>

          <h3 className="ds-h3">Sizes</h3>
          <div className="ds-rows">
            {fontSizes.map(({ path, value }) => (
              <Row key={path} path={path} value={value}>
                <p className="ds-sample" style={{ fontSize: value, margin: 0, lineHeight: 1.1 }}>
                  Ag
                </p>
              </Row>
            ))}
          </div>

          <h3 className="ds-h3">Weights</h3>
          <div className="ds-rows">
            {fontWeights.map(({ path, value }) => (
              <Row key={path} path={path} value={value}>
                <p
                  className="ds-sample"
                  style={{
                    fontWeight: value as CSSProperties['fontWeight'],
                    fontSize: 'var(--dt-typography-fontSize-lg)',
                    margin: 0,
                  }}
                >
                  The quick brown fox
                </p>
              </Row>
            ))}
          </div>

          <h3 className="ds-h3">Line height</h3>
          <div className="ds-rows">
            {lineHeights.map(({ path, value }) => (
              <Row key={path} path={path} value={value}>
                <p style={{ lineHeight: value, margin: 0, maxWidth: '46ch' }}>
                  Due righe servono per vedere la differenza: questa è la seconda.
                </p>
              </Row>
            ))}
          </div>

          <h3 className="ds-h3">Letter spacing</h3>
          <div className="ds-rows">
            {letterSpacings.map(({ path, value }) => (
              <Row key={path} path={path} value={value}>
                <p className="ds-sample" style={{ letterSpacing: value, margin: 0 }}>
                  PAOLO DESIGN
                </p>
              </Row>
            ))}
          </div>
        </Section>

        {/* ------------------------------ Spacing ------------------------------ */}
        <Section id="space" title="Spacing" source="tokens.spacing.scale · --dt-spacing-*">
          <div className="ds-rows">
            {spacing.map(({ path, value }) => (
              <Row key={path} path={path} value={value}>
                <div className="ds-bar" style={{ width: value }} />
              </Row>
            ))}
          </div>
        </Section>

        {/* --------------------------- Radius & border --------------------------- */}
        <Section id="shape" title="Radius & border" source="tokens.border · --dt-border-*">
          <h3 className="ds-h3">Radius</h3>
          <div className="ds-rows">
            {radii.map(({ path, value }) => (
              <Row key={path} path={path} value={value}>
                <div className="ds-box" style={{ borderRadius: value }} />
              </Row>
            ))}
          </div>

          <h3 className="ds-h3">Width</h3>
          <div className="ds-rows">
            {widths.map(({ path, value }) => (
              <Row key={path} path={path} value={value}>
                <div
                  className="ds-box"
                  style={{ borderWidth: value, borderStyle: 'solid', height: '48px' }}
                />
              </Row>
            ))}
          </div>
        </Section>

        {/* ---------------------------- Shadow & blur ---------------------------- */}
        <Section id="depth" title="Shadow & blur" source="tokens.shadow · tokens.effect.blur">
          <h3 className="ds-h3">Shadow</h3>
          <div className="ds-rows">
            {shadows.map(({ path, value }) => (
              <Row key={path} path={path} value={value}>
                <div className="ds-shadow-box" style={{ boxShadow: value }} />
              </Row>
            ))}
          </div>

          <h3 className="ds-h3">Blur</h3>
          <div className="ds-rows">
            {blurs.map(({ path, value }) => (
              <Row key={path} path={path} value={value}>
                <div className="ds-blur-box" style={{ filter: `blur(${value})` }} />
              </Row>
            ))}
          </div>
        </Section>

        {/* ------------------------------- Motion ------------------------------- */}
        <Section id="motion" title="Motion" source="tokens.transition · --dt-transition-*">
          <p className="ds-note">
            Hover a swatch to see the pair in use: the box moves with the duration on the left and
            the easing named beside it.
          </p>
          <h3 className="ds-h3">Duration</h3>
          <div className="ds-rows">
            {durations.map(({ path, value }) => (
              <Row key={path} path={path} value={value}>
                <div className="ds-bar" style={{ width: `${parseFloat(value) * 120 + 40}px` }} />
              </Row>
            ))}
          </div>

          <h3 className="ds-h3">Easing</h3>
          <div className="ds-rows">
            {easings.map(({ path, value }) => (
              <Row key={path} path={path} value={value}>
                <span className="ds-sample">{value}</span>
              </Row>
            ))}
          </div>

          <h3 className="ds-h3">Control heights</h3>
          <div className="ds-rows">
            {buttonSizes.map(({ path, value }) => (
              <Row key={path} path={path} value={value}>
                <div className="ds-bar" style={{ width: '120px', height: value }} />
              </Row>
            ))}
          </div>
        </Section>

        {/* ---------------------------- Chip & Eyebrow ---------------------------- */}
        <Section
          id="atoms"
          title="Chip & Eyebrow"
          source="src/components/ui/Chip.tsx · Eyebrow.tsx"
        >
          <p className="ds-note">
            Two Tailwind atoms. Each owns its geometry and type only: fill, border colour and text
            colour stay on the caller, so one chip can sit on a triptych card, a bento tile or the
            project page without a variant per palette. The specimens below borrow the dark surface
            for those three colours.
          </p>

          <h3 className="ds-h3">Chip</h3>
          <div className="ds-matrix ds-matrix--variants ds-matrix--plain">
            {CHIPS.map(c => (
              <div className="ds-variant-cell" key={c.name} data-on="dark">
                <span className="ds-matrix-label">{c.name}</span>
                <Chip variant={c.name} className="ds-atom-chip">
                  {c.sample}
                </Chip>
                <span className="ds-variant-desc">{c.desc}</span>
              </div>
            ))}
          </div>

          <h3 className="ds-h3">Eyebrow</h3>
          <div className="ds-matrix ds-matrix--variants ds-matrix--plain">
            {EYEBROWS.map(e => (
              <div className="ds-variant-cell" key={e.name} data-on="dark">
                <span className="ds-matrix-label">{e.name}</span>
                <Eyebrow as="span" variant={e.name} className="ds-atom-eyebrow">
                  {e.sample}
                </Eyebrow>
                <span className="ds-variant-desc">{e.desc}</span>
              </div>
            ))}
          </div>
        </Section>

        {/* --------------------------- Segmented control --------------------------- */}
        <Section
          id="segmented"
          title="Segmented control"
          source="src/components/ui/SegmentedControl.tsx · SegmentedControl.css"
        >
          <p className="ds-note">
            One tablist for the two places that used to draw their own. The selected option is a
            thumb that slides between the labels on a <code>spring(0.35)</code>; the surface sets
            the colours through custom properties on the root, <code>fill</code> spreads the options
            across the full width, and every option can carry a count pill or a badge on its rim.
            Arrow keys wrap, Home and End jump, and focus follows the selection: the caller only
            receives the id it should show.
          </p>

          <div className="ds-seg-grid">
            <div className="ds-variant-cell" data-on="light">
              <span className="ds-matrix-label">light · inline · count</span>
              <SegmentedControl
                idPrefix="ds-seg-light"
                surface="light"
                aria-label="Light specimen"
                items={SEG_LIGHT}
                value={segLight}
                onChange={setSegLight}
              />
              {SEG_LIGHT.map(item => (
                <div
                  key={item.id}
                  id={`ds-seg-light-view-${item.id}`}
                  role="tabpanel"
                  aria-labelledby={`ds-seg-light-tab-${item.id}`}
                  hidden={item.id !== segLight}
                  className="ds-seg-panel"
                >
                  Showing: {item.label}
                </div>
              ))}
            </div>
            <div className="ds-variant-cell" data-on="dark">
              <span className="ds-matrix-label">dark · fill · badge · accent</span>
              <SegmentedControl
                className="ds-seg-fill"
                idPrefix="ds-seg-dark"
                surface="dark"
                fill
                aria-label="Dark specimen"
                items={SEG_DARK}
                value={segDark}
                onChange={setSegDark}
              />
              {SEG_DARK.map(item => (
                <div
                  key={item.id}
                  id={`ds-seg-dark-view-${item.id}`}
                  role="tabpanel"
                  aria-labelledby={`ds-seg-dark-tab-${item.id}`}
                  hidden={item.id !== segDark}
                  className="ds-seg-panel"
                >
                  Showing: {item.label}
                </div>
              ))}
            </div>
          </div>
        </Section>

        {/* ---------------------------- Editorial cage ---------------------------- */}
        <Section id="cage" title="Editorial cage" source="tokens.layout.page · --dt-layout-page-*">
          <p className="ds-note">
            The shared grid every long page sits in. Manifesto, about and the case studies read the
            same four values, so their titles start on the same line and their text runs between the
            same gutters: one max width, one fluid gutter, one top and one bottom offset. The three
            clamps scale on the viewport, so a phone and a desktop get the same proportion rather
            than the same pixels.
          </p>
          <div className="ds-cage" aria-hidden="true">
            <span className="ds-cage-tag ds-cage-tag--top">top</span>
            <span className="ds-cage-tag ds-cage-tag--left">gutter</span>
            <span className="ds-cage-tag ds-cage-tag--right">gutter</span>
            <span className="ds-cage-tag ds-cage-tag--bottom">bottom</span>
            <div className="ds-cage-inner">
              <span className="ds-cage-tag">maxWidth</span>
            </div>
          </div>
          <div className="ds-rows">
            {pageLayout.map(({ path, value }) => (
              <Row key={path} path={path} value={value}>
                <span className="ds-sample">{value}</span>
              </Row>
            ))}
          </div>
        </Section>

        {/* ----------------------------- Components ----------------------------- */}
        <Section id="components" title="Other components" source="src/components/**">
          <h3 className="ds-h3">LogoButton</h3>
          <div className="ds-demo">
            <LogoButton />
          </div>

          <h3 className="ds-h3">BuzzerButton</h3>
          <div className="ds-demo">
            <div className="ds-demo-row">
              <BuzzerButton />
            </div>
          </div>
        </Section>
      </div>

      <Footer />
    </div>
  )
})

/** One size row of the matrix: the variant label, then sm / md / lg. */
const SizeRow = ({ variant }: { variant: ButtonVariant }) => (
  <>
    <span className="ds-matrix-label">{variant}</span>
    {SIZES.map(s => (
      <Button key={s} variant={variant} size={s}>
        Button
      </Button>
    ))}
  </>
)

/** One state row: default, hover, active, focus, disabled. */
const StateRow = ({ variant }: { variant: ButtonVariant }) => (
  <>
    <span className="ds-matrix-label">{variant}</span>
    {STATES.map(state => (
      <span className={state.className} key={state.key}>
        <Button variant={variant} size="md" disabled={state.key === 'disabled'}>
          Button
        </Button>
      </span>
    ))}
  </>
)

DesignSystem.displayName = 'DesignSystem'

export default DesignSystem
