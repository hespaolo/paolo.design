import { memo, useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import gsap from 'gsap';
import Button from './Button';
import { createVideoPlane } from '../utils/video';
import './MyRoomScene.css';

interface ObjectCoordinates {
  origin: { x: number; y: number; z: number };
  target: { x: number; y: number; z: number };
  polar: { min: number; max: number };
  azimuth: { min: number; max: number };
}

const objectCoordinates: { [key: string]: ObjectCoordinates } = {
  'TV_TV_0': {
    origin: { x: 2.45, y: 0.09, z: 2.65 },
    target: { x: 0.71, y: 0.06, z: 3 },
    polar: { min: Math.PI / 2.5, max: Math.PI / 1.99 },
    azimuth: { min: -Math.PI / 2.3, max: -Math.PI / 18 }
  },
  'AbstractArt_AbstractArt_0': {
    origin: { x: 0.83, y: 0.31, z: 0.01 },
    target: { x: 0.86, y: 0.55, z: 2.09 },
    polar: { min: Math.PI / 3, max: Math.PI / 2 },
    azimuth: { min: -Math.PI / 4, max: Math.PI / 4 }
  },
  'CoffeeTable_CoffeeTable_0': {
    origin: { x: -0.01, y: -1.09, z: 2.46 },
    target: { x: -0.03, y: -0.35, z: 4.14 },
    polar: { min: Math.PI / 3, max: Math.PI / 2 },
    azimuth: { min: -Math.PI / 4, max: Math.PI / 4 }
  },
  'Pillows_Pillows_0': {
    origin: { x: -1.76, y: -0.82, z: 0.79 },
    target: { x: -0.29, y: -0.37, z: 2.41 },
    polar: { min: Math.PI / 3, max: Math.PI / 2 },
    azimuth: { min: 0, max: Math.PI / 2 }
  }
};

// Add ORB entries dynamically
['TV_TV_0', 'AbstractArt_AbstractArt_0', 'CoffeeTable_CoffeeTable_0', 'Pillows_Pillows_0'].forEach(key => {
  objectCoordinates[`${key}_ORB`] = objectCoordinates[key];
});

const MyRoomScene = memo(() => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [sceneClickable, setSceneClickable] = useState(false);
  const [isZoomedIn, setIsZoomedIn] = useState(false);
  const [debugMode] = useState(false);
  const [cameraTilt, setCameraTilt] = useState(0); // -1: left, 0: center, 1: right
  const [clickedOrbName, setClickedOrbName] = useState<string | null>(null);

  const orbObjectsRef = useRef<THREE.Object3D[]>([]);
  const nonOrbObjectsRef = useRef<THREE.Object3D[]>([]);
  const clickableObjectsRef = useRef<THREE.Object3D[]>([]);
  const animationFrameRef = useRef<number | undefined>(undefined);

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
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (containerRef.current && renderer.domElement) {
        containerRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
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

    const orbPositions = [
      { name: 'AbstractArt_AbstractArt_0_ORB', pos: [0.8, 0.18, 0.1] },
      { name: 'CoffeeTable_CoffeeTable_0_ORB', pos: [0, -1, 2.5] },
      { name: 'TV_TV_0_ORB', pos: [2.4, 0.18, 3] },
      { name: 'Pillows_Pillows_0_ORB', pos: [-1.76, -0.82, 0.79] }
    ];

    orbPositions.forEach(({ name, pos }) => {
      const orb = new THREE.Mesh(orbGeometry, orbMaterial);
      orb.name = name;
      orb.position.set(pos[0], pos[1], pos[2]);
      scene.add(orb);
      orbObjectsRef.current.push(orb);

      // Pulsing animation
      gsap.to(orb.scale, {
        duration: 2,
        x: 1.2,
        y: 1.2,
        z: 1.2,
        yoyo: true,
        repeat: -1,
        ease: "power1.inOut"
      });

      // Add light
      const light = orbLight.clone();
      light.name = name;
      light.position.set(pos[0], pos[1], pos[2]);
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

      // Categorize objects
      model.traverse((child: THREE.Object3D) => {
        if ((child as THREE.Mesh).isMesh) {
          if (objectCoordinates[child.name]) {
            nonOrbObjectsRef.current.push(child);
          }
        }
      });

      // Add video plane
      scene.add(createVideoPlane('/room/tempvideo.mp4'));

      updateClickableObjects();
      setLoading(false);
      setSceneClickable(true);
    } catch (error) {
      console.error('Error loading model:', error);
      setLoading(false);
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
    const coords = objectCoordinates[clickedObject.name];
    if (!coords || !controlsRef.current || !cameraRef.current) return;

    const controls = controlsRef.current;
    const camera = cameraRef.current;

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
    const panDistance = 2; // Distance to pan the focus point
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
      
      {loading && (
        <div className="loading-overlay">
          <h2>Loading... {loadingProgress}%</h2>
        </div>
      )}

      {/* Bottom Action Bar - Shows when orb is clicked */}
      {isZoomedIn && clickedOrbName && (
        <div className="orb-action-bar">
          <Button 
            variant="outline-dark"
            onClick={returnToOriginalView}
            aria-label="Go back"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 18L12 6M12 18L6 12M12 18L18 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span style={{ whiteSpace: 'nowrap' }}>Go Back</span>
          </Button>
          <Button 
            variant="primary"
            onClick={() => window.location.href = `/project/${clickedOrbName.toLowerCase()}`}
            aria-label={`View ${clickedOrbName} project`}
          >
            View Project
          </Button>
        </div>
      )}

      {/* Navigation arrows - Mobile only */}
      {!isZoomedIn && (
        <div className="world-nav-buttons">
          <button 
            className="world-nav-btn" 
            onClick={() => tiltCamera('left')}
            disabled={cameraTilt === -1}
            aria-label="Tilt left"
          >
            <img src="/icons-world/left-arrow.svg" alt="Tilt left" />
          </button>
          <button 
            className="world-nav-btn" 
            onClick={() => tiltCamera('right')}
            disabled={cameraTilt === 1}
            aria-label="Tilt right"
          >
            <img src="/icons-world/right-arrow.svg" alt="Tilt right" />
          </button>
        </div>
      )}
    </div>
  );
});

MyRoomScene.displayName = 'MyRoomScene';

export default MyRoomScene;
