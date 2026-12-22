import type { WeaponId } from './types';

export interface WeaponSkinLevelSpec {
  level: number;
  cost: number; // free Vàng earned in game
  damageMult: number;
  fireRateMult: number;
  reloadMult: number; // < 1 means faster reload
  magBonus: number;
  armorPen: number; // 0..0.3 bonus armor bypass
  customTracer: boolean;
  hitEffect: boolean;
  killEffect: boolean;
  killBanner: boolean;
  perkLabel: string;
  perkTags: string[];
}

export interface WeaponSkinDef {
  id: string;
  weaponId: WeaponId;
  name: string;
  shortTitle: string;
  primaryHex: number;
  secondaryHex: number;
  accentHex: number;
  emissiveHex: number;
  tracerColor: string;
  uiAccent: string;
  killBannerText: string;
  levels: WeaponSkinLevelSpec[];
}

function makeStandardLevels(
  lv1Label: string,
  lv2TracerLabel: string,
  magBonus3: number,
  magBonus4: number,
  killVfxLabel: string
): WeaponSkinLevelSpec[] {
  return [
    {
      level: 1,
      cost: 0,
      damageMult: 1.0,
      fireRateMult: 1.0,
      reloadMult: 1.0,
      magBonus: 0,
      armorPen: 0,
      customTracer: false,
      hitEffect: false,
      killEffect: false,
      killBanner: false,
      perkLabel: lv1Label,
      perkTags: ['Dáng súng 3D'],
    },
    {
      level: 2,
      cost: 200,
      damageMult: 1.08,
      fireRateMult: 1.0,
      reloadMult: 0.94,
      magBonus: 0,
      armorPen: 0,
      customTracer: true,
      hitEffect: false,
      killEffect: false,
      killBanner: false,
      perkLabel: lv2TracerLabel,
      perkTags: ['+8% ST', 'Tia đạn riêng'],
    },
    {
      level: 3,
      cost: 380,
      damageMult: 1.14,
      fireRateMult: 1.11,
      reloadMult: 0.87,
      magBonus: magBonus3,
      armorPen: 0.09,
      customTracer: true,
      hitEffect: true,
      killEffect: false,
      killBanner: false,
      perkLabel: `+14% ST · +11% Tốc bắn · Trúng đòn Evo`,
      perkTags: ['+11% Tốc bắn', 'Hiệu ứng trúng đòn', 'Mở giáp cánh'],
    },
    {
      level: 4,
      cost: 600,
      damageMult: 1.23,
      fireRateMult: 1.17,
      reloadMult: 0.79,
      magBonus: magBonus4,
      armorPen: 0.17,
      customTracer: true,
      hitEffect: true,
      killEffect: true,
      killBanner: true,
      perkLabel: `+23% ST · Xuyên giáp 17% · ${killVfxLabel}`,
      perkTags: ['Hiệu ứng hạ gục', 'Thông báo hạ gục', 'Hào quang tối thượng'],
    },
  ];
}

