import * as THREE from 'three';

const video: HTMLVideoElement = document.createElement('video') as HTMLVideoElement;

export const createVideoPlane = (videoSrc: string) => {
  video.setAttribute('playsinline', '');
  video.src = videoSrc; // Set the path to your video file
  video.load();

  const videoTexture = new THREE.VideoTexture(video);
  const videoMaterial = new THREE.MeshBasicMaterial({ map: videoTexture });
  const planeGeometry = new THREE.PlaneGeometry(2, 1.125); // Adjust size to scale down

  const videoPlane = new THREE.Mesh(planeGeometry, videoMaterial);
  videoPlane.rotation.y = -Math.PI / 2;
  videoPlane.position.set(2.44, 0.16, 3.10); // Adjust position as needed
  videoPlane.name = 'TVPlane'; // Assign a name for easy reference
  videoPlane.raycast = () => { };

  return videoPlane;
};

export function playVideo() {
  if (video) {
    video.play();
  }
}

export function pauseVideo() {
  if (video) {
    video.pause();
  }
}

export function rewindVideo() {
  if (video.currentTime > 0) {
    video.currentTime = 0; // Rewind to beginning
  } else {
    console.warn('Video is already at the beginning');
  }
}
