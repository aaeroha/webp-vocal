import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AnimVoiceMicTestIcon } from './AnimatedIcons';

interface VoiceTestTriggerProps {
  onOpen: () => void;
}

/**
 * Floating Voice Test pill in bottom-left corner:
 * - Respects iOS Safari safe-area-inset-bottom so the address bar doesn't crowd it.
 * - Compact layout on mobile leaving clean space for the floating Up button on the right.
 * - Gently hides when scrolling down to the footer so bottom links stay completely clear.
 */
export function VoiceTestTrigger({ onOpen }: VoiceTestTriggerProps) {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const distToBottom =
        document.documentElement.scrollHeight - (y + window.innerHeight);
      const inFooterZone = distToBottom < 200;
      setVisible(y > 360 && !inFooterZone);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  if (dismissed) return null;

  return (
    <div
      className={`fixed bottom-[calc(0.9rem+env(safe-area-inset-bottom))] left-3 sm:bottom-6 sm:left-6 z-40 max-w-[calc(100vw-82px)] sm:max-w-none transition-all duration-500 ease-out ${
        visible
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : 'translate-y-10 opacity-0 pointer-events-none'
      }`}
    >
      <div className="animate-badge-float relative flex items-center">
        {/* Dual radiating theme-colored capsule ripples expanding from the ENTIRE pill */}
        <span
          aria-hidden="true"
          className="animate-voice-ripple pointer-events-none absolute inset-0 rounded-full border-2 border-[#B45309]/70 dark:border-[#E2A856]/75"
        />
        <span
          aria-hidden="true"
          className="animate-voice-ripple-delayed pointer-events-none absolute inset-0 rounded-full border-2 border-[#D97706]/55 dark:border-[#FACC15]/60"
        />

        <div className="relative flex min-w-[208px] sm:min-w-[296px] items-center justify-between rounded-full border-2 border-[#D97706] bg-gradient-to-r from-[#B45309] via-[#C26D3A] to-[#D97706] p-1 pr-1.5 sm:p-1.5 sm:pr-3 text-white shadow-[0_12px_34px_rgba(180,83,9,0.5)] transition-transform duration-300 md:hover:scale-[1.03] dark:border-[#FACC15]/85 dark:from-[#E2A856] dark:via-[#EBB86E] dark:to-[#F3C884] dark:text-[#0D0C10] dark:shadow-[0_12px_36px_rgba(226,168,86,0.48)]">
          <button
            type="button"
            onClick={onOpen}
            aria-label="Пройти тест на вокальные способности"
            className="flex flex-1 items-center gap-2 sm:gap-3.5 pl-0.5 pr-1.5 sm:pl-1 sm:pr-3 py-0.5 sm:py-1 text-left cursor-pointer rounded-full"
          >
            <span className="flex h-8 w-8 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-full bg-white text-[#B45309] shadow-sm dark:bg-[#0D0C10] dark:text-[#FACC15]">
              <AnimVoiceMicTestIcon className="h-4.5 w-4.5 sm:h-5.5 sm:w-5.5" />
            </span>

            <div className="min-w-0 leading-tight">
              <span className="flex items-center gap-1.5 text-[12px] sm:text-[15px] font-bold whitespace-nowrap">
                <span>Проверь свой голос</span>
              </span>
              <span className="mt-0.5 block truncate text-[10px] font-semibold opacity-95 sm:text-xs">
                Спой и узнай свой тембр
              </span>
            </div>
          </button>

          {/* Integrated dismiss X cleanly inside the capsule */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setDismissed(true);
            }}
            aria-label="Скрыть приглашение на тест голоса"
            className="ml-0.5 flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-full bg-black/15 text-white/95 transition-colors hover:bg-black/30 hover:text-white dark:bg-black/15 dark:text-[#0D0C10]/80 dark:hover:bg-black/25 dark:hover:text-[#0D0C10] cursor-pointer"
          >
            <X className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
