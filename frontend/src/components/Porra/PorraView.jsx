import React, { useState, useEffect, useCallback } from 'react';
import { Trophy, Award, AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { PitStopRanking } from './PitStopRanking';
import { formatMadridDateTime } from '../../utils/dateUtils';

export function PorraView({ currentSeason, calendarRaces = [], sessions = [], driversList = [], onOpenAuth }) {
  const { user } = useAuth();

  const [selectedRound, setSelectedRound] = useState(1);
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const [p3, setP3] = useState('');
  const [fastestLap, setFastestLap] = useState('');

  const [existingPrediction, setExistingPrediction] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [rules, setRules] = useState(null);
  const [pitsData, setPitsData] = useState([]);
  const [loadingPits, setLoadingPits] = useState(false);
  const [message, setMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (calendarRaces.length === 0) return;
    const now = Date.now();
    const upcoming = calendarRaces.find((r) => r.startUtc && new Date(r.startUtc).getTime() > now);
    setSelectedRound((upcoming || calendarRaces[calendarRaces.length - 1]).round);
  }, [calendarRaces, currentSeason]);

  useEffect(() => {
    if (driversList.length < 3) return;
    setP1((prev) => (driversList.some((d) => d.driverId === prev) ? prev : driversList[0].driverId));
    setP2((prev) => (driversList.some((d) => d.driverId === prev) ? prev : driversList[1].driverId));
    setP3((prev) => (driversList.some((d) => d.driverId === prev) ? prev : driversList[2].driverId));
    setFastestLap((prev) => (prev && driversList.some((d) => d.driverId === prev) ? prev : driversList[0].driverId));
  }, [driversList]);

  const loadLeaderboard = useCallback(() => {
    api.getLeaderboard()
      .then((res) => {
        setLeaderboard(res.leaderboard || []);
        setRules(res.rules || null);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  useEffect(() => {
    if (!user || !selectedRound) {
      setExistingPrediction(null);
      return;
    }
    api.getUserPrediction(currentSeason, selectedRound)
      .then((res) => {
        if (res.prediction) {
          setExistingPrediction(res.prediction);
          setP1(res.prediction.p1DriverId);
          setP2(res.prediction.p2DriverId);
          setP3(res.prediction.p3DriverId);
          setFastestLap(res.prediction.fastestLapDriverId || '');
        } else {
          setExistingPrediction(null);
        }
      })
      .catch(() => {});
  }, [user, currentSeason, selectedRound]);

  const selectedRace = calendarRaces.find((r) => r.round === selectedRound);
  useEffect(() => {
    if (!selectedRace || sessions.length === 0) {
      setPitsData([]);
      return;
    }
    const raceSessions = sessions.filter((s) => s.sessionName === 'Race');
    const matched = raceSessions.find(
      (s) =>
        s.countryName?.toLowerCase() === selectedRace.country?.toLowerCase() ||
        s.location?.toLowerCase() === selectedRace.locality?.toLowerCase()
    );
    if (!matched) {
      setPitsData([]);
      return;
    }
    setLoadingPits(true);
    api.getPits(matched.sessionKey)
      .then((res) => setPitsData(res.pits || []))
      .catch(() => setPitsData([]))
      .finally(() => setLoadingPits(false));
  }, [selectedRace, sessions]);

  const lockIso = selectedRace
    ? selectedRace.lockAtUtc || new Date(new Date(selectedRace.startUtc).getTime() - 24 * 3600 * 1000).toISOString()
    : null;
  const isLocked = lockIso ? Date.now() >= new Date(lockIso).getTime() : false;
  const isEvaluated = existingPrediction?.status === 'EVALUADA';
  const formDisabled = submitting || isLocked || isEvaluated;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    if (new Set([p1, p2, p3]).size !== 3) {
      setMessage({ type: 'error', text: 'Los tres pilotos del podio deben ser distintos.' });
      return;
    }
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await api.savePrediction({
        temporada: Number(currentSeason),
        gpRound: selectedRound,
        p1DriverId: p1,
        p2DriverId: p2,
        p3DriverId: p3,
        vueltaRapidaDriverId: fastestLap || null
      });
      setExistingPrediction(res.prediction);
      setMessage({ type: 'success', text: res.message });
      loadLeaderboard();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="bg-[#121316] border border-[#262629] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-[#0B0B0D] border border-[#262629]">
            <Trophy className="w-5 h-5 text-[#EAB308]" strokeWidth={1.5} />
          </div>
          <div>
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
              PORRA DE PODIOS Y PIT-STOP ANALYTICS // TEMPORADA {currentSeason}
            </h2>
            <p className="text-xs text-[#8A8D93] mt-0.5 font-mono">
              P1 exacto {rules?.EXACT_P1 ?? 25} pts | P2 exacto {rules?.EXACT_P2 ?? 18} pts | P3 exacto {rules?.EXACT_P3 ?? 15} pts | Podio otra pos. {rules?.PODIUM_OTHER_POS ?? 8} pts | V. Rápida +{rules?.FASTEST_LAP_BONUS ?? 5} pts
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="porra-round" className="font-mono text-[10px] uppercase tracking-wider text-[#8A8D93]">
            GRAN PREMIO:
          </label>
          <select
            id="porra-round"
            value={selectedRound}
            onChange={(e) => {
              setSelectedRound(Number(e.target.value));
              setMessage(null);
            }}
            className="bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] font-mono text-xs p-2 focus:outline-none"
          >
            {calendarRaces.map((r) => (
              <option key={r.round} value={r.round}>
                R{String(r.round).padStart(2, '0')}: {r.raceName}
              </option>
            ))}
          </select>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <section className="lg:col-span-1 bg-[#121316] border border-[#262629] p-4 space-y-4" aria-label="Formulario de predicción">
          <div className="flex items-center justify-between border-b border-[#262629] pb-2">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
              PRONÓSTICO R{String(selectedRound).padStart(2, '0')}
            </h3>
            {isEvaluated ? (
              <span className="font-mono text-[11px] font-bold px-2 py-0.5 bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/40 tabular-nums">
                +{existingPrediction.points} PTS
              </span>
            ) : isLocked ? (
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 bg-[#E10600]/15 text-[#E10600] border border-[#E10600]/40 flex items-center gap-1">
                <Lock className="w-3 h-3" strokeWidth={1.5} /> CERRADA
              </span>
            ) : (
              <span className="font-mono text-[10px] text-[#22C55E] uppercase">ABIERTA</span>
            )}
          </div>

          {lockIso && (
            <div className="bg-[#0B0B0D] border border-[#262629] p-2.5 font-mono text-[11px] text-[#8A8D93] tabular-nums">
              Cierre de pronósticos: <strong className="text-[#F4F4F6]">{formatMadridDateTime(lockIso)} CET</strong>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {[
              { id: 'porra-p1', label: 'P1 — GANADOR (25 PTS)', val: p1, set: setP1, badgeBg: '#EAB308', badgeText: '#0B0B0D', tag: 'P1' },
              { id: 'porra-p2', label: 'P2 — SEGUNDO (18 PTS)', val: p2, set: setP2, badgeBg: '#8A8D93', badgeText: '#0B0B0D', tag: 'P2' },
              { id: 'porra-p3', label: 'P3 — TERCERO (15 PTS)', val: p3, set: setP3, badgeBg: '#FF8000', badgeText: '#0B0B0D', tag: 'P3' }
            ].map((slot) => (
              <div key={slot.id}>
                <label htmlFor={slot.id} className="flex items-center gap-2 font-mono text-[11px] font-semibold text-[#F4F4F6] uppercase mb-1">
                  <span
                    className="w-5 h-5 flex items-center justify-center font-bold text-[10px]"
                    style={{ backgroundColor: slot.badgeBg, color: slot.badgeText }}
                  >
                    {slot.tag}
                  </span>
                  <span>{slot.label}</span>
                </label>
                <select
                  id={slot.id}
                  value={slot.val}
                  disabled={formDisabled && Boolean(user)}
                  onChange={(e) => slot.set(e.target.value)}
                  className="w-full bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] text-xs font-mono p-2 disabled:opacity-60"
                >
                  {driversList.map((d) => (
                    <option key={d.driverId} value={d.driverId}>
                      {d.fullName} ({d.constructorName})
                    </option>
                  ))}
                </select>
              </div>
            ))}

            <div>
              <label htmlFor="porra-fl" className="flex items-center gap-2 font-mono text-[11px] font-semibold text-[#A855F7] uppercase mb-1">
                <span className="w-5 h-5 bg-[#A855F7] text-white flex items-center justify-center font-bold text-[10px]">
                  VR
                </span>
                <span>VUELTA RÁPIDA (+5 PTS)</span>
              </label>
              <select
                id="porra-fl"
                value={fastestLap}
                disabled={formDisabled && Boolean(user)}
                onChange={(e) => setFastestLap(e.target.value)}
                className="w-full bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] text-xs font-mono p-2 disabled:opacity-60"
              >
                <option value="">Sin especificar</option>
                {driversList.map((d) => (
                  <option key={d.driverId} value={d.driverId}>
                    {d.fullName} ({d.constructorName})
                  </option>
                ))}
              </select>
            </div>

            {message && (
              <div className={`p-2.5 text-xs font-mono flex items-center gap-2 border ${
                message.type === 'error'
                  ? 'bg-[#E10600]/10 text-[#E10600] border-[#E10600]/40'
                  : 'bg-[#22C55E]/10 text-[#22C55E] border-[#22C55E]/40'
              }`}>
                {message.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
                <span>{message.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={user ? formDisabled : false}
              className="w-full py-2.5 bg-[#E10600] hover:bg-[#b50500] text-white font-mono text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-40"
            >
              {!user
                ? 'INICIAR SESIÓN PARA PARTICIPAR'
                : isEvaluated
                  ? 'RONDA EVALUADA'
                  : isLocked
                    ? 'PLAZO CERRADO'
                    : submitting
                      ? 'GUARDANDO...'
                      : existingPrediction
                        ? 'ACTUALIZAR PRONÓSTICO'
                        : 'REGISTRAR PRONÓSTICO'}
            </button>
          </form>
        </section>

        <div className="lg:col-span-2 space-y-6">
          <section className="bg-[#121316] border border-[#262629]" aria-label="Ranking global de la Porra">
            <div className="p-3 border-b border-[#262629] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#E10600]" strokeWidth={1.5} />
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
                  CLASIFICACIÓN GLOBAL DE LA PORRA
                </h3>
              </div>
              <span className="font-mono text-[10px] text-[#8A8D93] tabular-nums">
                {leaderboard.length} PARTICIPANTES
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs border-collapse">
                <thead>
                  <tr className="bg-[#0B0B0D] border-b border-[#262629] text-[10px] uppercase tracking-wider text-[#8A8D93]">
                    <th className="py-2.5 px-3 w-12 text-center">POS</th>
                    <th className="py-2.5 px-3">PARTICIPANTE</th>
                    <th className="py-2.5 px-3 text-center">EVALUADAS</th>
                    <th className="py-2.5 px-3 text-center hidden sm:table-cell">EXACTOS</th>
                    <th className="py-2.5 px-3 text-right">PRECISIÓN</th>
                    <th className="py-2.5 px-3 text-right text-[#F4F4F6]">PUNTOS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#262629]/70">
                  {leaderboard.map((u) => {
                    const isSelf = user && user.id === u.userId;
                    return (
                      <tr key={u.userId} className={isSelf ? 'bg-[#181A1F]' : 'hover:bg-[#181A1F]'}>
                        <td className="py-2.5 px-3 text-center font-bold tabular-nums">
                          {u.rank <= 3 ? (
                            <span className={u.rank === 1 ? 'text-[#EAB308]' : u.rank === 2 ? 'text-[#F4F4F6]' : 'text-[#FF8000]'}>
                              P{u.rank}
                            </span>
                          ) : (
                            <span className="text-[#8A8D93]">#{u.rank}</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 shrink-0" style={{ backgroundColor: u.avatarColor || '#E10600' }} aria-hidden="true" />
                            <span className="font-sans font-semibold text-[#F4F4F6]">{u.nombre}</span>
                            {isSelf && (
                              <span className="font-mono text-[9px] uppercase px-1 bg-[#E10600] text-white">TÚ</span>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center text-[#8A8D93] tabular-nums">
                          {u.evaluated}/{u.predictions}
                        </td>
                        <td className="py-2.5 px-3 text-center text-[#F4F4F6] tabular-nums hidden sm:table-cell">
                          {u.exactPodiumHits}
                        </td>
                        <td className="py-2.5 px-3 text-right text-[#8A8D93] tabular-nums">
                          {u.accuracyPct.toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-[#22C55E] tabular-nums">
                          {u.totalPoints} pts
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <PitStopRanking pits={pitsData} loading={loadingPits} />
        </div>
      </div>
    </div>
  );
}
