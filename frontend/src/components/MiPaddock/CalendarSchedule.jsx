import React from 'react';
import { Calendar, ChevronRight } from 'lucide-react';
import { formatMadridDate, formatMadridTime } from '../../utils/dateUtils';

export function CalendarSchedule({ races, onSelectRaceForTelemetry }) {
  const nowMs = Date.now();

  return (
    <section className="bg-[#121316] border border-[#262629]" aria-label="Calendario de Grandes Premios">
      <div className="p-3 border-b border-[#262629] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calendar className="w-3.5 h-3.5 text-[#E10600]" strokeWidth={1.5} />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
            CALENDARIO ({races.length} RONDAS)
          </h2>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider text-[#8A8D93]">
          HORA MADRID
        </span>
      </div>

      <div className="max-h-[540px] overflow-y-auto divide-y divide-[#262629]/70 font-mono text-xs">
        {races.map((race) => {
          const raceMs = race.startUtc ? new Date(race.startUtc).getTime() : 0;
          const isCompleted = raceMs > 0 && raceMs + 3 * 3600 * 1000 < nowMs;

          return (
            <div
              key={race.round}
              className="p-2.5 flex items-center justify-between gap-2 hover:bg-[#181A1F] transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="text-[11px] font-bold text-[#8A8D93] w-8 text-center bg-[#0B0B0D] py-1 border border-[#262629] shrink-0 tabular-nums">
                  R{String(race.round).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-sans font-semibold text-xs text-[#F4F4F6] truncate">
                      {race.raceName}
                    </span>
                    {race.hasSprint && (
                      <span className="text-[9px] uppercase tracking-wider px-1 bg-[#E10600]/20 text-[#E10600] border border-[#E10600]/40 font-semibold shrink-0">
                        SPRINT
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-[#8A8D93] font-sans block truncate">
                    {race.circuitName} — {race.country}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <div className="text-right tabular-nums">
                  <span className={`text-[11px] font-semibold block ${isCompleted ? 'text-[#8A8D93]' : 'text-[#F4F4F6]'}`}>
                    {formatMadridDate(race.startUtc)}
                  </span>
                  <span className="text-[10px] text-[#8A8D93]">
                    {race.time ? formatMadridTime(race.startUtc) : 'TBD'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectRaceForTelemetry(race)}
                  aria-label={`Abrir telemetría de ${race.raceName}`}
                  className="px-2 py-1 bg-[#0B0B0D] hover:bg-[#E10600] text-[#8A8D93] hover:text-white border border-[#262629] text-[10px] font-semibold uppercase flex items-center gap-0.5 transition-colors"
                >
                  <span>H2H</span>
                  <ChevronRight className="w-3 h-3" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
