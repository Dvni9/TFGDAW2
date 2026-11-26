export const TEAM_COLORS = {
  ferrari: '#E80020',
  mclaren: '#FF8000',
  aston_martin: '#229971',
  red_bull: '#3671C6',
  mercedes: '#27F4D2',
  alpine: '#FF87BC',
  williams: '#64C4FF',
  rb: '#6692FF',
  racing_bulls: '#6692FF',
  audi: '#52E252',
  sauber: '#52E252',
  cadillac: '#FFC72C',
  haas: '#B6BABD',
  default: '#8A8D93'
};

export function getTeamColor(constructorId) {
  if (!constructorId) return TEAM_COLORS.default;
  const normalized = constructorId.toLowerCase().replace(/[\s-]+/g, '_');

  if (normalized.includes('ferrari')) return TEAM_COLORS.ferrari;
  if (normalized.includes('mclaren')) return TEAM_COLORS.mclaren;
  if (normalized.includes('aston')) return TEAM_COLORS.aston_martin;
  if (normalized.includes('red_bull') || normalized.includes('redbull')) return TEAM_COLORS.red_bull;
  if (normalized.includes('mercedes')) return TEAM_COLORS.mercedes;
  if (normalized.includes('alpine')) return TEAM_COLORS.alpine;
  if (normalized.includes('williams')) return TEAM_COLORS.williams;
  if (normalized.includes('racing_bulls') || normalized.includes('alphatauri') || normalized === 'rb' || normalized.includes('rb_f1')) {
    return TEAM_COLORS.rb;
  }
  if (normalized.includes('audi') || normalized.includes('sauber') || normalized.includes('kick')) return TEAM_COLORS.sauber;
  if (normalized.includes('cadillac')) return TEAM_COLORS.cadillac;
  if (normalized.includes('haas')) return TEAM_COLORS.haas;

  return TEAM_COLORS[normalized] || TEAM_COLORS.default;
}

export const COMPOUND_CONFIG = {
  SOFT: {
    letter: 'S',
    name: 'Soft',
    bg: '#E10600',
    text: '#FFFFFF',
    border: '#E10600'
  },
  MEDIUM: {
    letter: 'M',
    name: 'Medium',
    bg: '#EAB308',
    text: '#0B0B0D',
    border: '#EAB308'
  },
  HARD: {
    letter: 'H',
    name: 'Hard',
    bg: '#F4F4F6',
    text: '#0B0B0D',
    border: '#D0D0D5'
  },
  INTERMEDIATE: {
    letter: 'I',
    name: 'Inter',
    bg: '#22C55E',
    text: '#0B0B0D',
    border: '#22C55E'
  },
  WET: {
    letter: 'W',
    name: 'Wet',
    bg: '#00A3E0',
    text: '#FFFFFF',
    border: '#00A3E0'
  },
  UNKNOWN: {
    letter: '?',
    name: 'Sin dato',
    bg: '#262629',
    text: '#8A8D93',
    border: '#3E4249'
  }
};

export function getCompoundMeta(compound) {
  if (!compound) return COMPOUND_CONFIG.UNKNOWN;
  const upper = compound.toString().toUpperCase().trim();
  return COMPOUND_CONFIG[upper] || COMPOUND_CONFIG.UNKNOWN;
}

export const FIA_STATUS_STYLE = {
  PURPLE: { text: '#A855F7', border: '#A855F7', bg: 'rgba(168, 85, 247, 0.12)', label: 'Récord sesión' },
  GREEN: { text: '#22C55E', border: '#22C55E', bg: 'rgba(34, 197, 94, 0.12)', label: 'Paridad / Mejora' },
  YELLOW: { text: '#EAB308', border: '#EAB308', bg: 'rgba(234, 179, 8, 0.10)', label: 'Referencia' }
};

export function formatLapTime(seconds) {
  if (seconds === null || seconds === undefined || Number.isNaN(Number(seconds)) || Number(seconds) <= 0) {
    return '--:--.---';
  }
  const num = Number(seconds);
  const mins = Math.floor(num / 60);
  const secs = (num % 60).toFixed(3).padStart(6, '0');
  return `${mins}:${secs}`;
}

export function formatSectorTime(seconds) {
  if (seconds === null || seconds === undefined || Number.isNaN(Number(seconds)) || Number(seconds) <= 0) {
    return '--.---';
  }
  return Number(seconds).toFixed(3);
}

export function formatDelta(delta, unit = 's') {
  if (delta === null || delta === undefined || Number.isNaN(Number(delta))) return '--';
  const num = Number(delta);
  const prefix = num > 0 ? '+' : '';
  return `${prefix}${num.toFixed(3)}${unit}`;
}

export const AVATAR_COLORS = [
  '#E10600',
  '#FF8000',
  '#27F4D2',
  '#3671C6',
  '#229971',
  '#64C4FF',
  '#A855F7',
  '#EAB308'
];
