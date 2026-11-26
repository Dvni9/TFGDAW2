import React from 'react';
import { Thermometer, Droplets, Wind, Flag } from 'lucide-react';

export function TrackConditionsPanel({ weather, raceControl }) {
  const events = raceControl?.events || [];
  const neutralized = raceControl?.neutralizedRanges || [];

  return (
    <section className="bg-[#121316] border border-[#262629] p-4 space-y-4" aria-label="Condiciones de pista">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262629] pb-2">
        <div className="flex items-center gap-2">
          <Thermometer className="w-3.5 h-3.5 text-[#E10600]" strokeWidth={1.5} />
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
            CONDICIONES DE PISTA Y DIRECCIÓN DE CARRERA
          </h3>
        </div>
        {neutralized.length > 0 && (
          <span className="font-mono text-[10px] px-2 py-0.5 bg-[#EAB308]/10 border border-[#EAB308]/40 text-[#EAB308]">
            {neutralized.map((r) => `${r.type} V${r.startLap}-${r.endLap ?? 'FIN'}`).join(' | ')}
          </span>
        )}
      </div>

      {weather ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
          <div className="bg-[#0B0B0D] border border-[#262629] p-3">
            <span className="text-[10px] uppercase tracking-wider text-[#8A8D93] block">ASFALTO</span>
            <span className="text-lg font-bold text-[#F4F4F6] tabular-nums">
              {weather.trackTemperature?.avg?.toFixed(1) ?? '--'} C
            </span>
            <span className="text-[10px] text-[#8A8D93] block tabular-nums">
              {weather.trackTemperature?.min?.toFixed(1)} - {weather.trackTemperature?.max?.toFixed(1)} C
            </span>
          </div>

          <div className="bg-[#0B0B0D] border border-[#262629] p-3">
            <span className="text-[10px] uppercase tracking-wider text-[#8A8D93] block">AIRE</span>
            <span className="text-lg font-bold text-[#F4F4F6] tabular-nums">
              {weather.airTemperature?.avg?.toFixed(1) ?? '--'} C
            </span>
            <span className="text-[10px] text-[#8A8D93] block tabular-nums">
              {weather.airTemperature?.min?.toFixed(1)} - {weather.airTemperature?.max?.toFixed(1)} C
            </span>
          </div>

          <div className="bg-[#0B0B0D] border border-[#262629] p-3">
            <span className="text-[10px] uppercase tracking-wider text-[#8A8D93] flex items-center gap-1">
              <Droplets className="w-3 h-3" strokeWidth={1.5} /> HUMEDAD / LLUVIA
            </span>
            <span className="text-lg font-bold text-[#F4F4F6] tabular-nums">
              {weather.humidity?.avg?.toFixed(0) ?? '--'}%
            </span>
            <span className={`text-[10px] font-semibold block ${weather.rainfall ? 'text-[#00A3E0]' : 'text-[#22C55E]'}`}>
              {weather.rainfall ? `Lluvia detectada (${weather.rainfallPct}%)` : 'Pista seca'}
            </span>
          </div>

          <div className="bg-[#0B0B0D] border border-[#262629] p-3">
            <span className="text-[10px] uppercase tracking-wider text-[#8A8D93] flex items-center gap-1">
              <Wind className="w-3 h-3" strokeWidth={1.5} /> VIENTO MEDIO
            </span>
            <span className="text-lg font-bold text-[#F4F4F6] tabular-nums">
              {weather.windSpeed?.avg?.toFixed(1) ?? '--'} m/s
            </span>
            <span className="text-[10px] text-[#8A8D93] block tabular-nums">
              Máx: {weather.windSpeed?.max?.toFixed(1) ?? '--'} m/s
            </span>
          </div>
        </div>
      ) : (
        <p className="font-mono text-xs text-[#8A8D93]">Sin registros meteorológicos para esta sesión.</p>
      )}

      {events.length > 0 && (
        <div className="border-t border-[#262629] pt-3 space-y-2">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[#8A8D93]">
            <Flag className="w-3 h-3 text-[#EAB308]" strokeWidth={1.5} />
            <span>EVENTOS DE CONTROL DE CARRERA ({events.length})</span>
          </div>
          <div className="max-h-36 overflow-y-auto divide-y divide-[#262629]/60 border border-[#262629] bg-[#0B0B0D] font-mono text-[11px]">
            {events.map((ev, i) => (
              <div key={i} className="px-2.5 py-1.5 flex items-center justify-between gap-3">
                <span className="text-[#F4F4F6] truncate">{ev.message}</span>
                <div className="flex items-center gap-2 shrink-0 text-[10px]">
                  {ev.lapNumber && <span className="text-[#8A8D93] tabular-nums">V{ev.lapNumber}</span>}
                  {ev.flag && (
                    <span className={`px-1 font-bold ${
                      ev.flag === 'RED' ? 'bg-[#E10600] text-white' :
                      ev.flag.includes('YELLOW') ? 'bg-[#EAB308] text-[#0B0B0D]' :
                      'bg-[#181A1F] text-[#F4F4F6]'
                    }`}>
                      {ev.flag}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
