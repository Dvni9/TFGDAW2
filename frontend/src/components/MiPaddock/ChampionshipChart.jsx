import React, { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { getTeamColor } from '../../utils/f1Colors';

export function ChampionshipChart({ progression }) {
  const [mode, setMode] = useState('drivers');

  if (!progression || !progression.rounds || progression.rounds.length === 0) {
    return (
      <section className="bg-[#121316] border border-[#262629] p-4">
        <div className="flex items-center gap-2 border-b border-[#262629] pb-2 mb-3">
          <TrendingUp className="w-3.5 h-3.5 text-[#E10600]" strokeWidth={1.5} />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
            EVOLUCIÓN DEL CAMPEONATO
          </h2>
        </div>
        <p className="font-mono text-xs text-[#8A8D93] py-8 text-center">
          Sin datos acumulados de evolución disponibles para esta temporada.
        </p>
      </section>
    );
  }

  const series = mode === 'drivers' ? (progression.drivers || []).slice(0, 6) : (progression.constructors || []).slice(0, 6);

  const chartData = progression.rounds.map((roundObj, idx) => {
    const point = { round: `R${roundObj.round}`, raceName: roundObj.raceName };
    for (const item of series) {
      const key = mode === 'drivers' ? item.code : item.name;
      point[key] = item.points[idx] ?? 0;
    }
    return point;
  });

  return (
    <section className="bg-[#121316] border border-[#262629] p-4" aria-label="Evolución del campeonato">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262629] pb-3 mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-3.5 h-3.5 text-[#E10600]" strokeWidth={1.5} />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
            EVOLUCIÓN DE PUNTOS RONDA A RONDA (TOP 6)
          </h2>
        </div>

        <div role="tablist" aria-label="Serie de evolución" className="flex items-center gap-1 bg-[#0B0B0D] border border-[#262629] p-0.5">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'drivers'}
            onClick={() => setMode('drivers')}
            className={`font-mono text-[10px] font-semibold px-2.5 py-1 border-b-2 transition-colors ${
              mode === 'drivers'
                ? 'bg-[#181A1F] text-[#F4F4F6] border-[#E10600]'
                : 'text-[#8A8D93] border-transparent hover:text-[#F4F4F6]'
            }`}
          >
            PILOTOS
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'constructors'}
            onClick={() => setMode('constructors')}
            className={`font-mono text-[10px] font-semibold px-2.5 py-1 border-b-2 transition-colors ${
              mode === 'constructors'
                ? 'bg-[#181A1F] text-[#F4F4F6] border-[#E10600]'
                : 'text-[#8A8D93] border-transparent hover:text-[#F4F4F6]'
            }`}
          >
            ESCUDERÍAS
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mb-3 font-mono text-[11px]">
        {series.map((item) => {
          const color = getTeamColor(item.constructorId);
          return (
            <div key={mode === 'drivers' ? item.driverId : item.constructorId} className="flex items-center gap-1.5">
              <span className="w-2.5 h-0.5 inline-block" style={{ backgroundColor: color }} aria-hidden="true" />
              <span className="text-[#F4F4F6]">{mode === 'drivers' ? item.code : item.name}</span>
            </div>
          );
        })}
      </div>

      <div className="h-64 w-full font-mono text-xs">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
            <CartesianGrid stroke="#262629" strokeDasharray="3 3" />
            <XAxis dataKey="round" stroke="#8A8D93" fontSize={10} tickLine={false} />
            <YAxis stroke="#8A8D93" fontSize={10} tickLine={false} />
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div className="bg-[#0B0B0D] border border-[#262629] p-2.5 font-mono text-[11px] space-y-1">
                    <div className="font-bold text-[#F4F4F6] border-b border-[#262629] pb-1">
                      {label} — {payload[0]?.payload?.raceName}
                    </div>
                    {payload.map((entry) => (
                      <div key={entry.dataKey} className="flex items-center justify-between gap-4">
                        <span style={{ color: entry.color }}>{entry.dataKey}</span>
                        <span className="text-[#F4F4F6] font-bold tabular-nums">{entry.value} pts</span>
                      </div>
                    ))}
                  </div>
                );
              }}
            />
            {series.map((item) => {
              const key = mode === 'drivers' ? item.code : item.name;
              const color = getTeamColor(item.constructorId);
              return (
                <Line
                  key={key}
                  type="monotone"
                  dataKey={key}
                  stroke={color}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 3, fill: color }}
                />
              );
            })}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