export const WEAPON_SKINS: Record<WeaponId, WeaponSkinDef> = {
  mp40: {
    id: 'mp40_cobra',
    weaponId: 'mp40',
    name: 'MP40 Rắn Hổ Mang',
    shortTitle: 'Hổ Mang',
    primaryHex: 0x1a0b10,
    secondaryHex: 0x991b1b,
    accentHex: 0xfacc15,
    emissiveHex: 0xff2d55,
    tracerColor: '#fb7185',
    uiAccent: '#f43f5e',
    killBannerText: 'NỌC ĐỘC HỔ MANG',
    levels: [
      {
        level: 1,
        cost: 0,
        damageMult: 1.0,
        fireRateMult: 1.0,
        reloadMult: 1.0,
        magBonus: 0,
        armorPen: 0,
        customTracer: false,
        hitEffect: false,
        killEffect: false,
        killBanner: false,
        perkLabel: 'Ngoại hình Hổ Mang cơ bản',
        perkTags: ['Dáng súng 3D'],
      },
      {
        level: 2,
        cost: 200,
        damageMult: 1.08,
        fireRateMult: 1.0,
        reloadMult: 0.94,
        magBonus: 0,
        armorPen: 0,
        customTracer: true,
        hitEffect: false,
        killEffect: false,
        killBanner: false,
        perkLabel: '+8% ST · +6% Tốc nạp · Đạn đỏ',
        perkTags: ['+8% ST', 'Tia đạn riêng'],
      },
      {
        level: 3,
        cost: 380,
        damageMult: 1.13,
        fireRateMult: 1.12,
        reloadMult: 0.88,
        magBonus: 4,
        armorPen: 0.08,
        customTracer: true,
        hitEffect: true,
        killEffect: false,
        killBanner: false,
        perkLabel: '+13% ST · +12% Tốc bắn · Trúng đòn Hổ Mang',
        perkTags: ['+12% Tốc bắn', 'Hiệu ứng trúng đòn', 'Mở giáp cánh'],
      },
      {
        level: 4,
        cost: 600,
        damageMult: 1.22,
        fireRateMult: 1.18,
        reloadMult: 0.8,
        magBonus: 6,
        armorPen: 0.16,
        customTracer: true,
        hitEffect: true,
        killEffect: true,
        killBanner: true,
        perkLabel: '+22% ST · Xuyên giáp 16% · Cột sáng hạ gục',
        perkTags: ['Hiệu ứng hạ gục', 'Thông báo hạ gục', 'Hào quang tối thượng'],
      },
    ],
  },
  ump: {
    id: 'ump_booyah',
    weaponId: 'ump',
    name: 'UMP Chiến Binh Booyah',
    shortTitle: 'Booyah',
    primaryHex: 0x0b1620,
    secondaryHex: 0x0e7490,
    accentHex: 0xfde047,
    emissiveHex: 0x06b6d4,
    tracerColor: '#67e8f9',
    uiAccent: '#06b6d4',
    killBannerText: 'BÙNG NỔ BOOYAH',
    levels: makeStandardLevels(
      'Ngoại hình Chiến Binh Booyah',
      '+8% ST · +6% Tốc nạp · Đạn lam',
      4,
      6,
      'Vòng xoáy Booyah'
    ),
  },
  mp5: {
    id: 'mp5_pulse',
    weaponId: 'mp5',
    name: 'MP5 Sóng Điện Từ',
    shortTitle: 'Điện Từ',
    primaryHex: 0x161124,
    secondaryHex: 0x6d28d9,
    accentHex: 0x38bdf8,
    emissiveHex: 0x8b5cf6,
    tracerColor: '#c4b5fd',
    uiAccent: '#8b5cf6',
    killBannerText: 'XUNG ĐIỆN TỬ',
    levels: makeStandardLevels(
      'Ngoại hình Sóng Điện Từ',
      '+8% ST · +6% Tốc nạp · Đạn tím',
      4,
      8,
      'Cột sóng điện từ'
    ),
  },
  ak47: {
    id: 'ak47_dragon',
    weaponId: 'ak47',
    name: 'AK47 Rồng Xanh',
    shortTitle: 'Rồng Xanh',
    primaryHex: 0x0b1724,
    secondaryHex: 0x0e7490,
    accentHex: 0x38bdf8,
    emissiveHex: 0x00e5ff,
    tracerColor: '#67e8f9',
    uiAccent: '#22d3ee',
    killBannerText: 'HƠI THỞ RỒNG XANH',
    levels: [
      {
        level: 1,
        cost: 0,
        damageMult: 1.0,
        fireRateMult: 1.0,
        reloadMult: 1.0,
        magBonus: 0,
        armorPen: 0,
        customTracer: false,
        hitEffect: false,
        killEffect: false,
        killBanner: false,
        perkLabel: 'Ngoại hình Vảy Rồng cơ bản',
        perkTags: ['Dáng súng 3D'],
      },
      {
        level: 2,
        cost: 200,
        damageMult: 1.08,
        fireRateMult: 1.0,
        reloadMult: 0.94,
        magBonus: 0,
        armorPen: 0,
        customTracer: true,
        hitEffect: false,
        killEffect: false,
        killBanner: false,
        perkLabel: '+8% ST · +6% Tốc nạp · Đạn lam',
        perkTags: ['+8% ST', 'Tia đạn riêng'],
      },
      {
        level: 3,
        cost: 380,
        damageMult: 1.14,
        fireRateMult: 1.1,
        reloadMult: 0.88,
        magBonus: 4,
        armorPen: 0.08,
        customTracer: true,
        hitEffect: true,
        killEffect: false,
        killBanner: false,
        perkLabel: '+14% ST · +10% Tốc bắn · Mở cánh Rồng',
        perkTags: ['+4 đạn băng', 'Hiệu ứng trúng đòn', 'Mở cánh Rồng'],
      },
      {
        level: 4,
        cost: 600,
        damageMult: 1.24,
        fireRateMult: 1.15,
        reloadMult: 0.8,
        magBonus: 8,
        armorPen: 0.16,
        customTracer: true,
        hitEffect: true,
        killEffect: true,
        killBanner: true,
        perkLabel: '+24% ST · Xuyên giáp 16% · Cột lửa Rồng',
        perkTags: ['Hiệu ứng hạ gục', 'Thông báo hạ gục', 'Hào quang tối thượng'],
      },
    ],
  },
  scar: {
    id: 'scar_titan',
    weaponId: 'scar',
    name: 'SCAR Cá Mập Đen',
    shortTitle: 'Cá Mập',
    primaryHex: 0x0f172a,
    secondaryHex: 0x1d4ed8,
    accentHex: 0xfacc15,
    emissiveHex: 0x3b82f6,
    tracerColor: '#93c5fd',
    uiAccent: '#3b82f6',
    killBannerText: 'CÁ MẬP TẤN CÔNG',
    levels: makeStandardLevels(
      'Ngoại hình Cá Mập Đen',
      '+8% ST · +6% Tốc nạp · Đạn xanh',
      4,
      6,
      'Vortex Cá Mập'
    ),
  },
  m1887: {
    id: 'm1887_phoenix',
    weaponId: 'm1887',
    name: 'M1887 Hỏa Kỳ Lân',
    shortTitle: 'Hỏa Kỳ Lân',
    primaryHex: 0x26120a,
    secondaryHex: 0xb45309,
    accentHex: 0xfde047,
    emissiveHex: 0xff6b00,
    tracerColor: '#fdba74',
    uiAccent: '#fb923c',
    killBannerText: 'HỎA DIỆM KỲ LÂN',
    levels: [
      {
        level: 1,
        cost: 0,
        damageMult: 1.0,
        fireRateMult: 1.0,
        reloadMult: 1.0,
        magBonus: 0,
        armorPen: 0,
        customTracer: false,
        hitEffect: false,
        killEffect: false,
        killBanner: false,
        perkLabel: 'Ngoại hình Hỏa Diệm cơ bản',
        perkTags: ['Dáng súng 3D'],
      },
      {
        level: 2,
        cost: 200,
        damageMult: 1.08,
        fireRateMult: 1.0,
        reloadMult: 0.92,
        magBonus: 0,
        armorPen: 0,
        customTracer: true,
        hitEffect: false,
        killEffect: false,
        killBanner: false,
        perkLabel: '+8% ST · +8% Tốc nạp · Đạn lửa',
        perkTags: ['+8% ST', 'Tia đạn lửa'],
      },
      {
        level: 3,
        cost: 380,
        damageMult: 1.15,
        fireRateMult: 1.1,
        reloadMult: 0.85,
        magBonus: 0,
        armorPen: 0.1,
        customTracer: true,
        hitEffect: true,
        killEffect: false,
        killBanner: false,
        perkLabel: '+15% ST · +15% Tốc nạp · Bùng nổ Hỏa',
        perkTags: ['Xuyên giáp 10%', 'Hiệu ứng trúng đòn', 'Mở cánh Phượng'],
      },
      {
        level: 4,
        cost: 600,
        damageMult: 1.24,
        fireRateMult: 1.18,
        reloadMult: 0.72,
        magBonus: 0,
        armorPen: 0.2,
        customTracer: true,
        hitEffect: true,
        killEffect: true,
        killBanner: true,
        perkLabel: '+28% Tốc nạp · Xuyên giáp 20% · Cột lửa',
        perkTags: ['Hiệu ứng hạ gục', 'Thông báo hạ gục', 'Hào quang tối thượng'],
      },
    ],
  },
  m1014: {
    id: 'm1014_draco',
    weaponId: 'm1014',
    name: 'M1014 Long Tộc Lục',
    shortTitle: 'Long Tộc',
    primaryHex: 0x0b1f17,
    secondaryHex: 0x047857,
    accentHex: 0xfde047,
    emissiveHex: 0x10b981,
    tracerColor: '#6ee7b7',
    uiAccent: '#10b981',
    killBannerText: 'LONG TỘC CÀN QUÉT',
    levels: makeStandardLevels(
      'Ngoại hình Long Tộc lục bảo',
      '+8% ST · +6% Tốc nạp · Đạn ngọc',
      1,
      2,
      'Cột sáng Long Tộc'
    ),
  },
  awm: {
    id: 'awm_frost',
    weaponId: 'awm',
    name: 'AWM Băng Đế',
    shortTitle: 'Băng Đế',
    primaryHex: 0x0f1b33,
    secondaryHex: 0x1d4ed8,
    accentHex: 0xe0f2fe,
    emissiveHex: 0x38bdf8,
    tracerColor: '#bae6fd',
    uiAccent: '#60a5fa',
    killBannerText: 'PHÁN QUYẾT BĂNG ĐẾ',
    levels: [
      {
        level: 1,
        cost: 0,
        damageMult: 1.0,
        fireRateMult: 1.0,
        reloadMult: 1.0,
        magBonus: 0,
        armorPen: 0,
        customTracer: false,
        hitEffect: false,
        killEffect: false,
        killBanner: false,
        perkLabel: 'Ngoại hình Băng Giá cơ bản',
        perkTags: ['Dáng súng 3D'],
      },
      {
        level: 2,
        cost: 200,
        damageMult: 1.08,
        fireRateMult: 1.0,
        reloadMult: 0.94,
        magBonus: 0,
        armorPen: 0,
        customTracer: true,
        hitEffect: false,
        killEffect: false,
        killBanner: false,
        perkLabel: '+8% ST · +6% Tốc nạp · Đạn băng',
        perkTags: ['+8% ST', 'Tia đạn băng'],
      },
      {
        level: 3,
        cost: 380,
        damageMult: 1.14,
        fireRateMult: 1.12,
        reloadMult: 0.86,
        magBonus: 1,
        armorPen: 0.12,
        customTracer: true,
        hitEffect: true,
        killEffect: false,
        killBanner: false,
        perkLabel: '+14% ST · +1 đạn · Pha lê băng bay',
        perkTags: ['+1 đạn băng', 'Hiệu ứng trúng đòn', 'Pha lê băng 3D'],
      },
      {
        level: 4,
        cost: 600,
        damageMult: 1.24,
        fireRateMult: 1.2,
        reloadMult: 0.78,
        magBonus: 2,
        armorPen: 0.22,
        customTracer: true,
        hitEffect: true,
        killEffect: true,
        killBanner: true,
        perkLabel: '+24% ST · Xuyên giáp 22% · Cột băng hạ gục',
        perkTags: ['Hiệu ứng hạ gục', 'Thông báo hạ gục', 'Hào quang tối thượng'],
      },
    ],
  },
};

