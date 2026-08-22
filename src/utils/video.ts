import * as THREE from 'three';

/**
 * Videos shown on the TV of the room, in playlist order.
 * `label` is deliberately not translated: they are titles of my own pieces.
 */
export const TV_PLAYLIST = [
  { src: '/room/tv/01-camera-club-silencio.mp4', label: 'Camera x Club Silencio' },
  { src: '/room/tv/02-insetti-al-mrsn.mp4', label: 'Insetti al MRSN' },
] as const;

export interface VideoState {
  index: number;
  label: string;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
}

let video: HTMLVideoElement | null = null;
let currentIndex = 0;
const listeners = new Set<(state: VideoState) => void>();

const readState = (): VideoState => ({
  index: currentIndex,
  label: TV_PLAYLIST[currentIndex].label,
  isPlaying: Boolean(video) && !video!.paused && !video!.ended,
  currentTime: video?.currentTime ?? 0,
  duration: Number.isFinite(video?.duration ?? NaN) ? (video as HTMLVideoElement).duration : 0,
});

const emit = () => {
  const state = readState();
  listeners.forEach((listener) => listener(state));
};

const getOrCreateVideo = (): HTMLVideoElement => {
  if (!video) {
    video = document.createElement('video');
    video.setAttribute('playsinline', '');
    video.loop = false; // the playlist advances instead of looping a single clip
    video.muted = true; // Required for autoplay on most browsers
    video.addEventListener('play', emit);
    video.addEventListener('pause', emit);
    video.addEventListener('timeupdate', emit);
    video.addEventListener('durationchange', emit);
    video.addEventListener('loadedmetadata', emit);
    video.addEventListener('ended', () => {
      // Chain to the next clip so the TV never goes black.
      nextVideo();
    });
  }
  return video;
};

/** Loads a playlist entry, keeping the same element so the Three.js texture stays valid. */
const loadIndex = (index: number, autoplay: boolean) => {
  const videoElement = getOrCreateVideo();
  currentIndex = ((index % TV_PLAYLIST.length) + TV_PLAYLIST.length) % TV_PLAYLIST.length;
  videoElement.src = TV_PLAYLIST[currentIndex].src;
  videoElement.load();
  if (autoplay) {
    void videoElement.play().catch(() => { });
  }
  emit();
};

export const createVideoPlane = () => {
  const videoElement = getOrCreateVideo();
  loadIndex(currentIndex, false);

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
  void video?.play().catch(() => { });
}

export function pauseVideo() {
  video?.pause();
}

export function togglePlayVideo() {
  if (!video) return;
  if (video.paused || video.ended) {
    playVideo();
  } else {
    pauseVideo();
  }
}

export function nextVideo() {
  loadIndex(currentIndex + 1, true);
}

export function previousVideo() {
  loadIndex(currentIndex - 1, true);
}

/** Seeks the current clip; `time` is in seconds and clamped to its duration. */
export function seekVideo(time: number) {
  if (!video || !Number.isFinite(video.duration)) return;
  video.currentTime = Math.min(Math.max(time, 0), video.duration);
  emit();
}

export function rewindVideo() {
  if (video && video.currentTime > 0) {
    video.currentTime = 0;
  }
}

export function getVideoState(): VideoState {
  return readState();
}

/** Subscribes to playback changes and returns the unsubscribe function. */
export function subscribeVideo(listener: (state: VideoState) => void) {
  listeners.add(listener);
  listener(readState());
  return () => {
    listeners.delete(listener);
  };
}

export function disposeVideo() {
  if (video) {
    video.pause();
    video.src = '';
    video.load();
    video = null;
  }
  currentIndex = 0;
  emit();
}
