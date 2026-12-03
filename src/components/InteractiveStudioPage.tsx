import { lazy, Suspense } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  AnimAnatomy3DIcon,
  AnimInteractiveIcon,
  AnimPianoKeysIcon,
  AnimVoiceMicTestIcon,
} from './AnimatedIcons';
import type { InteractiveTab } from './InteractiveTeaserSection';
import { VocalPiano } from './VocalPiano';

const VoiceAnatomyPage = lazy(() =>
  import('./VoiceAnatomyPage/VoiceAnatomyPage').then((m) => ({
    default: m.VoiceAnatomyPage,
  }))
);

interface InteractiveStudioPageProps {
  isDarkTheme: boolean;
  activeTab: InteractiveTab;
  onSelectTab: (tab: InteractiveTab) => void;
  onOpenVoiceTest: () => void;
}

export function InteractiveStudioPage({
  isDarkTheme,
  activeTab,
  onSelectTab,
  onOpenVoiceTest,
}: InteractiveStudioPageProps) {
  const tabs: { id: InteractiveTab; label: string; shortLabel: string; icon: React.ReactNode }[] = [
    {
      id: 'anatomy',
      label: '3D-анатомия голоса',
      shortLabel: '3D-модель',
      icon: <AnimAnatomy3DIcon className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'piano',
      label: 'Вокальное пианино',
      shortLabel: 'Пианино',
      icon: <AnimPianoKeysIcon className="h-4 w-4 shrink-0" />,
    },
    {
      id: 'test',
      label: 'Тест голоса и тембра',
      shortLabel: 'Тест голоса',
      icon: <AnimVoiceMicTestIcon className="h-4 w-4 shrink-0" />,
    },
  ];

  return (
    <div className="min-h-[calc(100dvh-4rem)] bg-[#090D16] text-zinc-100">
      {/* Top Interactive Studio Navigation Sub-Bar (clean 3 tabs without crowding) */}
      <div className="border-b border-white/10 bg-[#0B101B]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:px-6 lg:px-8">
          <div
            role="tablist"
            aria-label="Интерактивные тренажёры"
            className="flex flex-1 items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 sm:gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer sm:px-4 sm:py-2 sm:text-[13px] ${
                    isActive
                      ? 'border-[#E2A856] bg-[#E2A856] text-[#0D0C10] shadow-sm'
                      : 'border-white/12 bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:bg-white/[0.09] hover:text-white'
                  }`}
                >
                  {tab.icon}
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* TAB 1: 3D ANATOMY STUDIO */}
      {activeTab === 'anatomy' && (
        <Suspense
          fallback={
            <div className="flex min-h-[70vh] items-center justify-center bg-[#090D16] text-sm text-zinc-300">
              Загрузка 3D-студии «Анатомия голоса»…
            </div>
          }
        >
          <VoiceAnatomyPage isDarkTheme={isDarkTheme} embeddedInHub />
        </Suspense>
      )}

      {/* TAB 2: VOCAL PIANO STUDIO (Guide integrated inside VocalPiano via ? button) */}
      {activeTab === 'piano' && (
        <div className="pb-14">
          <VocalPiano standalone />
        </div>
      )}

      {/* TAB 3: VOICE TEST HUB + HOW TO READ RESULTS */}
      {activeTab === 'test' && (
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
          <div className="rounded-3xl border border-white/12 bg-[#141724] p-6 shadow-2xl sm:p-9">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl">
                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#E2A856]">
                  <AnimInteractiveIcon className="h-4 w-4 shrink-0" />
                  <span>Интерактивная диагностика голоса</span>
                </p>
                <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight text-white sm:text-4xl">
                  Проверьте свой тембр, диапазон и точность интонирования
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-zinc-300 sm:text-base">
                  Включите микрофон и спойте короткий отрывок знакомой песни-караоке или простую распевку. Сразу после записи система построит ваш вокальный профиль и подскажет подходящий репертуар.
                </p>
              </div>

              <button
                type="button"
                onClick={onOpenVoiceTest}
                className="btn-sheen inline-flex shrink-0 items-center justify-center gap-3 rounded-full bg-[#E2A856] px-7 py-4 text-sm font-bold text-[#0D0C10] shadow-lg transition-all hover:-translate-y-0.5 hover:bg-[#F3C884] cursor-pointer"
              >
                <AnimVoiceMicTestIcon className="h-5 w-5 shrink-0" />
                <span>Начать тест голоса</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            </div>

            <div className="mt-8 border-t border-white/10 pt-7">
              <h2 className="font-serif text-xl font-semibold text-white sm:text-2xl">
                Как пройти тест и правильно понять результаты
              </h2>

              <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-[#0B0E17] p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-sky-400">
                    Вокальный потенциал (%)
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                    Показывает, насколько стабильно и чисто вы удержали тон именно в этой короткой попытке (точность интонирования + устойчивость дыхания). Низкий процент при первой записи — норма, он быстро растёт с постановкой опоры.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#0B0E17] p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    Нижняя и верхняя нота
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                    Отражает диапазон, который звучал комфортно во время теста без крика. Полный потенциал голоса на занятиях почти всегда шире на 4–7 полутонов за счёт снятия гортанного зажима.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#0B0E17] p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#E2A856]">
                    Опора тона (Гц) и тип голоса
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                    Медианная частота показывает центр вашей естественной тесситуры (примерно 110–145 Гц для баритона/баса, 210–280 Гц для сопрано/меццо) — от неё удобнее всего подбирать тональности песен.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#0B0E17] p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-rose-400">
                    Совет для точного замера
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                    Проходите тест в тихой комнате, держите телефон на расстоянии 20–30 см ото рта и пойте естественным разговорно-певческим звуком, а не шёпотом.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default InteractiveStudioPage;
