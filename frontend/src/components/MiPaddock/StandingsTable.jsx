import React, { useState } from 'react';
import { Star } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getTeamColor } from '../../utils/f1Colors';

export function StandingsTable({ drivers, constructors }) {
  const [viewMode, setViewMode] = useState('drivers');
  const { user, favorites, toggleDriverFavorite, toggleConstructorFavorite } = useAuth();

  const leaderDriverPts = drivers[0]?.points || 1;
  const leaderTeamPts = constructors[0]?.points || 1;

  return (
    <section className="bg-[#121316] border border-[#262629]" aria-label="Clasificación del Mundial">
      <div className="p-3 border-b border-[#262629] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 bg-[#F4F4F6]" aria-hidden="true" />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
            CLASIFICACIÓN DEL CAMPEONATO
          </h2>
        </div>

        <div role="tablist" aria-label="Tipo de clasificación" className="flex items-center gap-1 bg-[#0B0B0D] border border-[#262629] p-0.5">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'drivers'}
            onClick={() => setViewMode('drivers')}
            className={`font-mono text-[11px] font-semibold px-3 py-1 transition-colors border-b-2 ${
              viewMode === 'drivers'
                ? 'bg-[#181A1F] text-[#F4F4F6] border-[#E10600]'
                : 'text-[#8A8D93] border-transparent hover:text-[#F4F4F6]'
            }`}
          >
            PILOTOS (WDC)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'constructors'}
            onClick={() => setViewMode('constructors')}
            className={`font-mono text-[11px] font-semibold px-3 py-1 transition-colors border-b-2 ${
              viewMode === 'constructors'
                ? 'bg-[#181A1F] text-[#F4F4F6] border-[#E10600]'
                : 'text-[#8A8D93] border-transparent hover:text-[#F4F4F6]'
            }`}
          >
            CONSTRUCTORES (WCC)
          </button>
        </div>
      </div>

      {viewMode === 'drivers' ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs border-collapse">
            <thead>
              <tr className="bg-[#0B0B0D] border-b border-[#262629] text-[10px] uppercase tracking-wider text-[#8A8D93]">
                <th className="py-2.5 px-3 w-12 text-center">POS</th>
                <th className="py-2.5 px-2 w-9 text-center">FAV</th>
                <th className="py-2.5 px-3">PILOTO</th>
                <th className="py-2.5 px-3">ESCUDERÍA</th>
                <th className="py-2.5 px-3 text-center w-14">VICT</th>
                <th className="py-2.5 px-3 w-32 hidden sm:table-cell">PROPORCIÓN</th>
                <th className="py-2.5 px-3 text-right w-20">DIF</th>
                <th className="py-2.5 px-3 text-right w-20 text-[#F4F4F6]">PTS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262629]/70">
              {drivers.map((driver) => {
                const teamColor = getTeamColor(driver.constructorId);
                const isFav = favorites.drivers.includes(driver.driverId);
                const gap = driver.points - drivers[0].points;
                const pct = leaderDriverPts > 0 ? Math.max(0, Math.round((driver.points / leaderDriverPts) * 100)) : 0;

                return (
                  <tr
                    key={driver.driverId}
                    className="hover:bg-[#181A1F] transition-colors"
                    style={{ borderLeft: `3px solid ${teamColor}` }}
                  >
                    <td className="py-2 px-3 text-center font-bold text-[#F4F4F6] tabular-nums">
                      {driver.position}
                    </td>
                    <td className="py-2 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => toggleDriverFavorite(driver.driverId)}
                        disabled={!user}
                        aria-label={isFav ? `Quitar ${driver.fullName} de favoritos` : `Fijar ${driver.fullName} en favoritos`}
                        title={user ? (isFav ? 'Quitar de Mi Paddock' : 'Fijar en Mi Paddock') : 'Inicia sesión para fijar'}
                        className={`p-1 transition-colors disabled:opacity-40 ${
                          isFav ? 'text-[#EAB308]' : 'text-[#52555C] hover:text-[#8A8D93]'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-[#EAB308]' : ''}`} strokeWidth={1.5} />
                      </button>
                    </td>
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-2 font-sans font-semibold text-[#F4F4F6]">
                        <span className="font-mono text-[10px] text-[#8A8D93] bg-[#0B0B0D] px-1 border border-[#262629]">
                          {driver.code}
                        </span>
                        <span>{driver.fullName}</span>
                      </div>
                    </td>
                    <td className="py-2 px-3 text-[#8A8D93] font-sans">{driver.constructorName}</td>
                    <td className="py-2 px-3 text-center text-[#22C55E] tabular-nums font-bold">{driver.wins}</td>
                    <td className="py-2 px-3 hidden sm:table-cell">
                      <div className="w-full h-1.5 bg-[#0B0B0D] border border-[#262629]">
                        <div className="h-full" style={{ width: `${pct}%`, backgroundColor: teamColor }} />
                      </div>
                    </td>
                    <td className="py-2 px-3 text-right text-[#8A8D93] tabular-nums">
                      {gap === 0 ? '--' : gap}
                    </td>
                    <td className="py-2 px-3 text-right font-bold text-[#F4F4F6] tabular-nums">
                      {driver.points}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs border-collapse">
            <thead>
              <tr className="bg-[#0B0B0D] border-b border-[#262629] text-[10px] uppercase tracking-wider text-[#8A8D93]">
                <th className="py-2.5 px-3 w-12 text-center">POS</th>
                <th className="py-2.5 px-2 w-9 text-center">FAV</th>
                <th className="py-2.5 px-3">ESCUDERÍA</th>
                <th className="py-2.5 px-3 text-center w-14">VICT</th>
                <th className="py-2.5 px-3 w-36 hidden sm:table-cell">PROPORCIÓN</th>
                <th className="py-2.5 px-3 text-right w-20">DIF</th>
                <th className="py-2.5 px-3 text-right w-20 text-[#F4F4F6]">PTS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262629]/70">
              {constructors.map((team) => {
                const teamColor = getTeamColor(team.constructorId);
                const isFav = favorites.constructors.includes(team.constructorId);
                const gap = team.points - constructors[0].points;
                const pct = leaderTeamPts > 0 ? Math.max(0, Math.round((team.points / leaderTeamPts) * 100)) : 0;

                return (
                  <tr
                    key={team.constructorId}
                    className="hover:bg-[#181A1F] transition-colors"
                    style={{ borderLeft: `3px solid ${teamColor}` }}
                  >
                    <td className="py-2 px-3 text-center font-bold text-[#F4F4F6] tabular-nums">{team.position}</td>
                    <td className="py-2 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => toggleConstructorFavorite(team.constructorId)}
                        disabled={!user}
                        aria-label={isFav ? `Quitar ${team.name} de favoritos` : `Fijar ${team.name} en favoritos`}
                        className={`p-1 transition-colors disabled:opacity-40 ${
                          isFav ? 'text-[#EAB308]' : 'text-[#52555C] hover:text-[#8A8D93]'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-[#EAB308]' : ''}`} strokeWidth={1.5} />
                      </button>
                    </td>
                    <td className="py-2 px-3 font-sans font-semibold text-[#F4F4F6]">{team.name}</td>
                    <td className="py-2 px-3 text-center text-[#22C55E] tabular-nums font-bold">{team.wins}</td>
                    <td className="py-2 px-3 hidden sm:table-cell">
                      <div className="w-full h-1.5 bg-[#0B0B0D] border border-[#262629]">
                        <div className="h-full" style={{ width: `${pct}%`, backgroundColor: teamColor }} />
                      </div>
                    </td>
                    <td className="py-2 px-3 text-right text-[#8A8D93] tabular-nums">{gap === 0 ? '--' : gap}</td>
                    <td className="py-2 px-3 text-right font-bold text-[#F4F4F6] tabular-nums">{team.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
