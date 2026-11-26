import React from 'react';
import { Gauge } from 'lucide-react';
import { FIA_STATUS_STYLE, formatSectorTime, formatDelta } from '../../utils/f1Colors';

export function SectorsSpeedTable({ sectors = [], speedTrap, d1Meta, d2Meta, driver1Number, driver2Number }) {
  const d1Name = d1Meta?.nameAcronym || `#${driver1Number}`;
  const d2Name = d2Meta?.nameAcronym || `#${driver2Number}`;

  const renderCell = (value, status, suffix = 's') => {
    const st = FIA_STATUS_STYLE[status] || { text: '#F4F4F6', bg: 'transparent' };
    const formatted = suffix === 's' ? formatSectorTime(value) : value ?? '--';
    return (
      <span
        className="inline-block px-2 py-0.5 font-mono font-bold tabular-nums"
        style={{ color: st.text, backgroundColor: st.bg }}
      >
        {formatted}{value != null && suffix !== 's' ? ` ${suffix}` : ''}
      </span>
    );
  };

  return (
    <section className="bg-[#121316] border border-[#262629]" aria-label="Mejores sectores y velocidad punta">
      <div className="p-3 border-b border-[#262629] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Gauge className="w-3.5 h-3.5 text-[#A855F7]" strokeWidth={1.5} />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
            MEJORES SECTORES Y SPEED TRAP
          </h3>
        </div>
        <div className="flex items-center gap-3 font-mono text-[10px] text-[#8A8D93]">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 bg-[#A855F7]" aria-hidden="true" />
            <span>Récord pareja</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 bg-[#22C55E]" aria-hidden="true" />
            <span>Paridad (&lt;0.1s)</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 bg-[#EAB308]" aria-hidden="true" />
            <span>Referencia</span>
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left font-mono text-xs border-collapse">
          <thead>
            <tr className="bg-[#0B0B0D] border-b border-[#262629] text-[10px] uppercase tracking-wider text-[#8A8D93]">
              <th className="py-2 px-3">MÉTRICA</th>
              <th className="py-2 px-3 text-right">{d1Name}</th>
              <th className="py-2 px-3 text-right">{d2Name}</th>
              <th className="py-2 px-3 text-right">DELTA ({d1Name}-{d2Name})</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#262629]/70">
            {sectors.map((s) => (
              <tr key={s.sector} className="hover:bg-[#181A1F]">
                <td className="py-2 px-3 font-semibold text-[#F4F4F6]">SECTOR {s.sector}</td>
                <td className="py-2 px-3 text-right">{renderCell(s.d1, s.d1Status, 's')}</td>
                <td className="py-2 px-3 text-right">{renderCell(s.d2, s.d2Status, 's')}</td>
                <td className={`py-2 px-3 text-right tabular-nums font-bold ${
                  s.delta === null ? 'text-[#8A8D93]' : s.delta < 0 ? 'text-[#22C55E]' : 'text-[#E10600]'
                }`}>
                  {formatDelta(s.delta)}
                </td>
              </tr>
            ))}

            {speedTrap && (
              <tr className="hover:bg-[#181A1F]">
                <td className="py-2 px-3 font-semibold text-[#F4F4F6]">SPEED TRAP MÁX.</td>
                <td className="py-2 px-3 text-right">{renderCell(speedTrap.d1, speedTrap.d1Status, 'km/h')}</td>
                <td className="py-2 px-3 text-right">{renderCell(speedTrap.d2, speedTrap.d2Status, 'km/h')}</td>
                <td className={`py-2 px-3 text-right tabular-nums font-bold ${
                  speedTrap.delta === null ? 'text-[#8A8D93]' : speedTrap.delta > 0 ? 'text-[#22C55E]' : 'text-[#E10600]'
                }`}>
                  {speedTrap.delta === null ? '--' : `${speedTrap.delta > 0 ? '+' : ''}${speedTrap.delta} km/h`}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
