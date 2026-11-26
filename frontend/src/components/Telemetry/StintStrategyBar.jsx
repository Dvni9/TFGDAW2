import React from 'react';
import { getCompoundMeta, formatLapTime, formatDelta } from '../../utils/f1Colors';

export function StintStrategyBar({ driver1, driver2, driver1Info, driver2Info, totalLaps = 57 }) {
  const safeTotalLaps = Math.max(totalLaps, 1);

  const renderStintRow = (driverObj, driverMeta, defaultColor) => {
    const stints = driverObj?.stints || [];
    const pits = driverObj?.pits || [];

    if (stints.length === 0) {
      return (
        <div className="h-8 bg-[#0B0B0D] border border-[#262629] flex items-center px-3 text-[11px] font-mono text-[#8A8D93]">
          Sin datos de stints disponibles para esta sesión.
        </div>
      );
    }

    return (
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 inline-block"
              style={{ backgroundColor: driverMeta?.teamColour || defaultColor }}
              aria-hidden="true"
            />
            <span className="font-bold text-[#F4F4F6]">
              {driverMeta ? `${driverMeta.broadcastName} (#${driverMeta.driverNumber})` : `PILOTO #${driverObj?.number}`}
            </span>
            <span className="text-[10px] text-[#8A8D93] tabular-nums">
              {stints.length} STINTS / {pits.length} PIT STOPS
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] tabular-nums">
            {driverObj?.avgCleanPace && (
              <span className="text-[#8A8D93]">
                RITMO LIMPIO: <strong className="text-[#F4F4F6]">{formatLapTime(driverObj.avgCleanPace)}</strong>
              </span>
            )}
            {driverObj?.fastestLap && (
              <span className="text-[#A855F7] font-semibold">
                V. RÁPIDA: {formatLapTime(driverObj.fastestLap)}
              </span>
            )}
          </div>
        </div>

        <div className="w-full h-9 bg-[#0B0B0D] border border-[#262629] flex">
          {stints.map((stint, idx) => {
            const meta = getCompoundMeta(stint.compound);
            const stintLapCount = Math.max(stint.lapEnd - stint.lapStart + 1, 1);
            const widthPct = Math.min(Math.max((stintLapCount / safeTotalLaps) * 100, 5), 100);
            const degText = stint.degradationSecPerLap !== null && stint.degradationSecPerLap !== undefined
              ? `${formatDelta(stint.degradationSecPerLap, 's/v')}`
              : null;

            return (
              <div
                key={idx}
                className="h-full border-r border-[#0B0B0D] flex items-center justify-center relative group px-1.5 select-none overflow-hidden"
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: meta.bg,
                  color: meta.text
                }}
              >
                <div className="flex items-center gap-1.5 font-mono text-xs font-bold leading-none tabular-nums">
                  <span>[{meta.letter}]</span>
                  <span className="text-[10px] hidden sm:inline">{stintLapCount}v</span>
                  {degText && (
                    <span className="text-[10px] opacity-80 hidden md:inline">({degText})</span>
                  )}
                </div>

                <div className="absolute bottom-full left-0 mb-1 hidden group-hover:block z-20 bg-[#0B0B0D] text-[#F4F4F6] border border-[#262629] p-2 text-[10px] font-mono whitespace-nowrap">
                  <div className="font-bold uppercase">
                    STINT {stint.stintNumber}: {meta.name}
                  </div>
                  <div className="text-[#8A8D93] tabular-nums">
                    Vueltas {stint.lapStart} a {stint.lapEnd} ({stintLapCount} vtas)
                  </div>
                  <div className="text-[#8A8D93] tabular-nums">
                    Edad inicial: {stint.tyreAgeAtStart} vtas
                  </div>
                  <div className="text-[#F4F4F6] tabular-nums">
                    Degradación: {degText || 'Muestras insuficientes'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <section className="bg-[#121316] border border-[#262629] p-4 space-y-4" aria-label="Estrategia de neumáticos">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262629] pb-2">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 bg-[#EAB308]" aria-hidden="true" />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
            ESTRATEGIA DE NEUMÁTICOS Y DEGRADACIÓN
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] text-[#8A8D93]">
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-[#E10600]" />[S] SOFT</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-[#EAB308]" />[M] MEDIUM</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-[#F4F4F6]" />[H] HARD</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-[#22C55E]" />[I] INTER</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-[#00A3E0]" />[W] WET</span>
        </div>
      </div>

      <div className="space-y-4">
        {renderStintRow(driver1, driver1Info, '#FF8000')}
        {renderStintRow(driver2, driver2Info, '#3671C6')}
      </div>
    </section>
  );
}
