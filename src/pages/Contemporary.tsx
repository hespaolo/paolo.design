import { memo, useEffect } from 'react'
import { useI18n } from '../i18n'
import { motion } from 'framer-motion'
import ThreeScene from '../components/home/ThreeScene'
import PaoloSfera from '../components/home/PaoloSfera'
import HomeBottomBar from '../components/home/HomeBottomBar'
import Button from '../components/common/Button'
import LangLink from '../components/common/LangLink'
import Seo from '../components/seo/Seo'
import './Home.css'

const Contemporary = memo(() => {
  const { t } = useI18n()

  useEffect(() => {
    document.body.classList.add('home-page')
    return () => {
      document.body.classList.remove('home-page')
    }
  }, [])

  return (
    <div className="home-page contemporary-page">
      <Seo routeKey="contemporary" />
      <ThreeScene enableZoom={false} backgroundColor="hsl(48, 26%, 96%)" asBackground trackScroll>
        <PaoloSfera imageSrc="/bono.webp" />
      </ThreeScene>

      <div className="home-overlay">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="home-overlay-inner"
        >
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.7, ease: 'easeOut' }}
            className="home-title"
          >
            PAOLO.
          </motion.h1>
          <motion.img
            src="/contemporary/contemporary-text.svg"
            alt="Contemporary"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.7, ease: 'easeOut' }}
            className="contemporary-text-svg"
          />
          
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.7, ease: 'easeOut' }}
            className="home-subtitle"
            style={{ paddingRight: 0 }}
          >
            {t('contemporary.tagline.line1')}<br className="tagline-br" />
            {t('contemporary.tagline.line2')}<br className="tagline-br" />
            {t('contemporary.tagline.line3')}
          </motion.p>
          <motion.h5
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.7, ease: 'easeOut' }}
            className="home-byline"
            style={{ padding: 'revert', letterSpacing: 'normal', fontSize: 'clamp(1.5rem, 3vw, 2.5rem)' }}
          >
            NO!
          </motion.h5>

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.7, ease: 'easeOut' }}
          className="home-subtitle"
        >
          {t('contemporary.facet_explainer')}<br /><br />
          {t('contemporary.facet_below')}
        </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.65, duration: 0.7, ease: 'easeOut' }}
            className="hero-cta-group"
          >
            <LangLink to="/match?standalone=true" aria-label={t('home.cta_match')} style={{ textDecoration: 'none', display: 'inline-block' }}>
              <Button showHighlight variant="match">{t('home.cta_match')}</Button>
            </LangLink>
            <LangLink to="/queer" aria-label="Queer?" style={{ textDecoration: 'none', display: 'inline-block' }}>
              <Button variant="outline-light">Queer?</Button>
            </LangLink>
          </motion.div>
        </motion.div>
      </div>
      <HomeBottomBar
        leftText=""
        buttonLabel={t('home.cta_match')}
        buttonTo="/match?standalone=true"
        buttonHighlight
        buttonVariant="match"
        showLeftText={false}
        isVisible={true}
        secondaryButtonLabel="Queer?"
        secondaryButtonTo="/queer"
        secondaryButtonVariant="outline-light"
      />
    </div>
  )
})

Contemporary.displayName = 'Contemporary'

export default Contemporary
