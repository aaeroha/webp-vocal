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
    threshold: 0.22,
    rootMargin: '0px 0px -60px 0px',
    once: true,
  });

  const [videoReady, setVideoReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!videoRef.current) return;
    const vid = videoRef.current;
    vid.muted = true;
    const attemptPlay = () => {
      vid.play().catch(() => {
        // Autoplay policy fallback handled silently
      });
    };
    const onReady = () => {
      setVideoReady(true);
      attemptPlay();
    };
    // Slight delay lets initial paint & fonts settle before decoding WebM background video
    const startTimer = window.setTimeout(() => {
      if (vid.readyState >= 3) {
        onReady();
      } else {
        vid.load();
      }
    }, 350);
    vid.addEventListener('loadeddata', onReady);
    vid.addEventListener('canplaythrough', onReady);
    vid.addEventListener('playing', onReady);
    return () => {
      window.clearTimeout(startTimer);
      vid.removeEventListener('loadeddata', onReady);
      vid.removeEventListener('canplaythrough', onReady);
      vid.removeEventListener('playing', onReady);
    };
  }, []);

  // Smooth H1 phrase switcher without shrinking down to single orphan letters
  const phrases = HERO_CONTENT.typewriterPhrases;
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [phraseFading, setPhraseFading] = useState(false);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setPhraseFading(true);
      window.setTimeout(() => {
        setPhraseIndex((prev) => (prev + 1) % phrases.length);
        setPhraseFading(false);
      }, 280);
    }, 3800);
    return () => window.clearInterval(interval);
  }, [phrases.length]);

  const currentHeadline = phrases[phraseIndex] ?? phrases[0];

  return (
    <section id="top" ref={heroRef} className="relative z-10 overflow-hidden">
      {/* Upper Band: Full-Screen Video Banner (PC: Headline shifted comfortably lower inside the video frame) */}
      <div className="relative pt-[265px] pb-6 sm:pt-[330px] sm:pb-8 md:flex md:min-h-[560px] md:items-end md:pt-36 md:pb-14 lg:min-h-[620px] lg:pt-44 lg:pb-16 xl:min-h-[650px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[270px] overflow-hidden sm:h-[340px] md:inset-0 md:h-full"
        >
          <div className="relative h-full w-full opacity-82 dark:opacity-85 md:opacity-76 md:dark:opacity-82">
            <img
              src={HERO_CONTENT.posterUrl}
              alt=""
              width={1920}
              height={1080}
              fetchPriority="high"
              decoding="async"
              className={`h-full w-full object-cover object-center md:object-[50%_14%] transition-opacity duration-500 ${
                videoReady ? 'opacity-0' : 'opacity-100'
              }`}
            />
            <video
              ref={videoRef}
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              src={HERO_CONTENT.videoUrl}
              className={`absolute inset-0 h-full w-full object-cover object-center md:object-[50%_14%] transition-opacity duration-700 ${
                videoReady ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-[#FAF8F5]/15 via-[#FAF8F5]/20 to-[#FAF8F5] dark:from-[#0D0C10]/20 dark:via-[#0D0C10]/25 dark:to-[#0D0C10] md:bg-gradient-to-r md:from-[#FAF8F5]/84 md:via-[#FAF8F5]/32 md:to-transparent dark:md:from-[#0D0C10]/82 dark:md:via-[#0D0C10]/32 dark:md:to-transparent" />
          <div className="pointer-events-none hidden md:block absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#FAF8F5] to-transparent dark:from-[#0D0C10]" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h1 className="font-serif text-[2.35rem] leading-[1.08] font-semibold tracking-tight text-zinc-950 drop-shadow-[0_1px_12px_rgba(250,248,245,0.85)] dark:text-[#F5F3EF] dark:drop-shadow-[0_2px_14px_rgba(0,0,0,0.75)] sm:text-5xl lg:text-[4rem]">
              <span
                className={`inline-block transition-[opacity,transform] duration-300 ${
                  phraseFading ? 'opacity-0 -translate-y-1' : 'opacity-100 translate-y-0'
                }`}
              >
                {currentHeadline}
              </span>
            </h1>

            <p
              className={`mt-4 max-w-xl text-[15px] leading-[1.7] font-medium text-zinc-900 dark:text-zinc-100 sm:text-base lg:text-[1.0625rem] md:drop-shadow-[0_1px_10px_rgba(250,248,245,0.9)] dark:md:drop-shadow-[0_1px_10px_rgba(0,0,0,0.8)] transition-opacity duration-500 ${
                heroVisible ? 'opacity-100' : 'opacity-90'
              }`}
            >
              {HERO_CONTENT.subtitle}
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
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

      {/* Lower Band: "Опыт и результаты в цифрах" cleanly on solid dark/light background below the video */}
      <div className="relative z-10 bg-[#FAF8F5] pt-4 pb-10 dark:bg-[#0D0C10] sm:pt-6 sm:pb-12 md:pt-8 md:pb-14">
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
