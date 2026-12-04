import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { HERO_CONTENT, STATS_CONTENT, type StatCounter } from '../data/content';
import { useReveal } from '../hooks/useReveal';
import { AnimBookingCalendarIcon } from './AnimatedIcons';

interface HeroProps {
  onOpenBooking: () => void;
}

function formatStatNumber(val: number, formatSpaces?: boolean) {
  if (!formatSpaces) return String(val);
  return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function AnimatedStatCard({
  item,
  start,
  delayMs,
}: {
  item: StatCounter;
  start: boolean;
  delayMs: number;
}) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (!start) {
      setDisplayValue(0);
      return;
    }

    let frameId = 0;
    const duration = 1600;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(item.value * eased));

      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [start, item.value]);

  return (
    <div
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`reveal-scale flex h-full flex-col items-center justify-start rounded-2xl border border-zinc-900/10 bg-[#F2EDE6]/95 px-3.5 py-5 text-center transition-all duration-300 hover:-translate-y-1 hover:border-[#B45309]/40 dark:border-white/12 dark:bg-[#16151C]/95 dark:hover:border-[#E2A856]/45 dark:gold-glow-hover sm:px-5 sm:py-6 ${
        start ? 'is-visible' : ''
      }`}
    >
      <div className="flex flex-wrap items-baseline justify-center gap-x-1.5 text-[#B45309] dark:text-[#E2A856]">
        <span className="font-serif text-[1.75rem] font-semibold tracking-tight sm:text-4xl">
          {formatStatNumber(displayValue, item.formatSpaces)}
          {item.suffix ?? ''}
        </span>
        <span className="font-serif text-lg font-semibold sm:text-2xl">
          {item.unit}
        </span>
      </div>
      <p className="mt-2 max-w-[210px] text-[12.5px] leading-snug text-zinc-700 dark:text-zinc-300 sm:text-sm sm:leading-relaxed">
        {item.label}
      </p>
    </div>
  );
}

