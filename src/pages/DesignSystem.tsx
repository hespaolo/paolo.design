import { memo, useState } from 'react'
import Button from '../components/common/Button'
import BuzzerButton from '../components/common/BuzzerButton'

import HomeBottomBar from '../components/home/HomeBottomBar'
import LogoButton from '../components/navigation/LogoButton'
import Footer from '../components/home/Footer'
import Seo from '../components/seo/Seo'
import tokens from '../utils/designTokens'

const VARIANTS = ['primary', 'secondary', 'outline-dark', 'outline-light', 'circle', 'match'] as const
const SIZES = ['sm', 'md', 'lg'] as const

const FONT_SIZES_STATIC = [
  { token: 'xs', value: tokens.typography.fontSize.xs },
  { token: 'sm', value: tokens.typography.fontSize.sm },
  { token: 'smLarge', value: tokens.typography.fontSize.smLarge },
  { token: 'base', value: tokens.typography.fontSize.base },
  { token: 'lg', value: tokens.typography.fontSize.lg },
  { token: 'xl', value: tokens.typography.fontSize.xl },
  { token: 'subtitle', value: tokens.typography.fontSize.subtitle },
  { token: '2xl', value: tokens.typography.fontSize['2xl'] },
  { token: '3xl', value: tokens.typography.fontSize['3xl'] },
  { token: '4xl', value: tokens.typography.fontSize['4xl'] },
  { token: '5xl', value: tokens.typography.fontSize['5xl'] },
  { token: '6xl', value: tokens.typography.fontSize['6xl'] },
  { token: 'sectionTitle', value: tokens.typography.fontSize.sectionTitle },
  { token: '7xl', value: tokens.typography.fontSize['7xl'] },
  { token: '8xl', value: tokens.typography.fontSize['8xl'] },
  { token: '9xl', value: tokens.typography.fontSize['9xl'] },
  { token: '10xl', value: tokens.typography.fontSize['10xl'] },
]

const FONT_WEIGHTS = [
  { token: 'normal', value: tokens.typography.fontWeight.normal },
  { token: 'medium', value: tokens.typography.fontWeight.medium },
  { token: 'semibold', value: tokens.typography.fontWeight.semibold },
  { token: 'bold', value: tokens.typography.fontWeight.bold },
  { token: 'extrabold', value: tokens.typography.fontWeight.extrabold },
]

const LINE_HEIGHTS = [
  { token: 'tight', value: tokens.typography.lineHeight.tight },
  { token: 'snug', value: tokens.typography.lineHeight.snug },
  { token: 'loose', value: tokens.typography.lineHeight.loose },
  { token: 'normal', value: tokens.typography.lineHeight.normal },
  { token: 'relaxed', value: tokens.typography.lineHeight.relaxed },
]

const LETTER_SPACINGS = [
  { token: 'tight', value: tokens.typography.letterSpacing.tight },
  { token: 'normal', value: tokens.typography.letterSpacing.normal },
  { token: 'wide', value: tokens.typography.letterSpacing.wide },
  { token: 'extraWide', value: tokens.typography.letterSpacing.extraWide },
]

