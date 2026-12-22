import type { DifficultyMode, SafeZonePhase, WeaponId, WeaponSpec } from './types';

export const ISLAND_RADIUS = 112;
export const PLAYABLE_RADIUS = 100;
export const CLASH_BUY_DURATION = 10;
export const TOTAL_COMBATANTS = 12; // 1 player + 11 AI bots
export const PLAYER_RADIUS = 0.55;
export const PLAYER_HEIGHT = 1.8;
export const PLAYER_MAX_HP = 200;
export const PLAYER_MAX_EP = 100;
export const MAX_GLOO_WALLS = 8;
export const MAX_MEDKITS = 6;
export const GLOO_WALL_HP = 180;
export const GLOO_WALL_WIDTH = 4.2;
export const GLOO_WALL_HEIGHT = 2.6;
export const GLOO_WALL_DEPTH = 0.65;
export const MEDKIT_HEAL_AMOUNT = 75;
export const MEDKIT_CAST_TIME = 1.8;
export const JUMP_VELOCITY = 9.2;
export const GRAVITY = 23.0;
export const WALK_SPEED = 5.4;
export const SPRINT_SPEED = 8.2;
export const CROUCH_SPEED = 3.2;
export const PRONE_SPEED = 2.0;
export const PARACHUTE_START_HEIGHT = 48;
export const MAX_SIMULTANEOUS_ATTACKERS = 3;

export const ARMOR_LEVELS: Record<
  number,
  { level: number; reduction: number; maxDurability: number; name: string; colorHex: string; ringHex: number; vestHex: number }
> = {
  0: { level: 0, reduction: 0, maxDurability: 0, name: 'Không giáp', colorHex: '#94a3b8', ringHex: 0x64748b, vestHex: 0x475569 },
  1: { level: 1, reduction: 0.3, maxDurability: 50, name: 'Giáp Lv1', colorHex: '#cbd5e1', ringHex: 0x94a3b8, vestHex: 0x64748b },
  2: { level: 2, reduction: 0.5, maxDurability: 75, name: 'Giáp Lv2', colorHex: '#38bdf8', ringHex: 0x3b82f6, vestHex: 0x2563eb },
  3: { level: 3, reduction: 0.7, maxDurability: 100, name: 'Giáp Lv3', colorHex: '#fde047', ringHex: 0xfacc15, vestHex: 0xd97706 },
};

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  mp40: {
    id: 'mp40',
    name: 'MP40',
    role: 'Tiểu liên · Cận chiến siêu nhanh',
    damage: 21,
    headshotMult: 2.0,
    fireRate: 11.5,
    magSize: 28,
    reloadTime: 1.55,
    range: 48,
    spread: 0.042,
    adsSpread: 0.022,
    pellets: 1,
    auto: true,
    recoilKick: 0.012,
    moveSpeedMult: 1.04,
    tracerColor: '#ffe08a',
    accentHex: '#f59e0b',
    keySlot: '1',
    zoomFov: 52,
  },
  ak47: {
    id: 'ak47',
    name: 'AK47',
    role: 'Súng trường · Sát thương ổn định',
    damage: 34,
    headshotMult: 2.05,
    fireRate: 6.4,
    magSize: 30,
    reloadTime: 1.9,
    range: 75,
    spread: 0.032,
    adsSpread: 0.0085,
    pellets: 1,
    auto: true,
    recoilKick: 0.022,
    moveSpeedMult: 0.96,
    tracerColor: '#ffd166',
    accentHex: '#ea580c',
    keySlot: '2',
    zoomFov: 38,
  },
  m1887: {
    id: 'm1887',
    name: 'M1887',
    role: 'Shotgun · 2 viên liên tiếp hủy diệt',
    damage: 17,
    headshotMult: 1.85,
    fireRate: 2.35,
    magSize: 2,
    reloadTime: 1.45,
    range: 24,
    spread: 0.095,
    adsSpread: 0.07,
    pellets: 7,
    auto: true,
    recoilKick: 0.048,
    moveSpeedMult: 1.02,
    tracerColor: '#fbbf24',
    accentHex: '#ef4444',
    keySlot: '3',
    zoomFov: 56,
  },
  awm: {
    id: 'awm',
    name: 'AWM',
    role: 'Bắn tỉa · Headshot xuyên giáp',
    damage: 108,
    headshotMult: 2.4,
    fireRate: 0.82,
    magSize: 5,
    reloadTime: 2.35,
    range: 120,
    spread: 0.045,
    adsSpread: 0.0025,
    pellets: 1,
    auto: false,
    recoilKick: 0.065,
    moveSpeedMult: 0.92,
    tracerColor: '#fff5c2',
    accentHex: '#38bdf8',
    keySlot: '4',
    zoomFov: 22,
  },
  ump: {
    id: 'ump',
    name: 'UMP',
    role: 'Tiểu liên · Cân bằng xuyên giáp',
    damage: 25,
    headshotMult: 2.0,
    fireRate: 8.8,
    magSize: 32,
    reloadTime: 1.5,
    range: 54,
    spread: 0.036,
    adsSpread: 0.016,
    pellets: 1,
    auto: true,
    recoilKick: 0.015,
    moveSpeedMult: 1.03,
    tracerColor: '#a5f3fc',
    accentHex: '#06b6d4',
    keySlot: '1',
    zoomFov: 48,
  },
  mp5: {
    id: 'mp5',
    name: 'MP5',
    role: 'Tiểu liên · Chuẩn xác tốc độ cao',
    damage: 22,
    headshotMult: 2.05,
    fireRate: 10.6,
    magSize: 34,
    reloadTime: 1.35,
    range: 52,
    spread: 0.029,
    adsSpread: 0.012,
    pellets: 1,
    auto: true,
    recoilKick: 0.01,
    moveSpeedMult: 1.05,
    tracerColor: '#c4b5fd',
    accentHex: '#8b5cf6',
    keySlot: '1',
    zoomFov: 46,
  },
  scar: {
    id: 'scar',
    name: 'SCAR',
    role: 'Súng trường · Ổn định dễ kiểm soát',
    damage: 31,
    headshotMult: 2.0,
    fireRate: 7.4,
    magSize: 30,
    reloadTime: 1.75,
    range: 74,
    spread: 0.025,
    adsSpread: 0.007,
    pellets: 1,
    auto: true,
    recoilKick: 0.016,
    moveSpeedMult: 0.98,
    tracerColor: '#fde68a',
    accentHex: '#eab308',
    keySlot: '2',
    zoomFov: 36,
  },
  m1014: {
    id: 'm1014',
    name: 'M1014',
    role: 'Shotgun · 6 viên liên thanh càn quét',
    damage: 15,
    headshotMult: 1.8,
    fireRate: 2.7,
    magSize: 6,
    reloadTime: 2.05,
    range: 23,
    spread: 0.1,
    adsSpread: 0.075,
    pellets: 6,
    auto: true,
    recoilKick: 0.044,
    moveSpeedMult: 0.99,
    tracerColor: '#fca5a5',
    accentHex: '#dc2626',
    keySlot: '3',
    zoomFov: 56,
  },
};

