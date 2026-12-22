import { useRef, useState } from 'react';
import {
  Crosshair,
  Disc3,
  Edit3,
  Flame,
  HeartPulse,
  Lock,
  Maximize2,
  Minimize2,
  Settings,
  Shield,
  Sparkles,
  Swords,
  Users,
  Zap,
} from 'lucide-react';
import { getFrameOption, type PlayerIdentity } from '../game/playerIdentity';
import { ProfileAvatarGlyph } from './ProfileModal';
import {
  CHARACTERS,
  PASSIVE_SKILLS,
  getCharacterById,
  getPassiveById,
  type CharacterId,
  type PassiveSkillId,
} from '../game/characters';
import {
  ROYALE_SLOTS,
  SPIN_COST_1,
  SPIN_COST_5,
  getEquippedSkinDef,
  getNextSkinUpgradeCost,
  getSkinsForWeapon,
  hasWeaponSkin,
  isSkinOwned,
  type RoyaleReward,
} from '../game/skins';
import type {
  DifficultyMode,
  GameMode,
  HudSnapshot,
  SurvivalTeamSize,
  WeaponId,
} from '../game/types';

type LobbyTab = 'home' | 'characters' | 'armory' | 'royale';
type WeaponFilter = 'all' | 'smg' | 'ar' | 'sg' | 'sr';

const WEAPON_IDS: WeaponId[] = ['mp40', 'ump', 'mp5', 'ak47', 'scar', 'm1887', 'm1014', 'awm'];
const WEAPON_GROUP: Record<WeaponId, Exclude<WeaponFilter, 'all'>> = {
  mp40: 'smg',
  ump: 'smg',
  mp5: 'smg',
  ak47: 'ar',
  scar: 'ar',
  m1887: 'sg',
  m1014: 'sg',
  awm: 'sr',
};

function CharacterIcon({ id, className }: { id: CharacterId; className?: string }) {
  if (id === 'flash') return <Zap className={className} />;
  if (id === 'medic') return <HeartPulse className={className} />;
  if (id === 'iron' || id === 'chrono') return <Shield className={className} />;
  if (id === 'phantom') return <Sparkles className={className} />;
  return <Crosshair className={className} />;
}

function rankTierLabel(totalBooyahs: number): string {
  if (totalBooyahs >= 10) return 'Huyền Thoại';
  if (totalBooyahs >= 5) return 'Cao Thủ';
  if (totalBooyahs >= 2) return 'Kim Cương';
  return 'Bạch Kim';
}

interface LobbyOverlayProps {
  snap: HudSnapshot;
  identity: PlayerIdentity;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onStart: () => void;
  onSetMode: (mode: GameMode) => void;
  onSetSurvivalTeamSize: (size: SurvivalTeamSize) => void;
  onSetDifficulty: (mode: DifficultyMode) => void;
  onSelectCharacter: (id: CharacterId) => void;
  onSetPassive: (slotIndex: 0 | 1, id: PassiveSkillId) => void;
  onSpinRoyale: (count: 1 | 5) => { ok: boolean; rewards: RoyaleReward[]; reason?: string };
  onPreviewWeapon: (weaponId: WeaponId) => void;
  onArmoryInspect: (active: boolean) => void;
  onPreviewLevel: (level: number | null) => void;
  onRotateArmory: (dx: number) => void;
  onUpgradeSkin: (weaponId: WeaponId) => void;
  onEquipSkin: (weaponId: WeaponId, skinId: string) => void;
  onOpenSettings: () => void;
  onOpenProfile: () => void;
}

const WHEEL_CONIC = (() => {
  const step = 360 / ROYALE_SLOTS.length;
  return `conic-gradient(${ROYALE_SLOTS.map(
    (s, i) => `${s.color} ${(i * step).toFixed(2)}deg ${((i + 1) * step).toFixed(2)}deg`
  ).join(', ')})`;
})();

