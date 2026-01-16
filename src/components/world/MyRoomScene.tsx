import { memo, useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import gsap from 'gsap';
import Button from '../common/Button';
import { createVideoPlane, disposeVideo, playVideo, pauseVideo } from '../../utils/video';
import orbsData from '../../data/orbs.json';
import { useI18n } from '../../i18n';
import './MyRoomScene.css';

// Cached loaders (created once, reused across component remounts)
let cachedGLTFLoader: GLTFLoader | null = null;
let cachedDRACOLoader: DRACOLoader | null = null;

const getLoaders = () => {
  if (!cachedDRACOLoader) {
    cachedDRACOLoader = new DRACOLoader();
    cachedDRACOLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
    cachedDRACOLoader.setDecoderConfig({ type: 'js' });
  }
  if (!cachedGLTFLoader) {
    cachedGLTFLoader = new GLTFLoader();
    cachedGLTFLoader.setDRACOLoader(cachedDRACOLoader);
  }
  return cachedGLTFLoader;
};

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
  const [sceneClickable, setSceneClickable] = useState(false);
  const [isZoomedIn, setIsZoomedIn] = useState(false);
  const [cameraTilt, setCameraTilt] = useState(0); // -1: left, 0: center, 1: right
  const [clickedOrbName, setClickedOrbName] = useState<string | null>(null);
  const [isContextLost, setIsContextLost] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  const orbObjectsRef = useRef<THREE.Object3D[]>([]);
  const nonOrbObjectsRef = useRef<THREE.Object3D[]>([]);
  const clickableObjectsRef = useRef<THREE.Object3D[]>([]);
  const animationFrameRef = useRef<number | undefined>(undefined);
  const gsapAnimationsRef = useRef<gsap.core.Tween[]>([]);
  const modelRef = useRef<THREE.Group | null>(null);
  const videoPlaneRef = useRef<THREE.Mesh | null>(null);
  
  // Cached raycaster and mouse vector for click handling (avoid GC pressure)
  const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster());
  const mouseRef = useRef<THREE.Vector2>(new THREE.Vector2());
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000); // Dark background from design tokens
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
      // Adjust FOV for mobile
      camera.fov = window.innerWidth < 1000 ? 49 : 75;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      // Update mobile state
      setIsMobile(window.innerWidth <= 768);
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
      
      // Dispose all scene resources in a single traversal
      if (sceneRef.current) {
        sceneRef.current.traverse((object) => {
          // Dispose lights
          if (object instanceof THREE.Light) {
            object.dispose();
            return;
          }
          
          // Dispose meshes
          if (object instanceof THREE.Mesh) {
            // Dispose geometry
            object.geometry?.dispose();
            
            // Helper to dispose material textures
            const disposeMaterialTextures = (material: THREE.Material) => {
              if (material instanceof THREE.MeshBasicMaterial) {
                if (material.map instanceof THREE.VideoTexture) {
                  material.map.image.pause?.();
                  material.map.image.src = '';
                }
                material.map?.dispose();
                material.envMap?.dispose();
              } else if (material instanceof THREE.MeshStandardMaterial) {
                if (material.map instanceof THREE.VideoTexture) {
                  material.map.image.pause?.();
                  material.map.image.src = '';
                }
                material.map?.dispose();
                material.normalMap?.dispose();
                material.roughnessMap?.dispose();
                material.metalnessMap?.dispose();
                material.aoMap?.dispose();
                material.emissiveMap?.dispose();
                material.bumpMap?.dispose();
                material.displacementMap?.dispose();
                material.envMap?.dispose();
              }
              material.dispose();
            };
            
            // Dispose materials (handle both array and single material)
            if (Array.isArray(object.material)) {
              object.material.forEach(disposeMaterialTextures);
            } else if (object.material) {
              disposeMaterialTextures(object.material);
            }
          }
        });
        
        // Clear scene
        while (sceneRef.current.children.length > 0) {
          sceneRef.current.remove(sceneRef.current.children[0]);
        }
      }
      
      // Dispose video element
      disposeVideo();
      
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
      orb.visible = false; // Hide until model loads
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
      light.visible = false; // Hide until model loads
      scene.add(light);
    });
  };

  const loadModel = async (scene: THREE.Scene) => {
    const loader = getLoaders();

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

      // Show orbs now that model is loaded
      orbObjectsRef.current.forEach(orb => { orb.visible = true; });
      scene.traverse((obj) => {
        if (obj instanceof THREE.PointLight && orbsMap.has(obj.name)) {
          obj.visible = true;
        }
      });

      setLoading(false);
      setSceneClickable(true);
      setError(null); // Clear any previous errors
      
      // Show tutorial text
      setShowTutorial(true);
    } catch (error) {
      console.error('Error loading model:', error);
      const errorMessage = error instanceof Error 
        ? `Failed to load 3D model: ${error.message}` 
        : 'Failed to load 3D model. Please refresh the page.';
      setError(errorMessage);
      setLoading(false);
    }
  };

  // Update clickable objects when zoom state changes
  useEffect(() => {
    if (isZoomedIn) {
      clickableObjectsRef.current = [...orbObjectsRef.current];
    } else {
      clickableObjectsRef.current = [...orbObjectsRef.current, ...nonOrbObjectsRef.current];
    }
  }, [isZoomedIn]);

  const handleInteraction = (clientX: number, clientY: number) => {
    if (!sceneClickable || !cameraRef.current || !controlsRef.current) return;

    // Reuse cached instances to avoid GC pressure
    mouseRef.current.x = (clientX / window.innerWidth) * 2 - 1;
    mouseRef.current.y = -(clientY / window.innerHeight) * 2 + 1;

    raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);
    const intersects = raycasterRef.current.intersectObjects(clickableObjectsRef.current, true);

    if (intersects.length > 0) {
      const clickedObject = intersects[0].object;
      handleObjectClick(clickedObject);
    }
  };

  const handleClick = (event: React.MouseEvent) => {
    handleInteraction(event.clientX, event.clientY);
  };

  const handleTouchStart = (event: React.TouchEvent) => {
    // Track touch start position and time to detect taps vs drags
    if (event.touches.length === 1 && sceneClickable && cameraRef.current) {
      const touch = event.touches[0];
      
      // Check if touch starts on an orb - if so, we want to prioritize tap detection
      mouseRef.current.x = (touch.clientX / window.innerWidth) * 2 - 1;
      mouseRef.current.y = -(touch.clientY / window.innerHeight) * 2 + 1;
      raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);
      const intersects = raycasterRef.current.intersectObjects(clickableObjectsRef.current, true);
      const isOnOrb = intersects.length > 0 && orbsMap.has(intersects[0].object.name);
      
      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now()
      };
      
      // If touching an orb, temporarily disable OrbitControls rotation to allow tap
      if (isOnOrb && controlsRef.current) {
        controlsRef.current.enableRotate = false;
        // Re-enable after a short delay if no tap occurs
        setTimeout(() => {
          if (controlsRef.current && !isZoomedIn) {
            controlsRef.current.enableRotate = true;
          }
        }, 300);
      }
    }
  };

  const handleTouchEnd = (event: React.TouchEvent) => {
    // Only handle single touch to avoid conflicts with OrbitControls two-finger gestures
    if (event.touches.length === 0 && event.changedTouches.length === 1 && touchStartRef.current) {
      const touch = event.changedTouches[0];
      const touchStart = touchStartRef.current;
      
      // Calculate movement distance
      const deltaX = Math.abs(touch.clientX - touchStart.x);
      const deltaY = Math.abs(touch.clientY - touchStart.y);
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
      const timeDelta = Date.now() - touchStart.time;
      
      // Consider it a tap if movement is less than 10px and time is less than 300ms
      // This helps distinguish taps from drags (which OrbitControls uses for rotation)
      if (distance < 10 && timeDelta < 300) {
        handleInteraction(touch.clientX, touch.clientY);
      }
      
      // Re-enable rotation if it was disabled
      if (controlsRef.current && !isZoomedIn) {
        controlsRef.current.enableRotate = true;
      }
      
      touchStartRef.current = null;
    }
  };

  const handleObjectClick = (clickedObject: THREE.Object3D) => {
    const orbData = orbsMap.get(clickedObject.name);
    if (!orbData || !controlsRef.current || !cameraRef.current) return;

    const controls = controlsRef.current;
    const camera = cameraRef.current;
    const coords = orbData.camera;

    // Restore previous orb if switching between orbs while zoomed in
    if (clickedOrbName && clickedOrbName !== clickedObject.name) {
      const previousOrb = orbObjectsRef.current.find(o => o.name === clickedOrbName);
      if (previousOrb) previousOrb.visible = true;
      
      // Pause video if switching away from TV
      const previousOrbData = orbsMap.get(clickedOrbName);
      if (previousOrbData?.id === 'tv') {
        pauseVideo();
      }
    }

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
        // Hide orb after zoom-in completes
        const orb = orbObjectsRef.current.find(o => o.name === clickedObject.name);
        if (orb) orb.visible = false;
        
        // Play video when TV orb is clicked
        if (orbData.id === 'tv') {
          playVideo();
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
    const clickedOrb = clickedOrbName; // Capture before clearing
    
    // Pause video if coming back from TV
    const orbData = clickedOrb ? orbsMap.get(clickedOrb) : null;
    if (orbData?.id === 'tv') {
      pauseVideo();
    }

    const timeline = gsap.timeline({
      onStart: () => {
        setIsZoomedIn(false);
        setCameraTilt(0); // Reset tilt to center
        controls.minAzimuthAngle = -Math.PI / 12.5;
        controls.maxAzimuthAngle = Math.PI / 12.5;
      },
      onComplete: () => {
        // Show orb again after zoom-out completes
        if (clickedOrb) {
          const orb = orbObjectsRef.current.find(o => o.name === clickedOrb);
          if (orb) orb.visible = true;
        }
        setClickedOrbName(null);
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
      <div 
        ref={containerRef} 
        className="scene-container" 
        onClick={handleClick}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      />
      
      {/* Gradient overlay */}
      <div className="gradient-overlay" />
      
      {/* Tutorial text */}
      {showTutorial && !isZoomedIn && (
        <div className="world-tutorial-text">
          {t('world.tutorial_hint')}
        </div>
      )}
      
      {loading && !error && (
        <div className="world-loader">
          <div className="world-loader-text">{t('world.loading')}</div>
          <div className="world-loader-bar">
            <div 
              className="world-loader-bar-fill" 
              style={{ width: `${loadingProgress}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <div className="world-error-overlay">
          <div className="world-error-content">
            <svg 
              className="world-error-icon"
              width="48" 
              height="48" 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <h2 className="world-error-title">Loading Error</h2>
            <p className="world-error-message">{error}</p>
            <button
              className="world-error-btn"
              onClick={() => {
                setError(null);
                setLoading(true);
                setLoadingProgress(0);
                if (sceneRef.current) {
                  loadModel(sceneRef.current);
                }
              }}
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {isContextLost && (
        <div className="world-error-overlay">
          <div className="world-error-content">
            <div className="world-error-spinner" />
            <h2 className="world-error-title">WebGL Context Lost</h2>
            <p className="world-error-message">
              The 3D graphics context was lost. The scene will automatically restore when the browser recovers.
            </p>
            <p className="world-error-hint">
              This can happen due to GPU driver issues, system sleep, or too many WebGL contexts.
            </p>
            <button
              className="world-error-btn"
              onClick={() => window.location.reload()}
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
              size={isMobile ? "sm" : "md"}
              onClick={returnToOriginalView}
              aria-label={t('aria.go_back')}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 18L12 6M12 18L6 12M12 18L18 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className="btn-text-nowrap">{t('world.go_back')}</span>
            </Button>
            <Button 
              variant="primary"
              size={isMobile ? "sm" : "md"}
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
                <svg className="btn-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 3V16M12 16L7 11M12 16L17 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M3 20H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              )}
              {orbData.button.external && (
                <svg className="btn-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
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
