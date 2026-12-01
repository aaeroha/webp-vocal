import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, AudioWaveform } from 'lucide-react';
import { useReveal } from '../hooks/useReveal';

const VoiceAnatomyPreviewDemo = lazy(() => import('./VoiceAnatomyPage/VoiceAnatomyPreviewDemo'));

const FLOATING_3D_GLASSES = [
  { left: '2%', delay: '-1.2s', dur: '11.5s', dx1: '22px', dx2: '-14px', r0: '-12deg', r1: '10deg', r2: '-8deg', size: 74, op: 0.36 },
  { left: '10%', delay: '-7.8s', dur: '13.8s', dx1: '-20px', dx2: '16px', r0: '14deg', r1: '-12deg', r2: '10deg', size: 58, op: 0.3 },
  { left: '18%', delay: '-3.6s', dur: '10.6s', dx1: '26px', dx2: '-18px', r0: '-16deg', r1: '14deg', r2: '-12deg', size: 86, op: 0.34 },
  { left: '27%', delay: '-9.4s', dur: '14.4s', dx1: '-18px', dx2: '20px', r0: '10deg', r1: '-14deg', r2: '8deg', size: 64, op: 0.28 },
  { left: '36%', delay: '-0.8s', dur: '12.2s', dx1: '18px', dx2: '-22px', r0: '-8deg', r1: '12deg', r2: '-10deg', size: 92, op: 0.32 },
  { left: '46%', delay: '-5.5s', dur: '11.2s', dx1: '-24px', dx2: '14px', r0: '16deg', r1: '-10deg', r2: '12deg', size: 60, op: 0.3 },
  { left: '55%', delay: '-10.8s', dur: '13.2s', dx1: '24px', dx2: '-16px', r0: '-14deg', r1: '16deg', r2: '-9deg', size: 80, op: 0.34 },
  { left: '64%', delay: '-2.4s', dur: '10.9s', dx1: '-20px', dx2: '18px', r0: '12deg', r1: '-16deg', r2: '10deg', size: 66, op: 0.3 },
  { left: '73%', delay: '-6.6s', dur: '14.8s', dx1: '20px', dx2: '-20px', r0: '-10deg', r1: '12deg', r2: '-12deg', size: 90, op: 0.32 },
  { left: '82%', delay: '-4.2s', dur: '11.8s', dx1: '-22px', dx2: '16px', r0: '14deg', r1: '-12deg', r2: '14deg', size: 62, op: 0.34 },
  { left: '90%', delay: '-8.7s', dur: '12.9s', dx1: '-18px', dx2: '12px', r0: '-14deg', r1: '10deg', r2: '-10deg', size: 78, op: 0.36 },
];

