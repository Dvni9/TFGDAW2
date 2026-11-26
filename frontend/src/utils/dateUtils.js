export const USER_TIMEZONE = 'Europe/Madrid';

export function formatMadridDateTime(isoUtc) {
  if (!isoUtc) return '--';
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return '--';
  return new Intl.DateTimeFormat('es-ES', {
    timeZone: USER_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

export function formatMadridDate(isoUtc) {
  if (!isoUtc) return '--';
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return '--';
  return new Intl.DateTimeFormat('es-ES', {
    timeZone: USER_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(date);
}

export function formatMadridTime(isoUtc) {
  if (!isoUtc) return '--:--';
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) return '--:--';
  return new Intl.DateTimeFormat('es-ES', {
    timeZone: USER_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit'
  }).format(date);
}

export function formatCountdown(targetIso, nowMs = Date.now()) {
  if (!targetIso) return null;
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) return null;
  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) {
    return { expired: true, text: '00d 00h 00m 00s', days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return {
    expired: false,
    days,
    hours,
    minutes,
    seconds,
    text: `${pad(days)}d ${pad(hours)}h ${pad(minutes)}m ${pad(seconds)}s`
  };
}

// Determina el proximo Gran Premio pendiente y si hoy hay una sesion activa (ventana desde Q/FP hasta fin de carrera).
export function resolveCalendarState(races, nowMs = Date.now()) {
  if (!Array.isArray(races) || races.length === 0) {
    return { activeRace: null, nextRace: null };
  }
  const threeHoursMs = 3 * 3600 * 1000;
  const twoDaysMs = 48 * 3600 * 1000;

  let activeRace = null;
  let nextRace = null;

  for (const race of races) {
    const startMs = race.startUtc ? new Date(race.startUtc).getTime() : NaN;
    if (Number.isNaN(startMs)) continue;
    const weekendStart = race.lockAtUtc ? new Date(race.lockAtUtc).getTime() - twoDaysMs : startMs - twoDaysMs;
    const raceEnd = startMs + threeHoursMs;

    if (nowMs >= weekendStart && nowMs <= raceEnd) {
      activeRace = race;
    }
    if (!nextRace && raceEnd > nowMs) {
      nextRace = race;
    }
  }

  return { activeRace, nextRace };
}