export function LobbyOverlay({
  snap,
  identity,
  isFullscreen,
  onToggleFullscreen,
  onStart,
  onSetMode,
  onSetSurvivalTeamSize,
  onSetDifficulty,
  onSelectCharacter,
  onSetPassive,
  onSpinRoyale,
  onPreviewWeapon,
  onArmoryInspect,
  onPreviewLevel,
  onRotateArmory,
  onUpgradeSkin,
  onEquipSkin,
  onOpenSettings,
  onOpenProfile,
}: LobbyOverlayProps) {
  const [tab, setTab] = useState<LobbyTab>('home');
  const [skillSubTab, setSkillSubTab] = useState<'active' | 'passive'>('active');
  const [selectedPassiveSlot, setSelectedPassiveSlot] = useState<0 | 1>(0);
  const [weaponFilter, setWeaponFilter] = useState<WeaponFilter>('all');
  const [selectedWeapon, setSelectedWeapon] = useState<WeaponId>('ak47');
  const [previewLevel, setPreviewLevel] = useState<number | null>(null);
  const [dragLastX, setDragLastX] = useState<number | null>(null);

  // Lucky Royale wheel state
  const [wheelAngle, setWheelAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [lastRewards, setLastRewards] = useState<RoyaleReward[]>([]);
  const [royaleHistory, setRoyaleHistory] = useState<RoyaleReward[]>([]);
  const [royaleNotice, setRoyaleNotice] = useState<string | null>(null);
  const spinTimerRef = useRef<number>(0);

  const activeChar = getCharacterById(snap.selectedCharacterId);
  const passiveA = getPassiveById(snap.equippedPassives[0]);
  const passiveB = getPassiveById(snap.equippedPassives[1]);
  const filteredWeapons =
    weaponFilter === 'all' ? WEAPON_IDS : WEAPON_IDS.filter((w) => WEAPON_GROUP[w] === weaponFilter);
  const rankTier = rankTierLabel(snap.bestStats.totalBooyahs);

  const switchTab = (next: LobbyTab) => {
    setTab(next);
    if (next === 'armory') {
      onPreviewWeapon(selectedWeapon);
      onArmoryInspect(true);
    } else {
      onArmoryInspect(false);
      setPreviewLevel(null);
      onPreviewLevel(null);
    }
  };

  const handleSelectWeapon = (id: WeaponId) => {
    setSelectedWeapon(id);
    setPreviewLevel(null);
    onPreviewLevel(null);
    onPreviewWeapon(id);
  };

  const handlePreviewLv = (lv: number | null) => {
    setPreviewLevel(lv);
    onPreviewLevel(lv);
  };

  const handleSpin = (count: 1 | 5) => {
    if (spinning) return;
    const res = onSpinRoyale(count);
    if (!res.ok) {
      setRoyaleNotice(`Cần ${count === 5 ? SPIN_COST_5 : SPIN_COST_1} Xu để quay!`);
      return;
    }
    setRoyaleNotice(null);
    setSpinning(true);
    const target = res.rewards[res.rewards.length - 1];
    const sliceDeg = 360 / ROYALE_SLOTS.length;
    const targetCenterDeg = target.slotIndex * sliceDeg + sliceDeg / 2;
    const desiredMod = (360 - targetCenterDeg) % 360;
    const curMod = ((wheelAngle % 360) + 360) % 360;
    const delta = ((desiredMod - curMod) + 360) % 360;
    const fullSpins = count === 5 ? 6 : 4;
    setWheelAngle((prev) => prev + fullSpins * 360 + delta);
    window.clearTimeout(spinTimerRef.current);
    spinTimerRef.current = window.setTimeout(() => {
      setSpinning(false);
      setLastRewards(res.rewards);
      setRoyaleHistory((prev) => [...res.rewards, ...prev].slice(0, 8));
    }, 1500);
  };

  const activeSkinDef = getEquippedSkinDef(snap.profile, selectedWeapon);
  const selectedWeaponSkins = getSkinsForWeapon(selectedWeapon);
  const activeWeaponHasSkin = hasWeaponSkin(snap.profile, selectedWeapon);
  const ownedSelectedLv = snap.profile.skinLevels[selectedWeapon] ?? 0;
  const activeSkinLv = previewLevel ?? ownedSelectedLv;
  const displaySpecLv = activeSkinLv > 0 ? activeSkinLv : 1;
  const activeSkinSpec =
    activeSkinDef.levels[Math.max(0, Math.min(activeSkinDef.levels.length - 1, displaySpecLv - 1))];

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between gap-2 p-2 sm:p-3 select-none overflow-hidden"
      style={{
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
      }}
    >
      {/* Subtle side vignette so text & 3D hero both pop sharply (no backdrop-blur!) */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            tab === 'armory'
              ? 'radial-gradient(circle at 60% 48%, rgba(8,14,22,0.06) 0%, rgba(6,10,18,0.62) 72%)'
              : 'linear-gradient(90deg, rgba(8,14,22,0.58) 0%, rgba(8,14,22,0.08) 38%, rgba(8,14,22,0.08) 65%, rgba(8,14,22,0.52) 100%)',
        }}
      />

      {/* Interactive 360° Drag Zone behind Armory gun showcase */}
      {tab === 'armory' && (
        <div
          className="pointer-events-auto fixed inset-0 -z-0 cursor-grab active:cursor-grabbing"
          onPointerDown={(e) => {
            setDragLastX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (dragLastX === null) return;
            onRotateArmory(e.clientX - dragLastX);
            setDragLastX(e.clientX);
          }}
          onPointerUp={() => setDragLastX(null)}
          onPointerLeave={() => setDragLastX(null)}
        />
      )}

      {/* TOP BAR */}
      <div className="relative z-10 flex shrink-0 items-start justify-between gap-2">
        {/* Top-Left Clickable Player Profile Plate */}
        {(() => {
          const frame = getFrameOption(identity.frameId);
          return (
            <button
              type="button"
              data-testid="open-profile-btn"
              onClick={onOpenProfile}
              title="Chỉnh sửa hồ sơ"
              className="pointer-events-auto group flex cursor-pointer items-center gap-2 sm:gap-3 rounded-lg border px-2 sm:px-3 py-1.5 sm:py-2 text-left shadow-xl min-w-0 transition-colors hover:brightness-110"
              style={{
                backgroundColor: 'rgba(12, 20, 30, 0.9)',
                borderColor: `${frame.borderHex}99`,
              }}
            >
              <div
                className="relative flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-md border-2"
                style={{ borderColor: frame.borderHex, backgroundColor: frame.bgHex }}
              >
                <ProfileAvatarGlyph
                  id={identity.avatarId}
                  className="h-4 w-4 sm:h-5 sm:w-5"
                  style={{ color: frame.textHex }}
                />
                <span
                  className="absolute -right-1 -bottom-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#0b131c]"
                  style={{ backgroundColor: frame.borderHex }}
                >
                  <Edit3 className="h-2 w-2 text-[#0b131c]" />
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span
                    data-testid="lobby-nickname"
                    className="font-display text-xs sm:text-base font-bold tracking-wide text-white whitespace-nowrap truncate max-w-[125px] sm:max-w-[180px]"
                  >
                    {identity.nickname}
                  </span>
                  <span
                    className="hidden sm:inline rounded px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap"
                    style={{ backgroundColor: frame.bgHex, color: frame.textHex }}
                  >
                    {rankTier}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] text-white/75 font-num whitespace-nowrap">
                  <span>{snap.bestStats.totalBooyahs} BOOYAH</span>
                  <span className="text-white/30">·</span>
                  <span>{snap.bestStats.totalKills} Hạ</span>
                  <span className="text-white/30 hidden sm:inline">·</span>
                  <span className="hidden sm:inline text-amber-300">{activeChar.name}</span>
                </div>
              </div>
            </button>
          );
        })()}

        {/* Top-Right Coin Currency + Fullscreen + Settings */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            className="flex items-center gap-1.5 sm:gap-2 rounded-lg border border-[#f5c451]/60 px-2 sm:px-3 py-1.5 sm:py-2 shadow-lg whitespace-nowrap"
            style={{ backgroundColor: 'rgba(30, 22, 8, 0.9)' }}
            aria-label={`Xu hiện có: ${snap.profile.gold}`}
          >
            <span
              className="h-3 w-3 sm:h-3.5 sm:w-3.5 rounded-full bg-[#fde047] ring-2 ring-[#b45309]"
              aria-hidden="true"
            />
            <span className="font-num text-xs sm:text-sm font-bold text-[#fde047]" data-testid="lobby-gold">
              {snap.profile.gold}
            </span>
            <span className="text-[11px] font-semibold text-amber-200/80 hidden sm:inline">Xu</span>
          </div>

          <button
            type="button"
            onClick={onToggleFullscreen}
            data-testid="fullscreen-btn"
            aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình ngang'}
            title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            className="flex cursor-pointer items-center justify-center rounded-lg border border-white/25 px-2 sm:px-2.5 py-1.5 sm:py-2 text-xs font-bold text-white shadow-lg transition-colors hover:border-[#fde047] hover:bg-[#162738]"
            style={{ backgroundColor: 'rgba(12, 20, 30, 0.88)' }}
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4 text-amber-300" /> : <Maximize2 className="h-4 w-4 text-amber-300" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            data-testid="open-settings-btn"
            aria-label="Cài đặt"
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/25 px-2 sm:px-3 py-1.5 sm:py-2 text-xs font-bold text-white shadow-lg transition-colors hover:border-[#38bdf8] hover:bg-[#162738] whitespace-nowrap"
            style={{ backgroundColor: 'rgba(12, 20, 30, 0.88)' }}
          >
            <Settings className="h-4 w-4 text-sky-300" />
            <span className="hidden sm:inline">Cài đặt</span>
          </button>
        </div>
      </div>

      {/* MIDDLE ROW: Left Nav Rail + Active Drawer + Right Hero/Gun Showcase Tag */}
      <div className="relative z-10 flex min-h-0 flex-1 items-center justify-between gap-4 py-1 overflow-hidden">
        <div className="pointer-events-auto flex h-full min-h-0 items-stretch gap-2.5 overflow-hidden">
          {/* Left Vertical Nav Rail */}
          <nav
            aria-label="Menu sảnh chờ"
            className="flex shrink-0 self-start flex-col gap-1 rounded-lg border border-white/15 p-1 shadow-xl"
            style={{ backgroundColor: 'rgba(10, 17, 26, 0.88)' }}
          >
            <button
              type="button"
              onClick={() => switchTab('home')}
              className={`flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-left text-xs font-bold transition-colors whitespace-nowrap ${
                tab === 'home'
                  ? 'bg-[#f59e0b] text-[#0d141b]'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>Sảnh chờ</span>
            </button>
            <button
              type="button"
              onClick={() => switchTab('characters')}
              data-testid="tab-characters"
              className={`flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-left text-xs font-bold transition-colors whitespace-nowrap ${
                tab === 'characters'
                  ? 'bg-[#f59e0b] text-[#0d141b]'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Nhân vật</span>
            </button>
            <button
              type="button"
              onClick={() => switchTab('armory')}
              data-testid="tab-armory"
              className={`flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-left text-xs font-bold transition-colors whitespace-nowrap ${
                tab === 'armory'
                  ? 'bg-[#f59e0b] text-[#0d141b]'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Swords className="h-3.5 w-3.5" />
              <span>Kho súng</span>
            </button>
            <button
              type="button"
              onClick={() => switchTab('royale')}
              data-testid="tab-royale"
              className={`flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-left text-xs font-bold transition-colors whitespace-nowrap ${
                tab === 'royale'
                  ? 'bg-[#f59e0b] text-[#0d141b]'
                  : 'text-white/80 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Disc3 className="h-3.5 w-3.5" />
              <span>Vòng quay</span>
            </button>
          </nav>

          {/* Expandable Character & 3-Slot Skill Loadout Drawer */}
          {tab === 'characters' && (
            <div
              className="w-[270px] sm:w-[328px] max-h-full overflow-y-auto rounded-lg border border-white/20 p-2.5 shadow-2xl"
              style={{ backgroundColor: 'rgba(10, 17, 26, 0.94)' }}
            >
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-display text-base font-bold tracking-wide text-white">
                  3 Ô Kỹ Năng Nhân Vật
                </h2>
                <span className="text-[10px] font-bold text-amber-300">1 Chủ động · 2 Bị động</span>
              </div>

              {/* 3-Slot Equipped Loadout Bar */}
              <div className="mb-2.5 grid grid-cols-3 gap-1.5" data-testid="skill-slot-bar">
                <button
                  type="button"
                  onClick={() => setSkillSubTab('active')}
                  className={`cursor-pointer rounded border p-1.5 text-left transition-colors ${
                    skillSubTab === 'active'
                      ? 'border-[#fde047] bg-[#f59e0b]/20'
                      : 'border-white/20 bg-white/5 hover:border-white/40'
                  }`}
                >
                  <div className="text-[9px] font-bold uppercase text-amber-300">Ô 1 · Chủ động</div>
                  <div className="mt-0.5 truncate text-[11px] font-bold text-white">{activeChar.name}</div>
                  <div className="truncate text-[9px] text-white/70">{activeChar.skill.name}</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPassiveSlot(0);
                    setSkillSubTab('passive');
                  }}
                  className={`cursor-pointer rounded border p-1.5 text-left transition-colors ${
                    skillSubTab === 'passive' && selectedPassiveSlot === 0
                      ? 'border-[#38bdf8] bg-sky-500/20'
                      : 'border-white/20 bg-white/5 hover:border-white/40'
                  }`}
                >
                  <div className="text-[9px] font-bold uppercase text-sky-300">Ô 2 · Bị động</div>
                  <div className="mt-0.5 truncate text-[11px] font-bold text-white">{passiveA.name}</div>
                  <div className="truncate text-[9px] text-white/70">Đang lắp</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPassiveSlot(1);
                    setSkillSubTab('passive');
                  }}
                  className={`cursor-pointer rounded border p-1.5 text-left transition-colors ${
                    skillSubTab === 'passive' && selectedPassiveSlot === 1
                      ? 'border-[#a78bfa] bg-violet-500/20'
                      : 'border-white/20 bg-white/5 hover:border-white/40'
                  }`}
                >
                  <div className="text-[9px] font-bold uppercase text-violet-300">Ô 3 · Bị động</div>
                  <div className="mt-0.5 truncate text-[11px] font-bold text-white">{passiveB.name}</div>
                  <div className="truncate text-[9px] text-white/70">Đang lắp</div>
                </button>
              </div>

              {/* Sub-Tab Toggle */}
              <div className="mb-2 grid grid-cols-2 gap-1 rounded-md border border-white/15 bg-black/40 p-0.5">
                <button
                  type="button"
                  onClick={() => setSkillSubTab('active')}
                  className={`cursor-pointer rounded py-1 text-[11px] font-bold transition-colors ${
                    skillSubTab === 'active'
                      ? 'bg-[#f59e0b] text-[#0d141b]'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  Chủ động ({CHARACTERS.length})
                </button>
                <button
                  type="button"
                  data-testid="subtab-passive"
                  onClick={() => setSkillSubTab('passive')}
                  className={`cursor-pointer rounded py-1 text-[11px] font-bold transition-colors ${
                    skillSubTab === 'passive'
                      ? 'bg-[#38bdf8] text-[#0d141b]'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  Bị động ({PASSIVE_SKILLS.length})
                </button>
              </div>

              {skillSubTab === 'active' ? (
                <div className="flex flex-col gap-1.5">
                  {CHARACTERS.map((char) => {
                    const selected = char.id === snap.selectedCharacterId;
                    return (
                      <button
                        key={char.id}
                        type="button"
                        data-testid={`char-${char.id}`}
                        onClick={() => onSelectCharacter(char.id)}
                        className={`cursor-pointer rounded-md border p-2 text-left transition-colors ${
                          selected
                            ? 'border-[#f59e0b] bg-[#f59e0b]/15'
                            : 'border-white/15 bg-white/5 hover:border-white/35'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <CharacterIcon id={char.id} className="h-4 w-4 text-[#fde047]" />
                            <span className="font-display text-sm font-bold text-white">
                              {char.name}
                            </span>
                          </div>
                          <span className="text-[10px] font-bold text-sky-300 whitespace-nowrap">
                            {char.skill.cooldown}s
                          </span>
                        </div>
                        <div className="mt-0.5 text-xs font-semibold text-[#fde047]">
                          {char.skill.name}
                        </div>
                        <p className="mt-0.5 text-[10px] leading-snug text-white/75">
                          {char.skill.shortDesc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <div className="text-[10px] text-sky-200/90">
                    Đang chọn lắp vào <span className="font-bold">Ô {selectedPassiveSlot + 2}</span> (bấm ô phía trên để đổi).
                  </div>
                  {PASSIVE_SKILLS.map((ps) => {
                    const inSlot0 = snap.equippedPassives[0] === ps.id;
                    const inSlot1 = snap.equippedPassives[1] === ps.id;
                    const equipped = inSlot0 || inSlot1;
                    return (
                      <button
                        key={ps.id}
                        type="button"
                        data-testid={`passive-${ps.id}`}
                        onClick={() => onSetPassive(selectedPassiveSlot, ps.id)}
                        className={`cursor-pointer rounded-md border p-2 text-left transition-colors ${
                          equipped
                            ? 'bg-white/10'
                            : 'border-white/15 bg-white/5 hover:border-white/35'
                        }`}
                        style={equipped ? { borderColor: ps.accentHex } : undefined}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: ps.accentHex }}
                            />
                            <span className="font-display text-sm font-bold text-white">
                              {ps.name}
                            </span>
                          </div>
                          {equipped && (
                            <span className="rounded bg-white/15 px-1.5 py-0.5 text-[9px] font-bold text-[#fde047]">
                              {inSlot0 ? 'Ô 2' : 'Ô 3'}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[10px] leading-snug text-white/75">
                          {ps.shortDesc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Expandable Free Fire Lucky Royale Evo Skin Wheel */}
          {tab === 'royale' && (
            <div
              className="w-[min(78vw,468px)] max-h-full overflow-y-auto rounded-lg border border-[#f5c451]/60 p-2.5 shadow-2xl"
              style={{ backgroundColor: 'rgba(10, 16, 26, 0.95)' }}
              data-testid="royale-panel"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold tracking-wide text-[#fde047]">
                    Vòng Quay Skin Evo
                  </h2>
                  <div className="text-[10px] text-white/70">
                    Chơi trận kiếm Xu · Quay mở &amp; nâng cấp skin súng!
                  </div>
                </div>
                <span className="rounded border border-amber-400/50 bg-amber-500/15 px-2 py-0.5 font-num text-xs font-bold text-[#fde047] whitespace-nowrap">
                  {snap.profile.gold} Xu
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-3">
                {/* Spinning Conic Wheel */}
                <div className="relative h-36 w-36 shrink-0">
                  {/* Top pointer triangle */}
                  <div
                    className="pointer-events-none absolute left-1/2 -top-1.5 z-20 -translate-x-1/2"
                    style={{
                      width: 0,
                      height: 0,
                      borderLeft: '9px solid transparent',
                      borderRight: '9px solid transparent',
                      borderTop: '14px solid #fde047',
                    }}
                  />
                  <div
                    className="relative h-full w-full rounded-full border-4 border-[#fde047] shadow-2xl"
                    style={{
                      background: WHEEL_CONIC,
                      transform: `rotate(${wheelAngle}deg)`,
                      transition: spinning
                        ? 'transform 1.45s cubic-bezier(0.14, 0.88, 0.24, 1)'
                        : 'transform 0.3s ease-out',
                    }}
                  >
                    {ROYALE_SLOTS.map((slot, i) => {
                      const deg = i * (360 / ROYALE_SLOTS.length) + 360 / ROYALE_SLOTS.length / 2;
                      return (
                        <div
                          key={slot.id}
                          className="pointer-events-none absolute inset-0 flex justify-center pt-2"
                          style={{ transform: `rotate(${deg}deg)` }}
                        >
                          <span
                            className="text-[9px] font-bold tracking-tight whitespace-nowrap hud-shadow"
                            style={{ color: slot.accent }}
                          >
                            {slot.shortLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  {/* Center Hub */}
                  <div
                    className="absolute left-1/2 top-1/2 z-10 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#fde047] text-[10px] font-bold text-[#fde047] shadow-lg"
                    style={{ backgroundColor: '#0b121c' }}
                  >
                    EVO
                  </div>
                </div>

                {/* Controls + Results */}
                <div className="flex flex-1 flex-col gap-2 w-full min-w-0">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="spin-1-btn"
                      disabled={spinning}
                      onClick={() => handleSpin(1)}
                      className="cursor-pointer rounded-md border border-[#fde047] bg-[#f59e0b] px-2 py-2 text-center text-[#0d141b] transition-colors hover:bg-[#fbbf24] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <div className="font-display text-xs font-bold whitespace-nowrap">QUAY x1</div>
                      <div className="font-num text-[10px] font-bold">{SPIN_COST_1} Xu</div>
                    </button>
                    <button
                      type="button"
                      data-testid="spin-5-btn"
                      disabled={spinning}
                      onClick={() => handleSpin(5)}
                      className="cursor-pointer rounded-md border border-cyan-300 bg-cyan-500 px-2 py-2 text-center text-[#07111c] transition-colors hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <div className="font-display text-xs font-bold whitespace-nowrap">QUAY x5</div>
                      <div className="font-num text-[10px] font-bold">{SPIN_COST_5} Xu</div>
                    </button>
                  </div>

                  {snap.profile.gold < SPIN_COST_1 && !royaleNotice && !spinning && (
                    <div
                      data-testid="royale-low-coin-hint"
                      className="rounded border border-sky-400/40 bg-sky-500/10 px-2 py-1 text-[10px] font-semibold text-sky-200"
                    >
                      Chơi trận để kiếm thêm Xu quay skin!
                    </div>
                  )}

                  {royaleNotice && (
                    <div className="rounded border border-red-400/60 bg-red-500/15 px-2 py-1 text-[10px] font-bold text-red-200">
                      {royaleNotice}
                    </div>
                  )}

                  {spinning && (
                    <div className="rounded border border-amber-400/50 bg-amber-500/10 px-2 py-1.5 text-center text-[11px] font-bold text-[#fde047]">
                      Đang quay vận may...
                    </div>
                  )}

                  {!spinning && lastRewards.length > 0 && (
                    <div
                      data-testid="royale-rewards"
                      className="rounded border border-amber-400/50 bg-black/45 p-2"
                    >
                      <div className="mb-1 text-[10px] font-bold uppercase text-amber-300">
                        Kết quả vừa quay
                      </div>
                      <div className="flex flex-col gap-1">
                        {lastRewards.map((rw, idx) => (
                          <div
                            key={`${rw.slotId}_${idx}`}
                            className={`text-[11px] font-bold ${
                              rw.isJackpot ? 'text-[#fde047]' : 'text-sky-200'
                            }`}
                          >
                            • {rw.label}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {royaleHistory.length > 0 && (
                    <div className="text-[9px] text-white/60">
                      Lịch sử: {royaleHistory.slice(0, 3).map((r) => r.label).join(' · ')}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Expandable Free Fire Evo Weapon Lab Drawer */}
          {tab === 'armory' && (
            <div
              data-testid="armory-drawer"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerMove={(e) => e.stopPropagation()}
              onTouchMove={(e) => e.stopPropagation()}
              onWheel={(e) => e.stopPropagation()}
              className="pointer-events-auto block h-full min-h-0 w-[264px] sm:w-[316px] max-h-full overflow-y-auto overscroll-contain touch-pan-y rounded-lg border border-white/20 p-2.5 pb-6 shadow-2xl"
              style={{
                backgroundColor: 'rgba(10, 17, 26, 0.94)',
                WebkitOverflowScrolling: 'touch',
              }}
            >
              <div className="mb-2 flex shrink-0 items-center justify-between">
                <h2 className="font-display text-base font-bold tracking-wide text-white">
                  Kho Súng Tiến Hóa
                </h2>
                <span className="text-[10px] font-bold text-[#fde047]">Lướt xem · Kéo xoay 360°</span>
              </div>

              {/* Preview Level Selector (Lv1 - Lv4) */}
              <div className="mb-2.5 flex items-center justify-between gap-1 rounded-md border border-white/15 bg-black/40 p-1">
                <span className="pl-1.5 text-[10px] font-bold text-white/70 whitespace-nowrap">
                  Xem thử
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4].map((lv) => {
                    const ownedLv = snap.profile.skinLevels[selectedWeapon] ?? 0;
                    const active = activeSkinLv === lv;
                    return (
                      <button
                        key={lv}
                        type="button"
                        data-testid={`preview-lv-${lv}`}
                        onClick={() => handlePreviewLv(lv === ownedLv ? null : lv)}
                        className={`cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold transition-colors whitespace-nowrap ${
                          active
                            ? 'text-[#0d141b]'
                            : 'bg-white/10 text-white/75 hover:bg-white/20'
                        }`}
                        style={active ? { backgroundColor: activeSkinDef.uiAccent } : undefined}
                      >
                        Lv{lv}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Skin Variant Selector (locked until unlocked via Lucky Royale) */}
              {selectedWeaponSkins.length > 1 && (
                <div className="mb-2.5 rounded-md border border-white/15 bg-black/40 p-2">
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-[10px] font-bold tracking-wide text-white/80">
                      Chọn skin ({selectedWeaponSkins.length} mẫu)
                    </span>
                    <span
                      className="text-[10px] font-bold"
                      style={{ color: activeWeaponHasSkin ? activeSkinDef.uiAccent : '#94a3b8' }}
                    >
                      {activeWeaponHasSkin ? activeSkinDef.shortTitle : 'Chưa mở khóa'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedWeaponSkins.map((sk) => {
                      const owned = isSkinOwned(snap.profile, selectedWeapon, sk.id);
                      const isEquipped = activeWeaponHasSkin && activeSkinDef.id === sk.id;
                      return (
                        <button
                          key={sk.id}
                          type="button"
                          disabled={!owned}
                          data-testid={`equip-skin-${sk.id}`}
                          onClick={() => {
                            if (owned) onEquipSkin(selectedWeapon, sk.id);
                          }}
                          className={`flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-bold transition-colors whitespace-nowrap ${
                            !owned
                              ? 'cursor-not-allowed border-white/10 bg-white/5 text-white/40'
                              : isEquipped
                                ? 'cursor-pointer bg-white/15 text-white'
                                : 'cursor-pointer border-white/15 bg-white/5 text-white/75 hover:border-white/35 hover:text-white'
                          }`}
                          style={isEquipped ? { borderColor: sk.uiAccent } : undefined}
                        >
                          {owned ? (
                            <span
                              className="h-2.5 w-2.5 rounded-full border border-white/40"
                              style={{ backgroundColor: sk.uiAccent }}
                            />
                          ) : (
                            <Lock className="h-2.5 w-2.5 text-white/45" />
                          )}
                          <span>{sk.shortTitle}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Weapon Category Filter Chips (8 weapons total) */}
              <div className="mb-2 flex flex-wrap gap-1">
                {(
                  [
                    { id: 'all', label: 'Tất cả (8)' },
                    { id: 'smg', label: 'Tiểu liên' },
                    { id: 'ar', label: 'Trường' },
                    { id: 'sg', label: 'Shotgun' },
                    { id: 'sr', label: 'Tỉa' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setWeaponFilter(f.id)}
                    className={`cursor-pointer rounded px-2 py-0.5 text-[10px] font-bold transition-colors whitespace-nowrap ${
                      weaponFilter === f.id
                        ? 'bg-[#f59e0b] text-[#0d141b]'
                        : 'bg-white/10 text-white/75 hover:bg-white/20'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-2">
                {filteredWeapons.map((wid) => {
                  const def = getEquippedSkinDef(snap.profile, wid);
                  const lv = snap.profile.skinLevels[wid] ?? 0;
                  const unlocked = hasWeaponSkin(snap.profile, wid);
                  const spec =
                    unlocked
                      ? def.levels[Math.max(0, Math.min(def.levels.length - 1, lv - 1))]
                      : null;
                  const nextCost = unlocked ? getNextSkinUpgradeCost(wid, lv) : null;
                  const nextSpec =
                    unlocked && nextCost !== null
                      ? def.levels[Math.min(def.levels.length - 1, lv)]
                      : null;
                  const canAfford = nextCost !== null && snap.profile.gold >= nextCost;
                  const isPreview = selectedWeapon === wid;

                  return (
                    <div
                      key={wid}
                      onClick={() => handleSelectWeapon(wid)}
                      className={`cursor-pointer rounded-md border p-2.5 transition-colors ${
                        isPreview
                          ? 'bg-white/10'
                          : 'border-white/15 bg-white/5 hover:border-white/30'
                      }`}
                      style={
                        isPreview
                          ? { borderColor: unlocked ? def.uiAccent : '#94a3b8' }
                          : undefined
                      }
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {unlocked ? (
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: def.uiAccent }}
                            />
                          ) : (
                            <Lock className="h-3.5 w-3.5 text-white/50" />
                          )}
                          <span className="font-display text-sm font-bold text-white">
                            {unlocked ? def.name : `${wid.toUpperCase()} (Mặc định)`}
                          </span>
                        </div>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap ${
                            unlocked ? 'text-white' : 'text-amber-200/80'
                          }`}
                          style={{
                            backgroundColor: unlocked
                              ? 'rgba(255,255,255,0.12)'
                              : 'rgba(245,158,11,0.16)',
                          }}
                        >
                          {unlocked ? `Cấp ${lv}/4` : 'Chưa sở hữu'}
                        </span>
                      </div>

                      {/* Evo Level Bar */}
                      <div className="mt-1.5 grid grid-cols-4 gap-1">
                        {[1, 2, 3, 4].map((step) => (
                          <div
                            key={step}
                            className="h-1.5 rounded-sm"
                            style={{
                              backgroundColor:
                                unlocked && step <= lv
                                  ? def.uiAccent
                                  : 'rgba(255,255,255,0.14)',
                            }}
                          />
                        ))}
                      </div>

                      <div
                        className={`mt-1.5 text-[10px] font-semibold ${
                          unlocked ? 'text-amber-200' : 'text-white/60'
                        }`}
                      >
                        {unlocked && spec
                          ? spec.perkLabel
                          : 'Chưa có skin · Quay Vòng Quay để mở khóa'}
                      </div>

                      {/* Upgrade or Go-to-Wheel Action */}
                      <div className="mt-2 flex items-center justify-between gap-2">
                        {!unlocked ? (
                          <>
                            <span className="text-[10px] text-white/55 truncate">
                              Kiếm Xu sau trận rồi quay skin
                            </span>
                            <button
                              type="button"
                              data-testid={`spin-for-${wid}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                switchTab('royale');
                              }}
                              className="flex cursor-pointer items-center gap-1 rounded bg-[#f59e0b] px-2.5 py-1 text-[11px] font-bold text-[#0d141b] transition-colors hover:bg-[#fbbf24] whitespace-nowrap"
                            >
                              <Disc3 className="h-3 w-3" />
                              <span>Quay skin</span>
                            </button>
                          </>
                        ) : (
                          <>
                            <span className="text-[10px] text-white/65 truncate">
                              {nextSpec
                                ? `Lên Cấp ${lv + 1}: ${nextSpec.perkTags.slice(0, 2).join(' · ')}`
                                : 'Đã mở full đặc quyền'}
                            </span>
                            {nextCost !== null ? (
                              <button
                                type="button"
                                disabled={!canAfford}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUpgradeSkin(wid);
                                }}
                                data-testid={`upgrade-${wid}`}
                                className={`flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                                  canAfford
                                    ? 'cursor-pointer bg-[#f59e0b] text-[#0d141b] hover:bg-[#fbbf24]'
                                    : 'cursor-not-allowed bg-white/10 text-white/40'
                                }`}
                              >
                                <Sparkles className="h-3 w-3" />
                                <span>Nâng ({nextCost})</span>
                              </button>
                            ) : (
                              <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300 whitespace-nowrap">
                                MAX
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Side Brand Mark OR Active Evo Gun Spec Card */}
        {tab === 'armory' ? (
          <div
            className="hidden md:flex flex-col items-end self-start mt-1 max-w-[295px] rounded-lg border p-3 text-right shadow-2xl pointer-events-none"
            style={{
              backgroundColor: 'rgba(10, 17, 26, 0.88)',
              borderColor: activeWeaponHasSkin || previewLevel !== null ? activeSkinDef.uiAccent : '#64748b',
            }}
          >
            {previewLevel === null && !activeWeaponHasSkin ? (
              <>
                <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-slate-300">
                  Mặc định · Chưa có skin
                </span>
                <h2 className="font-display text-2xl font-bold leading-tight text-white">
                  {selectedWeapon.toUpperCase()}
                </h2>
                <p className="mt-1 text-[11px] text-white/75 font-semibold">
                  Chưa tăng chỉ số · Chơi trận kiếm Xu và quay Vòng Quay để mở skin.
                </p>
              </>
            ) : (
              <>
                <span
                  className="text-[10px] font-bold tracking-[0.2em] uppercase"
                  style={{ color: activeSkinDef.uiAccent }}
                >
                  Súng Tiến Hóa · Cấp {displaySpecLv}/4
                </span>
                <h2 className="font-display text-2xl font-bold leading-tight text-white">
                  {activeSkinDef.name}
                </h2>
                <p className="mt-1 text-[11px] text-amber-200 font-semibold">
                  {activeSkinSpec.perkLabel}
                </p>
                <div className="mt-2.5 flex flex-wrap justify-end gap-1.5">
                  {activeSkinSpec.perkTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded px-2 py-0.5 text-[10px] font-bold text-white border border-white/20"
                      style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
                {previewLevel !== null && (
                  <div className="mt-2 text-[10px] text-sky-300 font-semibold">
                    Đang xem thử hiệu ứng Cấp {previewLevel}
                  </div>
                )}
              </>
            )}
          </div>
        ) : tab === 'royale' ? null : (
          <div className="hidden md:flex flex-col items-end self-start mt-1 text-right pointer-events-none">
            <div className="text-[11px] font-bold tracking-[0.26em] text-[#fde047] hud-shadow uppercase">
              Battle Royale 3D
            </div>
            <h1 className="font-display text-5xl font-bold leading-none tracking-wider text-white hud-stroke">
              FREE FIRE
            </h1>
            <div className="mt-1.5 text-xs font-semibold text-white/90 hud-shadow">
              {activeChar.name} · {activeChar.skill.name}
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM BAR: Controls Hint (home only) + Launch Cluster (compact on drawer tabs) */}
      <div className="relative z-10 flex shrink-0 flex-col-reverse sm:flex-row sm:items-end justify-between gap-2">
        {tab === 'home' ? (
          <p
            className="inline-block w-fit rounded px-2.5 py-1 text-[10px] sm:text-[11px] font-medium text-white/90"
            style={{ backgroundColor: 'rgba(10, 17, 26, 0.72)' }}
          >
            WASD di chuyển · Chuột bắn · Phải ngắm · E kỹ năng · V nhặt/đổi súng · G bom keo · F cứu thương · R nạp đạn
          </p>
        ) : (
          <div className="hidden sm:block" />
        )}

        {/* Bottom-Right Mode + Difficulty + Start CTA */}
        {tab === 'home' ? (
          <div
            className="pointer-events-auto flex flex-col items-stretch sm:items-end gap-1.5 rounded-lg border border-white/20 p-2 shadow-2xl"
            style={{ backgroundColor: 'rgba(10, 17, 26, 0.9)' }}
          >
            <div className="grid grid-cols-2 gap-1.5 w-full sm:w-[270px]">
              <button
                type="button"
                onClick={() => onSetMode('survival')}
                data-testid="mode-survival"
                className={`cursor-pointer rounded-md border px-2.5 py-2 text-center transition-colors ${
                  snap.mode === 'survival'
                    ? 'border-[#fde047] bg-[#f59e0b]/25 text-[#fde047]'
                    : 'border-white/15 bg-white/5 text-white/80 hover:border-white/35'
                }`}
              >
                <div className="font-display text-xs font-bold whitespace-nowrap">SINH TỒN</div>
                <div className="text-[10px] text-white/70 whitespace-nowrap">
                  {snap.survivalTeamSize === 1
                    ? 'Solo · Vòng bo'
                    : snap.survivalTeamSize === 2
                      ? 'Team 2 · Vòng bo'
                      : 'Team 4 · Vòng bo'}
                </div>
              </button>
              <button
                type="button"
                onClick={() => onSetMode('clash')}
                data-testid="mode-clash"
                className={`cursor-pointer rounded-md border px-2.5 py-2 text-center transition-colors ${
                  snap.mode === 'clash'
                    ? 'border-[#38bdf8] bg-[#0284c7]/30 text-sky-200'
                    : 'border-white/15 bg-white/5 text-white/80 hover:border-white/35'
                }`}
              >
                <div className="font-display text-xs font-bold whitespace-nowrap">ĐỐI KHÁNG</div>
                <div className="text-[10px] text-white/70 whitespace-nowrap">4v4 · Chạm 3 thắng</div>
              </button>
            </div>

            {snap.mode === 'survival' && (
              <div className="grid grid-cols-3 gap-1 w-full sm:w-[270px] rounded-md border border-white/15 bg-white/5 p-0.5">
                {(
                  [
                    { size: 1 as SurvivalTeamSize, label: 'Solo' },
                    { size: 2 as SurvivalTeamSize, label: 'Team 2' },
                    { size: 4 as SurvivalTeamSize, label: 'Team 4' },
                  ]
                ).map(({ size, label }) => (
                  <button
                    key={size}
                    type="button"
                    data-testid={`team-size-${size}`}
                    onClick={() => onSetSurvivalTeamSize(size)}
                    className={`cursor-pointer rounded py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                      snap.survivalTeamSize === size
                        ? 'bg-[#38bdf8] text-[#07111c]'
                        : 'text-white/75 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2 w-full sm:w-[270px]">
              <div className="flex rounded-md border border-white/15 p-0.5 bg-white/5">
                <button
                  type="button"
                  onClick={() => onSetDifficulty('normal')}
                  className={`cursor-pointer rounded px-2 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                    snap.difficulty === 'normal'
                      ? 'bg-white/20 text-white'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  Thường
                </button>
                <button
                  type="button"
                  onClick={() => onSetDifficulty('hard')}
                  className={`cursor-pointer rounded px-2 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                    snap.difficulty === 'hard'
                      ? 'bg-red-500/80 text-white'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  Cao thủ
                </button>
              </div>

              <button
                type="button"
                data-start="true"
                onClick={onStart}
                className="font-display flex-1 cursor-pointer rounded-md border-2 border-[#fef08a] bg-[#f59e0b] py-2 text-lg font-bold tracking-wider text-[#0d141b] shadow-lg transition-colors hover:bg-[#fbbf24] whitespace-nowrap"
              >
                BẮT ĐẦU
              </button>
            </div>
          </div>
        ) : (
          <div
            className="pointer-events-auto flex items-center gap-1.5 rounded-lg border border-white/20 p-1.5 shadow-2xl"
            style={{ backgroundColor: 'rgba(10, 17, 26, 0.92)' }}
          >
            <button
              type="button"
              onClick={() => onSetMode('survival')}
              data-testid="mode-survival"
              className={`cursor-pointer rounded border px-2 py-1 text-[10px] font-bold whitespace-nowrap ${
                snap.mode === 'survival'
                  ? 'border-[#fde047] bg-[#f59e0b]/25 text-[#fde047]'
                  : 'border-white/15 bg-white/5 text-white/75'
              }`}
            >
              Sinh tồn
            </button>
            <button
              type="button"
              onClick={() => onSetMode('clash')}
              data-testid="mode-clash"
              className={`cursor-pointer rounded border px-2 py-1 text-[10px] font-bold whitespace-nowrap ${
                snap.mode === 'clash'
                  ? 'border-[#38bdf8] bg-[#0284c7]/30 text-sky-200'
                  : 'border-white/15 bg-white/5 text-white/75'
              }`}
            >
              Đối kháng
            </button>
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="font-display cursor-pointer rounded border border-[#fef08a] bg-[#f59e0b] px-4 py-1 text-sm font-bold tracking-wider text-[#0d141b] whitespace-nowrap hover:bg-[#fbbf24]"
            >
              BẮT ĐẦU
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