function ThreeDGlassesSvg({ size }: { size: number }) {
  const h = Math.round(size * 0.56);
  return (
    <svg
      width={size}
      height={h}
      viewBox="0 0 80 45"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Side temples */}
      <path d="M5 17L13 8M75 17L67 8" stroke="#E2A856" strokeWidth="2.2" strokeLinecap="round" opacity="0.8" />
      {/* Cardboard / Studio Frame */}
      <path
        d="M4 17C4 14.8 5.8 13 8 13H72C74.2 13 76 14.8 76 17V32C76 34.2 74.2 36 72 36H48.5C46.8 36 45.4 35 44.6 33.4L42.3 28.6C41.3 26.6 38.7 26.6 37.7 28.6L35.4 33.4C34.6 35 33.2 36 31.5 36H8C5.8 36 4 34.2 4 32V17Z"
        fill="#1E1B18"
        stroke="#E2A856"
        strokeWidth="1.6"
      />
      {/* Left Red/Rose Anaglyph Lens */}
      <rect x="9.5" y="17.5" width="24" height="13.5" rx="2.8" fill="#FB7185" fillOpacity="0.82" stroke="#FDA4AF" strokeWidth="1" />
      <path d="M13 20.5L18.5 28.5" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />
      {/* Right Cyan Anaglyph Lens */}
      <rect x="46.5" y="17.5" width="24" height="13.5" rx="2.8" fill="#38BDF8" fillOpacity="0.82" stroke="#7DD3FC" strokeWidth="1" />
      <path d="M50 20.5L55.5 28.5" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

interface VocalAtlasSectionProps {
  isDarkTheme: boolean;
  onOpenAnatomyPage: () => void;
}

/**
 * Homepage section "Интерактивный 3D-атлас резонаторов голоса":
 * renders floating ambient 3D-glasses background and a lightweight interactive preview
 * of the 3D Voice Anatomy engine with one-click navigation to the dedicated `#/anatomy` page.
 */
export function VocalAtlasSection({
  isDarkTheme,
  onOpenAnatomyPage,
}: VocalAtlasSectionProps) {
  const { ref, isVisible, isInView } = useReveal({ threshold: 0.05 });
  const mountTriggerRef = useRef<HTMLDivElement | null>(null);
  const [shouldLoad3D, setShouldLoad3D] = useState(false);
  const [showFloatingGlasses, setShowFloatingGlasses] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const syncDesktop = () => setShowFloatingGlasses(mq.matches);
    syncDesktop();
    mq.addEventListener('change', syncDesktop);
    return () => mq.removeEventListener('change', syncDesktop);
  }, []);

  useEffect(() => {
    const el = mountTriggerRef.current;
    if (!el || shouldLoad3D) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad3D(true);
          io.disconnect();
        }
      },
      { rootMargin: '420px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [shouldLoad3D]);

  return (
    <section
      id="vocal-atlas"
      ref={mountTriggerRef}
      className="relative z-10 overflow-hidden py-14 sm:py-20 lg:py-24"
    >
      {/* Background Flying 3D Glasses (Desktop lg+ only, removed on mobile) */}
      {isInView && showFloatingGlasses && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 hidden overflow-hidden opacity-70 dark:opacity-60 lg:block"
          style={{
            maskImage: 'linear-gradient(to bottom, transparent 0%, black 16%, black 80%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, black 16%, black 80%, transparent 100%)',
          }}
        >
          {FLOATING_3D_GLASSES.map((g, idx) => (
            <div
              key={idx}
              className="animate-glasses-float absolute -bottom-20"
              style={
                {
                  left: g.left,
                  animationDelay: g.delay,
                  '--gl-dur': g.dur,
                  '--gl-dx1': g.dx1,
                  '--gl-dx2': g.dx2,
                  '--gl-r0': g.r0,
                  '--gl-r1': g.r1,
                  '--gl-r2': g.r2,
                  '--gl-op': g.op,
                } as CSSProperties
              }
            >
              <ThreeDGlassesSvg size={g.size} />
            </div>
          ))}
        </div>
      )}

      <div ref={ref} className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className={`reveal-scale rounded-3xl border border-zinc-900/10 bg-[#F2EDE6]/92 p-5 dark:border-white/10 dark:bg-[#16151C]/95 sm:p-8 lg:p-10 ${
            isVisible ? 'is-visible' : ''
          }`}
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.18em] text-[#B45309] dark:text-[#E2A856]">
                <AudioWaveform className="h-3.5 w-3.5" />
                Вокальная анатомия и акустика в 3D
              </p>
              <h2 className="mt-2 font-serif text-[1.75rem] font-semibold leading-tight text-zinc-900 dark:text-[#F5F3EF] sm:text-4xl lg:text-[2.6rem]">
                Интерактивный 3D-атлас резонаторов голоса
              </h2>
              <p className="mt-2 max-w-none text-sm leading-relaxed text-zinc-600 dark:text-zinc-300 lg:text-[15.5px]">
                Наглядно о том, как рождается звук: вращайте 3D-модель гортани и артикуляции, переключайте гласные или перейдите в полную студию.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenAnatomyPage}
              className="btn-sheen inline-flex w-fit shrink-0 items-center gap-2 rounded-2xl bg-[#B45309] px-5 py-3 text-sm font-semibold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-[#9A4407] dark:bg-[#E2A856] dark:text-[#0D0C10] dark:hover:bg-[#EBB86E] cursor-pointer"
            >
              <span>Открыть 3D-анатомию</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {shouldLoad3D ? (
            <Suspense
              fallback={
                <div className="mt-6 flex min-h-[420px] items-center justify-center rounded-3xl border border-zinc-900/10 bg-[#090D16] text-sm text-zinc-400">
                  Загрузка 3D-демо голосового аппарата…
                </div>
              }
            >
              <VoiceAnatomyPreviewDemo
                isDarkTheme={isDarkTheme}
                onOpenFullPage={onOpenAnatomyPage}
              />
            </Suspense>
          ) : (
            <div className="mt-6 min-h-[420px] rounded-3xl border border-zinc-900/10 bg-[#090D16]/90" />
          )}
        </div>
      </div>
    </section>
  );
}
