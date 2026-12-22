export type GamePhase = 'title' | 'plane' | 'dropping' | 'playing' | 'paused' | 'victory' | 'defeat';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type WeaponId = 'mp40' | 'ump' | 'mp5' | 'ak47' | 'scar' | 'm1887' | 'm1014' | 'awm';

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  role: string;
  damage: number;
  headshotMult: number;
  fireRate: number; // shots per second
  magSize: number;
  reloadTime: number; // seconds
  range: number;
  spread: number; // radians
  adsSpread: number;
  pellets: number;
  auto: boolean;
  recoilKick: number;
  moveSpeedMult: number;
  tracerColor: string;
  accentHex: string;
  keySlot: string;
  zoomFov: number;
}

export interface WeaponSlotState {
  id: WeaponId;
  ammo: number;
  reserve: number;
}

export type BotArchetype = 'rusher' | 'sniper' | 'tactical';

export interface Vec2 {
  x: number;
  z: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface BoxCollider {
  id: string;
  cx: number;
  cz: number;
  hx: number; // half-width X
  hz: number; // half-depth Z
  minY: number;
  maxY: number;
  kind: 'building' | 'crate' | 'tower' | 'rock' | 'wall' | 'gloo';
  destructible?: boolean;
  hp?: number;
  maxHp?: number;
}

export interface LandmarkDef {
  id: string;
  name: string;
  x: number;
  z: number;
  radius: number;
}

export type LootKind = 'weapon' | 'ammo' | 'medkit' | 'gloo' | 'armor' | 'mushroom';

export interface LootDef {
  id: string;
  kind: LootKind;
  weaponId?: WeaponId;
  skinLevel?: number;
  armorLevel?: number;
  amount: number;
  x: number;
  y?: number;
  z: number;
  collected: boolean;
  isAirdrop?: boolean;
}

export interface SafeZonePhase {
  phase: number;
  waitDuration: number;
  shrinkDuration: number;
  targetRadius: number;
  damagePerSec: number;
}

export interface SafeZoneState {
  phaseIndex: number;
  currentX: number;
  currentZ: number;
  currentRadius: number;
  targetX: number;
  targetZ: number;
  targetRadius: number;
  startX: number;
  startZ: number;
  startRadius: number;
  phaseState: 'waiting' | 'shrinking' | 'final';
  timer: number;
  damagePerSec: number;
}

export interface KillFeedEntry {
  id: number;
  killer: string;
  victim: string;
  weapon: string;
  isHeadshot: boolean;
  isPlayerInvolved: boolean;
  skinName?: string;
  skinAccent?: string;
  timestamp: number;
}

export interface DamagePop {
  id: number;
  amount: number;
  screenX: number;
  screenY: number;
  isHeadshot: boolean;
  isKill: boolean;
  age: number;
}

export type GameMode = 'survival' | 'clash';
export type SurvivalTeamSize = 1 | 2 | 4;

export interface MinimapActor {
  x: number;
  z: number;
  yaw: number;
  isPlayer: boolean;
  isAlly?: boolean;
  firing?: boolean;
  isDropping?: boolean;
  isKnocked?: boolean;
}

export interface PlaneHudInfo {
  view: 'cabin' | 'exterior';
  cabinTimeLeft: number;
  x: number;
  z: number;
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  heading: number;
  timeLeft: number;
  totalDuration: number;
  enemiesInPlane: number;
  enemiesDropping: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  hp: number;
  maxHp: number;
  ep: number;
  maxEp: number;
  armor: number; // 0..100
  armorLevel: number; // 0..3
  alive: number;
  totalPlayers: number;
  kills: number;
  damageDealt: number;
  survivalTime: number;
  rank: number;
  activeSlot: number; // 0, 1, 2
  weapons: WeaponSlotState[];
  reloading: boolean;
  reloadProgress: number;
  glooCount: number;
  medkitCount: number;
  healing: boolean;
  healProgress: number;
  isAds: boolean;
  isSprinting: boolean;
  isCrouching: boolean;
  isProne: boolean;
  inStorm: boolean;
  parachuteAlt: number;
  plane: PlaneHudInfo | null;
  airborneEnemiesCount: number;
  zonePhase: number;
  zoneStatus: 'waiting' | 'shrinking' | 'final';
  zoneTimer: number;
  zoneCurrent: { x: number; z: number; r: number };
  zoneTarget: { x: number; z: number; r: number };
  playerX: number;
  playerZ: number;
  playerYaw: number;
  damageIndicatorAngle: number | null;
  damageIndicatorAlpha: number;
  hitmarkerType: 'none' | 'normal' | 'headshot' | 'kill';
  hitmarkerAlpha: number;
  pointerLocked: boolean;
  muted: boolean;
  nearbyLootLabel: string | null;
  nearbyWeaponDrop: {
    id: string;
    weaponId: WeaponId;
    name: string;
    action: 'pickup' | 'swap' | 'ammo';
    replaceName?: string;
  } | null;
  activeLandmark: string;
  killFeed: KillFeedEntry[];
  minimapEnemies: MinimapActor[];
  glooWalls: Array<{ x: number; z: number }>;
  airdropPos: { x: number; z: number } | null;
  headshotCount: number;
  bestStats: SavedStats;
  endSnapshot: RunSummary | null;
  difficulty: DifficultyMode;
  damagePops: DamagePop[];
  selectedCharacterId: import('./characters').CharacterId;
  equippedPassives: [import('./characters').PassiveSkillId, import('./characters').PassiveSkillId];
  skillPhase: 'ready' | 'active' | 'cooldown';
  skillTimer: number;
  skillDuration: number;
  skillCooldown: number;
  profile: import('./skins').PlayerProfile;
  clashRound: number;
  clashAllyScore: number;
  clashEnemyScore: number;
  clashAllyAlive: number;
  clashEnemyAlive: number;
  clashBanner: string | null;
  clashBuyTimeLeft: number;
  clashCash: number;
  isUnarmed: boolean;
  isKnocked: boolean;
  knockHp: number;
  reviveProgress: number;
  beingRevived: boolean;
  nearbyKnockedAlly: { id: number; name: string; knockHp: number; reviveProgress: number } | null;
  isSpectating: boolean;
  spectateName: string | null;
  survivalTeamSize: SurvivalTeamSize;
  teamAliveCount: number;
  evoKillBanner: {
    title: string;
    weaponId: WeaponId;
    weaponName: string;
    victim: string;
    accent: string;
    level: number;
  } | null;
}

export type DifficultyMode = 'normal' | 'hard';

export interface RunSummary {
  won: boolean;
  mode: GameMode;
  rank: number;
  kills: number;
  headshots: number;
  damageDealt: number;
  survivalTime: number;
  score: number;
  bestScore: number;
  totalBooyahs: number;
  goldEarned: number;
}

export interface SavedStats {
  bestScore: number;
  totalBooyahs: number;
  totalKills: number;
  matchesPlayed: number;
}
