import { memo, useState } from 'react'
import SwipeTinder, { type SwipeItem } from '../components/SwipeTinder'
import ExpandedProjectView from '../components/ExpandedProjectView'

const Match = memo(() => {
  const [expandedProject, setExpandedProject] = useState<SwipeItem | null>(null)

  const items: SwipeItem[] = [
    { 
      id: 1, 
      title: 'E-Commerce Platform Redesign', 
      subtitle: 'UI/UX Design & Frontend Development',
      year: 2023,
      company: 'TechCorp',
      companyLink: 'https://techcorp.com',
      imageUrls: [
        'https://picsum.photos/id/1011/800/1200',
        'https://picsum.photos/id/1018/800/1200',
        'https://picsum.photos/id/1020/800/1200',
        'https://picsum.photos/id/1025/800/1200'
      ],
      projectDetails: {
        description: 'Led the complete redesign of a major e-commerce platform, focusing on improving user experience and increasing conversion rates. The project involved extensive user research, prototyping, and collaboration with cross-functional teams to deliver a modern, accessible, and performant solution.',
        role: 'Lead Designer & Frontend Developer - Responsible for the entire design system, user interface design, and implementation of the frontend architecture using React and TypeScript.',
        technologies: ['React', 'TypeScript', 'Figma', 'Tailwind CSS', 'Node.js', 'PostgreSQL'],
        achievements: [
          'Increased conversion rate by 35% through improved UX',
          'Reduced page load time by 50% with optimized assets',
          'Achieved 100% accessibility compliance (WCAG 2.1 AA)',
          'Designed and implemented a scalable design system used across 5+ products'
        ]
      }
    },
    { 
      id: 2, 
      title: 'Mobile Banking App', 
      subtitle: 'Product Design',
      year: 2022,
      company: 'FinTech Solutions',
      companyLink: 'https://fintechsolutions.com',
      imageUrls: [
        'https://picsum.photos/id/1012/800/1200',
        'https://picsum.photos/id/1019/800/1200',
        'https://picsum.photos/id/1021/800/1200'
      ],
      projectDetails: {
        description: 'Designed a comprehensive mobile banking application from scratch, focusing on security, usability, and modern design principles. The app serves over 100,000 active users and has received excellent user ratings.',
        role: 'Product Designer - Led the design process from research to final implementation, working closely with product managers and developers.',
        technologies: ['Figma', 'Sketch', 'Principle', 'React Native', 'Swift'],
        achievements: [
          'Launched app with 4.8/5 star rating on app stores',
          'Reduced support tickets by 40% through intuitive design',
          'Completed user onboarding in under 2 minutes',
          'Implemented biometric authentication for enhanced security'
        ]
      }
    },
    { 
      id: 3, 
      title: 'University Research Portal', 
      subtitle: 'Full-Stack Development',
      year: 2021,
      company: 'State University',
      companyLink: 'https://university.edu',
      imageUrls: [
        'https://picsum.photos/id/1015/800/1200',
        'https://picsum.photos/id/1022/800/1200',
        'https://picsum.photos/id/1026/800/1200',
        'https://picsum.photos/id/1035/800/1200',
        'https://picsum.photos/id/1039/800/1200'
      ],
      projectDetails: {
        description: 'Developed a comprehensive research portal for university students and faculty to manage research projects, publications, and collaborations. The platform includes advanced search capabilities, document management, and collaboration tools.',
        role: 'Full-Stack Developer - Built both frontend and backend systems, including database design, API development, and user interface implementation.',
        technologies: ['Vue.js', 'Python', 'Django', 'PostgreSQL', 'Docker', 'AWS'],
        achievements: [
          'Served 5,000+ active users across multiple departments',
          'Reduced research discovery time by 60%',
          'Implemented advanced search with full-text indexing',
          'Created automated citation management system'
        ]
      }
    },
    { 
      id: 4, 
      title: 'Brand Identity & Website', 
      subtitle: 'Brand Design & Web Development',
      year: 2020,
      company: 'Creative Agency',
      companyLink: 'https://creativeagency.com',
      imageUrls: [
        'https://picsum.photos/id/1016/800/1200',
        'https://picsum.photos/id/1023/800/1200'
      ],
      projectDetails: {
        description: 'Created a complete brand identity system and responsive website for a creative agency. The project included logo design, color palette, typography, and a fully custom website with CMS integration.',
        role: 'Brand Designer & Web Developer - Responsible for all visual design elements and website development.',
        technologies: ['Adobe Creative Suite', 'WordPress', 'PHP', 'JavaScript', 'CSS3'],
        achievements: [
          'Increased website traffic by 200% in first 6 months',
          'Created comprehensive brand guidelines document',
          'Developed custom WordPress theme with CMS',
          'Achieved 95+ Lighthouse performance score'
        ]
      }
    },
  ]

  return (
    <div style={{ width: '100vw', height: '100vh', background: '#fff', position: 'relative' }}>
      <SwipeTinder
        items={items}
        onSwipeLeft={() => {}}
        onSwipeRight={() => {}}
        onExpand={(item) => setExpandedProject(item)}
      />
      <ExpandedProjectView 
        project={expandedProject} 
        onClose={() => setExpandedProject(null)} 
      />
    </div>
  )
})

Match.displayName = 'Match'

export default Match
