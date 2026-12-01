import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowRight, AudioWaveform } from 'lucide-react';
import { useReveal } from '../hooks/useReveal';

const VoiceAnatomyPreviewDemo = lazy(() => import('./VoiceAnatomyPage/VoiceAnatomyPreviewDemo'));

interface VocalAtlasSectionProps {
  isDarkTheme: boolean;
  onOpenAnatomyPage: () => void;
}

/**
 * Homepage section "Интерактивный 3D-атлас резонаторов голоса":
 * renders a lightweight interactive preview of the new 3D Voice Anatomy engine
 * with one-click navigation to the dedicated `#/anatomy` page.
 */
export function VocalAtlasSection({
  isDarkTheme,
  onOpenAnatomyPage,
}: VocalAtlasSectionProps) {
  const { ref, isVisible } = useReveal({ threshold: 0.05 });
  const mountTriggerRef = useRef<HTMLDivElement | null>(null);
  const [shouldLoad3D, setShouldLoad3D] = useState(false);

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
                Интерактивный 3D-атлас резонаторов голоса
              </h2>
              <p className="mt-2 max-w-none text-sm leading-relaxed text-zinc-600 dark:text-zinc-300 lg:text-[15.5px]">
                Быстрое знакомство с обновлённой 3D-анатомией: посмотрите работу гортани, губ и потока воздуха или откройте полную интерактивную студию на отдельной странице.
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
