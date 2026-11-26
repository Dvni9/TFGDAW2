import React from 'react';
import { FavoriteDriversGrid } from './FavoriteDriversGrid';
import { StandingsTable } from './StandingsTable';
import { CalendarSchedule } from './CalendarSchedule';
import { ChampionshipChart } from './ChampionshipChart';

export function MiPaddockView({
  driverStandings,
  constructorStandings,
  calendarRaces,
  lastRaceResults,
  progression,
  onOpenAuth,
  onSelectRaceForTelemetry
}) {
  return (
    <div className="space-y-6">
      <FavoriteDriversGrid
        driverStandings={driverStandings}
        constructorStandings={constructorStandings}
        lastRaceResults={lastRaceResults}
        onOpenAuth={onOpenAuth}
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 space-y-6">
          <StandingsTable drivers={driverStandings} constructors={constructorStandings} />
          <ChampionshipChart progression={progression} />
        </div>
        <div className="xl:col-span-1">
          <CalendarSchedule races={calendarRaces} onSelectRaceForTelemetry={onSelectRaceForTelemetry} />
        </div>
      </div>
    </div>
  );
}