function withSkinTheme(
  base: WeaponSkinDef,
  override: Omit<WeaponSkinDef, 'weaponId' | 'levels'> & { lv1Label: string; lv2TracerLabel: string }
): WeaponSkinDef {
  return {
    ...base,
    id: override.id,
    name: override.name,
    shortTitle: override.shortTitle,
    primaryHex: override.primaryHex,
    secondaryHex: override.secondaryHex,
    accentHex: override.accentHex,
    emissiveHex: override.emissiveHex,
    tracerColor: override.tracerColor,
    uiAccent: override.uiAccent,
    killBannerText: override.killBannerText,
    levels: base.levels.map((lv, idx) =>
      idx === 0
        ? { ...lv, perkLabel: override.lv1Label }
        : idx === 1
          ? { ...lv, perkLabel: override.lv2TracerLabel }
          : lv
    ),
  };
}

export const WEAPON_SKIN_CATALOG: Record<WeaponId, WeaponSkinDef[]> = {
  mp40: [
    WEAPON_SKINS.mp40,
    withSkinTheme(WEAPON_SKINS.mp40, {
      id: 'mp40_cyber',
      name: 'MP40 Lôi Điện Cyber',
      shortTitle: 'Lôi Điện',
      primaryHex: 0x11102a,
      secondaryHex: 0x5b21b6,
      accentHex: 0x22d3ee,
      emissiveHex: 0xa855f7,
      tracerColor: '#67e8f9',
      uiAccent: '#a855f7',
      killBannerText: 'SẤM SÉT CYBER',
      lv1Label: 'Ngoại hình Lôi Điện Cyber',
      lv2TracerLabel: '+8% ST · +6% Tốc nạp · Đạn plasma',
    }),
    withSkinTheme(WEAPON_SKINS.mp40, {
      id: 'mp40_gold',
      name: 'MP40 Hoàng Kim',
      shortTitle: 'Hoàng Kim',
      primaryHex: 0x1c1917,
      secondaryHex: 0xb45309,
      accentHex: 0xfef08a,
      emissiveHex: 0xf59e0b,
      tracerColor: '#fde047',
      uiAccent: '#f59e0b',
      killBannerText: 'ĐẾ CHẾ HOÀNG KIM',
      lv1Label: 'Ngoại hình Hoàng Kim đế vương',
      lv2TracerLabel: '+8% ST · +6% Tốc nạp · Đạn vàng',
    }),
    withSkinTheme(WEAPON_SKINS.mp40, {
      id: 'mp40_arctic',
      name: 'MP40 Băng Tuyết',
      shortTitle: 'Băng Tuyết',
      primaryHex: 0x1e293b,
      secondaryHex: 0xe2e8f0,
      accentHex: 0x38bdf8,
      emissiveHex: 0x7dd3fc,
      tracerColor: '#bae6fd',
      uiAccent: '#38bdf8',
      killBannerText: 'BÃO TUYẾT BẮC CỰC',
      lv1Label: 'Ngoại hình Băng Tuyết Bắc Cực',
      lv2TracerLabel: '+8% ST · +6% Tốc nạp · Đạn băng',
    }),
    withSkinTheme(WEAPON_SKINS.mp40, {
      id: 'mp40_venom',
      name: 'MP40 Độc Xà Lục Bảo',
      shortTitle: 'Độc Xà',
      primaryHex: 0x0b1a14,
      secondaryHex: 0x065f46,
      accentHex: 0xa3e635,
      emissiveHex: 0x22c55e,
      tracerColor: '#86efac',
      uiAccent: '#22c55e',
      killBannerText: 'NỌC ĐỘC LỤC BẢO',
      lv1Label: 'Ngoại hình Độc Xà lục bảo',
      lv2TracerLabel: '+8% ST · +6% Tốc nạp · Đạn độc',
    }),
  ],
  ump: [
    WEAPON_SKINS.ump,
    withSkinTheme(WEAPON_SKINS.ump, {
      id: 'ump_lava',
      name: 'UMP Dung Nham',
      shortTitle: 'Dung Nham',
      primaryHex: 0x1f110c,
      secondaryHex: 0xc2410c,
      accentHex: 0xfef08a,
      emissiveHex: 0xff5500,
      tracerColor: '#fdba74',
      uiAccent: '#f97316',
      killBannerText: 'DUNG NHAM THIÊU ĐỐT',
      lv1Label: 'Ngoại hình Dung Nham đỏ rực',
      lv2TracerLabel: '+8% ST · +6% Tốc nạp · Đạn lửa',
    }),
    withSkinTheme(WEAPON_SKINS.ump, {
      id: 'ump_sakura',
      name: 'UMP Anh Đào',
      shortTitle: 'Anh Đào',
      primaryHex: 0x26101f,
      secondaryHex: 0xbe185d,
      accentHex: 0xfbcfe8,
      emissiveHex: 0xf472b6,
      tracerColor: '#f9a8d4',
      uiAccent: '#ec4899',
      killBannerText: 'CÁNH HOA ANH ĐÀO',
      lv1Label: 'Ngoại hình Anh Đào hồng phấn',
      lv2TracerLabel: '+8% ST · +6% Tốc nạp · Đạn hồng',
    }),
  ],
  mp5: [
    WEAPON_SKINS.mp5,
    withSkinTheme(WEAPON_SKINS.mp5, {
      id: 'mp5_gold_claw',
      name: 'MP5 Móng Vuốt Vàng',
      shortTitle: 'Vuốt Vàng',
      primaryHex: 0x1c1917,
      secondaryHex: 0xd97706,
      accentHex: 0xfef08a,
      emissiveHex: 0xfacc15,
      tracerColor: '#fde047',
      uiAccent: '#eab308',
      killBannerText: 'MÓNG VUỐT HOÀNG KIM',
      lv1Label: 'Ngoại hình Móng Vuốt Vàng',
      lv2TracerLabel: '+8% ST · +6% Tốc nạp · Đạn vàng',
    }),
    withSkinTheme(WEAPON_SKINS.mp5, {
      id: 'mp5_emerald',
      name: 'MP5 Ngọc Lục Bảo',
      shortTitle: 'Lục Bảo',
      primaryHex: 0x091f17,
      secondaryHex: 0x059669,
      accentHex: 0xa7f3d0,
      emissiveHex: 0x34d399,
      tracerColor: '#6ee7b7',
      uiAccent: '#10b981',
      killBannerText: 'NGỌC LỤC BẢO',
      lv1Label: 'Ngoại hình Ngọc Lục Bảo',
      lv2TracerLabel: '+8% ST · +6% Tốc nạp · Đạn ngọc',
    }),
  ],
  ak47: [
    WEAPON_SKINS.ak47,
    withSkinTheme(WEAPON_SKINS.ak47, {
      id: 'ak47_inferno',
      name: 'AK47 Hỏa Long',
      shortTitle: 'Hỏa Long',
      primaryHex: 0x1f0c0a,
      secondaryHex: 0xb91c1c,
      accentHex: 0xfbbf24,
      emissiveHex: 0xff4500,
      tracerColor: '#fdba74',
      uiAccent: '#ef4444',
      killBannerText: 'CUỒNG NỘ HỎA LONG',
      lv1Label: 'Ngoại hình Hỏa Long địa ngục',
      lv2TracerLabel: '+8% ST · +6% Tốc nạp · Đạn lửa',
    }),
    withSkinTheme(WEAPON_SKINS.ak47, {
      id: 'ak47_phantom',
      name: 'AK47 Bóng Ma',
      shortTitle: 'Bóng Ma',
      primaryHex: 0x141022,
      secondaryHex: 0x4c1d95,
      accentHex: 0xf0abfc,
      emissiveHex: 0xc084fc,
      tracerColor: '#e879f9',
      uiAccent: '#c084fc',
      killBannerText: 'PHÁN QUYẾT BÓNG MA',
      lv1Label: 'Ngoại hình Bóng Ma tím huyền bí',
      lv2TracerLabel: '+8% ST · +6% Tốc nạp · Đạn tím',
    }),
    withSkinTheme(WEAPON_SKINS.ak47, {
      id: 'ak47_imperial',
      name: 'AK47 Đế Vương',
      shortTitle: 'Đế Vương',
      primaryHex: 0x292524,
      secondaryHex: 0xe7e5e4,
      accentHex: 0xf59e0b,
      emissiveHex: 0xfacc15,
      tracerColor: '#fef08a',
      uiAccent: '#eab308',
      killBannerText: 'UY QUYỀN ĐẾ VƯƠNG',
      lv1Label: 'Ngoại hình Đế Vương bạch kim',
      lv2TracerLabel: '+8% ST · +6% Tốc nạp · Đạn hoàng kim',
    }),
    withSkinTheme(WEAPON_SKINS.ak47, {
      id: 'ak47_jungle',
      name: 'AK47 Biệt Kích',
      shortTitle: 'Biệt Kích',
      primaryHex: 0x1a241b,
      secondaryHex: 0x4d5d3f,
      accentHex: 0xd9c28c,
      emissiveHex: 0x84cc16,
      tracerColor: '#bef264',
      uiAccent: '#84cc16',
      killBannerText: 'MŨI TÊN BIỆT KÍCH',
      lv1Label: 'Ngoại hình Biệt Kích rừng rậm',
      lv2TracerLabel: '+8% ST · +6% Tốc nạp · Đạn chiến thuật',
    }),
  ],
  scar: [
    WEAPON_SKINS.scar,
    withSkinTheme(WEAPON_SKINS.scar, {
      id: 'scar_cupid',
      name: 'SCAR Đẳng Cấp Titan',
      shortTitle: 'Titan',
      primaryHex: 0x231926,
      secondaryHex: 0xe11d48,
      accentHex: 0xfecdd3,
      emissiveHex: 0xfb7185,
      tracerColor: '#fda4af',
      uiAccent: '#f43f5e',
      killBannerText: 'ĐẲNG CẤP TITAN',
      lv1Label: 'Ngoại hình Titan hồng ánh kim',
      lv2TracerLabel: '+8% ST · +6% Tốc nạp · Đạn đỏ hồng',
    }),
    withSkinTheme(WEAPON_SKINS.scar, {
      id: 'scar_solar',
      name: 'SCAR Thái Dương',
      shortTitle: 'Thái Dương',
      primaryHex: 0x27170a,
      secondaryHex: 0xd97706,
      accentHex: 0xfef08a,
      emissiveHex: 0xf59e0b,
      tracerColor: '#fde047',
      uiAccent: '#f59e0b',
      killBannerText: 'ÁNH SÁNG THÁI DƯƠNG',
      lv1Label: 'Ngoại hình Thái Dương rực sáng',
      lv2TracerLabel: '+8% ST · +6% Tốc nạp · Đạn nắng',
    }),
  ],
  m1887: [
    WEAPON_SKINS.m1887,
    withSkinTheme(WEAPON_SKINS.m1887, {
      id: 'm1887_one_punch',
      name: 'M1887 Lôi Quang',
      shortTitle: 'Lôi Quang',
      primaryHex: 0x101829,
      secondaryHex: 0x0284c7,
      accentHex: 0xfef08a,
      emissiveHex: 0x38bdf8,
      tracerColor: '#7dd3fc',
      uiAccent: '#38bdf8',
      killBannerText: 'CÚ BẮN LÔI QUANG',
      lv1Label: 'Ngoại hình Lôi Quang xanh điện',
      lv2TracerLabel: '+8% ST · +8% Tốc nạp · Đạn sét',
    }),
    withSkinTheme(WEAPON_SKINS.m1887, {
      id: 'm1887_tropical',
      name: 'M1887 Vẹt Nhiệt Đới',
      shortTitle: 'Nhiệt Đới',
      primaryHex: 0x112018,
      secondaryHex: 0x15803d,
      accentHex: 0xfacc15,
      emissiveHex: 0x22c55e,
      tracerColor: '#86efac',
      uiAccent: '#22c55e',
      killBannerText: 'CUỒNG PHONG NHIỆT ĐỚI',
      lv1Label: 'Ngoại hình Nhiệt Đới xanh vàng',
      lv2TracerLabel: '+8% ST · +8% Tốc nạp · Đạn lục',
    }),
  ],
  m1014: [
    WEAPON_SKINS.m1014,
    withSkinTheme(WEAPON_SKINS.m1014, {
      id: 'm1014_magma',
      name: 'M1014 Hỏa Ngục',
      shortTitle: 'Hỏa Ngục',
      primaryHex: 0x240c0c,
      secondaryHex: 0x991b1b,
      accentHex: 0xfbbf24,
      emissiveHex: 0xef4444,
      tracerColor: '#fca5a5',
      uiAccent: '#ef4444',
      killBannerText: 'SÓNG LỬA HỎA NGỤC',
      lv1Label: 'Ngoại hình Hỏa Ngục đỏ rực',
      lv2TracerLabel: '+8% ST · +6% Tốc nạp · Đạn đỏ',
    }),
    withSkinTheme(WEAPON_SKINS.m1014, {
      id: 'm1014_cyber',
      name: 'M1014 Phá Giáp Cyber',
      shortTitle: 'Cyber',
      primaryHex: 0x141026,
      secondaryHex: 0x7e22ce,
      accentHex: 0x67e8f9,
      emissiveHex: 0xa855f7,
      tracerColor: '#d8b4fe',
      uiAccent: '#a855f7',
      killBannerText: 'PHÁ GIÁP CYBER',
      lv1Label: 'Ngoại hình Cyber tím neon',
      lv2TracerLabel: '+8% ST · +6% Tốc nạp · Đạn plasma',
    }),
  ],
  awm: [
    WEAPON_SKINS.awm,
    withSkinTheme(WEAPON_SKINS.awm, {
      id: 'awm_gold_duke',
      name: 'AWM Công Tước Vàng',
      shortTitle: 'Công Tước',
      primaryHex: 0x1c1917,
      secondaryHex: 0xb45309,
      accentHex: 0xfef08a,
      emissiveHex: 0xfacc15,
      tracerColor: '#fef08a',
      uiAccent: '#eab308',
      killBannerText: 'PHÁT BẮN CÔNG TƯỚC',
      lv1Label: 'Ngoại hình Công Tước hoàng kim',
      lv2TracerLabel: '+8% ST · +6% Tốc nạp · Đạn vàng',
    }),
    withSkinTheme(WEAPON_SKINS.awm, {
      id: 'awm_crimson',
      name: 'AWM Xạ Thủ Máu',
      shortTitle: 'Huyết Long',
      primaryHex: 0x1f0c0f,
      secondaryHex: 0x9f1239,
      accentHex: 0xfda4af,
      emissiveHex: 0xf43f5e,
      tracerColor: '#fb7185',
      uiAccent: '#f43f5e',
      killBannerText: 'HUYẾT LONG KẾT LIỄU',
      lv1Label: 'Ngoại hình Huyết Long đỏ thẫm',
      lv2TracerLabel: '+8% ST · +6% Tốc nạp · Đạn huyết',
    }),
  ],
};

