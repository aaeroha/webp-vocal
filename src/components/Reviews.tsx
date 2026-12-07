import { Star } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { AVITO_REVIEWS_URL, REVIEWS_CONTENT, YANDEX_PROFILE_URL } from '../data/content';
import { useReveal } from '../hooks/useReveal';

const FLOATING_CHAT_BUBBLES = [
  { left: '5%', size: 42, dur: '9.5s', delay: '0s', dx: '22px', op: 0.24 },
  { left: '16%', size: 58, dur: '12.5s', delay: '2.1s', dx: '-18px', op: 0.2 },
  { left: '28%', size: 36, dur: '8.2s', delay: '1.0s', dx: '15px', op: 0.26 },
  { left: '41%', size: 64, dur: '13.5s', delay: '3.4s', dx: '-24px', op: 0.18 },
  { left: '55%', size: 46, dur: '10.2s', delay: '0.6s', dx: '20px', op: 0.24 },
  { left: '68%', size: 54, dur: '11.8s', delay: '2.8s', dx: '-16px', op: 0.22 },
  { left: '80%', size: 38, dur: '8.8s', delay: '1.5s', dx: '14px', op: 0.25 },
  { left: '91%', size: 60, dur: '12.0s', delay: '4.0s', dx: '-20px', op: 0.2 },
];

function ChatBubbleSvg({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 44" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M8 6H40C43.3 6 46 8.7 46 12V28C46 31.3 43.3 34 40 34H19L10 41V34H8C4.7 34 2 31.3 2 28V12C2 8.7 4.7 6 8 6Z"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx="16" cy="20" r="2.4" fill="currentColor" />
      <circle cx="24" cy="20" r="2.4" fill="currentColor" />
      <circle cx="32" cy="20" r="2.4" fill="currentColor" />
    </svg>
  );
}

function YandexLogo() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-7 w-7 shrink-0"
      fill="none"
    >
      <circle cx="12" cy="12" r="12" fill="#FC3F1D" />
      <path
        d="M13.56 6.2h-1.48c-2.25 0-3.44 1.15-3.44 2.86 0 1.4.62 2.2 1.88 3.04l1.04.7-2.98 5h-2.1l2.7-4.5c-1.56-1.12-2.42-2.28-2.42-4.14 0-2.74 1.94-4.56 5.26-4.56h3.48v13.2h-1.94V6.2z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

function AvitoLogo() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-7 w-7 shrink-0"
      fill="none"
    >
      <circle cx="8.2" cy="15.8" r="5" fill="#04E061" />
      <circle cx="15.8" cy="7.5" r="3.9" fill="#00AAFF" />
      <circle cx="6.8" cy="7.2" r="2.6" fill="#965EEB" />
      <circle cx="16.5" cy="16.2" r="2.9" fill="#FF4053" />
    </svg>
  );
}

