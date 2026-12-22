import type {
  BoxCollider,
  GameMode,
  RunSummary,
  SafeZoneState,
  SavedStats,
  Vec2,
  Vec3,
  WeaponId,
} from './types';
import {
  ARMOR_LEVELS,
  PLAYER_MAX_HP,
  SAFE_ZONE_PHASES,
  STORAGE_KEY,
  WEAPONS,
} from './constants';
import { computeMatchGoldReward } from './skins';

export interface DamageResult {
  hpDamage: number;
  armorAbsorbed: number;
  newHp: number;
  newArmor: number;
  newArmorLevel: number;
  killed: boolean;
}

export function getArmorReduction(armorLevel: number): number {
  const clamped = Math.max(0, Math.min(3, Math.floor(armorLevel)));
  return ARMOR_LEVELS[clamped]?.reduction ?? 0;
}

export function chooseBotWeaponForRange(
  primary: WeaponId,
  secondary: WeaponId,
  distance: number
): WeaponId {
  const rankWeapon = (id: WeaponId): number => {
    if (id === 'm1887' || id === 'm1014') return distance <= 13 ? 100 : distance <= 20 ? 56 : 12;
    if (id === 'mp40' || id === 'mp5') return distance <= 18 ? 92 : distance <= 30 ? 70 : 28;
    if (id === 'ump') return distance <= 20 ? 90 : distance <= 34 ? 76 : 36;
    if (id === 'ak47' || id === 'scar') return distance <= 10 ? 58 : distance <= 50 ? 92 : 74;
    // awm
    return distance <= 14 ? 22 : distance <= 26 ? 64 : 100;
  };
  return rankWeapon(secondary) > rankWeapon(primary) + 10 ? secondary : primary;
}

export function calculateWeaponDamage(
  weaponId: WeaponId,
  distance: number,
  isHeadshot: boolean,
  damageMult = 1
): number {
  const spec = WEAPONS[weaponId];
  const falloffStart = spec.range * 0.45;
  let falloff = 1;
  if (distance > falloffStart) {
    const t = Math.min(1, (distance - falloffStart) / Math.max(1, spec.range - falloffStart));
    falloff = 1 - t * 0.35;
  }
  const head = isHeadshot ? spec.headshotMult : 1;
  return Math.max(1, Math.round(spec.damage * falloff * head * damageMult));
}

export function applyDamageWithArmor(
  hp: number,
  armor: number,
  armorLevel: number,
  rawDamage: number,
  isHeadshot: boolean
): DamageResult {
  let mitigation = 0;
  if (armor > 0 && armorLevel > 0) {
    // Exact vest damage reduction: Lv1 = 30%, Lv2 = 50%, Lv3 = 70%
    // Headshots partially bypass vest protection
    const baseMit = getArmorReduction(armorLevel);
    mitigation = isHeadshot ? baseMit * 0.55 : baseMit;
  }

  const absorbed = Math.min(armor, Math.round(rawDamage * mitigation));
  const hpDamage = Math.max(1, Math.round(rawDamage - absorbed));
  const newArmor = Math.max(0, armor - Math.round(absorbed * 0.65));
  const newArmorLevel = newArmor <= 0 ? 0 : armorLevel;
  const newHp = Math.max(0, hp - hpDamage);

  return {
    hpDamage,
    armorAbsorbed: absorbed,
    newHp,
    newArmor,
    newArmorLevel,
    killed: newHp <= 0,
  };
}

export function convertEpToHp(
  hp: number,
  ep: number,
  dt: number,
  maxHp = PLAYER_MAX_HP,
  epRateMult = 1
): { hp: number; ep: number } {
  if (ep <= 0 || hp >= maxHp || hp <= 0) return { hp, ep };
  const rate = 6.0 * epRateMult; // EP -> HP per second (Free Fire style)
  const delta = Math.min(ep, maxHp - hp, rate * dt);
  return {
    hp: hp + delta,
    ep: ep - delta,
  };
}

export function createInitialSafeZone(centerOffset: Vec2 = { x: 0, z: 0 }): SafeZoneState {
  const first = SAFE_ZONE_PHASES[0];
  return {
    phaseIndex: 0,
    currentX: 0,
    currentZ: 0,
    currentRadius: 104,
    startX: 0,
    startZ: 0,
    startRadius: 104,
    targetX: centerOffset.x,
    targetZ: centerOffset.z,
    targetRadius: first.targetRadius,
    phaseState: 'waiting',
    timer: first.waitDuration,
    damagePerSec: first.damagePerSec,
  };
}