export type SkinLevelsMap = Record<WeaponId, number>;
export type EquippedSkinsMap = Record<WeaponId, string>;
export type OwnedSkinsMap = Partial<Record<WeaponId, string[]>>;

export interface PlayerProfile {
  gold: number; // Free coins (Xu) earned in matches
  skinLevels: SkinLevelsMap; // 0 = no skin yet (stock weapon), 1..4 = unlocked Evo skin tier
  equippedSkins?: Partial<EquippedSkinsMap>;
  ownedSkins?: OwnedSkinsMap;
}

export const PROFILE_STORAGE_KEY = 'free_fire_profile_v2';

const STOCK_LEVEL_SPEC: WeaponSkinLevelSpec = {
  level: 0,
  cost: 0,
  damageMult: 1.0,
  fireRateMult: 1.0,
  reloadMult: 1.0,
  magBonus: 0,
  armorPen: 0,
  customTracer: false,
  hitEffect: false,
  killEffect: false,
  killBanner: false,
  perkLabel: 'Súng mặc định · Chưa có skin',
  perkTags: ['Mặc định', 'Quay để mở'],
};

export function getSkinsForWeapon(weaponId: WeaponId): WeaponSkinDef[] {
  return WEAPON_SKIN_CATALOG[weaponId] ?? [WEAPON_SKINS[weaponId]];
}

