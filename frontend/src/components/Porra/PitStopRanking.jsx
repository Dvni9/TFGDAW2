import React from 'react';
import { Timer } from 'lucide-react';

export function PitStopRanking({ pits = [], loading }) {
  return (
    <section className="bg-[#121316] border border-[#262629]" aria-label="Ranking de paradas en boxes">
      <div className="p-3 border-b border-[#262629] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Timer className="w-4 h-4 text-[#22C55E]" strokeWidth={1.5} />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
            RANKING DE PARADAS EN BOXES
          </h3>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider text-[#8A8D93]">
          ORDENADO POR DURACIÓN
        </span>
      </div>

      {loading ? (
        <div className="p-6 text-center font-mono text-xs text-[#8A8D93]">
          Consultando tiempos de pit-lane...
        </div>
      ) : pits.length === 0 ? (
        <div className="p-6 text-center font-mono text-xs text-[#8A8D93]">
          No hay paradas en boxes registradas para esta carrera.
        </div>
      ) : (
        <div className="max-h-72 overflow-y-auto overflow-x-auto">
          <table className="w-full text-left font-mono text-xs border-collapse">
            <thead className="sticky top-0 bg-[#0B0B0D]">
              <tr className="border-b border-[#262629] text-[10px] uppercase tracking-wider text-[#8A8D93]">
                <th className="py-2 px-3 w-10 text-center">#</th>
                <th className="py-2 px-3">PILOTO</th>
                <th className="py-2 px-3">ESCUDERÍA</th>
                <th className="py-2 px-3 text-center w-16">VUELTA</th>
                <th className="py-2 px-3 text-right w-24">PIT LANE</th>
                <th className="py-2 px-3 text-right w-24 hidden sm:table-cell">PARADA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262629]/60">
              {pits.map((pit, idx) => (
                <tr
                  key={`${pit.driverNumber}-${pit.lapNumber}-${idx}`}
                  className="hover:bg-[#181A1F] transition-colors"
                  style={{ borderLeft: `3px solid ${pit.teamColour || '#8A8D93'}` }}
                >
                  <td className="py-2 px-3 text-center text-[#8A8D93] tabular-nums">{idx + 1}</td>
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] px-1 bg-[#0B0B0D] border border-[#262629] text-[#8A8D93] tabular-nums">
                        #{pit.driverNumber}
                      </span>
                      <span className="font-sans font-semibold text-[#F4F4F6]">
                        {pit.driverName || `Piloto #${pit.driverNumber}`}
                      </span>
                    </div>
                  </td>
                  <td className="py-2 px-3 font-sans text-[#8A8D93]">{pit.teamName || '--'}</td>
                  <td className="py-2 px-3 text-center text-[#8A8D93] tabular-nums">V{pit.lapNumber}</td>
                  <td className="py-2 px-3 text-right font-bold text-[#F4F4F6] tabular-nums">
                    {pit.pitDuration ? `${Number(pit.pitDuration).toFixed(2)}s` : '--'}
                  </td>
                  <td className="py-2 px-3 text-right text-[#22C55E] tabular-nums hidden sm:table-cell">
                    {pit.stopDuration ? `${Number(pit.stopDuration).toFixed(2)}s` : '--'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
