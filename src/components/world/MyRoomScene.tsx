import { memo, useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import gsap from 'gsap';
import Button from '../common/Button';
import { createVideoPlane } from '../../utils/video';
import orbsData from '../../data/orbs.json';
import { useI18n } from '../../i18n';
import './MyRoomScene.css';

interface OrbData {
  id: string;
  name: string;
  position: { x: number; y: number; z: number };
  camera: {
    origin: { x: number; y: number; z: number };
    target: { x: number; y: number; z: number };
    polar: { min: number; max: number };
    azimuth: { min: number; max: number };
  };
  button: {
    text: string;
    link: string;
    download?: boolean;
    external?: boolean;
  };
}

// Create a lookup map for quick access by orb name
const orbsMap = new Map<string, OrbData>();
(orbsData as OrbData[]).forEach(orb => {
  orbsMap.set(orb.name, orb);
  // Also add non-ORB version for backward compatibility
  const baseName = orb.name.replace('_ORB', '');
  orbsMap.set(baseName, orb);
});

const MyRoomScene = memo(() => {
  const { t } = useI18n()
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [sceneClickable, setSceneClickable] = useState(false);
  const [isZoomedIn, setIsZoomedIn] = useState(false);
  const [debugMode] = useState(false);
  const [cameraTilt, setCameraTilt] = useState(0); // -1: left, 0: center, 1: right
  const [clickedOrbName, setClickedOrbName] = useState<string | null>(null);
  const [isContextLost, setIsContextLost] = useState(false);

  const orbObjectsRef = useRef<THREE.Object3D[]>([]);
  const nonOrbObjectsRef = useRef<THREE.Object3D[]>([]);
  const clickableObjectsRef = useRef<THREE.Object3D[]>([]);
  const animationFrameRef = useRef<number | undefined>(undefined);
  const gsapAnimationsRef = useRef<gsap.core.Tween[]>([]);
  const modelRef = useRef<THREE.Group | null>(null);
  const videoPlaneRef = useRef<THREE.Mesh | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xadd8e6);
    sceneRef.current = scene;

    // Camera setup
    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.set(0, 0, 6.5);
    cameraRef.current = camera;

    // Renderer setup
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Handle WebGL context loss
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setIsContextLost(true);
      console.warn('WebGL context lost in MyRoomScene, attempting to restore...');
      
      // Stop animation loop
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = undefined;
      }
    };

    const handleContextRestored = () => {
      console.log('WebGL context restored in MyRoomScene, reinitializing scene...');
      setIsContextLost(false);
      
      // Reinitialize the scene
      // The useEffect will run again when the component re-renders
      // For now, we'll just restart the animation loop
      if (renderer && scene && camera) {
        const animate = () => {
          animationFrameRef.current = requestAnimationFrame(animate);
          if (controlsRef.current) {
            controlsRef.current.update();
          }
          renderer.render(scene, camera);
        };
        animate();
      }
    };

    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, { passive: false });
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, { passive: true });

    // Controls setup
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN
    };
    controls.minPolarAngle = Math.PI / 2.2;
    controls.maxPolarAngle = Math.PI / 1.99;
    controls.minAzimuthAngle = -Math.PI / 12.5;
    controls.maxAzimuthAngle = Math.PI / 12.5;
    controlsRef.current = controls;

    // Create orbs
    createOrbs(scene);

    // Load model
    loadModel(scene);

    // Animation loop
    const animate = () => {
      animationFrameRef.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Handle resize
    const handleResize = () => {
      if (!camera || !renderer) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      
      // Adjust FOV for mobile
      if (window.innerWidth < 1000) {
        camera.fov = 49;
      } else {
        camera.fov = 75;
      }
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      
      // Remove context loss listeners
      if (renderer.domElement) {
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      }
      
      // Cancel animation frame
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      
      // Kill all GSAP animations
      gsapAnimationsRef.current.forEach(animation => {
        animation.kill();
      });
      gsapAnimationsRef.current = [];
      
      // Dispose of geometries and materials
      if (sceneRef.current) {
        sceneRef.current.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            // Dispose geometry
            if (object.geometry) {
              object.geometry.dispose();
            }
            
            // Dispose materials
            if (Array.isArray(object.material)) {
              object.material.forEach(material => {
                if (material instanceof THREE.Material) {
                  material.dispose();
                }
              });
            } else if (object.material instanceof THREE.Material) {
              object.material.dispose();
            }
          }
        });
        
        // Dispose of textures
        sceneRef.current.traverse((object) => {
          if (object instanceof THREE.Mesh) {
            const material = object.material;
            
            // Handle MeshBasicMaterial (only has map and envMap)
            if (material instanceof THREE.MeshBasicMaterial) {
              if (material.map) {
                // Special handling for video textures
                if (material.map instanceof THREE.VideoTexture) {
                  material.map.image.pause?.();
                  material.map.image.src = '';
                }
                material.map.dispose();
              }
              if (material.envMap) material.envMap.dispose();
            }
            
            // Handle MeshStandardMaterial (has all texture maps)
            if (material instanceof THREE.MeshStandardMaterial) {
              if (material.map) {
                // Special handling for video textures
                if (material.map instanceof THREE.VideoTexture) {
                  material.map.image.pause?.();
                  material.map.image.src = '';
                }
                material.map.dispose();
              }
              if (material.normalMap) material.normalMap.dispose();
              if (material.roughnessMap) material.roughnessMap.dispose();
              if (material.metalnessMap) material.metalnessMap.dispose();
              if (material.aoMap) material.aoMap.dispose();
              if (material.emissiveMap) material.emissiveMap.dispose();
              if (material.bumpMap) material.bumpMap.dispose();
              if (material.displacementMap) material.displacementMap.dispose();
              if (material.envMap) material.envMap.dispose();
            }
          }
        });
        
        // Dispose of lights
        sceneRef.current.children.forEach(child => {
          if (child instanceof THREE.Light) {
            child.dispose();
          }
        });
        
        // Clear scene
        while (sceneRef.current.children.length > 0) {
          sceneRef.current.remove(sceneRef.current.children[0]);
        }
      }
      
      // Dispose controls
      if (controlsRef.current) {
        controlsRef.current.dispose();
      }
      
      // Remove renderer DOM element
      if (containerRef.current && renderer.domElement) {
        try {
          containerRef.current.removeChild(renderer.domElement);
        } catch (e) {
          // Element may have already been removed
          console.warn('Renderer DOM element already removed:', e);
        }
      }
      
      // Dispose renderer (this also disposes the WebGL context)
      renderer.dispose();
      
      // Clear refs
      sceneRef.current = null;
      cameraRef.current = null;
      rendererRef.current = null;
      controlsRef.current = null;
      modelRef.current = null;
      videoPlaneRef.current = null;
      orbObjectsRef.current = [];
      nonOrbObjectsRef.current = [];
      clickableObjectsRef.current = [];
    };
  }, []);

  const createOrbs = (scene: THREE.Scene) => {
    const orbGeometry = new THREE.SphereGeometry(0.1, 32, 32);
    const orbMaterial = new THREE.MeshStandardMaterial({
      color: 0xFFD700,
      emissive: 0x4d00b9,
      roughness: 0.5,
      metalness: 0.1,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending
    });
    const orbLight = new THREE.PointLight(0x4d00b9, 1, 1);

    (orbsData as OrbData[]).forEach((orbData) => {
      const { name, position } = orbData;
      const orb = new THREE.Mesh(orbGeometry, orbMaterial);
      orb.name = name;
      orb.position.set(position.x, position.y, position.z);
      scene.add(orb);
      orbObjectsRef.current.push(orb);

      // Pulsing animation
      const animation = gsap.to(orb.scale, {
        duration: 2,
        x: 1.2,
        y: 1.2,
        z: 1.2,
        yoyo: true,
        repeat: -1,
        ease: "power1.inOut"
      });
      gsapAnimationsRef.current.push(animation);

      // Add light
      const light = orbLight.clone();
      light.name = name;
      light.position.set(position.x, position.y, position.z);
      scene.add(light);
    });
  };

  const loadModel = async (scene: THREE.Scene) => {
    const loader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
    dracoLoader.setDecoderConfig({ type: 'js' });
    loader.setDRACOLoader(dracoLoader);

    try {
      const gltf = await loader.loadAsync(
        '/room/LivingFastDRACO.glb',
        (progress) => {
          if (progress.lengthComputable) {
            const percentComplete = (progress.loaded / progress.total) * 100;
            setLoadingProgress(Math.round(percentComplete));
          }
        }
      );

      const model = gltf.scene;
      model.rotation.y = -Math.PI / 2;
      scene.add(model);
      modelRef.current = model;

      // Categorize objects
      model.traverse((child: THREE.Object3D) => {
        if ((child as THREE.Mesh).isMesh) {
          if (orbsMap.has(child.name)) {
            nonOrbObjectsRef.current.push(child);
          }
        }
      });

      // Add video plane
      const videoPlane = createVideoPlane('/room/tempvideo.mp4');
      scene.add(videoPlane);
      videoPlaneRef.current = videoPlane;

      setModelLoaded(true);
      updateClickableObjects();
      setLoading(false);
      setSceneClickable(true);
      setError(null); // Clear any previous errors
    } catch (error) {
      console.error('Error loading model:', error);
      const errorMessage = error instanceof Error 
        ? `Failed to load 3D model: ${error.message}` 
        : 'Failed to load 3D model. Please refresh the page.';
      setError(errorMessage);
      setLoading(false);
      setModelLoaded(false);
    }
  };

  const updateClickableObjects = () => {
    clickableObjectsRef.current = [];

    if (debugMode) {
      sceneRef.current?.traverse((object) => {
        if ((object as THREE.Mesh).isMesh) {
          clickableObjectsRef.current.push(object);
        }
      });
    } else {
      if (isZoomedIn) {
        clickableObjectsRef.current.push(...orbObjectsRef.current);
      } else {
        clickableObjectsRef.current.push(...orbObjectsRef.current, ...nonOrbObjectsRef.current);
      }
    }
  };

  // Update clickable objects when zoom state changes
  useEffect(() => {
    updateClickableObjects();
  }, [isZoomedIn, debugMode]);

  const handleClick = (event: React.MouseEvent) => {
    if (!sceneClickable || !cameraRef.current || !controlsRef.current) return;

    const mouse = new THREE.Vector2();
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, cameraRef.current);

    const intersects = raycaster.intersectObjects(clickableObjectsRef.current, true);

    if (intersects.length > 0) {
      const clickedObject = intersects[0].object;
      handleObjectClick(clickedObject);
    }
  };

  const handleObjectClick = (clickedObject: THREE.Object3D) => {
    const orbData = orbsMap.get(clickedObject.name);
    if (!orbData || !controlsRef.current || !cameraRef.current) return;

    const controls = controlsRef.current;
    const camera = cameraRef.current;
    const coords = orbData.camera;

    // Reset angle limits
    controls.minPolarAngle = 0;
    controls.maxPolarAngle = Math.PI;
    controls.minAzimuthAngle = -Infinity;
    controls.maxAzimuthAngle = Infinity;

    const timeline = gsap.timeline({
      onStart: () => {
        controls.enableRotate = false;
        controls.enablePan = false;
        setIsZoomedIn(true);
        setClickedOrbName(clickedObject.name);
        updateClickableObjects();

        // Hide orb when clicked
        const orb = orbObjectsRef.current.find(o => o.name === clickedObject.name);
        if (orb) orb.visible = false;
      },
      onComplete: () => {
        controls.enableRotate = true;
        controls.enablePan = true;
        if (coords.polar) {
          controls.minPolarAngle = coords.polar.min;
          controls.maxPolarAngle = coords.polar.max;
        }
        if (coords.azimuth) {
          controls.minAzimuthAngle = coords.azimuth.min;
          controls.maxAzimuthAngle = coords.azimuth.max;
        }
      }
    });

    timeline.to(controls.target, {
      duration: 3,
      x: coords.origin.x,
      y: coords.origin.y,
      z: coords.origin.z,
      ease: "power2.inOut",
      onUpdate: () => { controls.update(); }
    });

    timeline.to(camera.position, {
      duration: 3,
      x: coords.target.x,
      y: coords.target.y,
      z: coords.target.z,
      ease: "power2.inOut",
      onUpdate: () => { controls.update(); }
    }, "-=3");
  };

  const returnToOriginalView = () => {
    if (!controlsRef.current || !cameraRef.current) return;

    const controls = controlsRef.current;
    const camera = cameraRef.current;

    const timeline = gsap.timeline({
      onStart: () => {
        setIsZoomedIn(false);
        setClickedOrbName(null);
        setCameraTilt(0); // Reset tilt to center
        controls.minAzimuthAngle = -Math.PI / 12.5;
        controls.maxAzimuthAngle = Math.PI / 12.5;
        updateClickableObjects();
      }
    });

    timeline.to(controls.target, {
      duration: 2,
      x: 0,
      y: 0,
      z: 0,
      ease: "power2.inOut",
      onUpdate: () => { controls.update(); }
    });

    timeline.to(camera.position, {
      duration: 2,
      x: 0,
      y: 0,
      z: 6.5,
      ease: "power2.inOut",
      onUpdate: () => { controls.update(); }
    }, "-=2");
  };

  const tiltCamera = (direction: 'left' | 'right') => {
    if (!controlsRef.current || !cameraRef.current || isZoomedIn) return;

    const controls = controlsRef.current;
    
    let newTilt = cameraTilt;
    if (direction === 'left') {
      newTilt = Math.max(-1, cameraTilt - 1);
    } else {
      newTilt = Math.min(1, cameraTilt + 1);
    }

    if (newTilt === cameraTilt) return; // Already at limit
    
    setCameraTilt(newTilt);

    // Move the focus point (target) left or right
    const panDistance = 2.5; // Distance to pan the focus point
    const targetX = newTilt * panDistance;

    // Disable controls during animation to prevent wobbling
    controls.enabled = false;

    gsap.to(controls.target, {
      duration: 0.8,
      x: targetX,
      ease: "power2.inOut",
      onUpdate: () => { controls.update(); },
      onComplete: () => { 
        controls.enabled = true; // Re-enable after animation
      }
    });
  };

  return (
    <div className="my-room-scene">
      <div ref={containerRef} className="scene-container" onClick={handleClick} />
      
      {/* Gradient overlay */}
      <div className="gradient-overlay" />
      
      {loading && !error && (
        <div className="loading-overlay">
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <div style={{
              width: '40px',
              height: '40px',
              border: '3px solid rgba(255, 255, 255, 0.3)',
              borderTop: '3px solid white',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }} />
            <h2>Loading 3D scene... {loadingProgress}%</h2>
            {!modelLoaded && loadingProgress < 100 && (
              <p style={{ fontSize: '14px', opacity: 0.8 }}>Loading model...</p>
            )}
            {modelLoaded && loadingProgress === 100 && (
              <p style={{ fontSize: '14px', opacity: 0.8 }}>Finalizing scene...</p>
            )}
          </div>
        </div>
      )}

      {error && (
        <div className="loading-overlay" style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1.5rem',
          background: 'rgba(0, 0, 0, 0.9)'
        }}>
          <div style={{
            textAlign: 'center',
            color: 'white',
            maxWidth: '400px',
            padding: '2rem'
          }}>
            <svg 
              width="48" 
              height="48" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2"
              style={{ marginBottom: '1rem', opacity: 0.8 }}
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <h2 style={{ marginBottom: '0.5rem', fontSize: '1.25rem' }}>Loading Error</h2>
            <p style={{ marginBottom: '1.5rem', opacity: 0.9, fontSize: '0.9rem' }}>{error}</p>
            <button
              onClick={() => {
                setError(null);
                setLoading(true);
                setLoadingProgress(0);
                setModelLoaded(false);
                if (sceneRef.current) {
                  loadModel(sceneRef.current);
                }
              }}
              style={{
                padding: '0.75rem 1.5rem',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                borderRadius: '4px',
                color: 'white',
                cursor: 'pointer',
                fontSize: '0.9rem',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
              }}
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {isContextLost && (
        <div className="loading-overlay" style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '1.5rem',
          background: 'rgba(0, 0, 0, 0.9)',
          zIndex: 1000
        }}>
          <div style={{
            textAlign: 'center',
            color: 'white',
            maxWidth: '400px',
            padding: '2rem'
          }}>
            <div style={{
              width: '48px',
              height: '48px',
              border: '3px solid rgba(255, 255, 255, 0.3)',
              borderTop: '3px solid white',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 1rem'
            }} />
            <h2 style={{ marginBottom: '0.5rem', fontSize: '1.25rem' }}>WebGL Context Lost</h2>
            <p style={{ marginBottom: '1.5rem', opacity: 0.9, fontSize: '0.9rem' }}>
              The 3D graphics context was lost. The scene will automatically restore when the browser recovers.
            </p>
            <p style={{ marginBottom: '1.5rem', opacity: 0.7, fontSize: '0.85rem' }}>
              This can happen due to GPU driver issues, system sleep, or too many WebGL contexts.
            </p>
            <button
              onClick={() => {
                // Force page reload to reinitialize everything
                window.location.reload();
              }}
              style={{
                padding: '0.75rem 1.5rem',
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                borderRadius: '4px',
                color: 'white',
                cursor: 'pointer',
                fontSize: '0.9rem',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)';
              }}
            >
              {t('world.reload_page')}
            </button>
          </div>
        </div>
      )}

      {/* Bottom Action Bar - Shows when orb is clicked */}
      {isZoomedIn && clickedOrbName && (() => {
        const orbData = orbsMap.get(clickedOrbName);
        if (!orbData) return null;
        
        return (
          <div className="orb-action-bar">
            <Button 
              variant="outline-dark"
              onClick={returnToOriginalView}
              aria-label={t('aria.go_back')}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 18L12 6M12 18L6 12M12 18L18 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span style={{ whiteSpace: 'nowrap' }}>{t('world.go_back')}</span>
            </Button>
            <Button 
              variant="primary"
              onClick={() => {
                if (orbData.button.download) {
                  const link = document.createElement('a');
                  link.href = orbData.button.link;
                  link.download = '';
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                } else if (orbData.button.external) {
                  window.open(orbData.button.link, '_blank', 'noopener,noreferrer');
                } else {
                  window.location.href = orbData.button.link;
                }
              }}
              aria-label={`${orbData.button.text} for ${orbData.id}`}
            >
              {orbData.button.download && (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: '8px' }}>
                  <path d="M12 3V16M12 16L7 11M12 16L17 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M3 20H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              )}
              {orbData.button.external && (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ marginRight: '8px' }}>
                  <path d="M18 13V19C18 20.1046 17.1046 21 16 21H5C3.89543 21 3 20.1046 3 19V8C3 6.89543 3.89543 6 5 6H11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M15 3H21V9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M10 14L21 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
              {orbData.button.text}
            </Button>
          </div>
        );
      })()}

      {/* Navigation arrows - Mobile only */}
      {!isZoomedIn && (
        <div className="world-nav-buttons">
          <button 
            className="world-nav-btn" 
            onClick={() => tiltCamera('left')}
            disabled={cameraTilt === -1}
            aria-label={t('aria.tilt_left')}
          >
            <img src="/icons-world/left-arrow.svg" alt={t('aria.tilt_left')} />
          </button>
          <button 
            className="world-nav-btn" 
            onClick={() => tiltCamera('right')}
            disabled={cameraTilt === 1}
            aria-label={t('aria.tilt_right')}
          >
            <img src="/icons-world/right-arrow.svg" alt={t('aria.tilt_right')} />
          </button>
        </div>
      )}

    </div>
  );
});

MyRoomScene.displayName = 'MyRoomScene';

export default MyRoomScene;
