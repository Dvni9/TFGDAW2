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
  const [isCompact, setIsCompact] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Histéresis (72px / 18px) para evitar oscilaciones cuando el cambio de altura modifica el scroll.
  useEffect(() => {
    let rafId = null;
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        const y = window.scrollY;
        setIsCompact((prev) => {
          if (!prev && y > 72) return true;
          if (prev && y < 18) return false;
          return prev;
        });
        rafId = null;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const targetRace = activeRace || nextRace;
  const countdown = targetRace?.startUtc ? formatCountdown(targetRace.startUtc, nowMs) : null;
  const isLive = Boolean(activeRace);
  const statusAccent = isLive ? '#22C55E' : '#E10600';

  return (
    <header
      className={`w-full bg-[#0B0B0D] border-b border-[#262629] px-3 md:px-6 sticky top-0 z-40 transition-all duration-300 ease-out motion-reduce:transition-none ${
        isCompact ? 'py-2' : 'py-3.5 md:py-4'
      }`}
    >
      <div className="flex flex-wrap md:flex-nowrap items-center justify-between gap-3 md:gap-5">
        {/* Identidad PitWall */}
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

          <div className="flex items-center gap-2.5">
            <div
              className={`bg-[#E10600] transition-all duration-300 ease-out motion-reduce:transition-none ${
                isCompact ? 'w-3 h-5' : 'w-3.5 h-8 md:h-9'
              }`}
              aria-hidden="true"
            />
            <div>
              <span
                className={`font-mono font-bold tracking-tight text-[#F4F4F6] block leading-none transition-all duration-300 ease-out motion-reduce:transition-none ${
                  isCompact ? 'text-lg' : 'text-2xl md:text-3xl'
                }`}
              >
                PIT<span className="text-[#E10600]">WALL</span>
              </span>
              <span
                className={`font-mono text-[10px] uppercase tracking-widest text-[#8A8D93] block transition-all duration-300 ease-out overflow-hidden motion-reduce:transition-none ${
                  isCompact ? 'max-h-0 opacity-0 mt-0' : 'max-h-5 opacity-100 mt-1'
                }`}
              >
                TELEMETRÍA Y CRONOMETRAJE F1
              </span>
            </div>
          </div>
        </div>

        {/* Bloque protagonista del Gran Premio en curso o próximo evento */}
        <div className="order-last md:order-none w-full md:flex-1 flex items-center justify-start md:justify-center gap-2.5 min-w-0">
          {targetRace ? (
            <div
              className={`w-full md:w-auto md:min-w-[360px] bg-[#121316] border transition-all duration-300 ease-out motion-reduce:transition-none ${
                isLive ? 'border-[#22C55E]/50' : 'border-[#262629]'
              } ${isCompact ? 'px-2.5 py-1' : 'px-3.5 py-2 md:px-4 md:py-2.5'}`}
              style={{ borderLeft: `4px solid ${statusAccent}` }}
            >
              <div className="flex items-center justify-between gap-4 font-mono">
                <div className="flex items-center gap-2 min-w-0">
                  {isLive ? (
                    <span className="w-2 h-2 bg-[#22C55E] shrink-0" aria-hidden="true" />
                  ) : (
                    <Clock className="w-3.5 h-3.5 text-[#E10600] shrink-0" strokeWidth={1.5} />
                  )}
                  <span
                    className={`font-semibold uppercase tracking-wider transition-all duration-300 ${
                      isLive ? 'text-[#22C55E]' : 'text-[#8A8D93]'
                    } ${isCompact ? 'text-[10px]' : 'text-[11px]'}`}
                  >
                    {isLive ? 'GRAN PREMIO EN CURSO' : 'PRÓXIMO GRAN PREMIO'}
                  </span>
                  <span className="text-[10px] text-[#8A8D93] tabular-nums hidden sm:inline">
                    // R{String(targetRace.round).padStart(2, '0')}
                  </span>
                </div>

                {isCompact && (
                  <span className="text-[11px] font-semibold text-[#F4F4F6] truncate max-w-[180px] hidden sm:inline">
                    {targetRace.raceName}
                  </span>
                )}

                {countdown && !countdown.expired && (
                  <span
                    className={`font-bold tabular-nums text-[#F4F4F6] border-l border-[#262629] pl-2.5 shrink-0 transition-all duration-300 motion-reduce:transition-none ${
                      isCompact ? 'text-xs' : 'text-sm md:text-base'
                    }`}
                  >
                    {countdown.text}
                  </span>
                )}
              </div>

              <div
                className={`transition-all duration-300 ease-out overflow-hidden motion-reduce:transition-none ${
                  isCompact ? 'max-h-0 opacity-0 mt-0' : 'max-h-16 opacity-100 mt-1.5'
                }`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                  <span className="font-sans font-bold text-sm md:text-lg text-[#F4F4F6] leading-tight truncate">
                    {targetRace.raceName}
                  </span>
                  <span className="font-mono text-[11px] text-[#8A8D93] tabular-nums">
                    {targetRace.circuitName} — {formatMadridDateTime(targetRace.startUtc)} CET
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-[#121316] border border-[#262629] font-mono text-xs text-[#8A8D93]">
              <span>TEMPORADA {currentSeason} COMPLETADA</span>
            </div>
          )}

          {isStaleCache && (
            <span
              className="px-2 py-1 bg-[#EAB308]/10 border border-[#EAB308]/40 text-[#EAB308] font-mono text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1 shrink-0"
              title="El origen externo no respondió; se muestran datos almacenados en caché"
            >
              <Database className="w-3 h-3" strokeWidth={1.5} />
              <span className="hidden sm:inline">CACHED DATA</span>
            </span>
          )}
        </div>

        {/* Selector de temporada y sesión */}
        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="season-selector" className="sr-only">
            Temporada
          </label>
          <div className="flex items-center gap-1.5 bg-[#121316] border border-[#262629] px-2 py-1.5">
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
                className="bg-[#121316] hover:bg-[#181A1F] border border-[#262629] px-2.5 py-1.5 flex items-center gap-2 transition-colors"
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
      </div>
    </header>
  );
}
