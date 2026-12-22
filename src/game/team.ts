import type { SurvivalTeamSize } from './types';

export const TEAM_SIZE_STORAGE_KEY = 'free_fire_team_size_v1';

export interface SurvivalRosterPlan {
  teamSize: SurvivalTeamSize;
  allyCount: number;
  enemyCount: number;
  totalPlayers: number;
}

export function normalizeSurvivalTeamSize(value: unknown): SurvivalTeamSize {
  if (value === 2 || value === '2') return 2;
  if (value === 4 || value === '4') return 4;
  return 1;
}

export function buildSurvivalRoster(teamSize: SurvivalTeamSize, totalPlayers = 12): SurvivalRosterPlan {
  const safeTeam = normalizeSurvivalTeamSize(teamSize);
  const allyCount = Math.max(0, Math.min(safeTeam - 1, totalPlayers - 2));
  const enemyCount = Math.max(1, totalPlayers - 1 - allyCount);
  return {
    teamSize: safeTeam,
    allyCount,
    enemyCount,
    totalPlayers: 1 + allyCount + enemyCount,
  };
}

export function loadSurvivalTeamSize(
  store?: Pick<Storage, 'getItem'>
): SurvivalTeamSize {
  try {
    const s = store ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
    if (!s) return 1;
    return normalizeSurvivalTeamSize(s.getItem(TEAM_SIZE_STORAGE_KEY));
  } catch {
    return 1;
  }
}

export function persistSurvivalTeamSize(
  size: SurvivalTeamSize,
  store?: Pick<Storage, 'setItem'>
): SurvivalTeamSize {
  const clean = normalizeSurvivalTeamSize(size);
  try {
    const s = store ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
    s?.setItem(TEAM_SIZE_STORAGE_KEY, String(clean));
  } catch {
    // ignore storage errors
  }
  return clean;
}
