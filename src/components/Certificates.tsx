import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { CERTIFICATES_CONTENT } from '../data/content';
import { useReveal } from '../hooks/useReveal';
import { useScrollLock } from '../hooks/useScrollLock';
import { AnimDiplomaSealIcon } from './AnimatedIcons';

const GRADUATION_CAPS = [
  { left: '3%', delay: '-1.2s', dur: '7.4s', dx1: '20px', dx2: '44px', r0: '-24deg', r1: '150deg', r2: '260deg', size: 64 },
  { left: '12%', delay: '-4.8s', dur: '8.9s', dx1: '-26px', dx2: '-48px', r0: '16deg', r1: '-140deg', r2: '-245deg', size: 84 },
  { left: '22%', delay: '-2.5s', dur: '7.9s', dx1: '28px', dx2: '52px', r0: '-18deg', r1: '175deg', r2: '290deg', size: 72 },
  { left: '33%', delay: '-5.6s', dur: '7.1s', dx1: '-18px', dx2: '-36px', r0: '20deg', r1: '-155deg', r2: '-265deg', size: 58 },
  { left: '44%', delay: '-0.7s', dur: '9.4s', dx1: '24px', dx2: '46px', r0: '-28deg', r1: '135deg', r2: '235deg', size: 90 },
  { left: '55%', delay: '-5.0s', dur: '8.2s', dx1: '-30px', dx2: '-52px', r0: '12deg', r1: '-165deg', r2: '-275deg', size: 68 },
  { left: '66%', delay: '-3.2s', dur: '8.6s', dx1: '22px', dx2: '40px', r0: '-22deg', r1: '165deg', r2: '280deg', size: 78 },
  { left: '77%', delay: '-6.4s', dur: '7.6s', dx1: '-22px', dx2: '-42px', r0: '25deg', r1: '-145deg', r2: '-250deg', size: 62 },
  { left: '87%', delay: '-1.9s', dur: '9.1s', dx1: '-24px', dx2: '-44px', r0: '-14deg', r1: '180deg', r2: '300deg', size: 86 },
];

function GraduationCapSvg({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M20 7L37 15L20 23L3 15L20 7Z" fill="#A89F94" stroke="#D49A45" strokeWidth="1.2" className="dark:fill-[#27272A] dark:stroke-[#E2A856]" />
      <path d="M11 19.2V26.5C11 28.8 15 30.8 20 30.8C25 30.8 29 28.8 29 26.5V19.2L20 23.6L11 19.2Z" fill="#BEB5AA" stroke="#D49A45" strokeWidth="1" className="dark:fill-[#3F3F46] dark:stroke-[#E2A856]" />
      <path d="M20 15L32.5 20.5V28.5" stroke="#F59E0B" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="20" cy="15" r="1.4" fill="#FACC15" />
      <path d="M31 28.5H34L34.6 33H30.4L31 28.5Z" fill="#FACC15" />
    </svg>
  );
}

