import { useEffect, useRef } from 'react';

const LIGHT_NOTES = [
  { top: '14%', left: '3%', size: 'w-7 h-7', variant: 'single', reverse: false, delay: '0s' },
  { top: '19%', right: '4%', size: 'w-8 h-8', variant: 'double', reverse: true, delay: '0.5s' },
  { top: '24%', left: '10%', size: 'w-6 h-6 hidden md:block', variant: 'double', reverse: false, delay: '1.1s' },
  { top: '29%', right: '9%', size: 'w-9 h-9', variant: 'single', reverse: true, delay: '0.3s' },
  { top: '34%', left: '4%', size: 'w-8 h-8', variant: 'double', reverse: false, delay: '0.8s' },
  { top: '39%', right: '3%', size: 'w-7 h-7', variant: 'single', reverse: true, delay: '1.4s' },
  { top: '44%', left: '5%', size: 'w-7 h-7', variant: 'double', reverse: false, delay: '0.2s' },
  { top: '49%', right: '11%', size: 'w-8 h-8 hidden md:block', variant: 'double', reverse: true, delay: '0.9s' },
  { top: '54%', left: '3%', size: 'w-9 h-9', variant: 'single', reverse: false, delay: '1.6s' },
  { top: '59%', right: '4%', size: 'w-10 h-10', variant: 'single', reverse: true, delay: '0.4s' },
  { top: '64%', left: '9%', size: 'w-6 h-6 hidden md:block', variant: 'double', reverse: false, delay: '1.2s' },
  { top: '69%', right: '6%', size: 'w-8 h-8', variant: 'double', reverse: true, delay: '0.7s' },
  { top: '74%', left: '4%', size: 'w-9 h-9', variant: 'single', reverse: false, delay: '1.0s' },
  { top: '79%', right: '3%', size: 'w-7 h-7', variant: 'double', reverse: true, delay: '0.1s' },
  { top: '84%', left: '6%', size: 'w-8 h-8', variant: 'double', reverse: false, delay: '1.5s' },
  { top: '89%', right: '5%', size: 'w-8 h-8', variant: 'single', reverse: true, delay: '0.6s' },
];

/**
 * Natural human speech / vocal phrase waveform generator:
 * - Produces sharp asymmetrical consonant transients, syllabic bursts, sustained
 *   vibrato vowels, and brief breath pauses travelling naturally across the wave
 *   (instead of a uniform artificial bell curve).
 * - Travels smoothly behind content blocks across all viewports from Hero down to #site-footer.
 */