export function getSkinById(weaponId: WeaponId, skinId?: string | null): WeaponSkinDef {
  const list = getSkinsForWeapon(weaponId);
  if (!skinId) return list[0];
  return list.find((s) => s.id === skinId) ?? list[0];
}

export function getOwnedSkinIds(profile: PlayerProfile, weaponId: WeaponId): string[] {
  const list = profile.ownedSkins?.[weaponId];
  if (Array.isArray(list) && list.length > 0) return list;
  // Backward-compat: if a weapon already has level >= 1 without an explicit ownedSkins list, treat its default skin as owned.
  if ((profile.skinLevels[weaponId] ?? 0) >= 1) {
    return [getSkinsForWeapon(weaponId)[0].id];
  }
  return [];
}

export function isSkinOwned(profile: PlayerProfile, weaponId: WeaponId, skinId: string): boolean {
  return getOwnedSkinIds(profile, weaponId).includes(skinId);
}

export function hasWeaponSkin(profile: PlayerProfile, weaponId: WeaponId): boolean {
  return (profile.skinLevels[weaponId] ?? 0) >= 1 && getOwnedSkinIds(profile, weaponId).length > 0;
}

export function getEquippedSkinDef(profile: PlayerProfile, weaponId: WeaponId): WeaponSkinDef {
  const eqId = profile.equippedSkins?.[weaponId];
  if (eqId && isSkinOwned(profile, weaponId, eqId)) {
    return getSkinById(weaponId, eqId);
  }
  const owned = getOwnedSkinIds(profile, weaponId);
  if (owned.length > 0) {
    return getSkinById(weaponId, owned[0]);
  }
  return getSkinsForWeapon(weaponId)[0];
}