export const WEAPON_ORDER: WeaponId[] = ['mp40', 'ump', 'mp5', 'ak47', 'scar', 'm1887', 'm1014', 'awm'];

export const SAFE_ZONE_PHASES: SafeZonePhase[] = [
  { phase: 1, waitDuration: 20, shrinkDuration: 26, targetRadius: 74, damagePerSec: 3 },
  { phase: 2, waitDuration: 16, shrinkDuration: 22, targetRadius: 46, damagePerSec: 6 },
  { phase: 3, waitDuration: 14, shrinkDuration: 18, targetRadius: 22, damagePerSec: 11 },
  { phase: 4, waitDuration: 12, shrinkDuration: 16, targetRadius: 6, damagePerSec: 18 },
];

export const BOT_NAMES = [
  'Bão Lửa',
  'Sói Bạc',
  'Linh Miêu',
  'Rồng Xanh',
  'Bóng Đêm',
  'Tia Chớp',
  'Kỳ Lân',
  'Đại Bàng',
  'Thợ Săn',
  'Hổ Trắng',
  'Sao Băng',
];

export const DIFFICULTY_TUNING: Record<
  DifficultyMode,
  { botDamageMult: number; botAccuracyMult: number; botReactionMult: number; label: string }
> = {
  normal: { botDamageMult: 0.72, botAccuracyMult: 0.78, botReactionMult: 1.0, label: 'Thường' },
  hard: { botDamageMult: 1.08, botAccuracyMult: 1.08, botReactionMult: 0.78, label: 'Cao thủ' },
};

export const STORAGE_KEY = 'lua_tu_do_stats_v1';