export function stepSafeZone(
  zone: SafeZoneState,
  dt: number,
  rng: () => number = Math.random
): SafeZoneState {
  const next = { ...zone };
  if (next.phaseState === 'final') {
    return next;
  }

  next.timer -= dt;
  if (next.phaseState === 'waiting') {
    if (next.timer <= 0) {
      const phaseDef = SAFE_ZONE_PHASES[next.phaseIndex] ?? SAFE_ZONE_PHASES[SAFE_ZONE_PHASES.length - 1];
      next.phaseState = 'shrinking';
      next.timer = phaseDef.shrinkDuration;
      next.startX = next.currentX;
      next.startZ = next.currentZ;
      next.startRadius = next.currentRadius;
    }
  } else if (next.phaseState === 'shrinking') {
    const phaseDef = SAFE_ZONE_PHASES[next.phaseIndex] ?? SAFE_ZONE_PHASES[SAFE_ZONE_PHASES.length - 1];
    const progress = Math.min(1, Math.max(0, 1 - next.timer / phaseDef.shrinkDuration));
    next.currentX = next.startX + (next.targetX - next.startX) * progress;
    next.currentZ = next.startZ + (next.targetZ - next.startZ) * progress;
    next.currentRadius = next.startRadius + (next.targetRadius - next.startRadius) * progress;

    if (next.timer <= 0) {
      next.currentX = next.targetX;
      next.currentZ = next.targetZ;
      next.currentRadius = next.targetRadius;
      const nextIdx = next.phaseIndex + 1;
      if (nextIdx >= SAFE_ZONE_PHASES.length) {
        next.phaseState = 'final';
        next.timer = 0;
      } else {
        const nextDef = SAFE_ZONE_PHASES[nextIdx];
        const maxShift = Math.max(0, next.currentRadius - nextDef.targetRadius) * 0.65;
        const angle = rng() * Math.PI * 2;
        const shift = rng() * maxShift;
        next.phaseIndex = nextIdx;
        next.phaseState = 'waiting';
        next.timer = nextDef.waitDuration;
        next.targetX = next.currentX + Math.cos(angle) * shift;
        next.targetZ = next.currentZ + Math.sin(angle) * shift;
        next.targetRadius = nextDef.targetRadius;
        next.damagePerSec = nextDef.damagePerSec;
      }
    }
  }
  return next;
}

export function isOutsideSafeZone(x: number, z: number, zone: SafeZoneState): boolean {
  return Math.hypot(x - zone.currentX, z - zone.currentZ) > zone.currentRadius;
}

export function resolveCircleVsAabbs(
  x: number,
  z: number,
  y: number,
  actorRadius: number,
  actorHeight: number,
  colliders: BoxCollider[]
): Vec2 {
  let rx = x;
  let rz = z;
  for (let i = 0; i < colliders.length; i++) {
    const b = colliders[i];
    if (b.destructible && (b.hp ?? 1) <= 0) continue;
    // Skip if actor is cleanly above or below collider
    if (y >= b.maxY - 0.15 || y + actorHeight <= b.minY + 0.15) continue;

    const closestX = Math.max(b.cx - b.hx, Math.min(rx, b.cx + b.hx));
    const closestZ = Math.max(b.cz - b.hz, Math.min(rz, b.cz + b.hz));
    const dx = rx - closestX;
    const dz = rz - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < actorRadius * actorRadius) {
      if (distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        const push = actorRadius - dist;
        rx += (dx / dist) * push;
        rz += (dz / dist) * push;
      } else {
        // Inside box: push out along nearest face
        const penX = b.hx + actorRadius - Math.abs(rx - b.cx);
        const penZ = b.hz + actorRadius - Math.abs(rz - b.cz);
        if (penX < penZ) {
          rx += rx < b.cx ? -penX : penX;
        } else {
          rz += rz < b.cz ? -penZ : penZ;
        }
      }
    }
  }
  return { x: rx, z: rz };
}

/**
 * Ray-AABB slab intersection returning smallest positive t <= maxDist, or null.
 */
