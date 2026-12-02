import { useEffect, useState } from 'react';

function useScrollProgress() {
  const [progress, setProgress] = useState(0);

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

  return progress;
}

export function VinylPlayer() {
  const progress = useScrollProgress();
  const [hoveredVariant, setHoveredVariant] = useState<1 | 2 | null>(null);

  const handleScrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const roundedPercent = Math.round(progress);
  const isVisible = roundedPercent >= 8;

  // Progressive lighting strictly from 50% -> 100% scroll
  const glowFactor = progress <= 50 ? 0 : Math.min(1, (progress - 50) / 50);
  const allLedsLit = roundedPercent >= 96;

  // Mic #1 (narrower 10-bar scale) & Mic #2 (compact 5-bar scale)
  const ledCount1 = 10;
  const litLeds1 = Math.min(
    ledCount1,
    allLedsLit ? ledCount1 : Math.floor(progress / 10)
  );
  const ledCount2 = 5;
  const litLeds2 = Math.min(
    ledCount2,
    allLedsLit ? ledCount2 : Math.floor(progress / 20)
  );

  // Interpolate grille acoustic glow softly starting from 50%
  const shellGoldMix = glowFactor > 0.05;
  const haloOpacity = glowFactor * 0.34;
  const shadowGlowPx = Math.round(glowFactor * 16);
  const shadowAlpha = (glowFactor * 0.68).toFixed(2);

  return (
    <aside
      aria-label="Демонстрация индикаторов прокрутки — два винтажных микрофона 50-х и кнопка наверх"
      className={`fixed bottom-4 right-[18px] z-40 hidden select-none items-end gap-3 transition-all duration-500 ease-out md:flex lg:right-[22px] ${
        isVisible
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : 'translate-y-8 opacity-0 pointer-events-none'
      }`}
    >
      {/* Floating compact tooltip beside mics on hover or completion */}
      <div
        className={`pointer-events-none absolute right-full bottom-4 mr-2.5 flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10.5px] font-bold tracking-wider shadow-lg transition-all duration-200 ${
          allLedsLit || hoveredVariant !== null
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
        <span>
          {hoveredVariant ? `№${hoveredVariant} · НАВЕРХ ↑` : 'НАВЕРХ ↑'}
        </span>
      </div>

      {/* VARIANT №1: Slim Vertical Shure-Style 50s Mic with Narrow Handle VU Scale */}
      <button
        type="button"
        onClick={handleScrollToTop}
        onMouseEnter={() => setHoveredVariant(1)}
        onMouseLeave={() => setHoveredVariant(null)}
        title="Вариант №1 — наверх"
        aria-label={`Вариант 1: Прокрутка наверх (${roundedPercent}%)`}
        className="group relative flex w-[38px] flex-col items-center cursor-pointer transition-transform duration-300 hover:-translate-y-0.5 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-full"
        style={{
          filter:
            shadowGlowPx > 0 || hoveredVariant === 1
              ? `drop-shadow(0 0 ${Math.max(8, shadowGlowPx)}px rgba(250, 204, 21, ${hoveredVariant === 1 ? '0.62' : shadowAlpha})) drop-shadow(0 4px 10px rgba(0, 0, 0, 0.42))`
              : 'drop-shadow(0 4px 10px rgba(0, 0, 0, 0.35))',
        }}
      >
        <svg
          width="38"
          height="118"
          viewBox="0 0 38 118"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="overflow-visible"
        >
          <defs>
            <linearGradient id="mic1Shell" x1="6" y1="4" x2="32" y2="42" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={shellGoldMix ? '#FEF9C3' : '#F4F4F5'} />
              <stop offset="45%" stopColor={shellGoldMix ? '#FDE047' : '#D4D4D8'} />
              <stop offset="82%" stopColor={shellGoldMix ? '#E2A856' : '#A1A1AA'} />
              <stop offset="100%" stopColor={shellGoldMix ? '#92400E' : '#52525B'} />
            </linearGradient>

            {/* Acoustic interior unlit (<50%), ramping smoothly 50%..100% */}
            <radialGradient id="mic1Glow" cx="50%" cy="46%" r="54%">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity={glowFactor * 0.96} />
              <stop offset="48%" stopColor="#F59E0B" stopOpacity={glowFactor * 0.84} />
              <stop offset="100%" stopColor="#141418" stopOpacity="0.96" />
            </radialGradient>

            <linearGradient id="mic1Handle" x1="11" y1="48" x2="27" y2="112" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E4E4E7" />
              <stop offset="35%" stopColor="#A1A1AA" />
              <stop offset="75%" stopColor="#52525B" />
              <stop offset="100%" stopColor="#27272A" />
            </linearGradient>
          </defs>

          {glowFactor > 0.02 && (
            <ellipse cx="19" cy="22" rx="16" ry="18" fill="#FACC15" opacity={haloOpacity} />
          )}

          {/* Capsule Shell */}
          <rect
            x="5.5"
            y="4"
            width="27"
            height="35"
            rx="12.5"
            fill="#141418"
            stroke="url(#mic1Shell)"
            strokeWidth="2"
          />
          <rect x="6.5" y="5" width="25" height="33" rx="11.5" fill="url(#mic1Glow)" />

          {/* Grille Ribs */}
          <path d="M 7 11 Q 19 9.6 31 11" stroke="url(#mic1Shell)" strokeWidth="1.45" strokeLinecap="round" />
          <path d="M 6.2 16 Q 19 14.5 31.8 16" stroke="url(#mic1Shell)" strokeWidth="1.45" strokeLinecap="round" />
          <path d="M 6 21 Q 19 19.5 32 21" stroke="url(#mic1Shell)" strokeWidth="1.45" strokeLinecap="round" />
          <path d="M 6.2 26 Q 19 24.5 31.8 26" stroke="url(#mic1Shell)" strokeWidth="1.45" strokeLinecap="round" />
          <path d="M 7 31 Q 19 29.6 31 31" stroke="url(#mic1Shell)" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M 19 4.5 L 19 38.5" stroke="url(#mic1Shell)" strokeWidth="2" />

          {/* Mount Yoke */}
          <path d="M 12.5 39 L 14.2 46 L 23.8 46 L 25.5 39 Z" fill="url(#mic1Handle)" stroke="#3F3F46" strokeWidth="0.8" />
          <circle cx="26.5" cy="43" r="2.1" fill={glowFactor > 0.35 ? '#FACC15' : '#A1A1AA'} stroke="#3F3F46" strokeWidth="0.7" />

          {/* Slim Metallic Handle with Narrow Recessed VU Strip */}
          <path
            d="M 12.5 46.5 L 25.5 46.5 L 24.4 110 C 24.4 112.2 22 113.5 19 113.5 C 16 113.5 13.6 112.2 13.6 110 Z"
            fill="url(#mic1Handle)"
            stroke="#3F3F46"
            strokeWidth="0.85"
          />

          {/* Narrowed Meter Window */}
          <rect x="15" y="50" width="8" height="58" rx="2.2" fill="#09090D" stroke="#52525B" strokeWidth="0.6" />
          {Array.from({ length: ledCount1 }).map((_, idx) => {
            const isLit = idx < litLeds1;
            const yPos = 102.5 - idx * 5.4;
            const activeColor = idx >= 8 ? '#FACC15' : idx >= 5 ? '#E2A856' : '#10B981';
            return (
              <rect
                key={idx}
                x="16.7"
                y={yPos}
                width="4.6"
                height="3.2"
                rx="0.8"
                fill={isLit ? activeColor : '#27272A'}
                opacity={isLit ? 1 : 0.45}
              />
            );
          })}
        </svg>

        <span
          className={`-mt-1 rounded-full border px-1.5 py-0.5 font-mono text-[8px] font-bold leading-none transition-colors ${
            glowFactor > 0.35
              ? 'border-[#FACC15]/75 bg-[#121116]/95 text-[#FEF08A]'
              : 'border-white/15 bg-[#121116]/90 text-[#E2A856]'
          }`}
        >
          №1·{roundedPercent}%
        </span>
      </button>

      {/* VARIANT №2: 3/4 Isometric Classic 1950s Gold/Chrome Ribbon Mic (with Compact Meter Instead of Toggle) */}
      <button
        type="button"
        onClick={handleScrollToTop}
        onMouseEnter={() => setHoveredVariant(2)}
        onMouseLeave={() => setHoveredVariant(null)}
        title="Вариант №2 — наверх"
        aria-label={`Вариант 2: Прокрутка наверх (${roundedPercent}%)`}
        className="group relative flex w-[54px] flex-col items-center cursor-pointer transition-transform duration-300 hover:-translate-y-0.5 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-full"
        style={{
          filter:
            shadowGlowPx > 0 || hoveredVariant === 2
              ? `drop-shadow(0 0 ${Math.max(8, shadowGlowPx)}px rgba(250, 204, 21, ${hoveredVariant === 2 ? '0.68' : shadowAlpha})) drop-shadow(0 5px 12px rgba(0, 0, 0, 0.48))`
              : 'drop-shadow(0 4px 10px rgba(0, 0, 0, 0.35))',
        }}
      >
        <svg
          width="54"
          height="118"
          viewBox="0 0 60 128"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="overflow-visible"
        >
          <defs>
            {/* 3/4 Warm Champagne-Gold to Chrome Body Gradient */}
            <linearGradient id="mic2GoldBody" x1="12" y1="6" x2="48" y2="54" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="28%" stopColor={shellGoldMix ? '#FDE047' : '#F3D08A'} />
              <stop offset="66%" stopColor="#D99B38" />
              <stop offset="100%" stopColor="#7C4D12" />
            </linearGradient>

            <linearGradient id="mic2BaseGold" x1="18" y1="64" x2="42" y2="104" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF3C7" />
              <stop offset="35%" stopColor="#E2A856" />
              <stop offset="78%" stopColor="#B87A24" />
              <stop offset="100%" stopColor="#693E0C" />
            </linearGradient>

            {/* Acoustic Slit Backing Glow (dark < 50%, bright warm glow 50%..100%) */}
            <radialGradient id="mic2AcousticGlow" cx="46%" cy="48%" r="55%">
              <stop offset="0%" stopColor="#FEF9C3" stopOpacity={glowFactor} />
              <stop offset="45%" stopColor="#F59E0B" stopOpacity={glowFactor * 0.9} />
              <stop offset="100%" stopColor="#120F0B" stopOpacity="0.98" />
            </radialGradient>
          </defs>

          {/* Outer Glowing Stage Aura above 50% Scroll */}
          {glowFactor > 0.02 && (
            <ellipse cx="29" cy="28" rx="22" ry="23" fill="#FACC15" opacity={haloOpacity} />
          )}

          {/* 3/4 Vintage Capsule Shell Silhouetted to the Right-Facing Three-Quarter Perspective */}
          <path
            d="M 14 25 C 12.5 13 18.5 5 29 5 C 39.5 5 46.5 13.5 47 26 C 47.3 39 45.5 49 38.5 51.5 C 31.5 54 22.5 53 18 49.5 C 14.5 46.5 14.5 35 14 25 Z"
            fill="#120F0B"
            stroke="#1F1912"
            strokeWidth="1.5"
          />
          <path
            d="M 15.5 25.5 C 14.2 14.5 19.5 6.8 29 6.8 C 38.5 6.8 44.8 14.5 45.2 26 C 45.5 38 43.8 47.5 37.5 49.8 C 31.5 52 23 51.2 19 48 C 16 45.5 16 35 15.5 25.5 Z"
            fill="url(#mic2AcousticGlow)"
          />

          {/* Metallic 3/4 Top Crown & Curved Side Shell Frame */}
          <path
            d="M 13.8 25 C 12.6 12.5 19 4.5 29 4.5 C 38.8 4.5 46 12.5 46.8 25 C 44 21 38 18 29 18 C 21 18 16.5 21 13.8 25 Z"
            fill="url(#mic2GoldBody)"
            stroke="#1F1912"
            strokeWidth="1.2"
          />

          {/* Horizontal Sculpted Cheek Shield (Classic 55SH Solid Metallic Band on Left 3/4 Front) */}
          <path
            d="M 14 25 C 14 39.5 15.8 48.2 21 50.8 C 27.5 53.6 38.5 52.8 43.2 48.5 C 40 46 37 42 36.8 30 C 36.5 20.5 30 16.5 22 18.5 C 16.5 19.8 14.2 22 14 25 Z"
            fill="url(#mic2GoldBody)"
            opacity="0.16"
          />

          {/* Outer Wrap-Around Slotted Ribs (7 crisp curved 3/4 louvers) */}
          <path d="M 19 10.5 Q 31 9 42.5 13.5" stroke="url(#mic2GoldBody)" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M 16.5 15.2 Q 30 13.2 44.2 18.2" stroke="url(#mic2GoldBody)" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M 15.5 20.2 Q 30 18.2 45 23.2" stroke="url(#mic2GoldBody)" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M 15.8 25.5 Q 30.5 23.5 45.2 28.4" stroke="url(#mic2GoldBody)" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M 16.5 31 Q 30.5 29 44.8 33.8" stroke="url(#mic2GoldBody)" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M 17.5 36.5 Q 30.5 34.5 44 39.2" stroke="url(#mic2GoldBody)" strokeWidth="2" strokeLinecap="round" />
          <path d="M 19.2 42 Q 30.5 40.2 42.5 44.2" stroke="url(#mic2GoldBody)" strokeWidth="1.9" strokeLinecap="round" />
          <path d="M 21.8 46.8 Q 31.2 45.8 40 48.2" stroke="url(#mic2GoldBody)" strokeWidth="1.8" strokeLinecap="round" />

          {/* Vertical Center Ridge Dividing Left & Right 3/4 Rib Fins */}
          <path
            d="M 27.5 6.2 C 26 19 26.5 36 28.5 51.5"
            stroke="url(#mic2GoldBody)"
            strokeWidth="2.6"
            strokeLinecap="round"
          />

          {/* Swivel Yoke Neck Hinge & Large Left Tension Bolt (like uploaded illustration) */}
          <path
            d="M 20.5 51.2 L 22 65.5 L 35.5 65.5 L 38 51.2 C 33 53 25 53 20.5 51.2 Z"
            fill="url(#mic2BaseGold)"
            stroke="#1F1912"
            strokeWidth="1.2"
          />
          <circle
            cx="24.2"
            cy="58.2"
            r="3.2"
            fill={glowFactor > 0.35 ? '#FDE047' : '#F3D08A'}
            stroke="#1F1912"
            strokeWidth="1.1"
          />

          {/* Trapezoidal 50s Lower Base Casing (Replaces On/Off Toggle with Short LED Meter!) */}
          <path
            d="M 20.5 66.5 L 37.2 66.5 L 40.5 102 L 19.5 100.5 Z"
            fill="url(#mic2BaseGold)"
            stroke="#1F1912"
            strokeWidth="1.25"
          />
          {/* Left Fluted / Ribbed Side Flange */}
          <path
            d="M 20.5 66.5 L 24 68 L 24 99.5 L 19.5 100.5 Z"
            fill="#693E0C"
            opacity="0.48"
          />

          {/* Recessed Front Meter Plate (Short 5-Segment Hardware Scale Instead of Toggle) */}
          <rect
            x="27"
            y="71"
            width="9.5"
            height="27"
            rx="1.8"
            fill="#09090D"
            stroke="#27272A"
            strokeWidth="0.9"
          />
          {Array.from({ length: ledCount2 }).map((_, idx) => {
            const isLit = idx < litLeds2;
            const yPos = 92.8 - idx * 4.8;
            const activeColor = idx >= 4 ? '#FACC15' : idx >= 2 ? '#E2A856' : '#10B981';
            return (
              <rect
                key={idx}
                x="28.6"
                y={yPos}
                width="6.3"
                height="2.8"
                rx="0.7"
                fill={isLit ? activeColor : '#27272A'}
                opacity={isLit ? 1 : 0.45}
              />
            );
          })}

          {/* Chrome Vertical Stand Stem */}
          <rect
            x="27.5"
            y="101.8"
            width="6"
            height="19"
            rx="1.5"
            fill="url(#mic2BaseGold)"
            stroke="#1F1912"
            strokeWidth="1"
          />
        </svg>

        <span
          className={`-mt-1 rounded-full border px-1.5 py-0.5 font-mono text-[8px] font-bold leading-none transition-colors ${
            glowFactor > 0.35
              ? 'border-[#FACC15]/75 bg-[#121116]/95 text-[#FEF08A]'
              : 'border-white/15 bg-[#121116]/90 text-[#E2A856]'
          }`}
        >
          №2·{roundedPercent}%
        </span>
      </button>
    </aside>
  );
}

/**
 * Preserved Hi-Fi Vinyl Turntable implementation (kept cleanly in codebase per request).
 */
export function HiFiTurntableBackup() {
  const progress = useScrollProgress();
  const [isHovered, setIsHovered] = useState(false);

  const handleScrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  const roundedPercent = Math.round(progress);
  const isVisible = roundedPercent >= 10;

  const ledCount = 10;
  const litLeds = Math.min(
    ledCount,
    roundedPercent >= 98.5 ? ledCount : Math.floor(progress / 10)
  );
  const allLedsLit = litLeds === ledCount;
  const trackProgress = Math.max(0, Math.min(1, (progress - 10) / 90));
  const armAngle = trackProgress * 35.5;

  return (
    <aside
      aria-label="Виниловый Hi-Fi проигрыватель навигации"
      className={`fixed bottom-4 right-4 z-40 hidden select-none flex-col items-center gap-1 transition-all duration-500 ease-out md:flex ${
        isVisible
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : 'translate-y-8 opacity-0 pointer-events-none'
      }`}
    >
      <button
        type="button"
        onClick={handleScrollToTop}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        aria-label={`Наверх. Прокручено ${roundedPercent}%`}
        className={`relative flex items-center justify-center gap-1.5 rounded-full border px-3 py-0.5 text-[11px] font-bold tracking-wider shadow-lg transition-all duration-300 cursor-pointer focus:outline-none ${
          allLedsLit || isHovered
            ? 'opacity-100 translate-y-0 border-amber-400/90 bg-[#0A090E] text-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.48)]'
            : 'opacity-0 translate-y-1 pointer-events-none border-transparent'
        } ${allLedsLit ? 'animate-pulse' : ''}`}
      >
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full ${
            allLedsLit ? 'bg-emerald-400 shadow-[0_0_6px_#34D399]' : 'bg-amber-400'
          }`}
        />
        <span>НАВЕРХ ↑</span>
      </button>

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
        className={`group relative block h-[112px] w-[140px] p-1 rounded-2xl cursor-pointer transition-all duration-300 transform-gpu active:scale-95 focus-visible:ring-2 focus-visible:ring-amber-500 ${
          allLedsLit
            ? 'ring-2 ring-amber-500/95 shadow-2xl shadow-amber-500/40 scale-105 bg-[#121216] border border-amber-500/55 dark:bg-[#F5F0E6] dark:border-amber-600/65'
            : 'hover:scale-105 shadow-2xl bg-[#121216]/95 border border-white/15 hover:border-amber-500/60 dark:bg-[#F5F0E6]/95 dark:border-[#B45309]/30 dark:hover:border-[#B45309]/75'
        }`}
      >
        <svg
          viewBox="0 0 140 112"
          className="w-full h-full overflow-visible"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="vinylLabelVu" x1="34" y1="39" x2="66" y2="71" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#E2A856" />
              <stop offset="50%" stopColor="#C26D3A" />
              <stop offset="100%" stopColor="#7C2D12" />
            </linearGradient>
            <linearGradient id="tonearmChromeVu" x1="100" y1="21" x2="88" y2="63.8" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F4F4F5" />
              <stop offset="50%" stopColor="#A1A1AA" />
              <stop offset="100%" stopColor="#71717A" />
            </linearGradient>
            <linearGradient id="vinylSheenVu" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.25" />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>

          <circle cx="50" cy="55" r="46" fill="#1D1D22" stroke="#52525B" strokeWidth="1" className="dark:fill-[#DED7C7] dark:stroke-[#A89F91]" />
          <circle cx="50" cy="55" r="44.2" stroke="#A1A1AA" strokeWidth="1.2" strokeDasharray="1.1 2.2" opacity="0.65" className="dark:stroke-[#78716C]" />
          <circle cx="50" cy="55" r="42.5" fill="#09090B" />

          <g className="animate-vinyl-spin">
            <circle cx="50" cy="55" r="41.5" fill="#131317" />
            <circle cx="50" cy="55" r="39" stroke="rgba(255,255,255,0.09)" strokeWidth="0.6" />
            <circle cx="50" cy="55" r="36.5" stroke="rgba(255,255,255,0.05)" strokeWidth="0.5" />
            <circle cx="50" cy="55" r="34" stroke="rgba(255,255,255,0.09)" strokeWidth="0.6" />
            <circle cx="50" cy="55" r="31.5" stroke="rgba(255,255,255,0.05)" strokeWidth="0.5" />
            <circle cx="50" cy="55" r="29" stroke="rgba(255,255,255,0.09)" strokeWidth="0.6" />
            <circle cx="50" cy="55" r="26.5" stroke="rgba(255,255,255,0.05)" strokeWidth="0.5" />
            <circle cx="50" cy="55" r="24" stroke="rgba(255,255,255,0.09)" strokeWidth="0.6" />
            <circle cx="50" cy="55" r="21" stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" />
            <circle cx="50" cy="55" r="18" stroke="rgba(255,255,255,0.16)" strokeWidth="0.6" />
            <path d="M50 55 L20 25 A41.5 41.5 0 0 1 80 25 Z" fill="url(#vinylSheenVu)" opacity="0.2" />
            <path d="M50 55 L80 85 A41.5 41.5 0 0 1 20 85 Z" fill="url(#vinylSheenVu)" opacity="0.2" />
            <circle cx="50" cy="55" r="15.5" fill="url(#vinylLabelVu)" />
            <circle cx="50" cy="55" r="13.2" stroke="rgba(255,255,255,0.25)" strokeWidth="0.45" />
            <path d="M48.2 59.5 V50.8 C48.2 49.2 49.5 48.2 52.2 48.2 V53.8 C52.2 52.8 51.2 52.2 50.1 52.2 C49 52.2 48.2 53 48.2 54.1 C48.2 55.2 49 55.9 50.1 55.9 C51.2 55.9 52.2 55.2 52.2 54.1 V50" fill="#FEF3C7" opacity="0.92" />
            <circle cx="50" cy="55" r="2.5" fill="#09090B" />
            <circle cx="50" cy="55" r="1.3" fill="#E4E4E7" />
          </g>

          <circle cx="8" cy="10" r="1.8" fill="#10B981" />
          <circle cx="8" cy="10" r="3.4" fill="#10B981" opacity="0.28" className="animate-pulse" />

          <rect x="118" y="8" width="14" height="79" rx="3.5" fill="#0A0A0E" stroke="#3F3F46" strokeWidth="0.8" className="dark:fill-[#1C1917] dark:stroke-[#A89F91]" />
          {Array.from({ length: ledCount }).map((_, idx) => {
            const isLit = idx < litLeds;
            const yPos = 77.5 - idx * 7.2;
            const activeColor = idx >= 8 ? '#EF4444' : idx >= 6 ? '#F59E0B' : '#10B981';
            return (
              <rect key={idx} x="120.8" y={yPos} width="8.4" height="4.6" rx="1.1" fill={isLit ? activeColor : '#27272A'} opacity={isLit ? 1 : 0.45} />
            );
          })}

          <rect x="105" y="91" width="30" height="14" rx="3" fill="#09090B" stroke={allLedsLit ? '#F59E0B' : '#3F3F46'} strokeWidth="0.8" className="dark:fill-[#1C1917]" />
          <text x="120" y="101" textAnchor="middle" fontSize="7.4" fontFamily="monospace" fontWeight="700" fill={allLedsLit ? '#FACC15' : '#E2A856'}>
            {roundedPercent}%
          </text>

          <circle cx="100" cy="21" r="8.2" fill="#27272A" stroke="#52525B" strokeWidth="0.8" className="dark:fill-[#DED7C7] dark:stroke-[#A89F91]" />
          <circle cx="100" cy="21" r="4.6" fill="#52525B" className="dark:fill-[#A89F91]" />
          <circle cx="100" cy="21" r="2.5" fill="#E4E4E7" className="dark:fill-zinc-700" />
          <rect x="96.5" y="6" width="7" height="8.8" rx="1.8" fill="#71717A" stroke="#3F3F46" strokeWidth="0.6" className="dark:fill-zinc-600 dark:stroke-zinc-800" />

          <g style={{ transformOrigin: '100px 21px', transform: `rotate(${armAngle}deg)`, transition: 'transform 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)' }}>
            <path d="M 100 21 C 101 32, 94.5 44, 89.5 57.5" fill="none" stroke="url(#tonearmChromeVu)" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M 100 21 C 101 32, 94.5 44, 89.5 57.5" fill="none" stroke="#FFFFFF" strokeWidth="0.8" strokeLinecap="round" opacity="0.55" />
            <g transform="translate(89.5, 57.5) rotate(-14)">
              <rect x="-2.3" y="-1" width="4.6" height="7.5" rx="1" fill="#18181B" stroke="#D4D4D8" strokeWidth="0.7" />
              <circle cx="0" cy="6.2" r="1.05" fill="#F59E0B" />
              <circle cx="0" cy="2.4" r="0.75" fill="#F59E0B" className="animate-pulse" />
            </g>
          </g>
        </svg>
      </button>
    </aside>
  );
}

export default VinylPlayer;
