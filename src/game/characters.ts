export type CharacterId = 'flash' | 'medic' | 'iron' | 'hawkeye' | 'chrono' | 'phantom';

export type PassiveSkillId =
  | 'p_speed'
  | 'p_vampire'
  | 'p_armor_smith'
  | 'p_quick_reload'
  | 'p_headhunter'
  | 'p_gun_master'
  | 'p_medic_pro'
  | 'p_ep_surge';

export interface CharacterSkillSpec {
  name: string;
  shortDesc: string;
  duration: number; // seconds active
  cooldown: number; // seconds recharge after ending
  accentHex: string;
  speedMult: number;
  healPerSec: number;
  damageTakenMult: number;
  weaponDamageMult: number;
  spreadMult: number;
  fireRateMult?: number;
  armorPenBonus?: number;
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  role: string;
  jacketHex: number;
  vestHex: number;
  helmetHex: number;
  visorHex: number;
  auraHex: number;
  skill: CharacterSkillSpec;
}

export interface PassiveSkillDef {
  id: PassiveSkillId;
  name: string;
  shortDesc: string;
  accentHex: string;
  speedBonus: number; // e.g. 0.12 = +12%
  killHealHp: number;
  killHealEp: number;
  startArmorBonus: number;
  damageTakenMult: number;
  reloadMult: number;
  headshotBonus: number; // additive multiplier on headshot
  weaponDamageMult: number;
  spreadMult: number;
  medkitSpeedMult: number; // >1 means faster channel
  medkitBonusHp: number;
  startEpBonus: number;
  epRateMult: number;
}

export interface PassiveModifiers {
  speedMult: number;
  killHealHp: number;
  killHealEp: number;
  startArmorBonus: number;
  damageTakenMult: number;
  reloadMult: number;
  headshotMultBonus: number;
  weaponDamageMult: number;
  spreadMult: number;
  medkitCastMult: number;
  medkitBonusHp: number;
  startEpBonus: number;
  epRateMult: number;
}

export interface SkillRuntimeState {
  phase: 'ready' | 'active' | 'cooldown';
  timer: number; // remaining seconds of active or cooldown
}

export const CHARACTER_STORAGE_KEY = 'lua_tu_do_character_v1';
export const PASSIVE_STORAGE_KEY = 'lua_tu_do_passives_v1';

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'flash',
    name: 'Tia Chớp',
    role: 'Cơ động',
    jacketHex: 0x0c4a6e,
    vestHex: 0xfacc15,
    helmetHex: 0x0f172a,
    visorHex: 0x38bdf8,
    auraHex: 0xfacc15,
    skill: {
      name: 'Bứt Tốc',
      shortDesc: '+42% tốc chạy',
      duration: 5.5,
      cooldown: 16,
      accentHex: '#facc15',
      speedMult: 1.42,
      healPerSec: 0,
      damageTakenMult: 1,
      weaponDamageMult: 1,
      spreadMult: 1,
    },
  },
  {
    id: 'medic',
    name: 'Bác Sĩ',
    role: 'Hỗ trợ',
    jacketHex: 0xe2e8f0,
    vestHex: 0x10b981,
    helmetHex: 0x065f46,
    visorHex: 0x6ee7b7,
    auraHex: 0x22c55e,
    skill: {
      name: 'Hồi Phục',
      shortDesc: '+14 HP/giây',
      duration: 5.0,
      cooldown: 20,
      accentHex: '#22c55e',
      speedMult: 1,
      healPerSec: 14,
      damageTakenMult: 1,
      weaponDamageMult: 1,
      spreadMult: 1,
    },
  },
  {
    id: 'iron',
    name: 'Thiết Giáp',
    role: 'Phòng thủ',
    jacketHex: 0x334155,
    vestHex: 0xf97316,
    helmetHex: 0x1e293b,
    visorHex: 0xfb923c,
    auraHex: 0x38bdf8,
    skill: {
      name: 'Khiên Thép',
      shortDesc: '-45% sát thương',
      duration: 6.0,
      cooldown: 22,
      accentHex: '#38bdf8',
      speedMult: 1,
      healPerSec: 0,
      damageTakenMult: 0.55,
      weaponDamageMult: 1,
      spreadMult: 1,
    },
  },
  {
    id: 'hawkeye',
    name: 'Xạ Thủ',
    role: 'Tấn công',
    jacketHex: 0x365314,
    vestHex: 0xd97706,
    helmetHex: 0x1a2e05,
    visorHex: 0xfde047,
    auraHex: 0xf97316,
    skill: {
      name: 'Chuẩn Xác',
      shortDesc: '+22% ST · ít giật',
      duration: 5.5,
      cooldown: 18,
      accentHex: '#f97316',
      speedMult: 1,
      healPerSec: 0,
      damageTakenMult: 1,
      weaponDamageMult: 1.22,
      spreadMult: 0.45,
    },
  },
  {
    id: 'chrono',
    name: 'Thời Không',
    role: 'Chiến thuật',
    jacketHex: 0x1e1b4b,
    vestHex: 0x06b6d4,
    helmetHex: 0x0f172a,
    visorHex: 0x67e8f9,
    auraHex: 0x22d3ee,
    skill: {
      name: 'Vòng Khiên Thời Không',
      shortDesc: '-55% ST · +22% tốc bắn',
      duration: 5.0,
      cooldown: 24,
      accentHex: '#22d3ee',
      speedMult: 1.12,
      healPerSec: 0,
      damageTakenMult: 0.45,
      weaponDamageMult: 1,
      spreadMult: 0.85,
      fireRateMult: 1.22,
    },
  },
  {
    id: 'phantom',
    name: 'Bóng Đêm',
    role: 'Sát thủ',
    jacketHex: 0x1f1635,
    vestHex: 0xa855f7,
    helmetHex: 0x111827,
    visorHex: 0xe879f9,
    auraHex: 0xc084fc,
    skill: {
      name: 'Lướt Bóng Tối',
      shortDesc: '+48% tốc · xuyên giáp 18%',
      duration: 5.0,
      cooldown: 21,
      accentHex: '#c084fc',
      speedMult: 1.48,
      healPerSec: 0,
      damageTakenMult: 0.9,
      weaponDamageMult: 1.1,
      spreadMult: 0.55,
      armorPenBonus: 0.18,
    },
  },
];