export function equipWeaponSkin(
  profile: PlayerProfile,
  weaponId: WeaponId,
  skinId: string
): PlayerProfile {
  const valid = getSkinsForWeapon(weaponId).find((s) => s.id === skinId);
  if (!valid || !isSkinOwned(profile, weaponId, valid.id)) {
    // Unknown or locked skin cannot be equipped until unlocked in the Lucky Royale wheel
    return profile;
  }
  return {
    ...profile,
    equippedSkins: {
      ...(profile.equippedSkins ?? {}),
      [weaponId]: valid.id,
    },
  };
}

export function createDefaultProfile(): PlayerProfile {
  return {
    gold: 0, // Brand-new players start with 0 Xu and must play matches to earn coins & spin for skins
    skinLevels: {
      mp40: 0,
      ump: 0,
      mp5: 0,
      ak47: 0,
      scar: 0,
      m1887: 0,
      m1014: 0,
      awm: 0,
    },
    equippedSkins: {},
    ownedSkins: {},
  };
}

export function getSkinLevelSpec(weaponId: WeaponId, level: number): WeaponSkinLevelSpec {
  if (level <= 0) return STOCK_LEVEL_SPEC;
  const def = WEAPON_SKINS[weaponId];
  const clamped = Math.max(1, Math.min(def.levels.length, level));
  return def.levels[clamped - 1];
}

export function getNextSkinUpgradeCost(weaponId: WeaponId, currentLevel: number): number | null {
  if (currentLevel <= 0) return null; // Must unlock skin via Skin Royale first
  const def = WEAPON_SKINS[weaponId];
  if (currentLevel >= def.levels.length) return null;
  return def.levels[currentLevel].cost;
}

export function upgradeWeaponSkin(
  profile: PlayerProfile,
  weaponId: WeaponId
): { next: PlayerProfile; upgraded: boolean; reason?: 'locked' | 'max_level' | 'not_enough_gold' } {
  const curLevel = profile.skinLevels[weaponId] ?? 0;
  if (curLevel <= 0) {
    return { next: profile, upgraded: false, reason: 'locked' };
  }
  const cost = getNextSkinUpgradeCost(weaponId, curLevel);
  if (cost === null) {
    return { next: profile, upgraded: false, reason: 'max_level' };
  }
  if (profile.gold < cost) {
    return { next: profile, upgraded: false, reason: 'not_enough_gold' };
  }
  return {
    next: {
      ...profile,
      gold: profile.gold - cost,
      skinLevels: {
        ...profile.skinLevels,
        [weaponId]: curLevel + 1,
      },
    },
    upgraded: true,
  };
}

