import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { LESSON_FLOW_CONTENT, type LessonStepItem } from '../data/content';
import { useReveal } from '../hooks/useReveal';
import {
  AnimBookingCalendarIcon,
  AnimBreathFlowIcon,
  AnimHarmonicMeterIcon,
  AnimMelodyNoteIcon,
  AnimStudioCondenserIcon,
} from './AnimatedIcons';

interface FormatsProps {
  onOpenBooking: () => void;
}

function StepAnimatedIcon({ iconKey }: { iconKey: LessonStepItem['iconKey'] }) {
  if (iconKey === 'breath') {
    return (
      <div className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#0EA5E9]/35 bg-[#0EA5E9]/10 text-[#0284C7] transition-all duration-300 group-hover:-translate-y-1 group-hover:scale-110 group-hover:bg-[#0EA5E9]/20 dark:border-[#38BDF8]/35 dark:bg-[#38BDF8]/12 dark:text-[#38BDF8]">
        <AnimBreathFlowIcon className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5" />
      </div>
    );
  }
  if (iconKey === 'tuning') {
    return (
      <div className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/10 text-[#7C3AED] transition-all duration-300 group-hover:-translate-y-1 group-hover:scale-110 group-hover:bg-[#8B5CF6]/20 dark:border-[#A78BFA]/35 dark:bg-[#A78BFA]/12 dark:text-[#A78BFA]">
        <AnimHarmonicMeterIcon className="h-5 w-5 transition-transform duration-300 group-hover:scale-110" />
      </div>
    );
  }
  if (iconKey === 'music') {
    return (
      <div className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#EC4899]/35 bg-[#EC4899]/10 text-[#DB2777] transition-all duration-300 group-hover:-translate-y-1 group-hover:scale-110 group-hover:bg-[#EC4899]/20 dark:border-[#F472B6]/35 dark:bg-[#F472B6]/12 dark:text-[#F472B6]">
        <AnimMelodyNoteIcon className="h-5 w-5 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" />
      </div>
    );
  }
  return (
    <div className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#F59E0B]/45 bg-[#F59E0B]/12 text-[#D97706] transition-all duration-300 group-hover:-translate-y-1 group-hover:scale-110 group-hover:bg-[#F59E0B]/20 dark:border-[#FACC15]/40 dark:bg-[#FACC15]/12 dark:text-[#FACC15]">
      <AnimStudioCondenserIcon className="h-5 w-5 transition-transform duration-300 group-hover:scale-110" />
    </div>
  );
}

export function Formats({ onOpenBooking }: FormatsProps) {
  const { ref: headerRef, isVisible: headerVisible } = useReveal({ threshold: 0.1 });
  const { ref, isVisible } = useReveal({ threshold: 0.08 });
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleStep = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section id="formats" className="relative z-10 py-14 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          ref={headerRef}
          className={`reveal-left max-w-2xl ${headerVisible ? 'is-visible' : ''}`}
        >
          <p className="text-[13px] font-semibold uppercase tracking-[0.18em] text-[#B45309] dark:text-[#E2A856]">
            {LESSON_FLOW_CONTENT.eyebrow}
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight text-zinc-900 dark:text-[#F5F3EF] sm:text-4xl lg:text-[2.85rem]">
            {LESSON_FLOW_CONTENT.title}
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-base">
            {LESSON_FLOW_CONTENT.subtitle}
          </p>
        </div>

        {/* Styled step cards with solid matte card surfaces, visual numbering, and uniform alignment */}
        <div
          ref={ref}
          className="accordion-panel mt-8 grid grid-cols-1 items-stretch gap-4 md:mt-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-5"
        >
          {LESSON_FLOW_CONTENT.items.map((item, idx) => {
            const isExpanded = Boolean(expandedIds[item.id]);
            const stepNum = `0${idx + 1}`;
            return (
              <article
                key={item.id}
                style={{ transitionDelay: `${idx * 85}ms` }}
                className={`group reveal-scale relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-zinc-900/10 bg-[#F2EDE6]/95 p-5 shadow-sm transition-[transform,border-color,box-shadow,background-color] duration-300 md:hover:-translate-y-1 hover:border-[#B45309]/40 dark:border-white/10 dark:bg-[#16151C]/95 dark:hover:border-[#E2A856]/45 dark:gold-glow-hover sm:p-6 ${
                  isVisible ? 'is-visible' : ''
                }`}
              >
                <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#B45309]/60 via-amber-400/50 to-transparent opacity-70 transition-opacity duration-300 group-hover:opacity-100 dark:from-[#E2A856]/75 dark:via-amber-300/45" />

                <div className="flex h-full flex-col">
                  <button
                    type="button"
                    onClick={() => toggleStep(item.id)}
                    aria-expanded={isExpanded}
                    className="flex w-full items-center justify-between gap-3 text-left md:block cursor-pointer md:cursor-default"
                  >
                    <div className="flex items-center gap-3 md:block">
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5">
                          <StepAnimatedIcon iconKey={item.iconKey} />
                          <span className="hidden md:inline-flex whitespace-nowrap rounded-full border border-[#B45309]/20 bg-[#FAF8F5] px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-[#B45309] dark:border-[#E2A856]/25 dark:bg-[#0D0C10]/80 dark:text-[#E2A856]">
                            {item.badge}
                          </span>
                        </div>
                        <span className="hidden md:inline-block font-serif text-2xl font-semibold leading-none text-[#B45309]/45 transition-colors group-hover:text-[#B45309] dark:text-[#E2A856]/45 dark:group-hover:text-[#E2A856]">
                          {stepNum}
                        </span>
                      </div>

                      <h3 className="font-serif text-lg sm:text-xl font-semibold leading-snug text-zinc-900 dark:text-[#F5F3EF] md:mt-4 md:min-h-[3.5rem]">
                        {item.title}
                      </h3>
                    </div>

                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#B45309] transition-transform duration-300 dark:text-[#E2A856] md:hidden ${
                        isExpanded ? 'rotate-180' : 'rotate-0'
                      }`}
                    />
                  </button>

                  <div
                    className={`grid flex-1 transition-[grid-template-rows,opacity] duration-300 ease-out md:grid-rows-[1fr] md:opacity-100 ${
                      isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="flex flex-col justify-between overflow-hidden">
                      <div>
                        <span className="mt-3 inline-flex md:hidden rounded-full border border-[#B45309]/20 bg-[#FAF8F5] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#B45309] dark:border-[#E2A856]/25 dark:bg-[#0D0C10]/80 dark:text-[#E2A856]">
                          {item.badge}
                        </span>
                        <p className="mt-2.5 md:mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300 md:min-h-[4.5rem]">
                          {item.description}
                        </p>
                      </div>

                      <ul className="mt-4 space-y-2 border-t border-zinc-900/10 pt-3.5 dark:border-white/10">
                        {item.highlights.map((feat) => (
                          <li
                            key={feat}
                            className="flex items-start gap-2.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300 sm:text-sm"
                          >
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309] dark:text-[#E2A856]" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-zinc-900/10 bg-[#F2EDE6]/95 p-5 dark:border-white/10 dark:bg-[#16151C]/95 sm:mt-10 sm:flex-row sm:items-center sm:px-7">
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300">
            Индивидуально 55–60 минут • Очно в Ватутинках или онлайн • Формат и условия подбираются лично
          </p>
          <button
            type="button"
            onClick={onOpenBooking}
            className="btn-sheen inline-flex shrink-0 items-center gap-2.5 rounded-full bg-[#B45309] px-7 py-3.5 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#9A4407] dark:bg-[#E2A856] dark:text-[#0D0C10] dark:hover:bg-[#EBB86E] dark:gold-glow cursor-pointer"
          >
            <AnimBookingCalendarIcon className="h-4.5 w-4.5" />
            <span>Обсудить график и записаться</span>
          </button>
        </div>
      </div>
    </section>
  );
}