export const PASSIVE_SKILLS: PassiveSkillDef[] = [
  {
    id: 'p_speed',
    name: 'Bước Chân Gió',
    shortDesc: '+12% tốc di chuyển',
    accentHex: '#facc15',
    speedBonus: 0.12,
    killHealHp: 0,
    killHealEp: 0,
    startArmorBonus: 0,
    damageTakenMult: 1,
    reloadMult: 1,
    headshotBonus: 0,
    weaponDamageMult: 1,
    spreadMult: 1,
    medkitSpeedMult: 1,
    medkitBonusHp: 0,
    startEpBonus: 0,
    epRateMult: 1,
  },
  {
    id: 'p_vampire',
    name: 'Hút Máu',
    shortDesc: 'Hạ địch +35 HP · +15 EP',
    accentHex: '#ef4444',
    speedBonus: 0,
    killHealHp: 35,
    killHealEp: 15,
    startArmorBonus: 0,
    damageTakenMult: 1,
    reloadMult: 1,
    headshotBonus: 0,
    weaponDamageMult: 1,
    spreadMult: 1,
    medkitSpeedMult: 1,
    medkitBonusHp: 0,
    startEpBonus: 0,
    epRateMult: 1,
  },
  {
    id: 'p_armor_smith',
    name: 'Thợ Rèn Giáp',
    shortDesc: '+20 giáp · -12% ST nhận',
    accentHex: '#38bdf8',
    speedBonus: 0,
    killHealHp: 0,
    killHealEp: 0,
    startArmorBonus: 20,
    damageTakenMult: 0.88,
    reloadMult: 1,
    headshotBonus: 0,
    weaponDamageMult: 1,
    spreadMult: 1,
    medkitSpeedMult: 1,
    medkitBonusHp: 0,
    startEpBonus: 0,
    epRateMult: 1,
  },
  {
    id: 'p_quick_reload',
    name: 'Tay Nhanh',
    shortDesc: 'Nạp đạn nhanh +22%',
    accentHex: '#fb923c',
    speedBonus: 0,
    killHealHp: 0,
    killHealEp: 0,
    startArmorBonus: 0,
    damageTakenMult: 1,
    reloadMult: 0.78,
    headshotBonus: 0,
    weaponDamageMult: 1,
    spreadMult: 1,
    medkitSpeedMult: 1,
    medkitBonusHp: 0,
    startEpBonus: 0,
    epRateMult: 1,
  },
  {
    id: 'p_headhunter',
    name: 'Săn Đầu',
    shortDesc: '+18% sát thương headshot',
    accentHex: '#fde047',
    speedBonus: 0,
    killHealHp: 0,
    killHealEp: 0,
    startArmorBonus: 0,
    damageTakenMult: 1,
    reloadMult: 1,
    headshotBonus: 0.18,
    weaponDamageMult: 1,
    spreadMult: 1,
    medkitSpeedMult: 1,
    medkitBonusHp: 0,
    startEpBonus: 0,
    epRateMult: 1,
  },
  {
    id: 'p_gun_master',
    name: 'Bậc Thầy Súng',
    shortDesc: '+9% ST · -16% độ giật',
    accentHex: '#f43f5e',
    speedBonus: 0,
    killHealHp: 0,
    killHealEp: 0,
    startArmorBonus: 0,
    damageTakenMult: 1,
    reloadMult: 1,
    headshotBonus: 0,
    weaponDamageMult: 1.09,
    spreadMult: 0.84,
    medkitSpeedMult: 1,
    medkitBonusHp: 0,
    startEpBonus: 0,
    epRateMult: 1,
  },
  {
    id: 'p_medic_pro',
    name: 'Y Tá Chiến Trường',
    shortDesc: 'Hồi máu nhanh 35% · +25 HP',
    accentHex: '#22c55e',
    speedBonus: 0,
    killHealHp: 0,
    killHealEp: 0,
    startArmorBonus: 0,
    damageTakenMult: 1,
    reloadMult: 1,
    headshotBonus: 0,
    weaponDamageMult: 1,
    spreadMult: 1,
    medkitSpeedMult: 1.35,
    medkitBonusHp: 25,
    startEpBonus: 0,
    epRateMult: 1,
  },
  {
    id: 'p_ep_surge',
    name: 'Năng Lượng Cao',
    shortDesc: '+50 EP · chuyển HP nhanh 65%',
    accentHex: '#a855f7',
    speedBonus: 0,
    killHealHp: 0,
    killHealEp: 0,
    startArmorBonus: 0,
    damageTakenMult: 1,
    reloadMult: 1,
    headshotBonus: 0,
    weaponDamageMult: 1,
    spreadMult: 1,
    medkitSpeedMult: 1,
    medkitBonusHp: 0,
    startEpBonus: 50,
    epRateMult: 1.65,
  },
];

