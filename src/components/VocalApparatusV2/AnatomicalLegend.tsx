import { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import type { AnatomicalOrganInfo, OrganId } from './types';

interface AnatomicalLegendProps {
  organs: AnatomicalOrganInfo[];
  hoveredOrgan: OrganId | null;
  pinnedOrgan: OrganId | null;
  onHoverOrgan: (id: OrganId | null) => void;
  onTogglePinOrgan: (id: OrganId) => void;
  onClearSelection: () => void;
  registerItemRef: (id: OrganId, el: HTMLButtonElement | null) => void;
}

/**
 * Left-side semi-transparent anatomical legend overlay positioned above
 * the "Связки сверху" PiP widget, supporting bidirectional hover and click selection.
 */
export function AnatomicalLegend({
  organs,
  hoveredOrgan,
  pinnedOrgan,
  onHoverOrgan,
  onTogglePinOrgan,
  onClearSelection,
  registerItemRef,
}: AnatomicalLegendProps) {
  const activeOrganId = hoveredOrgan ?? pinnedOrgan;
  const activeInfo = organs.find((o) => o.id === activeOrganId) ?? null;

  return (
    <>
      {/* Desktop Left Panel (bounded strictly above bottom-left PiP widget) */}
      <div className="absolute top-[84px] bottom-[200px] left-3 z-20 hidden w-[216px] flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#0B0F17]/84 p-2 shadow-2xl backdrop-blur-md md:flex">
        <div className="mb-1 flex shrink-0 items-center justify-between px-1.5">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
            Анатомия · 11 зон
          </span>
          {pinnedOrgan && (
            <button
              type="button"
              onClick={onClearSelection}
              title="Снять выделение"
              className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#E2A856] hover:text-amber-300"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              <span>Сброс</span>
            </button>
          )}
        </div>

        <div className="min-h-0 flex-1 space-y-[1px] overflow-y-auto pr-0.5 [scrollbar-color:rgba(255,255,255,0.2)_transparent] [scrollbar-width:thin]">
          {organs.map((organ) => {
            const isActive = activeOrganId === organ.id;
            const isDimmed = Boolean(activeOrganId && !isActive);
            return (
              <button
                key={organ.id}
                ref={(el) => registerItemRef(organ.id, el)}
                type="button"
                onMouseEnter={() => onHoverOrgan(organ.id)}
                onMouseLeave={() => onHoverOrgan(null)}
                onClick={() => onTogglePinOrgan(organ.id)}
                className={`group flex w-full items-center gap-2 rounded-lg border px-2 py-[2.5px] text-left transition-all ${
                  isActive
                    ? 'border-white/25 bg-white/12 text-white shadow-sm'
                    : isDimmed
                      ? 'border-transparent text-zinc-400/75 hover:bg-white/6 hover:text-zinc-100'
                      : 'border-transparent text-zinc-200 hover:bg-white/8 hover:text-white'
                }`}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full transition-transform duration-150 group-hover:scale-125"
                  style={{
                    backgroundColor: organ.color,
                    boxShadow: isActive ? `0 0 8px ${organ.color}` : 'none',
                  }}
                />
                <span className="line-clamp-1 text-[10.5px] font-medium leading-tight">
                  {organ.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-1 shrink-0 rounded-lg border border-white/10 bg-white/5 px-2 py-1">
          {activeInfo ? (
            <div className="truncate text-[10px] font-medium" style={{ color: activeInfo.color }}>
              {activeInfo.hint}
            </div>
          ) : (
            <div className="truncate text-[10px] text-zinc-400">
              Наведите на орган или 3D-зону
            </div>
          )}
        </div>
      </div>

      {/* Mobile chip is rendered inline via AnatomicalLegendMobile inside top flex HUD */}
    </>
  );
}

export function AnatomicalLegendMobile({
  organs,
  hoveredOrgan,
  pinnedOrgan,
  onTogglePinOrgan,
}: Pick<
  AnatomicalLegendProps,
  'organs' | 'hoveredOrgan' | 'pinnedOrgan' | 'onTogglePinOrgan'
>) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const activeOrganId = hoveredOrgan ?? pinnedOrgan;
  const activeInfo = organs.find((o) => o.id === activeOrganId) ?? null;

  return (
    <div className="relative md:hidden">
      <button
        type="button"
        onClick={() => setMobileOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0B0F17]/90 px-2.5 py-1 text-[11px] font-semibold text-zinc-100 shadow-lg backdrop-blur-md"
      >
        {activeInfo ? (
          <>
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: activeInfo.color }}
            />
            <span className="max-w-[130px] truncate">{activeInfo.label}</span>
          </>
        ) : (
          <span>Органы (11)</span>
        )}
        {mobileOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
      </button>

      {mobileOpen && (
        <div className="absolute top-full left-0 z-30 mt-1.5 w-[225px] rounded-xl border border-white/15 bg-[#0B0F17]/96 p-1.5 shadow-2xl backdrop-blur-md">
          <div className="max-h-[205px] space-y-0.5 overflow-y-auto">
            {organs.map((organ) => {
              const isActive = activeOrganId === organ.id;
              return (
                <button
                  key={organ.id}
                  type="button"
                  onClick={() => {
                    onTogglePinOrgan(organ.id);
                    setMobileOpen(false);
                  }}
                  className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] ${
                    isActive ? 'bg-white/14 font-semibold text-white' : 'text-zinc-300'
                  }`}
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: organ.color }}
                  />
                  <span className="truncate">{organ.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
