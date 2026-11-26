import React, { useState, useEffect, useCallback } from 'react';
import { ShieldCheck, Users, Activity, Trash2, Calculator, RefreshCw } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatMadridDateTime } from '../../utils/dateUtils';

export function AdminView({ currentSeason, calendarRaces = [] }) {
  const { user, isAdmin } = useAuth();

  const [users, setUsers] = useState([]);
  const [systemStatus, setSystemStatus] = useState(null);
  const [auditData, setAuditData] = useState({ logs: [], actions: [], page: 1, totalPages: 1, total: 0 });
  const [actionFilter, setActionFilter] = useState('');

  const [evalSeason, setEvalSeason] = useState(Number(currentSeason));
  const [evalRound, setEvalRound] = useState(1);
  const [evalResult, setEvalResult] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async (page = 1, action = actionFilter) => {
    setLoading(true);
    try {
      const [uRes, sRes, aRes] = await Promise.all([
        api.getAdminUsers(),
        api.getSystemStatus(),
        api.getAuditLogs({ page, limit: 15, action })
      ]);
      setUsers(uRes.users || []);
      setSystemStatus(sRes);
      setAuditData(aRes);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, [actionFilter]);

  useEffect(() => {
    if (isAdmin) loadAll(1, actionFilter);
  }, [isAdmin, actionFilter, loadAll]);

  if (!isAdmin) {
    return (
      <div className="bg-[#121316] border border-[#E10600]/40 p-6 font-mono text-xs text-[#E10600]">
        Acceso restringido a cuentas con rol ADMIN.
      </div>
    );
  }

  const handleToggleStatus = async (targetUser) => {
    setFeedback(null);
    try {
      await api.changeUserStatus(targetUser.id, !targetUser.activo);
      await loadAll(auditData.page);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleChangeRole = async (targetUser, newRole) => {
    setFeedback(null);
    try {
      await api.changeUserRole(targetUser.id, newRole);
      await loadAll(auditData.page);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleEvaluatePorra = async (e) => {
    e.preventDefault();
    setFeedback(null);
    setEvalResult(null);
    try {
      const res = await api.evaluatePorra(evalSeason, evalRound);
      setEvalResult(res);
      setFeedback({ type: 'success', text: `Ronda ${res.gpRound} (${res.raceName}): ${res.evaluated} pronósticos evaluados.` });
      loadAll(1);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handlePurgeCache = async (prefix = '') => {
    setFeedback(null);
    try {
      const res = await api.purgeCache(prefix);
      setFeedback({
        type: 'success',
        text: `Caché purgada (${res.removedMemory} en memoria, ${res.removedPersisted} en base de datos).`
      });
      loadAll(auditData.page);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262629] pb-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#E10600]" strokeWidth={1.5} />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
            PANEL DE ADMINISTRACIÓN DEL SISTEMA
          </h2>
        </div>
        <button
          type="button"
          onClick={() => loadAll(auditData.page)}
          className="font-mono text-[11px] px-3 py-1.5 bg-[#121316] border border-[#262629] hover:border-[#3E4249] text-[#F4F4F6] flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.5} />
          <span>ACTUALIZAR</span>
        </button>
      </div>

      {feedback && (
        <div className={`p-3 font-mono text-xs border ${
          feedback.type === 'error'
            ? 'bg-[#E10600]/10 border-[#E10600]/40 text-[#E10600]'
            : 'bg-[#22C55E]/10 border-[#22C55E]/40 text-[#22C55E]'
        }`}>
          {feedback.text}
        </div>
      )}

      {/* Monitor de sistema y consola de Porra */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-[#121316] border border-[#262629] p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-[#262629] pb-2">
            <div className="flex items-center gap-2">
              <Activity className="w-3.5 h-3.5 text-[#22C55E]" strokeWidth={1.5} />
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
                ESTADO DE SERVICIOS Y CACHÉ
              </h3>
            </div>
            {systemStatus && (
              <span className="font-mono text-[10px] text-[#8A8D93] uppercase tabular-nums">
                MOTOR: {systemStatus.engine} | UPTIME: {systemStatus.uptimeSeconds}s
              </span>
            )}
          </div>

          {systemStatus && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-xs">
                {systemStatus.services.map((svc) => (
                  <div key={svc.name} className="bg-[#0B0B0D] border border-[#262629] p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-[#8A8D93] uppercase">{svc.name}</span>
                      <span className={`w-2 h-2 ${svc.ok ? 'bg-[#22C55E]' : 'bg-[#E10600]'}`} />
                    </div>
                    <div className="mt-1 font-bold tabular-nums text-[#F4F4F6]">
                      {svc.ok ? `${svc.latencyMs} ms` : 'SIN RESPUESTA'}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px] bg-[#0B0B0D] border border-[#262629] p-3 tabular-nums">
                <div><span className="text-[#8A8D93] block text-[10px]">HITS</span><strong>{systemStatus.cache.hits}</strong></div>
                <div><span className="text-[#8A8D93] block text-[10px]">MISSES</span><strong>{systemStatus.cache.misses}</strong></div>
                <div><span className="text-[#8A8D93] block text-[10px]">STALE</span><strong className="text-[#EAB308]">{systemStatus.cache.staleServed}</strong></div>
                <div><span className="text-[#8A8D93] block text-[10px]">ENTRADAS L2</span><strong>{systemStatus.cache.persistedEntries}</strong></div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handlePurgeCache('')}
                  className="font-mono text-[11px] px-3 py-1.5 bg-[#0B0B0D] hover:bg-[#E10600] text-[#F4F4F6] border border-[#262629] flex items-center gap-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} /> PURGAR CACHÉ COMPLETA
                </button>
                <button
                  type="button"
                  onClick={() => handlePurgeCache('openf1:')}
                  className="font-mono text-[11px] px-3 py-1.5 bg-[#0B0B0D] hover:bg-[#181A1F] text-[#8A8D93] hover:text-[#F4F4F6] border border-[#262629]"
                >
                  PURGAR OPENF1
                </button>
                <button
                  type="button"
                  onClick={() => handlePurgeCache('jolpica:')}
                  className="font-mono text-[11px] px-3 py-1.5 bg-[#0B0B0D] hover:bg-[#181A1F] text-[#8A8D93] hover:text-[#F4F4F6] border border-[#262629]"
                >
                  PURGAR JOLPICA
                </button>
              </div>
            </>
          )}
        </section>

        <section className="bg-[#121316] border border-[#262629] p-4 space-y-4">
          <div className="flex items-center gap-2 border-b border-[#262629] pb-2">
            <Calculator className="w-3.5 h-3.5 text-[#EAB308]" strokeWidth={1.5} />
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
              CONSOLA DE EVALUACIÓN DE PORRA
            </h3>
          </div>

          <p className="text-xs text-[#8A8D93]">
            Sincroniza el podio oficial y la vuelta rápida desde Jolpica-F1 para recalcular las puntuaciones de todas las predicciones pendientes de la ronda indicada.
          </p>

          <form onSubmit={handleEvaluatePorra} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label htmlFor="eval-season" className="block font-mono text-[10px] uppercase text-[#8A8D93] mb-1">
                TEMPORADA
              </label>
              <input
                id="eval-season"
                type="number"
                min={1950}
                max={2100}
                value={evalSeason}
                onChange={(e) => setEvalSeason(Number(e.target.value))}
                className="w-full bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] font-mono text-xs p-2 tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="eval-round" className="block font-mono text-[10px] uppercase text-[#8A8D93] mb-1">
                RONDA
              </label>
              {calendarRaces.length > 0 && Number(currentSeason) === evalSeason ? (
                <select
                  id="eval-round"
                  value={evalRound}
                  onChange={(e) => setEvalRound(Number(e.target.value))}
                  className="w-full bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] font-mono text-xs p-2"
                >
                  {calendarRaces.map((r) => (
                    <option key={r.round} value={r.round}>R{r.round} — {r.raceName}</option>
                  ))}
                </select>
              ) : (
                <input
                  id="eval-round"
                  type="number"
                  min={1}
                  max={40}
                  value={evalRound}
                  onChange={(e) => setEvalRound(Number(e.target.value))}
                  className="w-full bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] font-mono text-xs p-2 tabular-nums"
                />
              )}
            </div>
            <button
              type="submit"
              className="py-2 px-3 bg-[#E10600] hover:bg-[#b50500] text-white font-mono text-xs font-semibold uppercase tracking-wider transition-colors"
            >
              EVALUAR RONDA
            </button>
          </form>

          {evalResult && (
            <div className="bg-[#0B0B0D] border border-[#262629] p-3 font-mono text-[11px] space-y-1">
              <div className="text-[#F4F4F6] font-bold">
                Podio oficial: {evalResult.official.podium.join(' / ')} | VR: {evalResult.official.fastestLapDriverId || '--'}
              </div>
              <div className="text-[#8A8D93]">
                Predicciones actualizadas: {evalResult.evaluated}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Gestion de usuarios */}
      <section className="bg-[#121316] border border-[#262629]" aria-label="Gestión de usuarios">
        <div className="p-3 border-b border-[#262629] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-3.5 h-3.5 text-[#E10600]" strokeWidth={1.5} />
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
              CUENTAS REGISTRADAS ({users.length})
            </h3>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs border-collapse">
            <thead>
              <tr className="bg-[#0B0B0D] border-b border-[#262629] text-[10px] uppercase text-[#8A8D93]">
                <th className="py-2 px-3">ID</th>
                <th className="py-2 px-3">NOMBRE</th>
                <th className="py-2 px-3">CORREO</th>
                <th className="py-2 px-3">ÚLTIMO ACCESO</th>
                <th className="py-2 px-3 text-center">ROL</th>
                <th className="py-2 px-3 text-center">ESTADO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262629]/60">
              {users.map((u) => {
                const isSelf = u.id === user.id;
                return (
                  <tr key={u.id} className="hover:bg-[#181A1F]">
                    <td className="py-2 px-3 text-[#8A8D93] tabular-nums">#{u.id}</td>
                    <td className="py-2 px-3 font-sans font-semibold text-[#F4F4F6]">{u.nombre}</td>
                    <td className="py-2 px-3 text-[#8A8D93]">{u.email}</td>
                    <td className="py-2 px-3 text-[#8A8D93] tabular-nums">
                      {u.ultimoAcceso ? formatMadridDateTime(u.ultimoAcceso) : '--'}
                    </td>
                    <td className="py-2 px-3 text-center">
                      <select
                        aria-label={`Rol de ${u.nombre}`}
                        value={u.rol}
                        disabled={isSelf}
                        onChange={(e) => handleChangeRole(u, e.target.value)}
                        className="bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] text-[11px] px-2 py-1 disabled:opacity-40"
                      >
                        <option value="USER">USER</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td className="py-2 px-3 text-center">
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => handleToggleStatus(u)}
                        className={`px-2 py-1 text-[10px] font-bold border disabled:opacity-40 ${
                          u.activo
                            ? 'bg-[#22C55E]/10 border-[#22C55E]/40 text-[#22C55E]'
                            : 'bg-[#E10600]/10 border-[#E10600]/40 text-[#E10600]'
                        }`}
                      >
                        {u.activo ? 'ACTIVA' : 'DESACTIVADA'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Visor de auditoria */}
      <section className="bg-[#121316] border border-[#262629]" aria-label="Registro de auditoría">
        <div className="p-3 border-b border-[#262629] flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
            REGISTRO DE AUDITORÍA ({auditData.total})
          </h3>

          <div className="flex items-center gap-2 font-mono text-xs">
            <label htmlFor="audit-action-filter" className="text-[10px] text-[#8A8D93] uppercase">
              ACCIÓN:
            </label>
            <select
              id="audit-action-filter"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] text-xs px-2 py-1"
            >
              <option value="">Todas</option>
              {(auditData.actions || []).map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-[11px] border-collapse">
            <thead>
              <tr className="bg-[#0B0B0D] border-b border-[#262629] text-[10px] uppercase text-[#8A8D93]">
                <th className="py-2 px-3">FECHA (CET)</th>
                <th className="py-2 px-3">USUARIO</th>
                <th className="py-2 px-3">ACCIÓN</th>
                <th className="py-2 px-3">ENTIDAD</th>
                <th className="py-2 px-3">DETALLE</th>
                <th className="py-2 px-3 text-right">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#262629]/60">
              {auditData.logs.map((log) => (
                <tr key={log.id} className="hover:bg-[#181A1F]">
                  <td className="py-2 px-3 text-[#8A8D93] tabular-nums whitespace-nowrap">
                    {formatMadridDateTime(log.created_at)}
                  </td>
                  <td className="py-2 px-3 text-[#F4F4F6]">{log.usuario_nombre || 'Sistema / Anónimo'}</td>
                  <td className="py-2 px-3 font-bold text-[#EAB308]">{log.accion}</td>
                  <td className="py-2 px-3 text-[#8A8D93]">{log.entidad}</td>
                  <td className="py-2 px-3 text-[#F4F4F6]">{log.detalle || '--'}</td>
                  <td className="py-2 px-3 text-right text-[#8A8D93] tabular-nums">{log.ip_origen || '--'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-3 border-t border-[#262629] flex items-center justify-between font-mono text-xs text-[#8A8D93]">
          <span className="tabular-nums">
            Página {auditData.page} de {auditData.totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={auditData.page <= 1}
              onClick={() => loadAll(auditData.page - 1)}
              className="px-2.5 py-1 bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] disabled:opacity-40"
            >
              ANTERIOR
            </button>
            <button
              type="button"
              disabled={auditData.page >= auditData.totalPages}
              onClick={() => loadAll(auditData.page + 1)}
              className="px-2.5 py-1 bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] disabled:opacity-40"
            >
              SIGUIENTE
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