export const DEFAULT_CHARACTER_ID: CharacterId = 'flash';
export const DEFAULT_PASSIVES: [PassiveSkillId, PassiveSkillId] = ['p_speed', 'p_vampire'];

export function getCharacterById(id: CharacterId): CharacterDef {
  return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}

export function getPassiveById(id: PassiveSkillId): PassiveSkillDef {
  return PASSIVE_SKILLS.find((p) => p.id === id) ?? PASSIVE_SKILLS[0];
}

export function normalizePassiveLoadout(
  raw: readonly string[] | undefined | null
): [PassiveSkillId, PassiveSkillId] {
  const validIds = new Set<string>(PASSIVE_SKILLS.map((p) => p.id));
  const picked: PassiveSkillId[] = [];
  if (Array.isArray(raw)) {
    for (const id of raw) {
      if (validIds.has(id) && !picked.includes(id as PassiveSkillId)) {
        picked.push(id as PassiveSkillId);
        if (picked.length === 2) break;
      }
    }
  }
  for (const fallback of DEFAULT_PASSIVES) {
    if (picked.length >= 2) break;
    if (!picked.includes(fallback)) picked.push(fallback);
  }
  if (picked.length < 2) {
    for (const p of PASSIVE_SKILLS) {
      if (picked.length >= 2) break;
      if (!picked.includes(p.id)) picked.push(p.id);
    }
  }
  return [picked[0], picked[1]];
}