export function computeMatchGoldReward(
  won: boolean,
  kills: number,
  headshots: number,
  mode: 'survival' | 'clash'
): number {
  const base = mode === 'clash' ? (won ? 260 : 120) : won ? 360 : 100;
  return base + kills * 45 + headshots * 25;
}

export function loadPlayerProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return createDefaultProfile();
    const p = JSON.parse(raw) as Partial<PlayerProfile>;
    const clampLv = (v: unknown) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return 0;
      return Math.max(0, Math.min(4, Math.floor(n)));
    };
    const ownedSkins: OwnedSkinsMap = {};
    if (p.ownedSkins && typeof p.ownedSkins === 'object') {
      for (const wid of ALL_ROYALE_WEAPONS) {
        const arr = p.ownedSkins[wid];
        if (Array.isArray(arr)) {
          const validIds = new Set(getSkinsForWeapon(wid).map((s) => s.id));
          ownedSkins[wid] = arr.filter((id): id is string => typeof id === 'string' && validIds.has(id));
        }
      }
    }
    const equippedSkins: Partial<EquippedSkinsMap> = {};
    if (p.equippedSkins && typeof p.equippedSkins === 'object') {
      for (const wid of ALL_ROYALE_WEAPONS) {
        const eq = p.equippedSkins[wid];
        if (typeof eq === 'string' && ownedSkins[wid]?.includes(eq)) {
          equippedSkins[wid] = eq;
        }
      }
    }
    return {
      gold: typeof p.gold === 'number' && p.gold >= 0 ? Math.floor(p.gold) : 0,
      skinLevels: {
        mp40: clampLv(p.skinLevels?.mp40),
        ump: clampLv(p.skinLevels?.ump),
        mp5: clampLv(p.skinLevels?.mp5),
        ak47: clampLv(p.skinLevels?.ak47),
        scar: clampLv(p.skinLevels?.scar),
        m1887: clampLv(p.skinLevels?.m1887),
        m1014: clampLv(p.skinLevels?.m1014),
        awm: clampLv(p.skinLevels?.awm),
      },
      equippedSkins,
      ownedSkins,
    };
  } catch {
    return createDefaultProfile();
  }
}

export function persistPlayerProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

/* ------------------------------------------------------------------ */
/*  Lucky Royale Skin Wheel (Vòng Quay Skin bằng Xu miễn phí)         */
/* ------------------------------------------------------------------ */

export const SPIN_COST_1 = 100;
export const SPIN_COST_5 = 450;

export interface RoyaleSlotDef {
  id: string;
  label: string;
  shortLabel: string;
  color: string;
  accent: string;
  weight: number;
  kind: 'upgrade_weapon' | 'gold' | 'jackpot';
  weaponId?: WeaponId;
  goldAmount?: number;
}

export const ROYALE_SLOTS: RoyaleSlotDef[] = [
  {
    id: 'up_ak47',
    label: 'Skin AK47 +1',
    shortLabel: 'AK47',
    color: '#0e7490',
    accent: '#67e8f9',
    weight: 12,
    kind: 'upgrade_weapon',
    weaponId: 'ak47',
  },
  {
    id: 'gold_60',
    label: 'Hoàn +60 Xu',
    shortLabel: '+60 Xu',
    color: '#334155',
    accent: '#fde047',
    weight: 22,
    kind: 'gold',
    goldAmount: 60,
  },
  {
    id: 'up_mp40',
    label: 'Skin MP40 +1',
    shortLabel: 'MP40',
    color: '#991b1b',
    accent: '#fda4af',
    weight: 12,
    kind: 'upgrade_weapon',
    weaponId: 'mp40',
  },
  {
    id: 'gold_120',
    label: 'Túi +120 Xu',
    shortLabel: '+120 Xu',
    color: '#78350f',
    accent: '#facc15',
    weight: 14,
    kind: 'gold',
    goldAmount: 120,
  },
  {
    id: 'up_m1887',
    label: 'Skin M1887 +1',
    shortLabel: 'M1887',
    color: '#c2410c',
    accent: '#fdba74',
    weight: 10,
    kind: 'upgrade_weapon',
    weaponId: 'm1887',
  },
  {
    id: 'up_scar',
    label: 'Skin SCAR +1',
    shortLabel: 'SCAR',
    color: '#1d4ed8',
    accent: '#93c5fd',
    weight: 11,
    kind: 'upgrade_weapon',
    weaponId: 'scar',
  },
  {
    id: 'up_awm',
    label: 'Skin AWM +1',
    shortLabel: 'AWM',
    color: '#4c1d95',
    accent: '#d8b4fe',
    weight: 9,
    kind: 'upgrade_weapon',
    weaponId: 'awm',
  },
  {
    id: 'jackpot_random',
    label: 'JACKPOT Skin ngẫu nhiên & +80 Xu',
    shortLabel: 'JACKPOT',
    color: '#b45309',
    accent: '#fef08a',
    weight: 10,
    kind: 'jackpot',
    goldAmount: 80,
  },
];

export interface RoyaleReward {
  slotIndex: number;
  slotId: string;
  label: string;
  isJackpot: boolean;
  upgradedWeapon?: WeaponId;
  unlockedSkinId?: string;
  newLevel?: number;
  goldRefund: number;
  alreadyMaxed?: boolean;
}

const ALL_ROYALE_WEAPONS: WeaponId[] = ['mp40', 'ump', 'mp5', 'ak47', 'scar', 'm1887', 'm1014', 'awm'];

function pickWeightedSlot(rng: () => number): number {
  const total = ROYALE_SLOTS.reduce((acc, s) => acc + s.weight, 0);
  let r = rng() * total;
  for (let i = 0; i < ROYALE_SLOTS.length; i++) {
    r -= ROYALE_SLOTS[i].weight;
    if (r <= 0) return i;
  }
  return 0;
}

