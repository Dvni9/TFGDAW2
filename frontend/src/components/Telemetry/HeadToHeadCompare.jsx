import React, { useState, useEffect, useCallback } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { BookmarkPlus, Trash2, ArrowRightLeft, RefreshCw, Layers, Download, FileText } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StintStrategyBar } from './StintStrategyBar';
import { SectorsSpeedTable } from './SectorsSpeedTable';
import { TrackConditionsPanel } from './TrackConditionsPanel';
import { formatLapTime, formatDelta, formatSectorTime, getCompoundMeta } from '../../utils/f1Colors';
import { formatMadridDate } from '../../utils/dateUtils';
import { PanelSkeleton } from '../Layout/Skeletons';

const SESSION_TYPES = [
  { value: 'Race', label: 'Carrera' },
  { value: 'Qualifying', label: 'Clasificación' },
  { value: 'Sprint', label: 'Sprint' },
  { value: 'Practice', label: 'Libres' }
];

export function HeadToHeadCompare({
  currentSeason,
  calendarRaces = [],
  initialSelection,
  onClearInitialSelection
}) {
  const { user } = useAuth();

  const [sessionType, setSessionType] = useState('Race');
  const [sessions, setSessions] = useState([]);
  const [selectedSessionKey, setSelectedSessionKey] = useState(initialSelection?.sessionKey || null);
  const [driversList, setDriversList] = useState([]);
  const [driver1Number, setDriver1Number] = useState(initialSelection?.driver1 || 14);
  const [driver2Number, setDriver2Number] = useState(initialSelection?.driver2 || 55);

  const [telemetryData, setTelemetryData] = useState(null);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [loadingH2H, setLoadingH2H] = useState(false);
  const [cleanLapsOnly, setCleanLapsOnly] = useState(true);
  const [exporting, setExporting] = useState(null);

  const [savedComparisons, setSavedComparisons] = useState([]);
  const [saveTitle, setSaveTitle] = useState('');
  const [saveNotes, setSaveNotes] = useState('');
  const [savingComp, setSavingComp] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

  // Aplicar seleccion externa (desde calendario o desde Mis Comparativas)
  useEffect(() => {
    if (!initialSelection) return;
    if (initialSelection.sessionKey) setSelectedSessionKey(initialSelection.sessionKey);
    if (initialSelection.driver1) setDriver1Number(Number(initialSelection.driver1));
    if (initialSelection.driver2) setDriver2Number(Number(initialSelection.driver2));
    if (onClearInitialSelection) onClearInitialSelection();
  }, [initialSelection, onClearInitialSelection]);

  // Cargar sesiones de la temporada y tipo elegido
  useEffect(() => {
    let cancelled = false;
    setLoadingSessions(true);
    api.getSessions(currentSeason, sessionType)
      .then((res) => {
        if (cancelled) return;
        const list = res.sessions || [];
        setSessions(list);
        if (list.length > 0) {
          setSelectedSessionKey((prev) => (list.some((s) => s.sessionKey === prev) ? prev : list[0].sessionKey));
        } else {
          setSelectedSessionKey(null);
        }
      })
      .catch((err) => {
        if (!cancelled) setStatusMsg({ type: 'error', text: err.message });
      })
      .finally(() => {
        if (!cancelled) setLoadingSessions(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentSeason, sessionType]);

  // Cargar pilotos de la sesion seleccionada
  useEffect(() => {
    if (!selectedSessionKey) {
      setDriversList([]);
      return;
    }
    let cancelled = false;
    api.getSessionDrivers(selectedSessionKey)
      .then((res) => {
        if (cancelled) return;
        const list = res.drivers || [];
        setDriversList(list);
        if (list.length >= 2) {
          setDriver1Number((prev) => (list.some((d) => d.driverNumber === prev) ? prev : list[0].driverNumber));
          setDriver2Number((prev) => {
            if (list.some((d) => d.driverNumber === prev)) return prev;
            return list[1].driverNumber;
          });
        }
      })
      .catch((err) => {
        if (!cancelled) setStatusMsg({ type: 'error', text: err.message });
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSessionKey]);

  const fetchComparison = useCallback(() => {
    if (!selectedSessionKey || !driver1Number || !driver2Number || driver1Number === driver2Number) return;
    setLoadingH2H(true);
    setStatusMsg(null);
    api.getHeadToHead(selectedSessionKey, driver1Number, driver2Number)
      .then((data) => setTelemetryData(data))
      .catch((err) => setStatusMsg({ type: 'error', text: err.message }))
      .finally(() => setLoadingH2H(false));
  }, [selectedSessionKey, driver1Number, driver2Number]);

  useEffect(() => {
    fetchComparison();
  }, [fetchComparison]);

  const loadSavedComparisons = useCallback(() => {
    if (!user) {
      setSavedComparisons([]);
      return;
    }
    api.getSavedComparisons()
      .then((res) => setSavedComparisons(res.comparisons || []))
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    loadSavedComparisons();
  }, [loadSavedComparisons]);

  const handleSaveComparison = async (e) => {
    e.preventDefault();
    if (!user) {
      setStatusMsg({ type: 'error', text: 'Inicia sesión para guardar comparativas.' });
      return;
    }
    if (driver1Number === driver2Number) {
      setStatusMsg({ type: 'error', text: 'Selecciona dos pilotos distintos.' });
      return;
    }
    const currentSession = sessions.find((s) => s.sessionKey === selectedSessionKey);
    const matchedRace = calendarRaces.find(
      (r) =>
        currentSession &&
        (r.country.toLowerCase() === currentSession.countryName.toLowerCase() ||
          r.locality.toLowerCase() === currentSession.location?.toLowerCase())
    );
    const d1 = driversList.find((d) => d.driverNumber === driver1Number);
    const d2 = driversList.find((d) => d.driverNumber === driver2Number);
    const title = saveTitle.trim() || `${d1?.nameAcronym || driver1Number} vs ${d2?.nameAcronym || driver2Number} - ${currentSession?.countryName || 'GP'}`;

    setSavingComp(true);
    setStatusMsg(null);
    try {
      await api.saveComparison({
        titulo: title,
        temporada: currentSession?.year || Number(currentSeason),
        gpRound: matchedRace?.round || 0,
        sessionKey: selectedSessionKey,
        driver1Id: String(driver1Number),
        driver2Id: String(driver2Number),
        notasAnalisis: saveNotes.trim()
      });
      setSaveTitle('');
      setSaveNotes('');
      setStatusMsg({ type: 'success', text: `Comparativa guardada: ${title}` });
      loadSavedComparisons();
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setSavingComp(false);
    }
  };

  const handleDeleteComparison = async (id) => {
    try {
      await api.deleteComparison(id);
      setStatusMsg({ type: 'success', text: 'Comparativa eliminada' });
      loadSavedComparisons();
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    }
  };

  const handleExport = async (format) => {
    if (!selectedSessionKey) return;
    setExporting(format);
    setStatusMsg(null);
    try {
      await api.exportHeadToHead(selectedSessionKey, driver1Number, driver2Number, format);
    } catch (err) {
      setStatusMsg({ type: 'error', text: err.message });
    } finally {
      setExporting(null);
    }
  };

  const d1Meta = driversList.find((d) => d.driverNumber === driver1Number) || telemetryData?.driver1?.info;
  const d2Meta = driversList.find((d) => d.driverNumber === driver2Number) || telemetryData?.driver2?.info;
  const d1Color = d1Meta?.teamColour || '#FF8000';
  const d2Color = d2Meta?.teamColour || '#3671C6';
  const d1Key = d1Meta?.nameAcronym || `P${driver1Number}`;
  const d2Key = d2Meta?.nameAcronym || `P${driver2Number}`;

  const chartData = (telemetryData?.comparisonLaps || [])
    .filter((lap) => {
      if (lap.d1Time === null && lap.d2Time === null) return false;
      if (!cleanLapsOnly) return true;
      return lap.isCleanLap;
    })
    .map((lap) => ({
      vuelta: lap.lapNumber,
      [d1Key]: lap.d1Time,
      [d2Key]: lap.d2Time,
      delta: lap.lapDelta,
      gapRunning: lap.gapRunning
    }));

  return (
    <div className="space-y-6">
      {/* Controles de sesion, pilotos, filtro y exportacion */}
      <section className="bg-[#121316] border border-[#262629] p-4 space-y-4" aria-label="Configuración de telemetría">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#262629] pb-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-[#E10600]" aria-hidden="true" />
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
              TELEMETRÍA HEAD-TO-HEAD // OPENF1
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCleanLapsOnly((prev) => !prev)}
              aria-pressed={cleanLapsOnly}
              className={`font-mono text-[10px] px-2.5 py-1.5 border transition-colors ${
                cleanLapsOnly
                  ? 'bg-[#181A1F] text-[#22C55E] border-[#22C55E]/50'
                  : 'bg-[#0B0B0D] text-[#8A8D93] border-[#262629] hover:text-[#F4F4F6]'
              }`}
            >
              {cleanLapsOnly ? 'FILTRO: SOLO VUELTAS LIMPIAS' : 'MOSTRAR TODAS LAS VUELTAS'}
            </button>

            <button
              type="button"
              onClick={() => handleExport('csv')}
              disabled={Boolean(exporting) || !telemetryData?.comparisonLaps?.length}
              className="font-mono text-[10px] px-2.5 py-1.5 bg-[#0B0B0D] hover:bg-[#181A1F] border border-[#262629] text-[#F4F4F6] flex items-center gap-1.5 disabled:opacity-40"
            >
              <Download className="w-3 h-3 text-[#22C55E]" strokeWidth={1.5} />
              <span>{exporting === 'csv' ? 'CSV...' : 'EXPORTAR CSV'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleExport('pdf')}
              disabled={Boolean(exporting) || !telemetryData?.comparisonLaps?.length}
              className="font-mono text-[10px] px-2.5 py-1.5 bg-[#0B0B0D] hover:bg-[#181A1F] border border-[#262629] text-[#F4F4F6] flex items-center gap-1.5 disabled:opacity-40"
            >
              <FileText className="w-3 h-3 text-[#E10600]" strokeWidth={1.5} />
              <span>{exporting === 'pdf' ? 'PDF...' : 'EXPORTAR PDF'}</span>
            </button>

            <button
              type="button"
              onClick={fetchComparison}
              disabled={loadingH2H}
              aria-label="Actualizar telemetría"
              className="bg-[#0B0B0D] hover:bg-[#181A1F] text-[#8A8D93] hover:text-[#F4F4F6] border border-[#262629] p-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingH2H ? 'animate-spin' : ''}`} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="h2h-session-type" className="block font-mono text-[10px] uppercase tracking-wider text-[#8A8D93] mb-1">
              TIPO DE SESIÓN
            </label>
            <select
              id="h2h-session-type"
              value={sessionType}
              onChange={(e) => setSessionType(e.target.value)}
              className="w-full bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] text-xs font-mono p-2 focus:outline-none"
            >
              {SESSION_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="h2h-session" className="block font-mono text-[10px] uppercase tracking-wider text-[#8A8D93] mb-1">
              GRAN PREMIO / SESIÓN
            </label>
            <select
              id="h2h-session"
              value={selectedSessionKey || ''}
              onChange={(e) => setSelectedSessionKey(Number(e.target.value))}
              disabled={loadingSessions || sessions.length === 0}
              className="w-full bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] text-xs font-mono p-2 focus:outline-none"
            >
              {sessions.length === 0 ? (
                <option value="">Sin sesiones disponibles</option>
              ) : (
                sessions.map((s) => (
                  <option key={s.sessionKey} value={s.sessionKey}>
                    {s.countryName} — {s.sessionName} ({formatMadridDate(s.dateStart)})
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label htmlFor="h2h-driver1" className="block font-mono text-[10px] uppercase tracking-wider text-[#8A8D93] mb-1">
              PILOTO 1 (BASE)
            </label>
            <select
              id="h2h-driver1"
              value={driver1Number}
              onChange={(e) => setDriver1Number(Number(e.target.value))}
              className="w-full bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] text-xs font-mono p-2 focus:outline-none"
              style={{ borderLeft: `3px solid ${d1Color}` }}
            >
              {driversList.map((d) => (
                <option key={d.driverNumber} value={d.driverNumber}>
                  #{d.driverNumber} {d.broadcastName} ({d.teamName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="h2h-driver2" className="block font-mono text-[10px] uppercase tracking-wider text-[#8A8D93] mb-1">
              PILOTO 2 (RIVAL)
            </label>
            <select
              id="h2h-driver2"
              value={driver2Number}
              onChange={(e) => setDriver2Number(Number(e.target.value))}
              className="w-full bg-[#0B0B0D] border border-[#262629] text-[#F4F4F6] text-xs font-mono p-2 focus:outline-none"
              style={{ borderLeft: `3px solid ${d2Color}` }}
            >
              {driversList.map((d) => (
                <option key={d.driverNumber} value={d.driverNumber}>
                  #{d.driverNumber} {d.broadcastName} ({d.teamName})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Guardado de comparativa con notas */}
        <form onSubmit={handleSaveComparison} className="pt-3 border-t border-[#262629] grid grid-cols-1 lg:grid-cols-12 gap-2 items-center">
          <input
            type="text"
            aria-label="Título de la comparativa"
            placeholder="Título de la comparativa (opcional)..."
            value={saveTitle}
            onChange={(e) => setSaveTitle(e.target.value)}
            className="lg:col-span-4 bg-[#0B0B0D] border border-[#262629] text-xs font-mono px-3 py-1.5 text-[#F4F4F6] focus:outline-none"
          />
          <input
            type="text"
            aria-label="Notas de análisis"
            placeholder="Notas de análisis (degradación, tráfico, sector clave)..."
            value={saveNotes}
            onChange={(e) => setSaveNotes(e.target.value)}
            className="lg:col-span-5 bg-[#0B0B0D] border border-[#262629] text-xs font-mono px-3 py-1.5 text-[#F4F4F6] focus:outline-none"
          />
          <button
            type="submit"
            disabled={savingComp || !selectedSessionKey}
            className="lg:col-span-3 bg-[#181A1F] hover:bg-[#E10600] hover:text-white border border-[#262629] text-[#F4F4F6] font-mono text-xs px-3 py-1.5 flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40"
          >
            <BookmarkPlus className="w-3.5 h-3.5 text-[#EAB308]" strokeWidth={1.5} />
            <span>{savingComp ? 'GUARDANDO...' : 'GUARDAR ANÁLISIS'}</span>
          </button>
        </form>

        {statusMsg && (
          <div className={`font-mono text-xs px-3 py-2 border ${
            statusMsg.type === 'error'
              ? 'bg-[#E10600]/10 border-[#E10600]/40 text-[#E10600]'
              : 'bg-[#22C55E]/10 border-[#22C55E]/40 text-[#22C55E]'
          }`}>
            {statusMsg.text}
          </div>
        )}
      </section>

      {loadingH2H ? (
        <PanelSkeleton rows={7} />
      ) : (
        <>
          {/* Grafica de ritmo por vuelta */}
          <section className="bg-[#121316] border border-[#262629] p-4" aria-label="Gráfica de ritmo por vuelta">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#262629] pb-3 mb-4">
              <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
                RITMO POR VUELTA (SEGUNDOS)
              </h3>
              <div className="flex items-center gap-4 font-mono text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 inline-block" style={{ backgroundColor: d1Color }} />
                  <strong className="text-[#F4F4F6]">{d1Key}</strong>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 inline-block" style={{ backgroundColor: d2Color }} />
                  <strong className="text-[#F4F4F6]">{d2Key}</strong>
                </span>
              </div>
            </div>

            {chartData.length === 0 ? (
              <div className="h-64 flex items-center justify-center font-mono text-xs text-[#8A8D93]">
                No hay vueltas registradas para esta selección en OpenF1.
              </div>
            ) : (
              <div className="h-72 w-full font-mono text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 18, left: -6, bottom: 0 }}>
                    <CartesianGrid stroke="#262629" strokeDasharray="3 3" />
                    <XAxis dataKey="vuelta" stroke="#8A8D93" fontSize={10} tickLine={false} />
                    <YAxis
                      stroke="#8A8D93"
                      fontSize={10}
                      tickLine={false}
                      domain={['dataMin - 0.5', 'dataMax + 0.5']}
                      tickFormatter={(val) => `${val.toFixed(1)}s`}
                    />
                    <Tooltip
                      content={({ active, payload, label }) => {
                        if (!active || !payload?.length) return null;
                        const row = payload[0].payload;
                        return (
                          <div className="bg-[#0B0B0D] border border-[#262629] p-3 text-xs font-mono space-y-1">
                            <div className="font-bold text-[#F4F4F6] border-b border-[#262629] pb-1">
                              VUELTA {label}
                            </div>
                            <div className="flex items-center justify-between gap-4" style={{ color: d1Color }}>
                              <span>{d1Key}:</span>
                              <span className="font-bold tabular-nums">{formatLapTime(row[d1Key])}</span>
                            </div>
                            <div className="flex items-center justify-between gap-4" style={{ color: d2Color }}>
                              <span>{d2Key}:</span>
                              <span className="font-bold tabular-nums">{formatLapTime(row[d2Key])}</span>
                            </div>
                            {row.delta !== null && (
                              <div className="text-[11px] text-[#8A8D93] pt-1 border-t border-[#262629] flex justify-between gap-4">
                                <span>DELTA:</span>
                                <span className={`font-bold tabular-nums ${row.delta < 0 ? 'text-[#22C55E]' : 'text-[#E10600]'}`}>
                                  {formatDelta(row.delta)}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      }}
                    />
                    <Line type="monotone" dataKey={d1Key} stroke={d1Color} strokeWidth={2} dot={false} connectNulls />
                    <Line type="monotone" dataKey={d2Key} stroke={d2Color} strokeWidth={2} dot={false} connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {telemetryData && (
            <>
              <SectorsSpeedTable
                sectors={telemetryData.sectors}
                speedTrap={telemetryData.speedTrap}
                d1Meta={d1Meta}
                d2Meta={d2Meta}
                driver1Number={driver1Number}
                driver2Number={driver2Number}
              />

              <StintStrategyBar
                driver1={telemetryData.driver1}
                driver2={telemetryData.driver2}
                driver1Info={d1Meta}
                driver2Info={d2Meta}
                totalLaps={telemetryData.comparisonLaps?.length || 57}
              />

              <TrackConditionsPanel
                weather={telemetryData.weather}
                raceControl={telemetryData.raceControl}
              />
            </>
          )}
        </>
      )}

      {/* Comparativas guardadas */}
      {user && savedComparisons.length > 0 && (
        <section className="bg-[#121316] border border-[#262629] p-4" aria-label="Comparativas guardadas">
          <div className="flex items-center gap-2 border-b border-[#262629] pb-2 mb-3">
            <Layers className="w-3.5 h-3.5 text-[#EAB308]" strokeWidth={1.5} />
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
              ANÁLISIS GUARDADOS ({savedComparisons.length})
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {savedComparisons.map((comp) => (
              <div key={comp.id} className="bg-[#0B0B0D] border border-[#262629] p-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h4 className="font-sans font-bold text-xs text-[#F4F4F6] truncate">{comp.titulo}</h4>
                  <p className="font-mono text-[10px] text-[#8A8D93] mt-0.5 tabular-nums">
                    {comp.temporada} | Sesión {comp.sessionKey} | #{comp.driver1Id} vs #{comp.driver2Id}
                  </p>
                  {comp.notasAnalisis && (
                    <p className="text-[11px] text-[#8A8D93] mt-1 line-clamp-2">{comp.notasAnalisis}</p>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Cargar comparativa ${comp.titulo}`}
                    onClick={() => {
                      setSelectedSessionKey(comp.sessionKey);
                      setDriver1Number(Number(comp.driver1Id));
                      setDriver2Number(Number(comp.driver2Id));
                    }}
                    className="p-1.5 bg-[#121316] hover:bg-[#E10600] text-[#8A8D93] hover:text-white border border-[#262629] transition-colors"
                  >
                    <ArrowRightLeft className="w-3 h-3" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Eliminar comparativa ${comp.titulo}`}
                    onClick={() => handleDeleteComparison(comp.id)}
                    className="p-1.5 bg-[#121316] hover:bg-[#E10600] text-[#8A8D93] hover:text-white border border-[#262629] transition-colors"
                  >
                    <Trash2 className="w-3 h-3" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tabla completa vuelta a vuelta */}
      {telemetryData?.comparisonLaps?.length > 0 && (
        <section className="bg-[#121316] border border-[#262629]" aria-label="Tabla de tiempos vuelta a vuelta">
          <div className="p-3 border-b border-[#262629] flex items-center justify-between">
            <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F4F4F6]">
              DESGLOSE VUELTA A VUELTA
            </h3>
            <span className="font-mono text-[10px] text-[#8A8D93] tabular-nums">
              {telemetryData.comparisonLaps.length} VUELTAS
            </span>
          </div>

          <div className="max-h-96 overflow-y-auto overflow-x-auto">
            <table className="w-full text-left font-mono text-xs border-collapse">
              <thead className="sticky top-0 bg-[#0B0B0D] z-10">
                <tr className="border-b border-[#262629] text-[10px] uppercase tracking-wider text-[#8A8D93]">
                  <th className="py-2 px-2.5 text-center">VTA</th>
                  <th className="py-2 px-2.5">{d1Key}</th>
                  <th className="py-2 px-2 text-center">C</th>
                  <th className="py-2 px-2.5 hidden md:table-cell text-right">S1 / S2 / S3</th>
                  <th className="py-2 px-2.5">{d2Key}</th>
                  <th className="py-2 px-2 text-center">C</th>
                  <th className="py-2 px-2.5 hidden md:table-cell text-right">S1 / S2 / S3</th>
                  <th className="py-2 px-2.5 text-right">DELTA</th>
                  <th className="py-2 px-2.5 text-right">GAP ACUM.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#262629]/60">
                {telemetryData.comparisonLaps.map((lap) => {
                  const c1 = getCompoundMeta(lap.d1Compound);
                  const c2 = getCompoundMeta(lap.d2Compound);
                  return (
                    <tr key={lap.lapNumber} className="hover:bg-[#181A1F]">
                      <td className="py-1.5 px-2.5 text-center font-bold text-[#8A8D93] tabular-nums">
                        {lap.lapNumber}
                        {lap.isNeutral && <span className="ml-1 text-[9px] text-[#EAB308]">SC</span>}
                      </td>
                      <td className="py-1.5 px-2.5 text-[#F4F4F6] tabular-nums">
                        {formatLapTime(lap.d1Time)}
                        {lap.d1Pit && <span className="ml-1.5 text-[9px] bg-[#E10600] text-white px-1 font-bold">PIT</span>}
                      </td>
                      <td className="py-1.5 px-2 text-center">
                        <span className="px-1 py-0.5 text-[9px] font-bold" style={{ backgroundColor: c1.bg, color: c1.text }}>
                          {c1.letter}
                        </span>
                      </td>
                      <td className="py-1.5 px-2.5 hidden md:table-cell text-right text-[10px] text-[#8A8D93] tabular-nums">
                        {formatSectorTime(lap.d1S1)} / {formatSectorTime(lap.d1S2)} / {formatSectorTime(lap.d1S3)}
                      </td>
                      <td className="py-1.5 px-2.5 text-[#F4F4F6] tabular-nums">
                        {formatLapTime(lap.d2Time)}
                        {lap.d2Pit && <span className="ml-1.5 text-[9px] bg-[#E10600] text-white px-1 font-bold">PIT</span>}
                      </td>
                      <td className="py-1.5 px-2 text-center">
                        <span className="px-1 py-0.5 text-[9px] font-bold" style={{ backgroundColor: c2.bg, color: c2.text }}>
                          {c2.letter}
                        </span>
                      </td>
                      <td className="py-1.5 px-2.5 hidden md:table-cell text-right text-[10px] text-[#8A8D93] tabular-nums">
                        {formatSectorTime(lap.d2S1)} / {formatSectorTime(lap.d2S2)} / {formatSectorTime(lap.d2S3)}
                      </td>
                      <td className={`py-1.5 px-2.5 text-right tabular-nums ${
                        lap.lapDelta === null ? 'text-[#8A8D93]' : lap.lapDelta < 0 ? 'text-[#22C55E]' : 'text-[#E10600]'
                      }`}>
                        {formatDelta(lap.lapDelta)}
                      </td>
                      <td className={`py-1.5 px-2.5 text-right tabular-nums font-bold ${
                        lap.gapRunning < 0 ? 'text-[#22C55E]' : 'text-[#E10600]'
                      }`}>
                        {formatDelta(lap.gapRunning)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
