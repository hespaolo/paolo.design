import { memo } from 'react'
import { useI18n } from '../i18n'
import { Text } from '@react-three/drei'
import { motion } from 'framer-motion'
import ThreeScene from '../components/ThreeScene'
import PortraitSphere from '../components/PortraitSphere'
import HomeBottomBar from '../components/HomeBottomBar'
import './Home.css'

const Scene = memo(() => {
  return (
    <>
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} />
      <Text
        position={[0, 0, 0]}
        fontSize={2}
        color="#2c2c2c"
        anchorX="center"
        anchorY="middle"
        material-toneMapped={false}
      >
        PAOLO.DESIGN
      </Text>
    </>
  )
})

Scene.displayName = 'Scene'

const Home = memo(() => {
  const { t } = useI18n()
  return (
    <>
      <ThreeScene enableZoom={false} backgroundColor="hsl(48, 26%, 96%)" asBackground trackScroll>
        <PortraitSphere imageSrc="bono.jpg" />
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
            PAOLO.<br />
            DESIGN
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.7, ease: 'easeOut' }}
            className="home-subtitle"
          >
            {t('home.tagline.prefix')}{' '}
            <motion.strong
              style={{ fontWeight: 800 }}
              initial={{ scale: 0.96 }}
              animate={{ scale: 1 }}
              transition={{
                delay: 0.9,
                duration: 0.6,
                ease: 'easeOut',
              }}
            >
              {t('home.tagline.bold')}
            </motion.strong>
            .
          </motion.p>
        </motion.div>
      </div>
      <HomeBottomBar 
        leftText={t('home.scroll_hint')}
        buttonLabel={t('home.cta_world')}
        buttonTo="/world"
        buttonHighlight
      />
      <section className="home-about-section">
        <div className="home-about-inner">
          <h2 className="home-about-title">{t('home.about.title')}</h2>
          <p className="home-about-subtitle">{t('home.about.subtitle')}</p>
        </div>
      </section>
      
    </>
  )
})

Home.displayName = 'Home'

export default Home
