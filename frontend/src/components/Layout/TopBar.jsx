import React, { useEffect, useState } from 'react';
import { Menu, X, User, LogOut, Shield, Clock, Database } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatCountdown, formatMadridDateTime } from '../../utils/dateUtils';

export function TopBar({
  currentSeason,
  onSeasonChange,
  activeRace,
  nextRace,
  isStaleCache,
  onOpenAuth,
  mobileNavOpen,
  onToggleMobileNav
}) {
  const { user, logout, isAdmin } = useAuth();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const targetRace = activeRace || nextRace;
  const countdown = targetRace?.startUtc ? formatCountdown(targetRace.startUtc, nowMs) : null;

  return (
    <header className="w-full h-14 bg-[#0B0B0D] border-b border-[#262629] px-3 md:px-4 flex items-center justify-between gap-3 sticky top-0 z-40">
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleMobileNav}
          aria-label={mobileNavOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
          aria-expanded={mobileNavOpen}
          className="lg:hidden p-1.5 bg-[#121316] border border-[#262629] text-[#F4F4F6] hover:border-[#3E4249]"
        >
          {mobileNavOpen ? <X className="w-4 h-4" strokeWidth={1.5} /> : <Menu className="w-4 h-4" strokeWidth={1.5} />}
        </button>

        <div className="flex items-center gap-2">
          <div className="w-3 h-5 bg-[#E10600]" aria-hidden="true" />
          <span className="font-mono font-bold tracking-tight text-lg text-[#F4F4F6]">
            PIT<span className="text-[#E10600]">WALL</span>
          </span>
        </div>
      </div>

      {/* Estado de evento y cuenta atras en hora local Europe/Madrid */}
      <div className="hidden md:flex items-center gap-3 min-w-0">
        {activeRace ? (
          <div className="flex items-center gap-2 px-2.5 py-1 bg-[#121316] border border-[#22C55E]/50 font-mono text-[11px]">
            <span className="w-2 h-2 bg-[#22C55E] shrink-0" aria-hidden="true" />
            <span className="text-[#22C55E] font-semibold uppercase tracking-wider">GRAN PREMIO EN CURSO</span>
            <span className="text-[#F4F4F6] truncate max-w-[180px]">{activeRace.raceName}</span>
            {countdown && !countdown.expired && (
              <span className="text-[#8A8D93] tabular-nums border-l border-[#262629] pl-2">
                {countdown.text}
              </span>
            )}
          </div>
        ) : targetRace ? (
          <div className="flex items-center gap-2.5 px-2.5 py-1 bg-[#121316] border border-[#262629] font-mono text-[11px]">
            <Clock className="w-3.5 h-3.5 text-[#E10600] shrink-0" strokeWidth={1.5} />
            <span className="text-[#8A8D93] uppercase tracking-wider">PRÓXIMO GP:</span>
            <span className="text-[#F4F4F6] font-semibold truncate max-w-[180px]">
              R{String(targetRace.round).padStart(2, '0')} {targetRace.raceName}
            </span>
            {countdown && (
              <span className="text-[#F4F4F6] font-bold tabular-nums border-l border-[#262629] pl-2">
                {countdown.text}
              </span>
            )}
            <span className="hidden xl:inline text-[#8A8D93] border-l border-[#262629] pl-2 tabular-nums">
              {formatMadridDateTime(targetRace.startUtc)} CET
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 px-2.5 py-1 bg-[#121316] border border-[#262629] font-mono text-[11px] text-[#8A8D93]">
            <span>TEMPORADA {currentSeason} COMPLETADA</span>
          </div>
        )}

        {isStaleCache && (
          <span
            className="px-2 py-1 bg-[#EAB308]/10 border border-[#EAB308]/40 text-[#EAB308] font-mono text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1"
            title="El origen externo no respondió; se muestran datos almacenados en caché"
          >
            <Database className="w-3 h-3" strokeWidth={1.5} />
            <span>CACHED DATA</span>
          </span>
        )}
      </div>

      {/* Selector de temporada y sesion */}
      <div className="flex items-center gap-2 shrink-0">
        <label htmlFor="season-selector" className="sr-only">
          Temporada
        </label>
        <div className="flex items-center gap-1.5 bg-[#121316] border border-[#262629] px-2 py-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#8A8D93]">TEMP</span>
          <select
            id="season-selector"
            value={currentSeason}
            onChange={(e) => onSeasonChange(e.target.value)}
            className="bg-transparent text-[#F4F4F6] font-mono font-semibold text-xs focus:outline-none cursor-pointer tabular-nums"
          >
            <option value="2026" className="bg-[#121316]">2026</option>
            <option value="2025" className="bg-[#121316]">2025</option>
            <option value="2024" className="bg-[#121316]">2024</option>
          </select>
        </div>

        {user ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenAuth}
              className="bg-[#121316] hover:bg-[#181A1F] border border-[#262629] px-2.5 py-1 flex items-center gap-2 transition-colors"
            >
              <span
                className="w-2.5 h-2.5 shrink-0"
                style={{ backgroundColor: user.avatarColor || '#E10600' }}
                aria-hidden="true"
              />
              <span className="font-mono text-xs font-semibold text-[#F4F4F6] hidden sm:inline">
                {user.nombre.split(' ')[0]}
              </span>
              {isAdmin && (
                <Shield className="w-3.5 h-3.5 text-[#E10600]" strokeWidth={1.5} aria-label="Administrador" />
              )}
            </button>
            <button
              type="button"
              onClick={logout}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="bg-[#121316] border border-[#262629] hover:border-[#E10600] text-[#8A8D93] hover:text-[#E10600] p-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="bg-[#121316] hover:bg-[#181A1F] border border-[#262629] hover:border-[#3E4249] text-[#F4F4F6] font-mono text-xs px-3 py-1.5 flex items-center gap-2 transition-colors"
          >
            <User className="w-3.5 h-3.5 text-[#E10600]" strokeWidth={1.5} />
            <span>ACCEDER</span>
          </button>
        )}
      </div>
    </header>
  );
}
