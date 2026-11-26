import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { api, setCacheStateListener } from './services/api';
import { TopBar } from './components/Layout/TopBar';
import { Sidebar } from './components/Layout/Sidebar';
import { DashboardSkeleton } from './components/Layout/Skeletons';
import { MiPaddockView } from './components/MiPaddock/MiPaddockView';
import { HeadToHeadCompare } from './components/Telemetry/HeadToHeadCompare';
import { PorraView } from './components/Porra/PorraView';
import { AuthProfileView } from './components/Auth/AuthProfileView';
import { AdminView } from './components/Admin/AdminView';
import { resolveCalendarState } from './utils/dateUtils';

export function App() {
  const [currentSeason, setCurrentSeason] = useState('2026');
  const [activeTab, setActiveTab] = useState('paddock');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [driverStandings, setDriverStandings] = useState([]);
  const [constructorStandings, setConstructorStandings] = useState([]);
  const [calendarRaces, setCalendarRaces] = useState([]);
  const [lastRaceResults, setLastRaceResults] = useState(null);
  const [progression, setProgression] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [isStaleCache, setIsStaleCache] = useState(false);

  const [telemetrySelection, setTelemetrySelection] = useState(null);

  useEffect(() => {
    setCacheStateListener((stale) => {
      if (stale) setIsStaleCache(true);
    });
    return () => setCacheStateListener(null);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setIsStaleCache(false);

    Promise.allSettled([
      api.getDriverStandings(currentSeason),
      api.getConstructorStandings(currentSeason),
      api.getCalendar(currentSeason),
      api.getRaceResults(currentSeason, 'last'),
      api.getProgression(currentSeason),
      api.getSessions(currentSeason, 'Race')
    ]).then(([driversRes, constrRes, calRes, lastRes, progRes, sessRes]) => {
      if (cancelled) return;
      setDriverStandings(driversRes.status === 'fulfilled' ? driversRes.value.standings || [] : []);
      setConstructorStandings(constrRes.status === 'fulfilled' ? constrRes.value.standings || [] : []);
      setCalendarRaces(calRes.status === 'fulfilled' ? calRes.value.races || [] : []);
      setLastRaceResults(lastRes.status === 'fulfilled' ? lastRes.value : null);
      setProgression(progRes.status === 'fulfilled' ? progRes.value : null);
      setSessions(sessRes.status === 'fulfilled' ? sessRes.value.sessions || [] : []);

      if (driversRes.status === 'rejected' && calRes.status === 'rejected') {
        setLoadError('No se pudo conectar con la API de Fórmula 1.');
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [currentSeason]);

  const { activeRace, nextRace } = useMemo(() => resolveCalendarState(calendarRaces), [calendarRaces]);

  const handleSelectRaceForTelemetry = useCallback((race) => {
    const matched = sessions.find(
      (s) =>
        s.countryName?.toLowerCase() === race.country?.toLowerCase() ||
        s.location?.toLowerCase() === race.locality?.toLowerCase()
    );
    if (matched) {
      setTelemetrySelection({ sessionKey: matched.sessionKey });
    }
    setActiveTab('telemetry');
  }, [sessions]);

  const handleOpenSavedComparison = useCallback((selection) => {
    setTelemetrySelection(selection);
    setActiveTab('telemetry');
  }, []);

  const clearTelemetrySelection = useCallback(() => setTelemetrySelection(null), []);

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-[#F4F4F6] flex flex-col font-sans">
      <TopBar
        currentSeason={currentSeason}
        onSeasonChange={setCurrentSeason}
        activeRace={activeRace}
        nextRace={nextRace}
        isStaleCache={isStaleCache}
        onOpenAuth={() => setActiveTab('profile')}
        mobileNavOpen={mobileNavOpen}
        onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
      />

      <div className="flex flex-1 min-w-0">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
        />

        <main className="flex-1 min-w-0 p-4 md:p-6 max-w-[1440px] w-full mx-auto">
          {loadError && (
            <div className="mb-4 p-3 bg-[#E10600]/10 border border-[#E10600]/40 font-mono text-xs text-[#E10600]">
              {loadError}
            </div>
          )}

          {loading ? (
            <DashboardSkeleton />
          ) : (
            <>
              {activeTab === 'paddock' && (
                <MiPaddockView
                  driverStandings={driverStandings}
                  constructorStandings={constructorStandings}
                  calendarRaces={calendarRaces}
                  lastRaceResults={lastRaceResults}
                  progression={progression}
                  onOpenAuth={() => setActiveTab('profile')}
                  onSelectRaceForTelemetry={handleSelectRaceForTelemetry}
                />
              )}

              {activeTab === 'telemetry' && (
                <HeadToHeadCompare
                  currentSeason={currentSeason}
                  calendarRaces={calendarRaces}
                  initialSelection={telemetrySelection}
                  onClearInitialSelection={clearTelemetrySelection}
                />
              )}

              {activeTab === 'porra' && (
                <PorraView
                  currentSeason={currentSeason}
                  calendarRaces={calendarRaces}
                  sessions={sessions}
                  driversList={driverStandings}
                  onOpenAuth={() => setActiveTab('profile')}
                />
              )}

              {activeTab === 'profile' && (
                <AuthProfileView onOpenComparison={handleOpenSavedComparison} />
              )}

              {activeTab === 'admin' && (
                <AdminView currentSeason={currentSeason} calendarRaces={calendarRaces} />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