function grantWeaponSkinOrLevel(
  wid: WeaponId,
  skinLevels: SkinLevelsMap,
  ownedSkins: OwnedSkinsMap,
  equippedSkins: Partial<EquippedSkinsMap>,
  rng: () => number
): { label: string; newLevel: number; unlockedSkinId?: string; goldRefund: number; alreadyMaxed?: boolean; isJackpot: boolean } {
  const catalog = getSkinsForWeapon(wid);
  const ownedList = [...(ownedSkins[wid] ?? [])];
  const unowned = catalog.filter((s) => !ownedList.includes(s.id));
  const curLv = skinLevels[wid] ?? 0;

  if (curLv === 0) {
    // First unlock grants the weapon's signature skin & equips it immediately!
    const firstSkin = unowned[0] ?? catalog[0];
    if (!ownedList.includes(firstSkin.id)) ownedList.push(firstSkin.id);
    ownedSkins[wid] = ownedList;
    equippedSkins[wid] = firstSkin.id;
    skinLevels[wid] = 1;
    return {
      label: `Mở khóa ${firstSkin.name}!`,
      newLevel: 1,
      unlockedSkinId: firstSkin.id,
      goldRefund: 0,
      isJackpot: true,
    };
  }

  let unlockedSkinId: string | undefined;
  if (unowned.length > 0) {
    const picked = unowned[Math.floor(rng() * unowned.length) % unowned.length];
    ownedList.push(picked.id);
    ownedSkins[wid] = ownedList;
    unlockedSkinId = picked.id;
  }

  if (curLv < 4) {
    const nextLv = curLv + 1;
    skinLevels[wid] = nextLv;
    const unlockedLabel = unlockedSkinId
      ? ` + Mở ${getSkinById(wid, unlockedSkinId).shortTitle}`
      : '';
    return {
      label: `${WEAPON_SKINS[wid].name} → Lv${nextLv}${unlockedLabel}`,
      newLevel: nextLv,
      unlockedSkinId,
      goldRefund: 0,
      isJackpot: nextLv === 4,
    };
  }

  if (unlockedSkinId) {
    const sk = getSkinById(wid, unlockedSkinId);
    return {
      label: `Mở skin mới: ${sk.name}`,
      newLevel: 4,
      unlockedSkinId,
      goldRefund: 0,
      isJackpot: false,
    };
  }

  // Already MAX level and all skins owned -> refund Xu
  return {
    label: `${wid.toUpperCase()} đã tối đa · +180 Xu`,
    newLevel: 4,
    goldRefund: 180,
    alreadyMaxed: true,
    isJackpot: false,
  };
}

export function rollRoyaleSpins(
  profile: PlayerProfile,
  count: 1 | 5,
  rng: () => number = Math.random
): { next: PlayerProfile; rewards: RoyaleReward[]; ok: boolean; reason?: 'not_enough_gold' } {
  const cost = count === 5 ? SPIN_COST_5 : SPIN_COST_1;
  if (profile.gold < cost) {
    return { next: profile, rewards: [], ok: false, reason: 'not_enough_gold' };
  }

  let gold = profile.gold - cost;
  const skinLevels: SkinLevelsMap = { ...profile.skinLevels };
  const ownedSkins: OwnedSkinsMap = {};
  for (const wid of ALL_ROYALE_WEAPONS) {
    const cur = getOwnedSkinIds(profile, wid);
    if (cur.length > 0) ownedSkins[wid] = [...cur];
  }
  const equippedSkins: Partial<EquippedSkinsMap> = { ...(profile.equippedSkins ?? {}) };
  const rewards: RoyaleReward[] = [];

  for (let s = 0; s < count; s++) {
    const slotIndex = pickWeightedSlot(rng);
    const slot = ROYALE_SLOTS[slotIndex];

    if (slot.kind === 'gold') {
      const amt = slot.goldAmount ?? 60;
      gold += amt;
      rewards.push({
        slotIndex,
        slotId: slot.id,
        label: `+${amt} Xu`,
        isJackpot: false,
        goldRefund: amt,
      });
    } else if (slot.kind === 'upgrade_weapon' && slot.weaponId) {
      const wid = slot.weaponId;
      const g = grantWeaponSkinOrLevel(wid, skinLevels, ownedSkins, equippedSkins, rng);
      gold += g.goldRefund;
      rewards.push({
        slotIndex,
        slotId: slot.id,
        label: g.label,
        isJackpot: g.isJackpot,
        upgradedWeapon: wid,
        unlockedSkinId: g.unlockedSkinId,
        newLevel: g.newLevel,
        goldRefund: g.goldRefund,
        alreadyMaxed: g.alreadyMaxed,
      });
    } else {
      // Jackpot: prioritize locked/non-max weapons + bonus Xu
      const bonus = slot.goldAmount ?? 80;
      const locked = ALL_ROYALE_WEAPONS.filter((w) => (skinLevels[w] ?? 0) === 0);
      const nonMax = ALL_ROYALE_WEAPONS.filter((w) => (skinLevels[w] ?? 0) < 4);
      const pool = locked.length > 0 ? locked : nonMax;
      if (pool.length > 0) {
        const picked = pool[Math.floor(rng() * pool.length) % pool.length];
        const g = grantWeaponSkinOrLevel(picked, skinLevels, ownedSkins, equippedSkins, rng);
        gold += bonus + g.goldRefund;
        rewards.push({
          slotIndex,
          slotId: slot.id,
          label: `JACKPOT! ${g.label} & +${bonus} Xu`,
          isJackpot: true,
          upgradedWeapon: picked,
          unlockedSkinId: g.unlockedSkinId,
          newLevel: g.newLevel,
          goldRefund: bonus + g.goldRefund,
        });
      } else {
        const refund = 260;
        gold += refund;
        rewards.push({
          slotIndex,
          slotId: slot.id,
          label: `JACKPOT! Toàn bộ súng MAX · +${refund} Xu`,
          isJackpot: true,
          goldRefund: refund,
          alreadyMaxed: true,
        });
      }
    }
  }

  return {
    next: {
      ...profile,
      gold,
      skinLevels,
      ownedSkins,
      equippedSkins,
    },
    rewards,
    ok: true,
  };
}