const DesignSystem = memo(() => {
  const [isDark, setIsDark] = useState(true)

  const bg = isDark ? tokens.color.semantic.background.primary : tokens.color.semantic.background.secondary
  const fg = isDark ? tokens.color.semantic.text.white : tokens.color.semantic.text.primary
  const muted = isDark ? tokens.color.semantic.text.onDarkMuted : tokens.color.semantic.text.secondary
  const mutedStrong = isDark ? tokens.color.semantic.text.onDarkSubtle : tokens.color.semantic.text.primary
  const mutedWeak = isDark ? tokens.color.semantic.text.onDarkMuted : tokens.color.semantic.text.muted
  const border = isDark ? tokens.color.semantic.background.glass : tokens.color.semantic.border.instagram
  const borderStrong = isDark ? tokens.color.semantic.border.glass : tokens.color.semantic.border.instagramHover
  const divider = isDark ? tokens.color.semantic.border.divider : tokens.color.semantic.background.glassSubtle
  const surfaceBg = isDark ? tokens.color.semantic.background.glassSubtle : tokens.color.semantic.background.card
  const tagBg = isDark ? tokens.color.semantic.background.glassPill : tokens.color.semantic.background.glassSubtle
  const tagFg = isDark ? tokens.color.semantic.text.onDarkMuted : tokens.color.semantic.text.secondary

  // Shared styles
  const section: React.CSSProperties = { marginBottom: '96px' }

  const sectionTitle: React.CSSProperties = {
    fontSize: '24px',
    fontWeight: 700,
    color: fg,
    marginBottom: '4px',
    letterSpacing: '-0.01em',
  }

  const sectionPath: React.CSSProperties = {
    fontSize: '12px',
    color: muted,
    marginBottom: '40px',
    fontFamily: 'monospace',
    letterSpacing: '0.02em',
  }

  const subheading: React.CSSProperties = {
    fontSize: '13px',
    fontWeight: 600,
    color: mutedStrong,
    marginBottom: '20px',
    marginTop: '48px',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
  }

  const grid: React.CSSProperties = {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '32px',
    alignItems: 'flex-end',
  }

  const item: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
    minWidth: '80px',
  }

  const label: React.CSSProperties = {
    fontSize: '10px',
    color: mutedWeak,
    fontFamily: 'monospace',
    textAlign: 'center',
    lineHeight: 1.4,
    letterSpacing: '0.03em',
  }

  const variantRow: React.CSSProperties = {
    marginBottom: '36px',
  }

  const variantLabel: React.CSSProperties = {
    fontSize: '12px',
    fontFamily: 'monospace',
    color: muted,
    marginBottom: '14px',
    padding: '3px 10px',
    background: tagBg,
    borderRadius: '4px',
    display: 'inline-block',
  }

  const hr: React.CSSProperties = {
    border: 'none',
    borderTop: `1px solid ${divider}`,
    margin: '48px 0',
  }

  const previewBox: React.CSSProperties = {
    borderRadius: '12px',
    overflow: 'hidden',
    border: `1px solid ${border}`,
    background: surfaceBg,
  }

  const tokenTag = (_text: string): React.CSSProperties => ({
    fontSize: '10px',
    fontFamily: 'monospace',
    color: tagFg,
    background: tagBg,
    padding: '2px 8px',
    borderRadius: '3px',
    whiteSpace: 'nowrap',
    display: 'inline-block',
  })

  // Reusable: table-like row for typography specimens
  const specimenRow: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: '120px 80px 1fr',
    gap: '16px',
    alignItems: 'baseline',
    padding: '12px 0',
    borderBottom: `1px solid ${divider}`,
  }

  const specimenMeta: React.CSSProperties = {
    fontSize: '11px',
    fontFamily: 'monospace',
    color: muted,
    flexShrink: 0,
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: bg,
      color: fg,
      padding: '48px 48px 120px',
      maxWidth: '1200px',
      margin: '0 auto',
      transition: 'background 0.3s, color 0.3s',
    }}>
      <Seo routeKey="design-system" />
      {/* ============================================ */}
      {/* HEADER */}
      {/* ============================================ */}
      <header style={{
        marginBottom: '96px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: '24px',
      }}>
        <div>
          <h1 style={{
            fontSize: '40px',
            fontWeight: 800,
            letterSpacing: '-0.025em',
            marginBottom: '8px',
            lineHeight: 1,
          }}>
            Design System
          </h1>
          <p style={{ fontSize: '15px', color: muted, lineHeight: 1.5 }}>
            Live component catalog &middot; paolo.design
          </p>
        </div>

        <button
          onClick={() => setIsDark(d => !d)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 18px',
            borderRadius: '999px',
            border: `1px solid ${borderStrong}`,
            background: surfaceBg,
            color: fg,
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: 600,
            transition: 'all 0.3s',
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: '16px', lineHeight: 1 }}>{isDark ? '\u263E' : '\u2600'}</span>
          {isDark ? 'Dark' : 'Light'}
        </button>
      </header>

      {/* ============================================ */}
      {/* TYPOGRAPHY */}
      {/* ============================================ */}
      <section style={section}>
        <h2 style={sectionTitle}>Typography</h2>
        <p style={sectionPath}>design-tokens.json &rarr; typography</p>

        {/* Font Families */}
        <h3 style={subheading}>Font Families</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginBottom: '16px' }}>
          <div style={{ ...previewBox, padding: '24px 28px' }}>
            <span style={{ ...specimenMeta, display: 'block', marginBottom: '8px' }}>
              <span style={tokenTag('primary')}>primary</span> &mdash; SF Pro
            </span>
            <p style={{ fontFamily: tokens.typography.fontFamily.primary, fontSize: '28px', fontWeight: 400, lineHeight: 1.2 }}>
              The quick brown fox jumps over the lazy dog
            </p>
          </div>
          <div style={{ ...previewBox, padding: '24px 28px' }}>
            <span style={{ ...specimenMeta, display: 'block', marginBottom: '8px' }}>
              <span style={tokenTag('heading')}>heading</span> &mdash; FuturBol
            </span>
            <p style={{ fontFamily: tokens.typography.fontFamily.heading, fontSize: '28px', fontWeight: 700, lineHeight: 1.2 }}>
              The quick brown fox jumps over the lazy dog
            </p>
          </div>
        </div>

        {/* Font Sizes */}
        <h3 style={subheading}>Font Sizes</h3>
        <div style={{ ...previewBox, padding: '20px 28px' }}>
          {FONT_SIZES_STATIC.map(({ token, value }, i) => (
            <div key={token} style={{
              ...specimenRow,
              borderBottom: i === FONT_SIZES_STATIC.length - 1 ? 'none' : specimenRow.borderBottom,
            }}>
              <span style={specimenMeta}>{token}</span>
              <span style={specimenMeta}>{value}</span>
              <span style={{
                fontSize: value,
                lineHeight: 1.1,
                fontFamily: tokens.typography.fontFamily.primary,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}>
                Aa
              </span>
            </div>
          ))}
        </div>

        {/* Font Weights */}
        <h3 style={subheading}>Font Weights</h3>
        <div style={{ ...previewBox, padding: '20px 28px' }}>
          {FONT_WEIGHTS.map(({ token, value }, i) => (
            <div key={token} style={{
              ...specimenRow,
              borderBottom: i === FONT_WEIGHTS.length - 1 ? 'none' : specimenRow.borderBottom,
            }}>
              <span style={specimenMeta}>{token}</span>
              <span style={specimenMeta}>{value}</span>
              <span style={{
                fontSize: '24px',
                fontWeight: value,
                fontFamily: tokens.typography.fontFamily.primary,
                lineHeight: 1.2,
              }}>
                Design System
              </span>
            </div>
          ))}
        </div>

        {/* Line Heights */}
        <h3 style={subheading}>Line Heights</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
          {LINE_HEIGHTS.map(({ token, value }) => (
            <div key={token} style={{ ...previewBox, padding: '20px 24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={tokenTag(token)}>{token}</span>
                <span style={specimenMeta}>{value}</span>
              </div>
              <p style={{
                fontSize: '14px',
                lineHeight: value,
                fontFamily: tokens.typography.fontFamily.primary,
                color: mutedStrong,
              }}>
                Line height affects readability. This sample text demonstrates how the value {value} looks across multiple lines of content.
              </p>
            </div>
          ))}
        </div>

        {/* Letter Spacing */}
        <h3 style={subheading}>Letter Spacing</h3>
        <div style={{ ...previewBox, padding: '20px 28px' }}>
          {LETTER_SPACINGS.map(({ token, value }, i) => (
            <div key={token} style={{
              ...specimenRow,
              borderBottom: i === LETTER_SPACINGS.length - 1 ? 'none' : specimenRow.borderBottom,
            }}>
              <span style={specimenMeta}>{token}</span>
              <span style={specimenMeta}>{value}</span>
              <span style={{
                fontSize: '18px',
                letterSpacing: value,
                fontFamily: tokens.typography.fontFamily.primary,
                fontWeight: 600,
              }}>
                PAOLO.DESIGN
              </span>
            </div>
          ))}
        </div>

        {/* Heading Hierarchy (global h1-h4 styles from index.css) */}
        <h3 style={subheading}>Heading Hierarchy (FuturBol)</h3>
        <div style={{ ...previewBox, padding: '28px 28px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {[
            { tag: 'h1', size: tokens.typography.fontSize['10xl'] },
            { tag: 'h2', size: tokens.typography.fontSize['8xl'] },
            { tag: 'h3', size: tokens.typography.fontSize['7xl'] },
            { tag: 'h4', size: tokens.typography.fontSize['5xl'] },
          ].map(({ tag, size }) => (
            <div key={tag} style={{ display: 'flex', alignItems: 'baseline', gap: '16px' }}>
              <span style={{ ...specimenMeta, width: '28px', flexShrink: 0, textAlign: 'right' }}>{tag}</span>
              <span style={{
                fontFamily: tokens.typography.fontFamily.heading,
                fontSize: size,
                fontWeight: 700,
                lineHeight: 1,
              }}>
                Heading
              </span>
              <span style={{ ...specimenMeta, flexShrink: 0 }}>{size}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ============================================ */}
      {/* BUTTON */}
      {/* ============================================ */}
      <section style={section}>
        <h2 style={sectionTitle}>Button</h2>
        <p style={sectionPath}>src/components/common/Button.tsx</p>

        <h3 style={subheading}>Variants &times; Sizes</h3>
        {VARIANTS.map(variant => (
          <div key={variant} style={variantRow}>
            <div style={variantLabel}>{variant}</div>
            <div style={grid}>
              {SIZES.map(size => (
                <div key={`${variant}-${size}`} style={item}>
                  <Button variant={variant} size={size}>
                    {variant === 'circle' ? (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
                    ) : (
                      'Label'
                    )}
                  </Button>
                  <span style={label}>{size}</span>
                </div>
              ))}
            </div>
          </div>
        ))}

        <hr style={hr} />

        <h3 style={subheading}>Glow Highlight</h3>
        <div style={grid}>
          <div style={item}>
            <Button variant="primary" showHighlight>Highlighted</Button>
            <span style={label}>primary + highlight</span>
          </div>
          <div style={item}>
            <Button variant="match" showHighlight>Match Me</Button>
            <span style={label}>match + highlight</span>
          </div>
          <div style={item}>
            <Button variant="primary">No Highlight</Button>
            <span style={label}>primary default</span>
          </div>
        </div>

        <hr style={hr} />

        <h3 style={subheading}>Disabled</h3>
        <div style={grid}>
          {VARIANTS.filter(v => v !== 'circle').map(variant => (
            <div key={`disabled-${variant}`} style={item}>
              <Button variant={variant} disabled>Disabled</Button>
              <span style={label}>{variant}</span>
            </div>
          ))}
          <div style={item}>
            <Button variant="circle" disabled>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
            </Button>
            <span style={label}>circle</span>
          </div>
        </div>

        <hr style={hr} />

        <h3 style={subheading}>Icon + Text</h3>
        <div style={grid}>
          <div style={item}>
            <Button variant="primary" size="sm">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z"/>
                <path d="M22 6L12 13L2 6"/>
              </svg>
              <span>Email Me</span>
            </Button>
            <span style={label}>primary sm</span>
          </div>
          <div style={item}>
            <Button variant="outline-light" size="sm">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15V19C21 19.53 20.79 20.04 20.41 20.41C20.04 20.79 19.53 21 19 21H5C4.47 21 3.96 20.79 3.59 20.41C3.21 20.04 3 19.53 3 19V15"/>
                <path d="M7 10L12 15L17 10"/>
                <path d="M12 15V3"/>
              </svg>
              <span>Download CV</span>
            </Button>
            <span style={label}>outline-light sm</span>
          </div>
          <div style={item}>
            <Button variant="circle" size="sm">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="2" width="20" height="20" rx="5"/>
                <circle cx="12" cy="12" r="4"/>
                <circle cx="17.5" cy="6.5" r="1.5" fill="currentColor"/>
              </svg>
            </Button>
            <span style={label}>circle sm</span>
          </div>
        </div>
      </section>

      {/* ============================================ */}
      {/* HOME BOTTOM BAR */}
      {/* ============================================ */}
      <section style={section}>
        <h2 style={sectionTitle}>HomeBottomBar</h2>
        <p style={sectionPath}>src/components/home/HomeBottomBar.tsx &mdash; position:fixed contained via transform</p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <div style={variantLabel}>default + left text</div>
            <div style={{ position: 'relative', height: '80px', transform: 'translateZ(0)', ...previewBox }}>
              <HomeBottomBar leftText="Scroll to explore" buttonLabel="Enter World" onButtonClick={() => {}} />
            </div>
          </div>
          <div>
            <div style={variantLabel}>match + highlight</div>
            <div style={{ position: 'relative', height: '80px', transform: 'translateZ(0)', ...previewBox }}>
              <HomeBottomBar leftText="Do we match?" buttonLabel="Match" buttonVariant="match" buttonHighlight onButtonClick={() => {}} />
            </div>
          </div>
          <div>
            <div style={variantLabel}>no left text</div>
            <div style={{ position: 'relative', height: '80px', transform: 'translateZ(0)', ...previewBox }}>
              <HomeBottomBar leftText="" buttonLabel="Explore" showLeftText={false} onButtonClick={() => {}} />
            </div>
          </div>
        </div>
      </section>

      {/* ============================================ */}
      {/* LOGO BUTTON */}
      {/* ============================================ */}
      <section style={section}>
        <h2 style={sectionTitle}>LogoButton</h2>
        <p style={sectionPath}>src/components/navigation/LogoButton.tsx</p>
        <div style={{ display: 'inline-flex', padding: '20px 24px', borderRadius: '12px', border: `1px solid ${border}`, background: surfaceBg }}>
          <LogoButton />
        </div>
      </section>

      {/* ============================================ */}
      {/* FOOTER */}
      {/* ============================================ */}
      <section style={section}>
        <h2 style={sectionTitle}>Footer</h2>
        <p style={sectionPath}>src/components/home/Footer.tsx</p>
        <div style={previewBox}>
          <Footer />
        </div>
      </section>

      {/* ============================================ */}
      {/* BUZZER BUTTON */}
      {/* ============================================ */}
      <section style={{ ...section, marginBottom: 0 }}>
        <h2 style={sectionTitle}>BuzzerButton</h2>
        <p style={sectionPath}>src/components/common/BuzzerButton.tsx</p>

        <h3 style={subheading}>Default</h3>
        <div style={{ ...previewBox, padding: '48px', display: 'flex', justifyContent: 'center' }}>
          <BuzzerButton onPress={() => {}} />
        </div>

        <h3 style={subheading}>Small (120px)</h3>
        <div style={{ ...previewBox, padding: '48px', display: 'flex', justifyContent: 'center' }}>
          <BuzzerButton onPress={() => {}} size={120} />
        </div>
      </section>
    </div>
  )
})

DesignSystem.displayName = 'DesignSystem'

export default DesignSystem
