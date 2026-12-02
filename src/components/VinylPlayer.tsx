import { useEffect, useState } from 'react';

export function VinylPlayer() {
  const [progress, setProgress] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    let frameId = 0;
    let attached = false;

    const handleScroll = () => {
      if (frameId) return;
      frameId = window.requestAnimationFrame(() => {
        const currentY = window.scrollY;
        const maxScroll =
          document.documentElement.scrollHeight - window.innerHeight;
        const currentProgress =
          maxScroll > 0 ? Math.min(100, Math.max(0, (currentY / maxScroll) * 100)) : 0;
        setProgress(currentProgress);
        frameId = 0;
      });
    };

    const syncListener = () => {
      if (mq.matches && !attached) {
        attached = true;
        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        window.addEventListener('resize', handleScroll, { passive: true });
      } else if (!mq.matches && attached) {
        attached = false;
        window.removeEventListener('scroll', handleScroll);
        window.removeEventListener('resize', handleScroll);
        if (frameId) {
          window.cancelAnimationFrame(frameId);
          frameId = 0;
        }
      }
    };

    syncListener();
    mq.addEventListener('change', syncListener);

    return () => {
      mq.removeEventListener('change', syncListener);
      if (attached) {
        window.removeEventListener('scroll', handleScroll);
        window.removeEventListener('resize', handleScroll);
      }
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, []);

  const handleScrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const roundedPercent = Math.round(progress);
  const isVisible = roundedPercent >= 10;

  // Vertical 10-LED VU Meter (10% to 100%)
  const ledCount = 10;
  const litLeds = Math.min(
    ledCount,
    roundedPercent >= 98.5 ? ledCount : Math.floor(progress / 10)
  );
  const allLedsLit = litLeds === ledCount;

  return (
    <aside
      aria-label="Шкала прокрутки и кнопка наверх"
      className={`fixed bottom-4 right-2 z-40 hidden select-none flex-col items-end gap-1.5 transition-all duration-500 ease-out md:flex lg:right-3 ${
        isVisible
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : 'translate-y-8 opacity-0 pointer-events-none'
      }`}
    >
      {/* Floating compact tooltip beside VU scale on hover or 100% completion */}
      <div
        className={`pointer-events-none absolute right-full bottom-2 mr-2 flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10.5px] font-bold tracking-wider shadow-lg transition-all duration-200 ${
          allLedsLit || isHovered
            ? 'opacity-100 translate-x-0 border-amber-400/80 bg-[#0D0C10]/95 text-amber-300'
            : 'opacity-0 translate-x-2 border-transparent'
        }`}
      >
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full ${
            allLedsLit ? 'bg-emerald-400 shadow-[0_0_6px_#34D399]' : 'bg-amber-400'
          }`}
        />
        <span>НАВЕРХ ↑</span>
      </div>

      {/* Ultra-slim Vertical 10-LED VU Volume / Scroll Meter (32px wide, never overlaps laptop text) */}
      <button
        type="button"
        onClick={handleScrollToTop}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        title={
          allLedsLit
            ? 'Все индикаторы горят — нажмите, чтобы вернуться наверх'
            : 'Нажмите, чтобы вернуться наверх'
        }
        aria-label={`Прокрутка наверх. Пройдено ${roundedPercent}%`}
        className={`group relative flex w-[34px] flex-col items-center gap-1.5 rounded-full border px-1.5 py-2 cursor-pointer transition-all duration-300 active:scale-95 focus-visible:ring-2 focus-visible:ring-amber-500 ${
          allLedsLit
            ? 'border-amber-400/85 bg-[#121116]/95 shadow-[0_0_18px_rgba(251,191,36,0.38)] dark:border-amber-500/80 dark:bg-[#181512]/95'
            : 'border-zinc-900/15 bg-[#16141A]/92 shadow-xl hover:border-[#E2A856]/70 dark:border-white/15 dark:bg-[#141318]/92'
        }`}
      >
        {/* Top Up Chevron */}
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-[#E2A856] transition-transform duration-200 group-hover:-translate-y-0.5" fill="none">
          <path d="M8 12.5V3.5M4.5 6.8L8 3.3l3.5 3.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>

        {/* Vertical 10-LED VU Level Scale */}
        <svg
          viewBox="0 0 16 74"
          className="h-[68px] w-[16px]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect x="1" y="0.5" width="14" height="73" rx="3.5" fill="#09090D" stroke="#3F3F46" strokeWidth="0.8" />
          {Array.from({ length: ledCount }).map((_, idx) => {
            const isLit = idx < litLeds;
            const yPos = 65.5 - idx * 6.8;
            const activeColor = idx >= 8 ? '#EF4444' : idx >= 6 ? '#F59E0B' : '#10B981';
            return (
              <rect
                key={idx}
                x="3.2"
                y={yPos}
                width="9.6"
                height="4.4"
                rx="1"
                fill={isLit ? activeColor : '#27272A'}
                opacity={isLit ? 1 : 0.45}
              />
            );
          })}
        </svg>

        {/* Digital % Readout */}
        <span className="font-mono text-[8.5px] font-bold leading-none text-[#E2A856]">
          {roundedPercent}%
        </span>
      </button>
    </aside>
  );
}

export default VinylPlayer;