export function Certificates() {
  const items = CERTIFICATES_CONTENT.items;
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isInteractingZoom, setIsInteractingZoom] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const zoomViewportRef = useRef<HTMLDivElement | null>(null);
  const zoomImgRef = useRef<HTMLImageElement | null>(null);
  const exactScrollRef = useRef(0);
  const userPauseUntilRef = useRef(0);
  const lastProgrammaticAtRef = useRef(0);
  const initializedLoopRef = useRef(false);
  const dragStateRef = useRef({ active: false, startX: 0, startScrollLeft: 0, moved: false });
  const modalSwipeRef = useRef({ active: false, startX: 0, startY: 0, swiped: false });
  const panDragRef = useRef({ active: false, startX: 0, startY: 0, originX: 0, originY: 0, moved: false });
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const { ref, isVisible, isInView } = useReveal({ threshold: 0.02 });

  const selected = selectedIndex !== null ? items[selectedIndex] : null;
  const isModalOpen = selectedIndex !== null;
  useScrollLock(isModalOpen);

  const clampPan = (nx: number, ny: number, z: number) => {
    if (z <= 1.01) return { x: 0, y: 0 };
    const vp = zoomViewportRef.current;
    const img = zoomImgRef.current;
    if (!vp || !img) return { x: nx, y: ny };
    const vpW = vp.clientWidth;
    const vpH = vp.clientHeight;
    const scaledW = img.offsetWidth * z;
    const scaledH = img.offsetHeight * z;
    const maxX = Math.max(0, (scaledW - vpW) * 0.5 + 16);
    const maxY = Math.max(0, (scaledH - vpH) * 0.5 + 16);
    return {
      x: Math.max(-maxX, Math.min(maxX, nx)),
      y: Math.max(-maxY, Math.min(maxY, ny)),
    };
  };

  const applyZoom = (nextZoomRaw: number) => {
    const nextZ = Math.max(1, Math.min(3, Number(nextZoomRaw.toFixed(2))));
    setZoomLevel(nextZ);
    setPan((prev) => clampPan(prev.x, prev.y, nextZ));
  };

  useEffect(() => {
    setZoomLevel(1);
    setPan({ x: 0, y: 0 });
    setIsInteractingZoom(false);
    activePointersRef.current.clear();
    pinchStartRef.current = null;
  }, [selectedIndex]);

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
        !isModalOpen &&
        !dragStateRef.current.active &&
        now >= userPauseUntilRef.current &&
        el.scrollWidth > el.clientWidth
      ) {
        const seg = el.scrollWidth / 3;
        exactScrollRef.current += (dt / 1000) * 42;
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
  }, [isInView, isPaused, isModalOpen]);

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

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedIndex(null);
      } else if (e.key === 'ArrowRight') {
        setSelectedIndex((prev) => (prev !== null ? (prev + 1) % items.length : null));
      } else if (e.key === 'ArrowLeft') {
        setSelectedIndex((prev) =>
          prev !== null ? (prev - 1 + items.length) % items.length : null
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedIndex, items.length]);

  const goPrev = () => {
    setSelectedIndex((prev) =>
      prev !== null ? (prev - 1 + items.length) % items.length : null
    );
  };

  const goNext = () => {
    setSelectedIndex((prev) => (prev !== null ? (prev + 1) % items.length : null));
  };

  const trackItems = [...items, ...items, ...items];

  return (
    <section id="certificates" className="relative z-10 scroll-mt-24 overflow-hidden py-16 sm:py-24 lg:py-28">
      {/* Giant Background Graduation Caps with soft top/bottom fade mask */}
      {isInView && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden opacity-22 dark:opacity-28"
          style={{
            maskImage: 'linear-gradient(to bottom, transparent 0%, black 16%, black 76%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, black 16%, black 76%, transparent 100%)',
          }}
        >
          {GRADUATION_CAPS.map((cap, idx) => (
            <div
              key={idx}
              className="animate-cap-toss absolute -bottom-28"
              style={
                {
                  left: cap.left,
                  '--cap-delay': cap.delay,
                  '--cap-dur': cap.dur,
                  '--cap-dx1': cap.dx1,
                  '--cap-dx2': cap.dx2,
                  '--cap-r0': cap.r0,
                  '--cap-r1': cap.r1,
                  '--cap-r2': cap.r2,
                } as CSSProperties
              }
            >
              <GraduationCapSvg size={cap.size} />
            </div>
          ))}
        </div>
      )}

      <div
        ref={ref}
        className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className={`reveal-left max-w-2xl ${isVisible ? 'is-visible' : ''}`}>
          <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-[#B45309] dark:text-[#E2A856]">
            {CERTIFICATES_CONTENT.eyebrow}
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight text-zinc-900 dark:text-[#F5F3EF] sm:text-4xl lg:text-[2.85rem]">
            {CERTIFICATES_CONTENT.title}
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-base">
            {CERTIFICATES_CONTENT.subtitle}
          </p>
        </div>
      </div>

      {/* Infinite auto-scrolling carousel scaled ~1.5x larger so diplomas read cleanly right on the page */}
      <div
        style={{ transitionDelay: '140ms' }}
        className={`reveal-scale relative z-10 mx-auto mt-10 max-w-[96rem] rounded-2xl px-2 sm:mt-12 sm:px-6 lg:px-8 ${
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
          className="pointer-events-none absolute inset-y-0 left-0 z-10 w-8 bg-gradient-to-r from-[#FAF8F5] to-transparent dark:from-[#0D0C10] sm:w-16"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 z-10 w-8 bg-gradient-to-l from-[#FAF8F5] to-transparent dark:from-[#0D0C10] sm:w-16"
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
              e.stopPropagation();
              dragStateRef.current.moved = false;
            }
          }}
          className="flex cursor-grab active:cursor-grabbing select-none gap-5 overflow-x-auto px-2 py-3 sm:gap-6 sm:px-4"
          style={{ scrollbarWidth: 'none' }}
        >
          {trackItems.map((cert, idx) => {
            const realIndex = idx % items.length;
            return (
              <button
                key={`${cert.id}-${idx}`}
                type="button"
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                onClick={() => setSelectedIndex(realIndex)}
                className="group relative flex w-[305px] shrink-0 flex-col overflow-hidden rounded-3xl border border-zinc-900/10 bg-[#F2EDE6]/95 p-3.5 text-left transition-all duration-300 md:hover:-translate-y-1.5 hover:border-[#B45309]/45 hover:shadow-xl dark:border-white/10 dark:bg-[#16151C]/95 dark:hover:border-[#E2A856]/50 dark:gold-glow-hover sm:w-[385px] sm:p-4 lg:w-[420px] xl:w-[445px] cursor-pointer"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-zinc-200/75 p-2 dark:bg-[#0D0C10]">
                  <img
                    src={cert.imageUrl}
                    alt={cert.title}
                    draggable={false}
                    loading="lazy"
                    decoding="async"
                    width={445}
                    height={334}
                    className="h-full w-full rounded-xl object-contain transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-300 group-hover:bg-black/25">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FAF8F5]/95 px-3.5 py-2 text-xs font-semibold text-zinc-900 opacity-0 shadow-md transition-opacity duration-300 group-hover:opacity-100 dark:bg-[#0D0C10]/90 dark:text-[#E2A856]">
                      <ZoomIn className="h-4 w-4" />
                      Увеличить
                    </span>
                  </div>
                </div>

                <div className="mt-3.5 px-1.5 pb-1.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#B45309] dark:text-[#E2A856]">
                    {cert.category}
                  </p>
                  <p className="mt-1 line-clamp-2 min-h-[2.75rem] text-[15px] font-medium leading-snug text-zinc-800 dark:text-[#F5F3EF] sm:text-base">
                    {cert.title}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lightbox Modal with Zoom Controls rendered via Portal above all sections */}
      {selected && selectedIndex !== null && typeof document !== 'undefined'
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="cert-modal-title"
              className="fixed inset-0 z-[100] flex touch-none items-center justify-center overflow-hidden overscroll-none p-2.5 sm:p-6"
            >
              <div
                onClick={() => setSelectedIndex(null)}
                className="absolute inset-0 touch-none bg-black/88 lg:bg-black/82 lg:backdrop-blur-sm"
              />

              <div className="animate-modal-enter relative z-10 flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden overscroll-none rounded-2xl border border-white/15 bg-[#FAF8F5] p-3.5 shadow-2xl dark:bg-[#16151C] sm:rounded-3xl sm:p-6">
                {/* Clean Full-Width Header: Category + Close on top row, full-width title below */}
                <div className="pb-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B45309]/10 px-3 py-1 text-xs font-semibold text-[#B45309] dark:bg-[#E2A856]/15 dark:text-[#E2A856]">
                      <AnimDiplomaSealIcon className="h-3.5 w-3.5" />
                      {selected.category} • {selectedIndex + 1} / {items.length}
                    </span>

                    <button
                      type="button"
                      onClick={() => setSelectedIndex(null)}
                      aria-label="Закрыть окно просмотра"
                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-900/10 bg-[#F2EDE6] text-zinc-800 transition-colors hover:text-[#B45309] dark:border-white/10 dark:bg-[#0D0C10] dark:text-[#F5F3EF] dark:hover:text-[#E2A856] cursor-pointer"
                    >
                      <X className="h-4.5 w-4.5" />
                    </button>
                  </div>

                  <h3
                    id="cert-modal-title"
                    className="mt-2.5 font-serif text-base font-semibold leading-snug text-zinc-900 dark:text-[#F5F3EF] sm:text-xl lg:text-2xl"
                  >
                    {selected.title}
                  </h3>
                </div>

                {/* Touch-Safe Pan, Pinch & Swipe Viewport (never scrolls background page, full edge-to-edge pan bounds) */}
                <div
                  ref={zoomViewportRef}
                  className="relative flex h-[56dvh] max-h-[60dvh] min-h-[250px] w-full touch-none select-none items-center justify-center overflow-hidden overscroll-none rounded-2xl bg-zinc-900/5 dark:bg-black/40 sm:h-[62dvh]"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

                    if (activePointersRef.current.size === 2) {
                      const pts = Array.from(activePointersRef.current.values());
                      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
                      pinchStartRef.current = { dist: Math.max(10, dist), zoom: zoomLevel };
                      panDragRef.current.active = false;
                      modalSwipeRef.current.active = false;
                      setIsInteractingZoom(true);
                      return;
                    }

                    if (zoomLevel > 1.01) {
                      panDragRef.current = {
                        active: true,
                        startX: e.clientX,
                        startY: e.clientY,
                        originX: pan.x,
                        originY: pan.y,
                        moved: false,
                      };
                      setIsInteractingZoom(true);
                    } else {
                      modalSwipeRef.current = {
                        active: true,
                        startX: e.clientX,
                        startY: e.clientY,
                        swiped: false,
                      };
                    }
                  }}
                  onPointerMove={(e) => {
                    if (!activePointersRef.current.has(e.pointerId)) return;
                    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

                    if (activePointersRef.current.size === 2 && pinchStartRef.current) {
                      const pts = Array.from(activePointersRef.current.values());
                      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
                      const nextZoom =
                        pinchStartRef.current.zoom * (dist / pinchStartRef.current.dist);
                      applyZoom(nextZoom);
                      return;
                    }

                    if (panDragRef.current.active && zoomLevel > 1.01) {
                      const dx = e.clientX - panDragRef.current.startX;
                      const dy = e.clientY - panDragRef.current.startY;
                      if (Math.hypot(dx, dy) > 4) panDragRef.current.moved = true;
                      setPan(
                        clampPan(
                          panDragRef.current.originX + dx,
                          panDragRef.current.originY + dy,
                          zoomLevel
                        )
                      );
                    }
                  }}
                  onPointerUp={(e) => {
                    const hadTwoFingers = pinchStartRef.current !== null;
                    activePointersRef.current.delete(e.pointerId);
                    if (activePointersRef.current.size < 2) {
                      pinchStartRef.current = null;
                    }

                    if (panDragRef.current.active) {
                      const moved = panDragRef.current.moved;
                      panDragRef.current.active = false;
                      setIsInteractingZoom(false);
                      if (!moved && !hadTwoFingers && activePointersRef.current.size === 0) {
                        applyZoom(1);
                      }
                      return;
                    }

                    if (modalSwipeRef.current.active) {
                      const dx = e.clientX - modalSwipeRef.current.startX;
                      const dy = e.clientY - modalSwipeRef.current.startY;
                      modalSwipeRef.current.active = false;
                      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.15) {
                        modalSwipeRef.current.swiped = true;
                        if (dx < 0) goNext();
                        else goPrev();
                      } else if (!hadTwoFingers && Math.hypot(dx, dy) <= 6) {
                        applyZoom(2);
                      }
                      return;
                    }

                    if (activePointersRef.current.size === 0) {
                      setIsInteractingZoom(false);
                    }
                  }}
                  onPointerCancel={(e) => {
                    activePointersRef.current.delete(e.pointerId);
                    if (activePointersRef.current.size < 2) pinchStartRef.current = null;
                    panDragRef.current.active = false;
                    modalSwipeRef.current.active = false;
                    setIsInteractingZoom(false);
                  }}
                >
                  <img
                    ref={zoomImgRef}
                    src={selected.imageUrl}
                    alt={selected.title}
                    draggable={false}
                    style={{
                      transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoomLevel})`,
                      transformOrigin: 'center center',
                    }}
                    className={`max-h-[52dvh] sm:max-h-[58dvh] w-auto max-w-full select-none rounded-xl object-contain ${
                      isInteractingZoom ? '' : 'transition-transform duration-200'
                    } ${zoomLevel > 1.01 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'}`}
                  />
                </div>

                {/* Bottom Zoom & Reset Toolbar */}
                <div className="mt-3 flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => applyZoom(zoomLevel - 0.5)}
                    disabled={zoomLevel <= 1}
                    aria-label="Уменьшить"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-900/10 bg-[#F2EDE6] text-zinc-800 transition-colors hover:text-[#B45309] disabled:opacity-40 dark:border-white/10 dark:bg-[#0D0C10] dark:text-[#F5F3EF] dark:hover:text-[#E2A856] cursor-pointer"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>

                  <span className="min-w-[48px] text-center text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    {Math.round(zoomLevel * 100)}%
                  </span>

                  <button
                    type="button"
                    onClick={() => applyZoom(zoomLevel + 0.5)}
                    disabled={zoomLevel >= 3}
                    aria-label="Увеличить"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-900/10 bg-[#F2EDE6] text-zinc-800 transition-colors hover:text-[#B45309] disabled:opacity-40 dark:border-white/10 dark:bg-[#0D0C10] dark:text-[#F5F3EF] dark:hover:text-[#E2A856] cursor-pointer"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => applyZoom(1)}
                    disabled={zoomLevel <= 1}
                    aria-label="Сбросить масштаб"
                    title="Сбросить масштаб"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-zinc-900/10 bg-[#F2EDE6] text-zinc-800 transition-colors hover:text-[#B45309] disabled:opacity-40 dark:border-white/10 dark:bg-[#0D0C10] dark:text-[#F5F3EF] dark:hover:text-[#E2A856] cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </section>
  );
}