export function rayIntersectAabb(
  origin: Vec3,
  dir: Vec3,
  box: BoxCollider,
  maxDist: number
): number | null {
  if (box.destructible && (box.hp ?? 1) <= 0) return null;

  const minX = box.cx - box.hx;
  const maxX = box.cx + box.hx;
  const minY = box.minY;
  const maxY = box.maxY;
  const minZ = box.cz - box.hz;
  const maxZ = box.cz + box.hz;

  let tmin = -Infinity;
  let tmax = Infinity;

  if (Math.abs(dir.x) > 1e-6) {
    const tx1 = (minX - origin.x) / dir.x;
    const tx2 = (maxX - origin.x) / dir.x;
    tmin = Math.max(tmin, Math.min(tx1, tx2));
    tmax = Math.min(tmax, Math.max(tx1, tx2));
  } else if (origin.x < minX || origin.x > maxX) {
    return null;
  }

  if (Math.abs(dir.y) > 1e-6) {
    const ty1 = (minY - origin.y) / dir.y;
    const ty2 = (maxY - origin.y) / dir.y;
    tmin = Math.max(tmin, Math.min(ty1, ty2));
    tmax = Math.min(tmax, Math.max(ty1, ty2));
  } else if (origin.y < minY || origin.y > maxY) {
    return null;
  }

  if (Math.abs(dir.z) > 1e-6) {
    const tz1 = (minZ - origin.z) / dir.z;
    const tz2 = (maxZ - origin.z) / dir.z;
    tmin = Math.max(tmin, Math.min(tz1, tz2));
    tmax = Math.min(tmax, Math.max(tz1, tz2));
  } else if (origin.z < minZ || origin.z > maxZ) {
    return null;
  }

  if (tmax < 0 || tmin > tmax) return null;
  const t = tmin >= 0 ? tmin : tmax;
  if (t > maxDist || t < 0) return null;
  return t;
}

/**
 * Ray-Sphere intersection returning smallest positive t <= maxDist, or null.
 */
export function rayIntersectSphere(
  origin: Vec3,
  dir: Vec3,
  center: Vec3,
  radius: number,
  maxDist: number
): number | null {
  const ox = origin.x - center.x;
  const oy = origin.y - center.y;
  const oz = origin.z - center.z;
  const b = ox * dir.x + oy * dir.y + oz * dir.z;
  const c = ox * ox + oy * oy + oz * oz - radius * radius;
  const disc = b * b - c;
  if (disc < 0) return null;
  const t = -b - Math.sqrt(disc);
  if (t >= 0 && t <= maxDist) return t;
  return null;
}

export function computeMatchScore(
  won: boolean,
  rank: number,
  kills: number,
  headshots: number,
  damageDealt: number,
  survivalTime: number
): number {
  const placementBonus = won ? 500 : Math.max(0, (12 - rank) * 35);
  return Math.round(
    placementBonus + kills * 120 + headshots * 75 + damageDealt * 0.4 + survivalTime * 2
  );
}

export function createRunSummary(
  won: boolean,
  rank: number,
  kills: number,
  headshots: number,
  damageDealt: number,
  survivalTime: number,
  previous: SavedStats,
  mode: GameMode = 'survival'
): { summary: RunSummary; updated: SavedStats } {
  const score = computeMatchScore(won, rank, kills, headshots, damageDealt, survivalTime);
  const goldEarned = computeMatchGoldReward(won, kills, headshots, mode);
  const updated: SavedStats = {
    bestScore: Math.max(previous.bestScore, score),
    totalBooyahs: previous.totalBooyahs + (won ? 1 : 0),
    totalKills: previous.totalKills + kills,
    matchesPlayed: previous.matchesPlayed + 1,
  };
  return {
    summary: {
      mode,
      won,
      rank,
      kills,
      headshots,
      damageDealt: Math.round(damageDealt),
      survivalTime: Math.round(survivalTime),
      score,
      bestScore: updated.bestScore,
      totalBooyahs: updated.totalBooyahs,
      goldEarned,
    },
    updated,
  };
}

export function loadSavedStats(): SavedStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bestScore: 0, totalBooyahs: 0, totalKills: 0, matchesPlayed: 0 };
    const parsed = JSON.parse(raw) as Partial<SavedStats>;
    return {
      bestScore: Number(parsed.bestScore) || 0,
      totalBooyahs: Number(parsed.totalBooyahs) || 0,
      totalKills: Number(parsed.totalKills) || 0,
      matchesPlayed: Number(parsed.matchesPlayed) || 0,
    };
  } catch {
    return { bestScore: 0, totalBooyahs: 0, totalKills: 0, matchesPlayed: 0 };
  }
}

export function persistSavedStats(stats: SavedStats): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage quota errors
  }
}

export function angleDiff(a: number, b: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
