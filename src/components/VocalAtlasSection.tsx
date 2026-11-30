import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AudioWaveform } from 'lucide-react';
import { useReveal } from '../hooks/useReveal';

const VocalAtlas3D = lazy(() => import('./VocalAtlas3D'));
const VocalApparatusV2 = lazy(() => import('./VocalApparatusV2'));

type AtlasVariant = 'v1' | 'v2';

/**
 * Interactive 3D Vocal Apparatus & Resonator Atlas wrapper.
 * Mounts Three.js only when scrolled near the section so initial Hero load stays instant.
 */
export function VocalAtlasSection() {
  const { ref, isVisible } = useReveal({ threshold: 0.05 });
  const mountTriggerRef = useRef<HTMLDivElement | null>(null);
  const [shouldLoad3D, setShouldLoad3D] = useState(false);
  const [activeVariant, setActiveVariant] = useState<AtlasVariant>('v1');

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
      className="relative z-10 py-14 sm:py-20 lg:py-24"
    >
      <div ref={ref} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className={`reveal-scale rounded-3xl border border-zinc-900/10 bg-[#F2EDE6]/92 p-5 dark:border-white/10 dark:bg-[#16151C]/95 sm:p-8 lg:p-10 ${
            isVisible ? 'is-visible' : ''
          }`}
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.18em] text-[#B45309] dark:text-[#E2A856]">
                <AudioWaveform className="h-3.5 w-3.5" />
                Вокальная механика и фонопедия в 3D
              </p>
              <h2 className="mt-2 font-serif text-[1.75rem] font-semibold leading-tight text-zinc-900 dark:text-[#F5F3EF] sm:text-4xl lg:text-[2.6rem]">
                {activeVariant === 'v1'
                  ? 'Интерактивный 3D-атлас резонаторов голоса'
                  : 'Голосовой аппарат 3D — от диафрагмы до связок'}
              </h2>
              <p className="mt-2 max-w-none text-sm leading-relaxed text-zinc-600 dark:text-zinc-300 lg:text-[15.5px]">
                {activeVariant === 'v1' ? (
                  <>
                    <span className="hidden md:inline">
                      Наведите на цветные элементы слева или покрутите 3D-модель — линия укажет на активную зону, а при клике прозвучит голос.
                    </span>
                    <span className="md:hidden">
                      Выберите приём ниже или покрутите 3D-модель — при нажатии зазвучит вокальный приём.
                    </span>
                  </>
                ) : (
                  <span>
                    Управляйте положением гортани, языком, ртом, смыканием связок и давлением лёгких в реальном времени — со стробоскопией связок и синтезом формант.
                  </span>
                )}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Выбор версии 3D-модели"
              className="inline-flex w-fit shrink-0 items-center gap-1 rounded-2xl border border-zinc-900/12 bg-white/75 p-1 shadow-sm dark:border-white/12 dark:bg-[#0D0C10]/80"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeVariant === 'v1'}
                onClick={() => setActiveVariant('v1')}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
                  activeVariant === 'v1'
                    ? 'bg-[#B45309] text-white shadow-sm dark:bg-[#E2A856] dark:text-zinc-950'
                    : 'text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white'
                }`}
              >
                Вариант 1 (Резонаторы)
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeVariant === 'v2'}
                onClick={() => setActiveVariant('v2')}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm ${
                  activeVariant === 'v2'
                    ? 'bg-[#B45309] text-white shadow-sm dark:bg-[#E2A856] dark:text-zinc-950'
                    : 'text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white'
                }`}
              >
                Вариант 2 (Голосовой аппарат 3D)
              </button>
            </div>
          </div>

          {shouldLoad3D ? (
            <Suspense
              fallback={
                <div className="mt-8 flex min-h-[420px] items-center justify-center rounded-3xl border border-zinc-900/10 bg-[#0D0C10]/90 text-sm text-zinc-400">
                  Загрузка 3D-модели вокального аппарата...
                </div>
              }
            >
              {activeVariant === 'v1' ? <VocalAtlas3D /> : <VocalApparatusV2 />}
            </Suspense>
          ) : (
            <div className="mt-8 min-h-[420px] rounded-3xl border border-zinc-900/10 bg-[#0D0C10]/85" />
          )}
        </div>
      </div>
    </section>
  );
}