export function computePassiveModifiers(passives: [PassiveSkillId, PassiveSkillId]): PassiveModifiers {
  const unique = passives[0] === passives[1] ? [getPassiveById(passives[0])] : [getPassiveById(passives[0]), getPassiveById(passives[1])];
  let speedMult = 1;
  let killHealHp = 0;
  let killHealEp = 0;
  let startArmorBonus = 0;
  let damageTakenMult = 1;
  let reloadMult = 1;
  let headshotMultBonus = 0;
  let weaponDamageMult = 1;
  let spreadMult = 1;
  let medkitSpeed = 1;
  let medkitBonusHp = 0;
  let startEpBonus = 0;
  let epRateMult = 1;

  for (const p of unique) {
    speedMult += p.speedBonus;
    killHealHp += p.killHealHp;
    killHealEp += p.killHealEp;
    startArmorBonus += p.startArmorBonus;
    damageTakenMult *= p.damageTakenMult;
    reloadMult *= p.reloadMult;
    headshotMultBonus += p.headshotBonus;
    weaponDamageMult *= p.weaponDamageMult;
    spreadMult *= p.spreadMult;
    medkitSpeed *= p.medkitSpeedMult;
    medkitBonusHp += p.medkitBonusHp;
    startEpBonus += p.startEpBonus;
    epRateMult *= p.epRateMult;
  }

  return {
    speedMult,
    killHealHp,
    killHealEp,
    startArmorBonus,
    damageTakenMult,
    reloadMult,
    headshotMultBonus,
    weaponDamageMult,
    spreadMult,
    medkitCastMult: 1 / Math.max(0.5, medkitSpeed),
    medkitBonusHp,
    startEpBonus,
    epRateMult,
  };
}

export function createInitialSkillState(): SkillRuntimeState {
  return { phase: 'ready', timer: 0 };
}

export function activateSkill(
  state: SkillRuntimeState,
  char: CharacterDef
): { next: SkillRuntimeState; activated: boolean } {
  if (state.phase !== 'ready') {
    return { next: state, activated: false };
  }
  return {
    next: { phase: 'active', timer: char.skill.duration },
    activated: true,
  };
}

export function stepSkillState(
  state: SkillRuntimeState,
  char: CharacterDef,
  dt: number
): SkillRuntimeState {
  if (state.phase === 'ready') return state;
  const remaining = state.timer - dt;
  if (remaining > 0) {
    return { phase: state.phase, timer: remaining };
  }
  if (state.phase === 'active') {
    return { phase: 'cooldown', timer: char.skill.cooldown };
  }
  return { phase: 'ready', timer: 0 };
}

export function getActiveModifiers(
  state: SkillRuntimeState,
  char: CharacterDef
): {
  speedMult: number;
  healPerSec: number;
  damageTakenMult: number;
  weaponDamageMult: number;
  spreadMult: number;
  fireRateMult: number;
  armorPenBonus: number;
} {
  if (state.phase !== 'active') {
    return {
      speedMult: 1,
      healPerSec: 0,
      damageTakenMult: 1,
      weaponDamageMult: 1,
      spreadMult: 1,
      fireRateMult: 1,
      armorPenBonus: 0,
    };
  }
  const s = char.skill;
  return {
    speedMult: s.speedMult,
    healPerSec: s.healPerSec,
    damageTakenMult: s.damageTakenMult,
    weaponDamageMult: s.weaponDamageMult,
    spreadMult: s.spreadMult,
    fireRateMult: s.fireRateMult ?? 1,
    armorPenBonus: s.armorPenBonus ?? 0,
  };
}

export function loadSelectedCharacterId(): CharacterId {
  try {
    const raw = localStorage.getItem(CHARACTER_STORAGE_KEY);
    if (raw && CHARACTERS.some((c) => c.id === raw)) {
      return raw as CharacterId;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_CHARACTER_ID;
}

export function persistSelectedCharacterId(id: CharacterId): void {
  try {
    localStorage.setItem(CHARACTER_STORAGE_KEY, id);
  } catch {
    // ignore storage errors
  }
}

export function loadEquippedPassives(): [PassiveSkillId, PassiveSkillId] {
  try {
    const raw = localStorage.getItem(PASSIVE_STORAGE_KEY);
    if (!raw) return [...DEFAULT_PASSIVES] as [PassiveSkillId, PassiveSkillId];
    return normalizePassiveLoadout(JSON.parse(raw) as string[]);
  } catch {
    return [...DEFAULT_PASSIVES] as [PassiveSkillId, PassiveSkillId];
  }
}

export function persistEquippedPassives(passives: [PassiveSkillId, PassiveSkillId]): void {
  try {
    localStorage.setItem(PASSIVE_STORAGE_KEY, JSON.stringify(passives));
  } catch {
    // ignore storage errors
  }
}
