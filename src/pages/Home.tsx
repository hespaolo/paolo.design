import { memo, useEffect, useState } from 'react'
import { useI18n } from '../i18n'
import { Text } from '@react-three/drei'
import { motion } from 'framer-motion'
import ThreeScene from '../components/home/ThreeScene'
import PortraitSphere from '../components/home/PortraitSphere'
import HomeBottomBar from '../components/home/HomeBottomBar'
import WhoAmISection from '../components/home/WhoAmISection'
import ProjectsSection from '../components/home/ProjectsSection'
import ContactsSection from '../components/home/ContactsSection'
import Footer from '../components/home/Footer'
import tokens from '../utils/designTokens'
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
  const [isAtBottom, setIsAtBottom] = useState(false)
  const [isFooterVisible, setIsFooterVisible] = useState(false)
  
  useEffect(() => {
    document.body.classList.add('home-page')
    return () => {
      document.body.classList.remove('home-page')
    }
  }, [])

  // Detect when ContactsSection is visible (scrolled to bottom)
  useEffect(() => {
    let hasScrolled = false
    
    // Track if user has scrolled at all
    const handleScroll = () => {
      hasScrolled = true
    }
    window.addEventListener('scroll', handleScroll, { passive: true })

    const observer = new IntersectionObserver(
      ([entry]) => {
        // Only set to true if:
        // 1. Section is significantly visible (more than 50% visible)
        // 2. User has scrolled (not immediately on page load)
        if (entry.isIntersecting && entry.intersectionRatio > 0.5 && hasScrolled) {
          setIsAtBottom(true)
        } else {
          setIsAtBottom(false)
        }
      },
      { 
        threshold: [0, 0.5, 0.7, 1],
        rootMargin: '-150px 0px 0px 0px' // Trigger only when section is well into viewport
      }
    )

    // Wait a bit to ensure DOM is ready and page has rendered
    const timeoutId = setTimeout(() => {
      const element = document.getElementById('contacts-section')
      if (element) {
        observer.observe(element)
      }
    }, 200)

    return () => {
      clearTimeout(timeoutId)
      window.removeEventListener('scroll', handleScroll)
      const element = document.getElementById('contacts-section')
      if (element) {
        observer.unobserve(element)
      }
    }
  }, [])

  // Detect when Footer enters viewport to hide bottom bar
  useEffect(() => {
    const footerObserver = new IntersectionObserver(
      ([entry]) => {
        setIsFooterVisible(entry.isIntersecting)
      },
      { 
        threshold: 0.1,
        rootMargin: '0px 0px 0px 0px'
      }
    )

    const timeoutId = setTimeout(() => {
      const footer = document.querySelector('.footer')
      if (footer) {
        footerObserver.observe(footer)
      }
    }, 200)

    return () => {
      clearTimeout(timeoutId)
      const footer = document.querySelector('.footer')
      if (footer) {
        footerObserver.unobserve(footer)
      }
    }
  }, [])
  
  return (
    <div className="home-page">
      <ThreeScene enableZoom={false} backgroundColor="hsl(48, 26%, 96%)" asBackground trackScroll>
        <PortraitSphere imageSrc="bono.webp" />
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
          <motion.h6
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, duration: 0.7, ease: 'easeOut' }}
            className="home-byline"
          >
            BY PAOLO FRASSATO
          </motion.h6>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.7, ease: 'easeOut' }}
            className="home-subtitle"
          >
            {t('home.tagline.prefix')}{' '}
            <motion.strong
              style={{ fontWeight: tokens.typography.fontWeight.extrabold }}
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
        leftText={
          isAtBottom 
            ? t('home.scroll_hint.bottom')
            : t('home.scroll_hint')
        }
        buttonLabel={isAtBottom ? t('home.cta_world') : t('home.cta_match')}
        buttonTo={isAtBottom ? '/world' : '/match'}
        buttonHighlight
        buttonVariant={isAtBottom ? 'primary' : 'match'}
        showLeftText={true}
        isVisible={!isFooterVisible}
      />
      <WhoAmISection />
      <ProjectsSection />
      <ContactsSection />
      <Footer />
    </div>
  )
})

Home.displayName = 'Home'

export default Home
