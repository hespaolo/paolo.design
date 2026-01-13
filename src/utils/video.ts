import * as THREE from 'three';

let video: HTMLVideoElement | null = null;

const getOrCreateVideo = (): HTMLVideoElement => {
  if (!video) {
    video = document.createElement('video');
    video.setAttribute('playsinline', '');
    video.loop = true;
    video.muted = true; // Required for autoplay on most browsers
  }
  return video;
};

export const createVideoPlane = (videoSrc: string) => {
  const videoElement = getOrCreateVideo();
  videoElement.src = videoSrc;
  videoElement.load();

  const videoTexture = new THREE.VideoTexture(videoElement);
  const videoMaterial = new THREE.MeshBasicMaterial({ map: videoTexture });
  const planeGeometry = new THREE.PlaneGeometry(2, 1.125);

  const videoPlane = new THREE.Mesh(planeGeometry, videoMaterial);
  videoPlane.rotation.y = -Math.PI / 2;
  videoPlane.position.set(2.44, 0.16, 3.10);
  videoPlane.name = 'TVPlane';
  videoPlane.raycast = () => { };

  return videoPlane;
};

export function playVideo() {
  video?.play();
}

export function pauseVideo() {
  video?.pause();
}

export function rewindVideo() {
  if (video && video.currentTime > 0) {
    video.currentTime = 0;
  }
}

export function disposeVideo() {
  if (video) {
    video.pause();
    video.src = '';
    video.load();
    video = null;
  }
}
