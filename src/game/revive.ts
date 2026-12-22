export type ReviveTeam = 'ally' | 'enemy';

export const KNOCK_BLEED_RATE = 5.6;
export const REVIVE_DURATION_SEC = 3.0;
export const REVIVE_DECAY_RATE = 0.45;
export const BOT_REVIVE_REACH = 2.4;
export const PLAYER_REVIVE_REACH = 3.6;

export interface ReviveTargetInput {
  key: string;
  team: ReviveTeam;
  x: number;
  z: number;
  /** -1 = player actively reviving, >= 0 = bot id, null = unassigned */
  currentRescuerId: number | null;
}

export interface ReviveCandidateInput {
  id: number;
  team: ReviveTeam;
  x: number;
  z: number;
}

export interface ReviveAssignments {
  /** Maps botId -> target.key (strictly 1 target per bot) */
  botToTarget: Map<number, string>;
  /** Maps target.key -> rescuerId (-1 for player, >= 0 for bot, null if none) */
  targetToRescuer: Map<string, number | null>;
}

/**
 * Guarantees strictly 1 rescuer per knocked actor and 1 knocked actor per rescuer
 * across both 'ally' and 'enemy' teams. Honors existing valid reservations first
 * to avoid jitter, then greedily assigns remaining knocked actors to their nearest
 * free standing teammate.
 */
export function assignSingleRescuers(
  targets: ReviveTargetInput[],
  candidates: ReviveCandidateInput[]
): ReviveAssignments {
  const botToTarget = new Map<number, string>();
  const targetToRescuer = new Map<string, number | null>();
  const candidateById = new Map<number, ReviveCandidateInput>();

  for (const c of candidates) {
    candidateById.set(c.id, c);
  }

  const remainingTargets: ReviveTargetInput[] = [];

  // Pass 1: Keep player locks (-1) and existing valid same-team bot reservations.
  for (const t of targets) {
    if (t.currentRescuerId === -1 && t.team === 'ally') {
      targetToRescuer.set(t.key, -1);
      continue;
    }
    if (t.currentRescuerId !== null && t.currentRescuerId >= 0) {
      const existing = candidateById.get(t.currentRescuerId);
      if (existing && existing.team === t.team && !botToTarget.has(existing.id)) {
        botToTarget.set(existing.id, t.key);
        targetToRescuer.set(t.key, existing.id);
        continue;
      }
    }
    targetToRescuer.set(t.key, null);
    remainingTargets.push(t);
  }

  // Pass 2: Assign each remaining knocked target to the single nearest free teammate bot.
  // Prioritize lowest-distance (target, bot) pairs globally so the closest rescuer always wins.
  const pairs: Array<{ target: ReviveTargetInput; bot: ReviveCandidateInput; dist: number }> = [];
  for (const t of remainingTargets) {
    for (const c of candidates) {
      if (c.team !== t.team || botToTarget.has(c.id)) continue;
      pairs.push({
        target: t,
        bot: c,
        dist: Math.hypot(t.x - c.x, t.z - c.z),
      });
    }
  }
  pairs.sort((a, b) => a.dist - b.dist);

  for (const pair of pairs) {
    if (targetToRescuer.get(pair.target.key) !== null) continue;
    if (botToTarget.has(pair.bot.id)) continue;
    targetToRescuer.set(pair.target.key, pair.bot.id);
    botToTarget.set(pair.bot.id, pair.target.key);
  }

  return { botToTarget, targetToRescuer };
}

export interface KnockReviveStepInput {
  knockHp: number;
  reviveProgress: number;
  activelyReviving: boolean;
  dt: number;
  bleedRate?: number;
  reviveDuration?: number;
  decayRate?: number;
}

export interface KnockReviveStepResult {
  knockHp: number;
  reviveProgress: number;
  revived: boolean;
  died: boolean;
}

/**
 * Advances knockdown bleed-out and revive progress.
 * When actively reviving: bleed-out pauses and reviveProgress climbs to 1.
 * When interrupted or not actively reviving: reviveProgress decays smoothly toward 0
 * while knockHp continues bleeding out until death.
 */
export function stepKnockReviveState({
  knockHp,
  reviveProgress,
  activelyReviving,
  dt,
  bleedRate = KNOCK_BLEED_RATE,
  reviveDuration = REVIVE_DURATION_SEC,
  decayRate = REVIVE_DECAY_RATE,
}: KnockReviveStepInput): KnockReviveStepResult {
  const safeDt = Math.max(0, dt);

  if (activelyReviving) {
    const nextProgress = Math.min(1, reviveProgress + safeDt / reviveDuration);
    if (nextProgress >= 1) {
      return {
        knockHp: 100,
        reviveProgress: 0,
        revived: true,
        died: false,
      };
    }
    return {
      knockHp: Math.max(0, knockHp),
      reviveProgress: nextProgress,
      revived: false,
      died: false,
    };
  }

  const nextProgress = Math.max(0, reviveProgress - safeDt * decayRate);
  const nextKnockHp = Math.max(0, knockHp - safeDt * bleedRate);
  if (nextKnockHp <= 0) {
    return {
      knockHp: 0,
      reviveProgress: 0,
      revived: false,
      died: true,
    };
  }

  return {
    knockHp: nextKnockHp,
    reviveProgress: nextProgress,
    revived: false,
    died: false,
  };
}

export function pickSpectateAlly(
  currentId: number | null,
  livingAllyIds: number[]
): number | null {
  if (livingAllyIds.length === 0) return null;
  if (currentId !== null && livingAllyIds.includes(currentId)) return currentId;
  return livingAllyIds[0];
}

export function cycleSpectateAlly(
  currentId: number | null,
  livingAllyIds: number[]
): number | null {
  if (livingAllyIds.length === 0) return null;
  const idx = currentId !== null ? livingAllyIds.indexOf(currentId) : -1;
  return livingAllyIds[(idx + 1) % livingAllyIds.length];
}
