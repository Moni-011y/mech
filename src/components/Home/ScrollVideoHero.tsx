import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/*
 * Scroll-driven cinematic hero.
 *
 * Why a frame sequence on <canvas> instead of seeking a <video>:
 * scrubbing video.currentTime is asynchronous — every seek has to wait for the decoder, and while a
 * seek is in flight further seeks are dropped. Measured on this page it managed ~20 seeks/s and
 * showed only 31 of the 240 frames over a full scroll, which is the stutter people saw.
 * Pre-decoded WebP frames drawn with drawImage() update in the same frame as the scroll, every time.
 *
 * - Frames load coarse → fine (every 32nd, 16th, … frame first), so scrolling works within a
 *   fraction of a second and fills in while the user reads the first headline.
 * - One rAF loop eases the displayed frame towards the scroll position with time-based damping,
 *   and stops as soon as it settles. When moving slowly it crossfades neighbouring frames, so
 *   motion is continuous even between the source's 24 fps frames.
 * - Nothing in the scroll path touches React state.
 *
 * Fallbacks: prefers-reduced-motion → still poster; Save-Data or very low-memory devices → a
 * small muted loop video.
 */

const FRAME_COUNT = 240;
const frameUrl = (set: 'hd' | 'sd', i: number) => `/hero/frames/${set}/${String(i + 1).padStart(3, '0')}.webp`;
const LOOP_SRC = '/hero/engine-loop-mobile.mp4';
const POSTER = '/hero/engine-poster.jpg';

/** scroll distance of the pinned sequence, in viewport heights */
const SCROLL_LENGTH = { desktop: 3.2, mobile: 2.4 };
/** easing time constant (s) of the frame follow — larger feels heavier / more cinematic */
const FOLLOW_TAU = 0.12;

const CHAPTERS = [
  { key: 'design', label: 'Design' },
  { key: 'explode', label: 'Explode' },
  { key: 'assemble', label: 'Assemble' },
  { key: 'blueprint', label: 'Blueprint' },
] as const;

type Mode = 'scrub' | 'loop' | 'static';

function pickMode(): Mode {
  if (typeof window === 'undefined') return 'static';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'static';
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData || (nav.deviceMemory !== undefined && nav.deviceMemory < 2)) return 'loop';
  return 'scrub';
}

/** order frames load in: ends first, then progressively finer strides */
function loadOrder(n: number) {
  const order: number[] = [0, n - 1];
  const seen = new Set(order);
  for (let stride = 32; stride >= 1; stride >>= 1) {
    for (let i = 0; i < n; i += stride) if (!seen.has(i)) { seen.add(i); order.push(i); }
  }
  return order;
}