export function Hero({ onOpenBooking }: HeroProps) {
  const { ref: heroRef, isVisible: heroVisible } = useReveal({ threshold: 0.08, once: true });
  const { ref: statsRef, isVisible: statsVisible } = useReveal({
    threshold: 0.05,
    rootMargin: '0px',
    once: true,
  });

  const [videoReady, setVideoReady] = useState(false);
  const [deviceTier, setDeviceTier] = useState<'mobile' | 'tablet' | 'desktop'>(() => {
    if (typeof window === 'undefined') return 'desktop';
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (conn?.saveData || conn?.effectiveType === '2g') return 'mobile';
    if (window.innerWidth < 768) return 'mobile';
    if (window.innerWidth < 1024) return 'tablet';
    return 'desktop';
  });
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mobileLiftRef = useRef<HTMLDivElement | null>(null);
  const mobileStatsLiftRef = useRef<HTMLDivElement | null>(null);
  const isHeroInViewRef = useRef(true);

  const isAppleSafari =
    typeof navigator !== 'undefined' &&
    (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (/AppleWebKit/.test(navigator.userAgent) &&
        !/Chrome|Chromium|Edg|OPR|Firefox|Android/i.test(navigator.userAgent)));

  const activeSources = HERO_CONTENT.videoVariants[deviceTier];

  useEffect(() => {
    const syncTier = () => {
      const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
      if (conn?.saveData || conn?.effectiveType === '2g') {
        setDeviceTier('mobile');
        return;
      }
      if (window.innerWidth < 768) setDeviceTier('mobile');
      else if (window.innerWidth < 1024) setDeviceTier('tablet');
      else setDeviceTier('desktop');
    };
    window.addEventListener('resize', syncTier, { passive: true });
    return () => window.removeEventListener('resize', syncTier);
  }, []);

  // Track Hero viewport visibility so background video restarts cleanly whenever user returns to top
  useEffect(() => {
    const el = heroRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => {
        isHeroInViewRef.current = entry.isIntersecting;
        if (entry.isIntersecting && videoRef.current?.paused && !document.hidden) {
          videoRef.current.play().catch(() => {});
        }
      },
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [heroRef]);

  // On mobile (< 768px), text starts below the video so the video stays unobstructed;
  // as the user scrolls down, the text & stats block smoothly glide upward with negative marginBottom
  // so NO empty gap is ever left below the stats cards before About!
  useEffect(() => {
    let rafId = 0;
    const updateLift = () => {
      rafId = 0;
      const textEl = mobileLiftRef.current;
      const statsEl = mobileStatsLiftRef.current;
      if (window.innerWidth >= 768) {
        if (textEl) textEl.style.transform = '';
        if (statsEl) {
          statsEl.style.transform = '';
          statsEl.style.marginBottom = '';
        }
        return;
      }
      const lift = Math.min(136, Math.max(0, window.scrollY * 0.72));
      const transformVal = `translate3d(0, -${lift.toFixed(1)}px, 0)`;
      if (textEl) textEl.style.transform = transformVal;
      if (statsEl) {
        statsEl.style.transform = transformVal;
        statsEl.style.marginBottom = `-${lift.toFixed(1)}px`;
      }
    };

    const onScrollOrResize = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateLift);
    };

    updateLift();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, []);

  // Resilient video playback watchdog: resumes video after idle periods, tab switches, or iOS power throttling
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = true;
    vid.defaultMuted = true;
    vid.playsInline = true;

    const attemptPlay = () => {
      if (document.hidden || !isHeroInViewRef.current) return;
      if (!vid.paused && !vid.ended) return;
      vid.play().catch(() => {
        // Autoplay restriction fallback handled silently
      });
    };

    const onReady = () => {
      setVideoReady(true);
      attemptPlay();
    };

    const onEnded = () => {
      vid.currentTime = 0;
      attemptPlay();
    };

    const onPaused = () => {
      if (!document.hidden && isHeroInViewRef.current) {
        window.setTimeout(attemptPlay, 150);
      }
    };

    const onWake = () => {
      if (!document.hidden && isHeroInViewRef.current) {
        attemptPlay();
      }
    };

    const startTimer = window.setTimeout(() => {
      if (vid.readyState >= 2) {
        onReady();
      } else {
        vid.load();
      }
    }, 180);

    const idleKeepAlive = window.setInterval(() => {
      if (!document.hidden && isHeroInViewRef.current && (vid.paused || vid.ended)) {
        attemptPlay();
      }
    }, 6000);

    vid.addEventListener('loadeddata', onReady);
    vid.addEventListener('canplay', onReady);
    vid.addEventListener('canplaythrough', onReady);
    vid.addEventListener('playing', onReady);
    vid.addEventListener('ended', onEnded);
    vid.addEventListener('pause', onPaused);
    vid.addEventListener('stalled', onWake);
    document.addEventListener('visibilitychange', onWake);
    window.addEventListener('pageshow', onWake);
    window.addEventListener('focus', onWake);
    window.addEventListener('touchstart', onWake, { passive: true });

    return () => {
      window.clearTimeout(startTimer);
      window.clearInterval(idleKeepAlive);
      vid.removeEventListener('loadeddata', onReady);
      vid.removeEventListener('canplay', onReady);
      vid.removeEventListener('canplaythrough', onReady);
      vid.removeEventListener('playing', onReady);
      vid.removeEventListener('ended', onEnded);
      vid.removeEventListener('pause', onPaused);
      vid.removeEventListener('stalled', onWake);
      document.removeEventListener('visibilitychange', onWake);
      window.removeEventListener('pageshow', onWake);
      window.removeEventListener('focus', onWake);
      window.removeEventListener('touchstart', onWake);
    };
  }, [deviceTier]);

  // H1 cycling typewriter (Постановка голоса / Современный вокал)
  const phrases = HERO_CONTENT.typewriterPhrases;
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charCount, setCharCount] = useState(phrases[0].length);
  const [isDeleting, setIsDeleting] = useState(false);

  // Subtitle one-shot typewriter ("Я — Валерия Ерохина, ...")
  const fullSubtitle = HERO_CONTENT.subtitle;
  const [subCount, setSubCount] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      ? fullSubtitle.length
      : 0
  );

  useEffect(() => {
    const currentPhrase = phrases[phraseIndex];

    if (!isDeleting && charCount === currentPhrase.length) {
      const pauseTimer = window.setTimeout(() => setIsDeleting(true), 2100);
      return () => window.clearTimeout(pauseTimer);
    }

    if (isDeleting && charCount === 0) {
      setIsDeleting(false);
      setPhraseIndex((prev) => (prev + 1) % phrases.length);
      return;
    }

    const speed = isDeleting ? 45 : 85;
    const timer = window.setTimeout(() => {
      setCharCount((prev) => prev + (isDeleting ? -1 : 1));
    }, speed);

    return () => window.clearTimeout(timer);
  }, [charCount, isDeleting, phraseIndex, phrases]);

  useEffect(() => {
    if (!heroVisible || subCount >= fullSubtitle.length) return;

    const timer = window.setTimeout(() => {
      setSubCount((prev) => Math.min(fullSubtitle.length, prev + 2));
    }, 16);

    return () => window.clearTimeout(timer);
  }, [heroVisible, subCount, fullSubtitle.length]);

  const typedText = phrases[phraseIndex].slice(0, charCount);
  const typedSubtitle = fullSubtitle.slice(0, subCount);
  const isSubtitleTyping = heroVisible && subCount < fullSubtitle.length;

  return (
    <section id="top" ref={heroRef} className="relative z-10 overflow-hidden">
      {/* Upper Band: Original Desktop Video Proportions with Text Aligned to Bottom & Raised Mobile Fold */}
      <div className="relative pt-[195px] pb-6 sm:pt-[245px] sm:pb-8 md:flex [@media(min-width:768px)_and_(min-height:520px)]:min-h-[600px] md:items-end md:pt-44 md:pb-8 [@media(min-width:1024px)_and_(min-height:580px)]:min-h-[680px] lg:pt-56 lg:pb-10 [@media(min-width:1280px)_and_(min-height:640px)]:min-h-[740px] xl:pb-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[255px] overflow-hidden sm:h-[310px] md:inset-0 md:h-full"
        >
          <div className="relative h-full w-full opacity-85 dark:opacity-85 md:opacity-72 md:dark:opacity-78">
            <img
              src={HERO_CONTENT.posterUrl}
              alt=""
              width={1920}
              height={1080}
              fetchPriority="high"
              decoding="async"
              className={`h-full w-full object-cover object-[50%_18%] md:object-[50%_14%] transition-opacity duration-500 ${
                videoReady ? 'opacity-0' : 'opacity-100'
              }`}
            />
            <video
              key={deviceTier}
              ref={videoRef}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              poster={HERO_CONTENT.posterUrl}
              className={`absolute inset-0 h-full w-full object-cover object-[50%_18%] md:object-[50%_14%] transition-opacity duration-700 ${
                videoReady ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {isAppleSafari ? (
                <>
                  <source src={activeSources.mp4} type="video/mp4" />
                  <source src={activeSources.webm} type="video/webm" />
                </>
              ) : (
                <>
                  <source src={activeSources.webm} type="video/webm" />
                  <source src={activeSources.mp4} type="video/mp4" />
                </>
              )}
            </video>
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-[#FAF8F5]/12 via-[#FAF8F5]/45 to-[#FAF8F5] dark:from-[#0D0C10]/20 dark:via-[#0D0C10]/45 dark:to-[#0D0C10] md:from-[#FAF8F5]/55 md:via-[#FAF8F5]/38 dark:md:from-[#0D0C10]/55 dark:md:via-[#0D0C10]/35" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 md:h-28 bg-gradient-to-t from-[#FAF8F5] via-[#FAF8F5]/88 to-transparent dark:from-[#0D0C10] dark:via-[#0D0C10]/88" />
        </div>

        <div
          ref={mobileLiftRef}
          className="relative z-10 mx-auto w-full max-w-7xl px-4 will-change-transform sm:px-6 lg:px-8"
        >
          <div className="max-w-3xl">
            <h1 className="font-serif text-[2.1rem] leading-[1.08] font-semibold tracking-tight text-zinc-950 drop-shadow-[0_1px_12px_rgba(250,248,245,0.75)] dark:text-[#F5F3EF] dark:drop-shadow-[0_2px_14px_rgba(0,0,0,0.75)] min-h-[2.45rem] sm:min-h-[3.8rem] sm:text-5xl lg:min-h-[4.6rem] lg:text-[4rem]">
              <span>{typedText}</span>
              <span
                aria-hidden="true"
                className="animate-caret ml-1 inline-block h-[0.85em] w-[3px] translate-y-[0.06em] rounded-full bg-[#B45309] dark:bg-[#E2A856]"
              />
            </h1>

            {/* Subtitle with clean unified card border & height-reserved typewriter */}
            <div className="relative mt-3 max-w-2xl rounded-2xl border border-zinc-900/10 bg-[#F2EDE6]/88 p-3.5 text-[14.5px] leading-[1.6] text-zinc-800 shadow-xs backdrop-blur-sm dark:border-white/12 dark:bg-[#16151C]/78 dark:text-zinc-100 sm:mt-4 sm:p-5 sm:text-base sm:leading-[1.65] lg:text-[1.0625rem]">
              <p aria-hidden="true" className="invisible select-none">
                {fullSubtitle}
              </p>
              <p className="absolute inset-0 p-3.5 sm:p-5">
                <span>{typedSubtitle}</span>
                {isSubtitleTyping && (
                  <span
                    aria-hidden="true"
                    className="animate-caret ml-0.5 inline-block h-[1em] w-[2px] translate-y-[0.12em] bg-[#B45309] dark:bg-[#E2A856]"
                  />
                )}
              </p>
            </div>

            <div className="mt-4 sm:mt-6 flex flex-col gap-2.5 sm:gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                type="button"
                onClick={onOpenBooking}
                className="btn-sheen group inline-flex items-center justify-center gap-2.5 rounded-full bg-[#B45309] px-7 py-3.5 text-[15px] font-semibold text-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#9A4407] dark:bg-[#E2A856] dark:text-[#0D0C10] dark:hover:bg-[#EBB86E] dark:gold-glow cursor-pointer"
              >
                <AnimBookingCalendarIcon className="h-4.5 w-4.5 shrink-0" />
                <span>{HERO_CONTENT.primaryCta}</span>
              </button>

              <a
                href="#formats"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-zinc-900/15 bg-[#FAF8F5]/95 px-6 py-3.5 text-[15px] font-semibold text-zinc-900 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#B45309]/40 hover:text-[#B45309] dark:border-white/20 dark:bg-[#16151C]/95 dark:text-[#F5F3EF] dark:hover:border-[#E2A856]/50 dark:hover:text-[#E2A856]"
              >
                <span>Как проходят уроки</span>
                <ChevronDown className="h-4 w-4 shrink-0 opacity-75" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Lower Band: "Опыт и результаты в цифрах" with standard section bottom rhythm */}
      <div
        ref={mobileStatsLiftRef}
        className="relative z-10 bg-[#FAF8F5] pt-5 pb-14 will-change-transform dark:bg-[#0D0C10] sm:pt-7 sm:pb-20 md:pt-12 md:pb-20 lg:pt-14 lg:pb-24"
      >
        <div ref={statsRef} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p
            className={`reveal-item mb-5 text-center text-[13px] font-semibold uppercase tracking-[0.2em] text-[#B45309] dark:text-[#E2A856] ${
              statsVisible ? 'is-visible' : ''
            }`}
          >
            {STATS_CONTENT.eyebrow}
          </p>
          <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
            {STATS_CONTENT.items.map((item, idx) => (
              <div
                key={item.id}
                className={
                  idx === STATS_CONTENT.items.length - 1
                    ? 'h-full col-span-2 md:col-span-3 lg:col-span-1'
                    : 'h-full'
                }
              >
                <AnimatedStatCard
                  item={item}
                  start={statsVisible}
                  delayMs={idx * 90}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
