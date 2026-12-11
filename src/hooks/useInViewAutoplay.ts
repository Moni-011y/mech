import { useEffect } from 'react';
import type { RefObject } from 'react';

/**
 * Autoplay a muted demo video only while it is on screen.
 *
 * Players render with preload="metadata" (no autoPlay), so off-screen videos fetch just their
 * header instead of all downloading at once — on a slow connection several simultaneous 2–10 MB
 * downloads meant none of them ever started. When the video scrolls into view it starts loading
 * and playing; when it leaves it pauses. A pause made by the visitor is respected: the video is
 * only resumed automatically if this hook paused it.
 */
export function useInViewAutoplay(videoRef: RefObject<HTMLVideoElement | null>) {
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let pausedByUs = false;
    let started = false;

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!started || pausedByUs) {
            started = true;
            pausedByUs = false;
            video.play().catch(() => {});
          }
        } else if (!video.paused) {
          pausedByUs = true;
          video.pause();
        }
      },
      { rootMargin: '150px 0px', threshold: 0.15 },
    );
    io.observe(video);
    return () => io.disconnect();
  }, [videoRef]);
}