export function Reviews() {
  const { ref: sectionRef, isVisible, isInView } = useReveal({ threshold: 0.08 });
  const trackItems = [...REVIEWS_CONTENT.items, ...REVIEWS_CONTENT.items, ...REVIEWS_CONTENT.items];
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const exactScrollRef = useRef(0);
  const userPauseUntilRef = useRef(0);
  const lastProgrammaticAtRef = useRef(0);
  const initializedLoopRef = useRef(false);
  const [isPaused, setIsPaused] = useState(false);
  const dragStateRef = useRef({ active: false, startX: 0, startScrollLeft: 0, moved: false });

  const pauseAutoScrollBriefly = (ms = 1400) => {
    userPauseUntilRef.current = Math.max(userPauseUntilRef.current, performance.now() + ms);
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || initializedLoopRef.current) return;
    const seg = el.scrollWidth / 3;
    if (seg > 0) {
      lastProgrammaticAtRef.current = performance.now();
      el.scrollLeft = seg;
      exactScrollRef.current = seg;
      initializedLoopRef.current = true;
    }
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !isInView) return;

    if (!initializedLoopRef.current && el.scrollWidth > 0) {
      const seg = el.scrollWidth / 3;
      lastProgrammaticAtRef.current = performance.now();
      el.scrollLeft = seg;
      initializedLoopRef.current = true;
    }
    exactScrollRef.current = el.scrollLeft;
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(50, now - lastTime);
      lastTime = now;

      if (
        !isPaused &&
        !dragStateRef.current.active &&
        now >= userPauseUntilRef.current &&
        el.scrollWidth > el.clientWidth
      ) {
        const seg = el.scrollWidth / 3;
        exactScrollRef.current += (dt / 1000) * 32;
        if (exactScrollRef.current >= seg * 2) {
          exactScrollRef.current -= seg;
        }
        lastProgrammaticAtRef.current = now;
        el.scrollLeft = exactScrollRef.current;
      } else {
        exactScrollRef.current = el.scrollLeft;
      }
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isInView, isPaused]);

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const el = scrollRef.current;
    if (!el) return;
    e.preventDefault();
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
  };

  useEffect(() => {
    const onWinMouseMove = (e: globalThis.MouseEvent) => {
      const el = scrollRef.current;
      if (!el || !dragStateRef.current.active) return;
      const dx = e.clientX - dragStateRef.current.startX;
      if (Math.abs(dx) > 4) dragStateRef.current.moved = true;
      let nextLeft = dragStateRef.current.startScrollLeft - dx;
      const seg = el.scrollWidth / 3;
      if (seg > 0) {
        if (nextLeft >= seg * 2) {
          nextLeft -= seg;
          dragStateRef.current.startScrollLeft -= seg;
        } else if (nextLeft < seg * 0.15) {
          nextLeft += seg;
          dragStateRef.current.startScrollLeft += seg;
        }
      }
      lastProgrammaticAtRef.current = performance.now();
      el.scrollLeft = nextLeft;
      exactScrollRef.current = nextLeft;
    };

    const onWinMouseUp = () => {
      dragStateRef.current.active = false;
      if (scrollRef.current) exactScrollRef.current = scrollRef.current.scrollLeft;
    };

    window.addEventListener('mousemove', onWinMouseMove);
    window.addEventListener('mouseup', onWinMouseUp);
    return () => {
      window.removeEventListener('mousemove', onWinMouseMove);
      window.removeEventListener('mouseup', onWinMouseUp);
    };
  }, []);

  return (
    <section id="reviews" className="relative z-10 scroll-mt-24 overflow-hidden py-14 sm:py-20 lg:py-24">
      {/* Infinite Rising Message Bubbles with 3 Dots and smooth top/bottom fade mask */}
      {isInView && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden text-[#B45309] dark:text-[#E2A856]"
          style={{
            maskImage: 'linear-gradient(to bottom, transparent 0%, black 18%, black 80%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, black 18%, black 80%, transparent 100%)',
          }}
        >
          {FLOATING_CHAT_BUBBLES.map((b, idx) => (
            <div
              key={idx}
              className="animate-bubble-rise absolute -bottom-16"
              style={
                {
                  left: b.left,
                  animationDelay: b.delay,
                  '--bubble-dur': b.dur,
                  '--bubble-dx': b.dx,
                  '--bubble-op': b.op,
                } as CSSProperties
              }
            >
              <ChatBubbleSvg size={b.size} />
            </div>
          ))}
        </div>
      )}

      <div
        ref={sectionRef}
        className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className={`reveal-left max-w-2xl ${isVisible ? 'is-visible' : ''}`}>
            <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-[#B45309] dark:text-[#E2A856]">
              {REVIEWS_CONTENT.eyebrow}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight text-zinc-900 dark:text-[#F5F3EF] sm:text-4xl lg:text-[2.85rem]">
              {REVIEWS_CONTENT.title}
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-base">
              {REVIEWS_CONTENT.subtitle}
            </p>
          </div>

          {/* Twin 5.0 Profile Badges: always side-by-side in 2 columns on mobile */}
          <div
            style={{ transitionDelay: '120ms' }}
            className={`reveal-right grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:items-stretch sm:gap-3 ${isVisible ? 'is-visible' : ''}`}
          >
            <a
              href={YANDEX_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 sm:gap-3 rounded-2xl border border-[#B45309]/30 bg-[#F2EDE6]/95 px-3 py-2.5 sm:min-w-[215px] sm:px-4 sm:py-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#B45309]/60 hover:shadow-md dark:border-[#E2A856]/35 dark:bg-[#16151C] dark:hover:border-[#E2A856]/65 dark:gold-glow-hover"
            >
              <YandexLogo />
              <span className="font-serif text-2xl sm:text-3xl font-semibold leading-none text-[#B45309] dark:text-[#E2A856]">
                {REVIEWS_CONTENT.yandexRating}
              </span>
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-0.5 text-[#D97706] dark:text-[#E2A856]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-current" />
                  ))}
                </div>
                <p className="mt-1 truncate text-[11px] sm:text-xs font-semibold text-zinc-800 dark:text-[#F5F3EF]">
                  Яндекс 5.0
                </p>
              </div>
            </a>

            <a
              href={AVITO_REVIEWS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 sm:gap-3 rounded-2xl border border-[#04B44B]/45 bg-[#F2EDE6]/95 px-3 py-2.5 sm:min-w-[215px] sm:px-4 sm:py-3 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#04B44B]/80 hover:shadow-md dark:border-[#04E061]/40 dark:bg-[#16151C] dark:hover:border-[#04E061]/75"
            >
              <AvitoLogo />
              <span className="font-serif text-2xl sm:text-3xl font-semibold leading-none text-[#049A40] dark:text-[#04E061]">
                {REVIEWS_CONTENT.avitoRating}
              </span>
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-0.5 text-[#D97706] dark:text-[#E2A856]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3 w-3 sm:h-3.5 sm:w-3.5 fill-current" />
                  ))}
                </div>
                <p className="mt-1 truncate text-[11px] sm:text-xs font-semibold text-zinc-800 dark:text-[#F5F3EF]">
                  Авито 5.0
                </p>
              </div>
            </a>
          </div>
        </div>

        {/* Seamless infinite auto-scroll with mouse drag-to-scroll & touch swipe (no arrow clutter) */}
        <div
          style={{ transitionDelay: '180ms' }}
          className={`reveal-scale relative mt-8 rounded-2xl sm:mt-10 ${
            isVisible ? 'is-visible' : ''
          }`}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => {
            setIsPaused(false);
            pauseAutoScrollBriefly(400);
          }}
          onTouchStart={() => pauseAutoScrollBriefly(2200)}
          onTouchMove={() => pauseAutoScrollBriefly(2000)}
          onTouchEnd={() => pauseAutoScrollBriefly(1400)}
          onWheel={() => pauseAutoScrollBriefly(1400)}
        >
          <div
            aria-hidden="true"
            className="hidden sm:block pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-[#FAF8F5] to-transparent dark:from-[#0D0C10]"
          />
          <div
            aria-hidden="true"
            className="hidden sm:block pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-[#FAF8F5] to-transparent dark:from-[#0D0C10]"
          />

          <div
            ref={scrollRef}
            onMouseDown={handleMouseDown}
            onScroll={() => {
              const el = scrollRef.current;
              if (!el) return;
              const now = performance.now();
              if (now - lastProgrammaticAtRef.current > 32) {
                pauseAutoScrollBriefly(1400);
              }
              const seg = el.scrollWidth / 3;
              if (seg > 0) {
                if (el.scrollLeft >= seg * 2) {
                  lastProgrammaticAtRef.current = now;
                  el.scrollLeft -= seg;
                } else if (el.scrollLeft <= seg * 0.15) {
                  lastProgrammaticAtRef.current = now;
                  el.scrollLeft += seg;
                }
              }
              exactScrollRef.current = el.scrollLeft;
            }}
            onDragStart={(e) => e.preventDefault()}
            onClickCapture={(e) => {
              if (dragStateRef.current.moved) {
                e.preventDefault();
                dragStateRef.current.moved = false;
              }
            }}
            className="flex cursor-grab active:cursor-grabbing select-none items-stretch gap-3.5 overflow-x-auto px-1 py-2 sm:gap-5 sm:px-4"
            style={{ scrollbarWidth: 'none' }}
          >
            {trackItems.map((review, idx) => (
              <a
                key={`${review.id}-${idx}`}
                href={review.url}
                target="_blank"
                rel="noopener noreferrer"
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                className={`group flex w-[272px] shrink-0 flex-col rounded-2xl border bg-[#F2EDE6]/92 p-4 transition-[transform,border-color,box-shadow] duration-300 md:hover:-translate-y-1 hover:shadow-md dark:bg-[#16151C]/95 dark:gold-glow-hover sm:w-[340px] sm:p-6 ${
                  review.platform === 'Авито'
                    ? 'border-[#04B44B]/30 hover:border-[#04B44B]/70 dark:border-[#04E061]/25 dark:hover:border-[#04E061]/65'
                    : 'border-zinc-900/10 hover:border-[#B45309]/40 dark:border-white/10 dark:hover:border-[#E2A856]/45'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-serif text-lg sm:text-xl font-semibold leading-tight text-zinc-900 dark:text-[#F5F3EF]">
                      {review.author}
                    </p>
                    <p className="mt-0.5 text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400">
                      {review.date}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      review.platform === 'Авито'
                        ? 'bg-[#04B44B]/12 text-[#049A40] dark:bg-[#04E061]/15 dark:text-[#04E061]'
                        : 'bg-[#B45309]/10 text-[#B45309] dark:bg-[#E2A856]/15 dark:text-[#E2A856]'
                    }`}
                  >
                    {review.platform}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center gap-0.5 text-[#D97706] dark:text-[#E2A856]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 sm:h-4 sm:w-4 fill-current" />
                  ))}
                </div>

                <p className="mt-2.5 line-clamp-5 sm:line-clamp-none text-[13.5px] sm:text-[14.5px] leading-[1.6] text-zinc-700 dark:text-zinc-300">
                  «{review.text}»
                </p>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
