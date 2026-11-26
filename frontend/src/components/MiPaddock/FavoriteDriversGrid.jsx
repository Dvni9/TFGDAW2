import React, { useState } from 'react';
import { Star, ArrowUp, ArrowDown, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getTeamColor } from '../../utils/f1Colors';

export function FavoriteDriversGrid({
  driverStandings,
  constructorStandings,
  lastRaceResults,
  onOpenAuth
}) {
  const { user, favorites, toggleDriverFavorite, reorderFavoriteDrivers, toggleConstructorFavorite } = useAuth();
  const [busyReorder, setBusyReorder] = useState(false);

  if (!user) {
    return (
      <div className="bg-[#121316] border border-[#262629] p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#0B0B0D] border border-[#262629]">
            <Star className="w-5 h-5 text-[#EAB308]" strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="font-mono text-xs font-semibold text-[#F4F4F6] uppercase tracking-wider">
              MI PADDOCK // SEGUIMIENTO PERSONALIZADO
            </h2>
            <p className="text-xs text-[#8A8D93] mt-0.5">
              Inicia sesión para fijar tus pilotos y escuderías favoritos, reordenar prioridades y guardar análisis de telemetría.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenAuth}
          className="font-mono text-xs font-semibold px-4 py-2 bg-[#E10600] text-white hover:bg-[#b50500] whitespace-nowrap transition-colors"
        >
          INICIAR SESIÓN
        </button>
      </div>
    );
  }

  const standingsByDriver = new Map(driverStandings.map((d) => [d.driverId, d]));
  const favDrivers = favorites.drivers.map((id) => standingsByDriver.get(id)).filter(Boolean);

  const constructorLeaderPts = constructorStandings[0]?.points || 0;
  const standingsByTeam = new Map(constructorStandings.map((c) => [c.constructorId, c]));
  const favConstructors = favorites.constructors.map((id) => standingsByTeam.get(id)).filter(Boolean);

  const lastResultsMap = new Map();
  if (lastRaceResults?.results) {
    lastRaceResults.results.forEach((r) => lastResultsMap.set(r.driverId, r));
  }

  const teamDriversMap = new Map();
  driverStandings.forEach((d) => {
    if (!d.constructorId) return;
    if (!teamDriversMap.has(d.constructorId)) teamDriversMap.set(d.constructorId, []);
    teamDriversMap.get(d.constructorId).push(d);
  });

  const moveDriver = async (driverId, direction) => {
    const idx = favorites.drivers.indexOf(driverId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= favorites.drivers.length) return;
    const nextOrder = [...favorites.drivers];
    [nextOrder[idx], nextOrder[targetIdx]] = [nextOrder[targetIdx], nextOrder[idx]];
    setBusyReorder(true);
    try {
      await reorderFavoriteDrivers(nextOrder);
    } finally {
      setBusyReorder(false);
    }
  };

  return (
    <div className="space-y-5">
      <section aria-labelledby="fav-drivers-heading" className="space-y-3">
        <div className="flex items-center justify-between border-b border-[#262629] pb-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-[#E10600]" aria-hidden="true" />
            <h2 id="fav-drivers-heading" className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#F4F4F6]">
              MI PADDOCK // PILOTOS FIJADOS ({favDrivers.length})
            </h2>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#8A8D93]">
            PRIORIDAD CONFIGURABLE
          </span>
        </div>

        {favDrivers.length === 0 ? (
          <div className="bg-[#121316] border border-[#262629] p-5 text-center">
            <p className="text-xs text-[#8A8D93] font-mono">
              No hay pilotos fijados para esta temporada. Marca la estrella en la tabla de clasificación para añadirlos.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {favDrivers.map((driver, index) => {
              const teamColor = getTeamColor(driver.constructorId);
              const lastRace = lastResultsMap.get(driver.driverId);
              const teammates = teamDriversMap.get(driver.constructorId) || [];
              const teammate = teammates.find((t) => t.driverId !== driver.driverId);
              const teammateDiff = teammate ? driver.points - teammate.points : null;

              return (
                <article
                  key={driver.driverId}
                  className="bg-[#121316] border border-[#262629] hover:border-[#3E4249] transition-colors"
                  style={{ borderLeft: `3px solid ${teamColor}` }}
                >
                  <div className="p-3 border-b border-[#262629] flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-mono">
                        <span className="text-xs font-bold text-[#F4F4F6] tabular-nums">
                          #{driver.permanentNumber || '--'}
                        </span>
                        <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 bg-[#0B0B0D] border border-[#262629] text-[#8A8D93]">
                          {driver.code}
                        </span>
                      </div>
                      <h3 className="font-bold text-sm text-[#F4F4F6] mt-1 truncate">
                        {driver.fullName}
                      </h3>
                      <p className="text-[11px] text-[#8A8D93] truncate">{driver.constructorName}</p>
                    </div>

                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={busyReorder || index === 0}
                          onClick={() => moveDriver(driver.driverId, -1)}
                          aria-label={`Subir prioridad de ${driver.fullName}`}
                          className="p-1 text-[#8A8D93] hover:text-[#F4F4F6] disabled:opacity-30"
                        >
                          <ArrowUp className="w-3 h-3" strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          disabled={busyReorder || index === favDrivers.length - 1}
                          onClick={() => moveDriver(driver.driverId, 1)}
                          aria-label={`Bajar prioridad de ${driver.fullName}`}
                          className="p-1 text-[#8A8D93] hover:text-[#F4F4F6] disabled:opacity-30"
                        >
                          <ArrowDown className="w-3 h-3" strokeWidth={1.5} />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleDriverFavorite(driver.driverId)}
                          aria-label={`Quitar a ${driver.fullName} de favoritos`}
                          className="p-1 text-[#EAB308] hover:text-[#8A8D93]"
                        >
                          <Star className="w-3.5 h-3.5 fill-[#EAB308]" strokeWidth={1.5} />
                        </button>
                      </div>
                      <span className="font-mono text-xs font-bold px-1.5 py-0.5 bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] tabular-nums">
                        P{driver.position}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 grid grid-cols-2 gap-2 font-mono text-xs">
                    <div className="bg-[#0B0B0D] border border-[#262629] p-2">
                      <span className="text-[10px] uppercase tracking-wider text-[#8A8D93] block">PUNTOS WDC</span>
                      <span className="text-base font-bold text-[#F4F4F6] tabular-nums">{driver.points}</span>
                    </div>
                    <div className="bg-[#0B0B0D] border border-[#262629] p-2">
                      <span className="text-[10px] uppercase tracking-wider text-[#8A8D93] block">VICTORIAS</span>
                      <span className="text-base font-bold text-[#22C55E] tabular-nums">{driver.wins}</span>
                    </div>

                    <div className="bg-[#0B0B0D] border border-[#262629] p-2 col-span-2 space-y-1 text-[11px]">
                      {teammateDiff !== null && (
                        <div className="flex items-center justify-between">
                          <span className="text-[#8A8D93] uppercase">VS {teammate.code}</span>
                          <span className={`font-bold tabular-nums ${teammateDiff >= 0 ? 'text-[#22C55E]' : 'text-[#E10600]'}`}>
                            {teammateDiff > 0 ? `+${teammateDiff}` : teammateDiff} pts
                          </span>
                        </div>
                      )}
                      {lastRace && (
                        <div className="flex items-center justify-between pt-1 border-t border-[#262629]">
                          <span className="text-[#8A8D93] uppercase">ÚLTIMO GP</span>
                          <span className="font-semibold text-[#F4F4F6] tabular-nums">
                            P{lastRace.position} ({lastRace.points} pts)
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {favConstructors.length > 0 && (
        <section aria-labelledby="fav-teams-heading" className="space-y-3">
          <div className="flex items-center justify-between border-b border-[#262629] pb-2">
            <div className="flex items-center gap-2">
              <Shield className="w-3.5 h-3.5 text-[#8A8D93]" strokeWidth={1.5} />
              <h2 id="fav-teams-heading" className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#F4F4F6]">
                ESCUDERÍAS SEGUIDAS ({favConstructors.length})
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {favConstructors.map((team) => {
              const color = getTeamColor(team.constructorId);
              const gap = team.points - constructorLeaderPts;
              return (
                <article
                  key={team.constructorId}
                  className="bg-[#121316] border border-[#262629] p-3 flex items-center justify-between gap-3"
                  style={{ borderLeft: `3px solid ${color}` }}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-1.5 py-0.5 bg-[#0B0B0D] border border-[#262629] tabular-nums">
                        P{team.position}
                      </span>
                      <h3 className="font-bold text-sm text-[#F4F4F6]">{team.name}</h3>
                    </div>
                    <div className="mt-1.5 flex items-center gap-3 font-mono text-[11px] text-[#8A8D93] tabular-nums">
                      <span><strong className="text-[#F4F4F6]">{team.points}</strong> pts</span>
                      <span><strong className="text-[#22C55E]">{team.wins}</strong> vict</span>
                      <span>{gap === 0 ? 'Líder WCC' : `${gap} pts`}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleConstructorFavorite(team.constructorId)}
                    aria-label={`Quitar ${team.name} de escuderías favoritas`}
                    className="p-1 text-[#EAB308] hover:text-[#8A8D93]"
                  >
                    <Star className="w-4 h-4 fill-[#EAB308]" strokeWidth={1.5} />
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
