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
  const isVisible = roundedPercent >= 8;

  // Vertical 10-LED scroll meter inside the 1950s microphone handle
  const ledCount = 10;
  const litLeds = Math.min(
    ledCount,
    roundedPercent >= 96 ? ledCount : Math.floor(progress / 10)
  );
  const isGlowing = roundedPercent >= 85 || litLeds >= 9;
  const allLedsLit = roundedPercent >= 96 || litLeds === ledCount;
  // Progressive capsule inner glow (ramps warmly as user scrolls down, peaks at bottom)
  const headGlowOpacity = allLedsLit
    ? 0.95
    : isGlowing
      ? 0.65
      : Math.max(0.08, (progress / 100) * 0.45);

  return (
    <aside
      aria-label="Шкала прокрутки — винтажный микрофон и кнопка наверх"
      className={`fixed bottom-4 right-2 z-40 hidden select-none flex-col items-end transition-all duration-500 ease-out md:flex lg:right-3 ${
        isVisible
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : 'translate-y-8 opacity-0 pointer-events-none'
      }`}
    >
      {/* Floating compact tooltip beside microphone on hover or when scrolled to bottom */}
      <div
        className={`pointer-events-none absolute right-full bottom-4 mr-2.5 flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10.5px] font-bold tracking-wider shadow-lg transition-all duration-200 ${
          allLedsLit || isHovered
            ? 'opacity-100 translate-x-0 border-amber-400/80 bg-[#0D0C10]/95 text-amber-300'
            : 'opacity-0 translate-x-2 border-transparent'
        }`}
      >
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full ${
            allLedsLit ? 'bg-[#FACC15] shadow-[0_0_8px_#FACC15]' : 'bg-amber-400'
          }`}
        />
        <span>НАВЕРХ ↑</span>
      </div>

      {/* 1950s Vintage Studio Microphone (Shure 55SH silhouette) with Scroll Scale on Handle */}
      <button
        type="button"
        onClick={handleScrollToTop}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        title={
          isGlowing
            ? 'Микрофон светится — нажмите, чтобы вернуться наверх'
            : 'Нажмите, чтобы вернуться наверх'
        }
        aria-label={`Прокрутка наверх. Пройдено ${roundedPercent}%`}
        className="group relative flex w-[46px] flex-col items-center cursor-pointer transition-transform duration-300 hover:-translate-y-0.5 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-full"
        style={{
          filter: isGlowing || isHovered
            ? 'drop-shadow(0 0 12px rgba(250, 204, 21, 0.55)) drop-shadow(0 4px 10px rgba(0, 0, 0, 0.45))'
            : 'drop-shadow(0 4px 10px rgba(0, 0, 0, 0.35))',
        }}
      >
        <svg
          width="44"
          height="120"
          viewBox="0 0 44 120"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="overflow-visible"
        >
          <defs>
            {/* Outer Grille Shell */}
            <linearGradient id="scrollMicShell" x1="8" y1="4" x2="36" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={isGlowing ? '#FEF9C3' : '#F4F4F5'} />
              <stop offset="38%" stopColor={isGlowing ? '#FDE047' : '#E2C07D'} />
              <stop offset="74%" stopColor={isGlowing ? '#FACC15' : '#C59B43'} />
              <stop offset="100%" stopColor={isGlowing ? '#B45309' : '#78581E'} />
            </linearGradient>

            {/* Acoustic Inner Core Glow (lights up brightly when scrolled down!) */}
            <radialGradient id="scrollMicGlow" cx="50%" cy="46%" r="54%">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity={headGlowOpacity} />
              <stop offset="45%" stopColor="#F59E0B" stopOpacity={headGlowOpacity * 0.85} />
              <stop offset="100%" stopColor="#18181B" stopOpacity="0.95" />
            </radialGradient>

            {/* Chrome & Dark Studio Handle Shaft */}
            <linearGradient id="scrollMicHandle" x1="12" y1="52" x2="32" y2="112" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E4E4E7" />
              <stop offset="28%" stopColor="#A1A1AA" />
              <stop offset="70%" stopColor="#52525B" />
              <stop offset="100%" stopColor="#27272A" />
            </linearGradient>
          </defs>

          {/* Warm Outer Halo behind Grille when scrolled down */}
          {isGlowing && (
            <ellipse
              cx="22"
              cy="24"
              rx="19"
              ry="20"
              fill="#FACC15"
              opacity={allLedsLit ? 0.28 : 0.16}
            />
          )}

          {/* 1950s Slotted Ribbon Grille Capsule */}
          <rect
            x="7"
            y="4"
            width="30"
            height="38"
            rx="14"
            fill="url(#scrollMicGlow)"
            stroke="url(#scrollMicShell)"
            strokeWidth="2.2"
          />

          {/* Curved Horizontal 50s Grille Ribs */}
          <path d="M 8.5 11.5 Q 22 9.8 35.5 11.5" stroke="url(#scrollMicShell)" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M 7.5 17 Q 22 15.2 36.5 17" stroke="url(#scrollMicShell)" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M 7.3 22.5 Q 22 20.8 36.7 22.5" stroke="url(#scrollMicShell)" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M 7.5 28 Q 22 26.2 36.5 28" stroke="url(#scrollMicShell)" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M 8.5 33.5 Q 22 31.8 35.5 33.5" stroke="url(#scrollMicShell)" strokeWidth="1.5" strokeLinecap="round" />

          {/* Vertical Center Spine */}
          <path d="M 22 4.5 L 22 41.5" stroke="url(#scrollMicShell)" strokeWidth="2.2" />

          {/* Swivel Mount Collar & Gold Tension Nut */}
          <path
            d="M 14 42 L 16 49.5 L 28 49.5 L 30 42 Z"
            fill="url(#scrollMicHandle)"
            stroke="#3F3F46"
            strokeWidth="0.9"
          />
          <circle
            cx="30.5"
            cy="46.2"
            r="2.4"
            fill={isGlowing ? '#FACC15' : '#D97706'}
            stroke="#52525B"
            strokeWidth="0.8"
          />

          {/* Metallic 1950s Handle Housing with Recessed VU Scale Window */}
          <path
            d="M 13.5 50 L 30.5 50 L 29 112 C 29 114.5 26 116 22 116 C 18 116 15 114.5 15 112 Z"
            fill="url(#scrollMicHandle)"
            stroke="#3F3F46"
            strokeWidth="0.9"
          />

          {/* Dark Meter Bezel Inside Handle */}
          <rect
            x="16.2"
            y="53.5"
            width="11.6"
            height="56"
            rx="2.6"
            fill="#09090D"
            stroke="#52525B"
            strokeWidth="0.7"
          />

          {/* 10 Illuminated Progress Bars Rising up the Handle */}
          {Array.from({ length: ledCount }).map((_, idx) => {
            const isLit = idx < litLeds;
            const yPos = 104 - idx * 5.2;
            const activeColor =
              idx >= 8 ? '#FACC15' : idx >= 5 ? '#E2A856' : '#10B981';
            return (
              <rect
                key={idx}
                x="18.2"
                y={yPos}
                width="7.6"
                height="3.2"
                rx="0.9"
                fill={isLit ? activeColor : '#27272A'}
                opacity={isLit ? 1 : 0.45}
              />
            );
          })}
        </svg>

        {/* Crisp Percentage Readout Pill at Base */}
        <span
          className={`-mt-1 rounded-full border px-1.5 py-0.5 font-mono text-[8.5px] font-bold leading-none transition-colors ${
            isGlowing
              ? 'border-[#FACC15]/75 bg-[#121116]/95 text-[#FEF08A]'
              : 'border-white/15 bg-[#121116]/90 text-[#E2A856]'
          }`}
        >
          {roundedPercent}%
        </span>
      </button>
    </aside>
  );
}

export default VinylPlayer;