export function MusicAmbience() {
  const waveTrackRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const waveEl = waveTrackRef.current;
    const canvas = canvasRef.current;
    if (!waveEl || !canvas) return;

    let rafId = 0;
    let isDrawingActive = false;
    let isDisposed = false;
    let minDocY = 860;
    let maxDocY = 2000;
    let isMobile = window.innerWidth < 768;
    let barCount = isMobile ? 88 : 196;

    const ctx = canvas.getContext('2d');
    let cachedDark: boolean | null = null;
    let cachedW = 0;
    let cachedH = 0;
    let axisGrad: CanvasGradient | null = null;
    let barGrad: CanvasGradient | null = null;

    const ensureGradients = (isDark: boolean, w: number, h: number) => {
      if (!ctx) return;
      if (cachedDark === isDark && cachedW === w && cachedH === h && axisGrad && barGrad) return;
      cachedDark = isDark;
      cachedW = w;
      cachedH = h;

      const ag = ctx.createLinearGradient(0, 0, w, 0);
      ag.addColorStop(0, 'rgba(226, 168, 86, 0)');
      ag.addColorStop(0.15, isDark ? 'rgba(226, 168, 86, 0.38)' : 'rgba(180, 83, 9, 0.3)');
      ag.addColorStop(0.5, isDark ? 'rgba(250, 204, 21, 0.55)' : 'rgba(180, 83, 9, 0.42)');
      ag.addColorStop(0.85, isDark ? 'rgba(226, 168, 86, 0.38)' : 'rgba(180, 83, 9, 0.3)');
      ag.addColorStop(1, 'rgba(226, 168, 86, 0)');
      axisGrad = ag;

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      if (isDark) {
        bg.addColorStop(0, 'rgba(226, 168, 86, 0.14)');
        bg.addColorStop(0.32, 'rgba(240, 190, 62, 0.56)');
        bg.addColorStop(0.5, 'rgba(250, 204, 21, 0.92)');
        bg.addColorStop(0.68, 'rgba(240, 190, 62, 0.56)');
        bg.addColorStop(1, 'rgba(226, 168, 86, 0.14)');
      } else {
        bg.addColorStop(0, 'rgba(180, 83, 9, 0.12)');
        bg.addColorStop(0.32, 'rgba(202, 102, 18, 0.48)');
        bg.addColorStop(0.5, 'rgba(217, 119, 6, 0.78)');
        bg.addColorStop(0.68, 'rgba(202, 102, 18, 0.48)');
        bg.addColorStop(1, 'rgba(180, 83, 9, 0.12)');
      }
      barGrad = bg;
    };

    const recalcBounds = () => {
      const heroEl = document.getElementById('top');
      const footerEl = document.getElementById('site-footer');
      const vh = window.innerHeight || 800;
      isMobile = window.innerWidth < 768;
      barCount = isMobile ? 88 : 196;

      const targetW = isMobile ? 700 : 1400;
      const targetH = isMobile ? 200 : 400;
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
        cachedW = 0;
      }

      const heroBottom = heroEl ? heroEl.offsetTop + heroEl.offsetHeight : vh;
      minDocY = Math.round(heroBottom + (isMobile ? 20 : Math.max(40, vh * 0.08)));

      const footerTop = footerEl ? footerEl.offsetTop : document.documentElement.scrollHeight - 160;
      maxDocY = Math.max(minDocY, Math.round(footerTop - vh * 0.45));
    };

    let t = 0;
    let lastDraw = 0;

    // Pseudo-random harmonic speech/vocal envelope at sample coordinate u (travelling vocal stream)
    const sampleVocalEnvelope = (u: number, time: number): number => {
      // Multi-phrase speech bursts + pauses
      const phrase =
        Math.max(0, Math.sin(u * 0.85 + 0.4) * 0.65 + Math.cos(u * 0.37 - 0.8) * 0.45) +
        0.15;
      // Sharp syllabic peaks (transient consonants + vowel sustain)
      const sylA = Math.pow(Math.max(0, Math.sin(u * 2.9 + Math.sin(u * 1.1))), 2.2);
      const sylB = Math.pow(Math.max(0, Math.cos(u * 4.7 - 0.5)), 3.0);
      // High-frequency acoustic flutter inside syllables
      const detail =
        0.48 +
        0.28 * Math.sin(u * 13.7 + time * 1.4) +
        0.24 * Math.cos(u * 23.3 - time * 2.1);

      // Gentle outer window so left & right ends taper into a clean hairline axis
      return Math.min(1, phrase * (sylA * 0.68 + sylB * 0.55) * detail + 0.03);
    };

    const drawSingingWave = (now: number) => {
      if (isDisposed || !isDrawingActive || document.hidden || !ctx) {
        rafId = 0;
        return;
      }
      rafId = window.requestAnimationFrame(drawSingingWave);

      const minInterval = isMobile ? 42 : 32;
      if (now - lastDraw < minInterval) return;
      lastDraw = now;

      const width = canvas.width;
      const height = canvas.height;
      const midY = height / 2;
      const isDark = document.documentElement.classList.contains('dark');
      ensureGradients(isDark, width, height);

      ctx.clearRect(0, 0, width, height);
      t += isMobile ? 0.042 : 0.032;

      const step = width / barCount;
      const barWidth = Math.max(1.5, step * 0.34);

      // Thin glowing horizontal axis line (matching realistic DAW voice track)
      if (axisGrad) {
        ctx.strokeStyle = axisGrad;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, midY);
        ctx.lineTo(width, midY);
        ctx.stroke();
      }

      if (barGrad) ctx.fillStyle = barGrad;

      const maxHalf = height * 0.485;
      for (let i = 0; i < barCount; i++) {
        const norm = i / (barCount - 1);
        const edgeFade = Math.sin(norm * Math.PI);
        const taper = Math.pow(edgeFade, 0.72);
        const u = norm * 14.5 - t * 0.9;
        const env = sampleVocalEnvelope(u, t);
        const upBias = 0.86 + 0.24 * Math.sin(i * 1.9 + t * 3.8);
        const downBias = 0.86 + 0.24 * Math.cos(i * 2.1 - t * 3.5);

        const topH = Math.max(1.5, env * taper * upBias * maxHalf);
        const botH = Math.max(1.5, env * taper * downBias * maxHalf);
        const x = i * step + (step - barWidth) * 0.5;
        ctx.fillRect(x, midY - topH, barWidth, topH + botH);
      }
    };

    const syncLoopState = () => {
      if (isDrawingActive && !document.hidden && !isDisposed) {
        if (!rafId) {
          lastDraw = 0;
          rafId = window.requestAnimationFrame(drawSingingWave);
        }
      } else if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const updateWavePosition = () => {
      const sy = window.scrollY;
      const vh = window.innerHeight;
      const targetDocY = sy + vh * 0.5;
      const clampedY = Math.max(minDocY, Math.min(maxDocY, targetDocY));
      waveEl.style.transform = `translate3d(0, ${clampedY}px, 0)`;

      const distFromViewportCenter = Math.abs(clampedY - targetDocY);
      const visible = sy >= 140 && distFromViewportCenter < vh * 0.95;
      waveEl.style.opacity = sy < 140 ? '0' : '1';
      isDrawingActive = visible;
      syncLoopState();
    };

    recalcBounds();
    updateWavePosition();

    let scrollScheduled = false;
    const onScroll = () => {
      if (scrollScheduled) return;
      scrollScheduled = true;
      window.requestAnimationFrame(() => {
        updateWavePosition();
        scrollScheduled = false;
      });
    };

    let resizeTimer = 0;
    let lastKnownDocH = document.documentElement.scrollHeight;
    const onResize = () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = 0;
        const nextH = document.documentElement.scrollHeight;
        // Ignore minor height jitter while accordions animate; recalc on real layout shifts
        if (Math.abs(nextH - lastKnownDocH) < 28 && cachedW > 0) return;
        lastKnownDocH = nextH;
        window.requestAnimationFrame(() => {
          recalcBounds();
          updateWavePosition();
        });
      }, 220);
    };

    const ro = new ResizeObserver(onResize);
    ro.observe(document.documentElement);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', syncLoopState);

    return () => {
      isDisposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (resizeTimer) window.clearTimeout(resizeTimer);
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', syncLoopState);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
    >
      {/* Ambient glows rendered via cheap radial gradients instead of costly fixed blur-3xl layers */}
      <div className="fixed -top-32 right-[10%] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(194,109,58,0.08)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(226,168,86,0.1)_0%,transparent_70%)]" />
      <div className="fixed top-[45%] -left-32 h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(180,83,9,0.07)_0%,transparent_70%)] dark:bg-[radial-gradient(circle,rgba(226,168,86,0.08)_0%,transparent_70%)]" />

      {/* Single Large Realistic Speech/Singing Waveform — very subtle opacity so text stays crisp */}
      <div
        ref={waveTrackRef}
        className="absolute left-0 right-0 top-0 -mt-44 flex items-center justify-center px-1 sm:px-2 transition-opacity duration-500"
        style={{ willChange: 'transform', opacity: 0 }}
      >
        <canvas
          ref={canvasRef}
          width={1400}
          height={400}
          className="h-72 w-full max-w-[1440px] opacity-[0.11] dark:opacity-[0.14] sm:h-96"
        />
      </div>

      {/* LIGHT MODE: Subtle dancing musical notes below Hero */}
      <div className="block dark:hidden [contain:layout_style]">
        {LIGHT_NOTES.map((note, index) => (
          <div
            key={index}
            className="absolute text-[#B45309]/22"
            style={{
              top: note.top,
              left: note.left,
              right: note.right,
            }}
          >
            <svg
              className={`${note.size} ${note.reverse ? 'animate-float-note-reverse' : 'animate-float-note'}`}
              style={{ animationDelay: note.delay }}
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              {note.variant === 'single' ? (
                <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
              ) : (
                <path d="M21 3v12.5a3.5 3.5 0 1 1-2-3.16V6.4l-9 2.25v8.85a3.5 3.5 0 1 1-2-3.16V6l13-3z" />
              )}
            </svg>
          </div>
        ))}
      </div>
    </div>
  );
}