export default function ScrollVideoHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const loaderRef = useRef<HTMLSpanElement>(null);
  const [mode, setMode] = useState<Mode>(pickMode);
  const [ready, setReady] = useState(false);
  const [navH, setNavH] = useState(0);
  const navHRef = useRef(0);
  navHRef.current = navH;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setMode(pickMode());
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // always open on the first (Design) stage — on a page reload *and* when arriving from another route.
  // ScrollTrigger.refresh() remembers the scroll position from before it measures and restores it
  // afterwards; after a client-side navigation that is the previous page's position, which would
  // drop the visitor mid-sequence. So until the visitor starts scrolling, every refresh ends at the top.
  useLayoutEffect(() => {
    const html = document.documentElement;
    const prev = history.scrollRestoration;
    // <html class="scroll-smooth"> turns every programmatic scroll into an animation — including the
    // instant jumps ScrollTrigger makes while measuring — so they fight and land mid-sequence.
    // Use instant scrolling while the homepage is mounted; other pages keep smooth anchors.
    const prevBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    history.scrollRestoration = 'manual';
    ScrollTrigger.clearScrollMemory('manual');
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });

    let holdTop = true;
    const toTop = () => {
      if (!holdTop || window.scrollY === 0) return;
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      ScrollTrigger.update();
    };
    const release = () => {
      holdTop = false;
      window.removeEventListener('scroll', toTop);
    };
    const inputs = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
    inputs.forEach((e) => window.addEventListener(e, release, { once: true, passive: true }));
    const timer = window.setTimeout(release, 2000);
    ScrollTrigger.addEventListener('refresh', toTop);
    // a smooth scroll still running on the previous page keeps applying its remaining distance after
    // the route changes; any scroll the visitor didn't make while we hold the top is undone
    window.addEventListener('scroll', toTop, { passive: true });

    return () => {
      history.scrollRestoration = prev;
      html.style.scrollBehavior = prevBehavior;
      window.clearTimeout(timer);
      inputs.forEach((e) => window.removeEventListener(e, release));
      ScrollTrigger.removeEventListener('refresh', toTop);
      window.removeEventListener('scroll', toTop);
    };
  }, []);

  // the navbar is position:fixed — measure it so the hero fills exactly the space below it
  useLayoutEffect(() => {
    const header = document.querySelector('header.fixed') as HTMLElement | null;
    if (!header) return;
    const update = () => setNavH(header.offsetHeight);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(header);
    return () => ro.disconnect();
  }, []);

  // ── scrub mode: frame loading, canvas renderer, pin + captions ──
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const media = mediaRef.current;
    const canvas = canvasRef.current;
    if (mode !== 'scrub' || !section || !media || !canvas) return;
    const ctx2d = canvas.getContext('2d', { alpha: false });
    if (!ctx2d) { setMode('loop'); return; }

    ScrollTrigger.config({ ignoreMobileResize: true });
    const isMobile = window.matchMedia('(max-width: 767px)').matches;
    // full-HD frames only where the canvas really has that many device pixels
    const set: 'hd' | 'sd' = section.clientWidth * Math.min(window.devicePixelRatio || 1, 2) > 1500 ? 'hd' : 'sd';

    const images: (HTMLImageElement | null)[] = new Array(FRAME_COUNT).fill(null);
    let cancelled = false;
    let loadedCount = 0;

    // ---------- renderer ----------
    let cw = 0, ch = 0;
    let target = 0;   // frame position the scroll asks for (float)
    let current = 0;  // frame position on screen (float, eased)
    let progress = 0;
    let drawn = -1, drawnZoom = -1, drawnBlend = -1;
    let raf = 0, last = 0;

    const nearest = (i: number) => {
      if (images[i]) return images[i];
      for (let d = 1; d < FRAME_COUNT; d++) {
        const a = images[i - d], b = images[i + d];
        if (a) return a;
        if (b) return b;
      }
      return null;
    };

    const paint = (img: HTMLImageElement, zoom: number, alpha: number) => {
      const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight) * zoom;
      const w = img.naturalWidth * s, h = img.naturalHeight * s;
      ctx2d.globalAlpha = alpha;
      ctx2d.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
    };

    const draw = (force = false) => {
      if (!cw) return;
      const i0 = Math.floor(current);
      const frac = current - i0;
      // crossfade only while moving slowly; when scrolling fast a single frame per paint is sharper and cheaper
      const slow = Math.abs(target - current) < 1.5;
      const blend = slow && frac > 0.04 && frac < 0.96 && images[i0] && images[i0 + 1] ? Math.round(frac * 20) / 20 : 0;
      const zoom = 1; // no push-in: keep the footage at its native framing and sharpness
      if (!force && i0 === drawn && blend === drawnBlend && Math.abs(zoom - drawnZoom) < 0.0004) return;
      const base = blend ? images[i0]! : nearest(Math.round(current));
      if (!base) return;
      paint(base, zoom, 1);
      if (blend) paint(images[i0 + 1]!, zoom, blend);
      ctx2d.globalAlpha = 1;
      drawn = i0; drawnBlend = blend; drawnZoom = zoom;
    };

    const tick = (now: number) => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
      last = now;
      current += (target - current) * (1 - Math.exp(-dt / FOLLOW_TAU));
      if (Math.abs(target - current) < 0.01) current = target;
      draw();
      if (current === target) { raf = 0; last = 0; } else raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = section.getBoundingClientRect();
      const scale = Math.min(dpr, 2560 / Math.max(1, r.width)); // cap backing store for huge screens
      cw = Math.round(r.width * scale);
      ch = Math.round(r.height * scale);
      canvas.width = cw;
      canvas.height = ch;
      ctx2d.imageSmoothingEnabled = true;
      ctx2d.imageSmoothingQuality = 'high';
      draw(true);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(section);

    // ---------- loader (coarse → fine, 6 at a time) ----------
    const order = loadOrder(FRAME_COUNT);
    const coarseCount = Math.ceil(FRAME_COUNT / 8) + 2; // ready once every 8th frame is in
    let next = 0;
    const loadOne = async (): Promise<void> => {
      while (!cancelled && next < order.length) {
        const i = order[next++];
        const img = new Image();
        img.decoding = 'async';
        img.src = frameUrl(set, i);
        try { await img.decode(); } catch { continue; }
        if (cancelled) return;
        images[i] = img;
        loadedCount++;
        if (loaderRef.current) loaderRef.current.textContent = `${Math.round((loadedCount / FRAME_COUNT) * 100)}%`;
        if (loadedCount === coarseCount) setReady(true);
        // repaint if the new frame is closer to what should be on screen than what is there now
        if (Math.abs(i - current) < 8) draw(true);
      }
    };
    for (let k = 0; k < 6; k++) loadOne();

    // ---------- pin, captions, progress rail ----------
    const gctx = gsap.context(() => {
      const q = gsap.utils.selector(section);
      const bar = section.querySelector<HTMLElement>('[data-progress]');
      let chapter = -1;

      gsap.set(q('div[data-chapter]'), { autoAlpha: 0, y: 40 });
      gsap.set(q('div[data-chapter="design"]'), { autoAlpha: 1, y: 0 });
      const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });
      tl.to(q('[data-scroll-cue]'), { autoAlpha: 0, y: 12, duration: 0.06 }, 0.02)
        .to(q('[data-chapter="design"]'), { autoAlpha: 0, y: -40, duration: 0.08 }, 0.17)
        .to(q('[data-chapter="explode"]'), { autoAlpha: 1, y: 0, duration: 0.08 }, 0.25)
        .to(q('[data-chapter="explode"]'), { autoAlpha: 0, y: -40, duration: 0.08 }, 0.45)
        .to(q('[data-chapter="assemble"]'), { autoAlpha: 1, y: 0, duration: 0.08 }, 0.52)
        .to(q('[data-chapter="assemble"]'), { autoAlpha: 0, y: -40, duration: 0.08 }, 0.7)
        .to(q('[data-chapter="blueprint"]'), { autoAlpha: 1, y: 0, duration: 0.08 }, 0.77)
        .to({}, { duration: 0.001 }, 1);

      const pin = ScrollTrigger.create({
        trigger: section,
        start: () => `top top+=${navHRef.current}`,
        end: () => `+=${window.innerHeight * (isMobile ? SCROLL_LENGTH.mobile : SCROLL_LENGTH.desktop)}`,
        pin: true,
        pinSpacing: true, // must be explicit: the page wrapper is a flex column, where GSAP defaults it to false
        anticipatePin: 1,
        scrub: 0.4,
        animation: tl,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          progress = self.progress;
          target = progress * (FRAME_COUNT - 1);
          kick();
          if (bar) bar.style.transform = `scaleY(${progress})`;
          const c = Math.min(CHAPTERS.length - 1, Math.floor(progress * CHAPTERS.length * 0.999));
          if (c !== chapter) { chapter = c; section.dataset.chapter = String(c); }
        },
      });

      // cinematic exit: once unpinned, the footage drifts slower than the page (parallax)
      gsap.fromTo(media, { yPercent: 0 }, {
        yPercent: 22,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: () => pin.end,
          end: () => pin.end + section.offsetHeight,
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
    }, section);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      gctx.revert();
      images.fill(null);
    };
  }, [mode]);

  // navbar height changed → only re-measure trigger positions; never restart the frame loader
  useEffect(() => { if (navH) ScrollTrigger.refresh(); }, [navH]);

  // ── loop fallback: lightweight autoplay; pause while off-screen to save battery ──
  useEffect(() => {
    if (mode !== 'loop') return;
    const video = videoRef.current;
    if (!video) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) video.play().catch(() => {});
      else video.pause();
    });
    io.observe(video);
    return () => io.disconnect();
  }, [mode]);

  const scrub = mode === 'scrub';

  return (
    <section
      ref={sectionRef}
      data-chapter="0"
      className="group/hero relative w-full overflow-hidden bg-[#0b1a2c] text-white"
      style={{ height: navH ? `calc(100svh - ${navH}px)` : '88svh', minHeight: 520 }}
      aria-label="Mechanical engineering showcase"
    >
      {/* ── media layer (moves as one composited layer for the parallax exit) ── */}
      <div ref={mediaRef} className="absolute inset-0 will-change-transform">
        <img src={POSTER} alt="" className="absolute inset-0 h-full w-full object-cover" decoding="async" />
        {scrub && <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden />}
        {mode === 'loop' && (
          <video
            ref={videoRef}
            className="absolute inset-0 h-full w-full object-cover"
            src={LOOP_SRC}
            poster={POSTER}
            autoPlay
            loop
            muted
            playsInline
            disablePictureInPicture
            aria-hidden
            tabIndex={-1}
          />
        )}
      </div>

      {/* no colour overlays: the footage is shown exactly as delivered; captions carry their own text shadow */}

      {/* ── chapter captions ── */}
      <div className="relative z-10 mx-auto flex h-full max-w-7xl items-center px-5 sm:px-8 lg:px-10">
        <div className="relative w-full max-w-xl [text-shadow:0_2px_18px_rgba(0,0,0,0.55)]">
          <Chapter id="design" eyebrow="Production-grade mechanical platform">
            <h1 className="text-4xl font-black leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl font-tech">
              Mechanical design,{' '}
              <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-blue-300 bg-clip-text text-transparent [text-shadow:none] [filter:drop-shadow(0_2px_12px_rgba(0,0,0,0.5))]">visualized.</span>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-200 sm:text-lg">
              Learn industrial mechanical design through interactive 3D models, engineering workflows, calculations, drawings and ASME / ISO standards.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/gear-lab"
                className="group inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-bold text-white shadow-[0_0_30px_rgba(37,99,235,0.55)] transition hover:bg-blue-500"
              >
                Enter 3D Gear Lab <span className="transition-transform group-hover:translate-x-1">→</span>
              </Link>
              <Link
                to="/workflow?tab=design-engineer"
                className="inline-flex items-center rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-bold text-white transition hover:border-sky-300/60 hover:bg-white/20"
              >
                Explore Workflow Pipeline
              </Link>
            </div>
          </Chapter>

          {scrub && (
            <>
              <Chapter id="explode" overlay eyebrow="02 · Exploded view">
                <h2 className="text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl font-tech">Every part, understood.</h2>
                <p className="mt-5 max-w-lg text-lg leading-relaxed text-slate-200">
                  Take assemblies apart piece by piece — gears, shafts, bearings and housings — and see how each one carries load and motion.
                </p>
              </Chapter>
              <Chapter id="assemble" overlay eyebrow="03 · Fits & tolerances">
                <h2 className="text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl font-tech">Assembled with precision.</h2>
                <p className="mt-5 max-w-lg text-lg leading-relaxed text-slate-200">
                  Limits, fits and geometric tolerances decide whether parts slide, locate or press together. Explore them in 3D.
                </p>
              </Chapter>
              <Chapter id="blueprint" overlay eyebrow="04 · Drawings & GD&T">
                <h2 className="text-4xl font-black leading-[1.08] tracking-tight sm:text-5xl font-tech">From CAD to blueprint.</h2>
                <p className="mt-5 max-w-lg text-lg leading-relaxed text-slate-200">
                  Turn models into production drawings with feature control frames, datums and ISO 286 fits.
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link to="/standards" className="rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-slate-900 shadow-lg transition hover:bg-sky-50">
                    Explore GD&amp;T Standards
                  </Link>
                  <Link to="/topics" className="rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/20">
                    Browse Topics
                  </Link>
                </div>
              </Chapter>
            </>
          )}
        </div>
      </div>

      {/* ── chapter progress rail (scrub mode) ── */}
      {scrub && (
        <div data-rail className="pointer-events-none absolute right-6 top-1/2 z-10 hidden -translate-y-1/2 items-stretch gap-4 md:flex lg:right-10">
          <div className="relative w-[2px] rounded-full bg-white/20">
            <div data-progress className="absolute inset-0 origin-top scale-y-0 rounded-full bg-gradient-to-b from-sky-300 to-blue-500 shadow-[0_0_10px_rgba(56,189,248,0.8)]" />
          </div>
          <ol className="flex flex-col justify-between gap-7 py-0.5 text-[11px] font-bold uppercase tracking-[0.18em]">
            {CHAPTERS.map((c, i) => (
              <li
                key={c.key}
                className={`transition-colors duration-300 text-white/45 ${
                  ['group-data-[chapter=0]/hero:text-sky-200', 'group-data-[chapter=1]/hero:text-sky-200', 'group-data-[chapter=2]/hero:text-sky-200', 'group-data-[chapter=3]/hero:text-sky-200'][i]
                }`}
              >
                <span className="mr-2 text-white/30">0{i + 1}</span>
                {c.label}
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* ── scroll cue / loader ── */}
      {scrub && (
        <div data-scroll-cue className="pointer-events-none absolute bottom-8 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-2 text-white/85">
          {ready ? (
            <>
              <span className="flex h-9 w-6 justify-center rounded-full border-2 border-white/70 pt-1.5">
                <span className="h-2 w-1 animate-bounce rounded-full bg-sky-300" />
              </span>
              <span className="text-[11px] font-bold uppercase tracking-[0.2em]">Scroll to explore</span>
            </>
          ) : (
            <span className="rounded-full bg-white/80 px-3 py-1 text-[11px] font-bold tracking-wide text-blue-700 shadow">
              Loading animation… <span ref={loaderRef}>0%</span>
            </span>
          )}
        </div>
      )}
    </section>
  );
}

/** first chapter sits in normal flow (it sizes the caption area); later ones overlay it, centred */
function Chapter({
  id, eyebrow, overlay, children,
}: { id: string; eyebrow: string; overlay?: boolean; children: React.ReactNode }) {
  return (
    <div data-chapter={id} className={overlay ? 'absolute inset-x-0 top-1/2 -translate-y-1/2' : 'relative'}>
      <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-sky-300/30 bg-sky-400/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-sky-200">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-sky-300" />
        {eyebrow}
      </div>
      {children}
    </div>
  );
}
