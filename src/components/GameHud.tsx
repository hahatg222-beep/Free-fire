import { useRef } from 'react';
import { Volume2, VolumeX, Pause, RotateCcw, Zap, HeartPulse, Shield, Crosshair, Flame, Sparkles, ArrowLeftRight, Maximize2, Minimize2, Plane, ArrowDown, ShoppingBag, Eye } from 'lucide-react';
import { ARMOR_LEVELS, WEAPONS } from '../game/constants';
import { getCharacterById, getPassiveById } from '../game/characters';
import { getEquippedSkinDef } from '../game/skins';
import type { HudLayoutConfig } from '../game/layout';
import type { HudSnapshot, WeaponId } from '../game/types';
import type { MobileControlState } from '../game/engine';
import { Minimap } from './Minimap';

interface GameHudProps {
  snap: HudSnapshot;
  hudLayout: HudLayoutConfig;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onSelectSlot: (idx: number) => void;
  onReload: () => void;
  onGloo: () => void;
  onMedkit: () => void;
  onSkill: () => void;
  onJump: () => void;
  onToggleCrouch: () => void;
  onToggleProne: () => void;
  onJumpFromPlane: () => void;
  onPickupWeapon: () => void;
  onToggleAds: () => void;
  onBuyClashItem: (
    itemId: WeaponId | 'gloo' | 'medkit' | 'armor1' | 'armor2' | 'armor3'
  ) => void;
  onSkipClashBuy: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onRestart: () => void;
  onMobileInput: (patch: Partial<MobileControlState>) => void;
  onSwipeLook: (dx: number, dy: number) => void;
  onOpenMap: () => void;
  onRevive: () => void;
  onCycleSpectate: () => void;
}

export function GameHud({
  snap,
  hudLayout,
  isFullscreen,
  onToggleFullscreen,
  onSelectSlot,
  onReload,
  onGloo,
  onMedkit,
  onSkill,
  onJump,
  onToggleCrouch,
  onToggleProne,
  onJumpFromPlane,
  onPickupWeapon,
  onToggleAds,
  onBuyClashItem,
  onSkipClashBuy,
  onTogglePause,
  onToggleMute,
  onRestart,
  onMobileInput,
  onSwipeLook,
  onOpenMap,
  onRevive,
  onCycleSpectate,
}: GameHudProps) {
  const activeChar = getCharacterById(snap.selectedCharacterId);
  const passiveA = getPassiveById(snap.equippedPassives[0]);
  const passiveB = getPassiveById(snap.equippedPassives[1]);
  const SkillIcon =
    activeChar.id === 'flash'
      ? Zap
      : activeChar.id === 'medic'
        ? HeartPulse
        : activeChar.id === 'iron' || activeChar.id === 'chrono'
          ? Shield
          : activeChar.id === 'phantom'
            ? Sparkles
            : Crosshair;
  const skillProgressPct =
    snap.skillPhase === 'active'
      ? Math.max(0, Math.min(100, (snap.skillTimer / snap.skillDuration) * 100))
      : snap.skillPhase === 'cooldown'
        ? Math.max(0, Math.min(100, (1 - snap.skillTimer / snap.skillCooldown) * 100))
        : 100;
  const activeWeapon = snap.weapons[snap.activeSlot] ?? snap.weapons[0] ?? null;
  const weaponSpec = activeWeapon ? WEAPONS[activeWeapon.id] : null;
  const activeSkinLv = activeWeapon ? (snap.profile.skinLevels[activeWeapon.id] ?? 1) : 1;
  const activeScopeAccent =
    activeWeapon && weaponSpec && activeSkinLv >= 2
      ? getEquippedSkinDef(snap.profile, activeWeapon.id).uiAccent
      : weaponSpec?.accentHex ?? '#fde047';
  const hasScope = Boolean(weaponSpec && (weaponSpec.id === 'ak47' || weaponSpec.id === 'scar' || weaponSpec.id === 'awm'));
  const isSniperScope = snap.isAds && weaponSpec?.id === 'awm';
  const isRifleScope = snap.isAds && (weaponSpec?.id === 'ak47' || weaponSpec?.id === 'scar');
  const lowHp = snap.hp < 60;
  const hpPct = Math.max(0, Math.min(100, (snap.hp / snap.maxHp) * 100));
  const epPct = Math.max(0, Math.min(100, (snap.ep / snap.maxEp) * 100));
  const armorPct = Math.max(0, Math.min(100, snap.armor));
  const armorSpec = ARMOR_LEVELS[Math.max(0, Math.min(3, snap.armorLevel))] ?? ARMOR_LEVELS[0];
  const armorReductionPct = Math.round(armorSpec.reduction * 100);

  // Independent Pointer-Event tracking for zero-jitter multi-touch (move + fire + look simultaneously)
  const joyPointerRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const lookPointerRef = useRef<{ id: number; x: number; y: number } | null>(null);
  const fireDragLastRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);

  const clampTouchDelta = (d: number) => {
    if (Math.abs(d) < 0.35 || Math.abs(d) > 64) return 0;
    return d;
  };
  const safeCapture = (el: Element, pointerId: number) => {
    try {
      el.setPointerCapture(pointerId);
    } catch {
      // Ignore expired or synthetic pointer IDs cleanly
    }
  };
  const isInPlane = snap.phase === 'plane';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Peripheral storm / low-HP warning vignettes */}
      {snap.inStorm && (
        <div
          className="pointer-events-none fixed inset-0"
          style={{
            boxShadow: 'inset 0 0 90px rgba(14, 165, 233, 0.58)',
          }}
        />
      )}
      {lowHp && (
        <div
          className="pointer-events-none fixed inset-0"
          style={{
            boxShadow: 'inset 0 0 85px rgba(220, 38, 38, 0.55)',
          }}
        />
      )}

      {/* AWM 8X Sniper Scope full-screen tactical reticle */}
      {isSniperScope && (
        <div
          className="pointer-events-none fixed inset-0 -z-10 flex items-center justify-center"
          data-testid="sniper-scope"
        >
          <div
            className="relative rounded-full border-[6px] border-[#0b1117]"
            style={{
              width: 'min(76vh, 76vw)',
              height: 'min(76vh, 76vw)',
              boxShadow: '0 0 0 100vmax rgba(5, 9, 13, 0.96), inset 0 0 28px rgba(0, 0, 0, 0.65)',
            }}
          >
            {/* Outer subtle metallic lens rim */}
            <div className="pointer-events-none absolute inset-1.5 rounded-full border border-sky-400/35" />
            {/* Thin tactical crosshair lines */}
            <div className="absolute top-1/2 left-0 right-0 h-[1.5px] -translate-y-1/2 bg-black/85" />
            <div className="absolute left-1/2 top-0 bottom-0 w-[1.5px] -translate-x-1/2 bg-black/85" />
            {/* Heavy stadia posts on outer edges */}
            <div className="absolute top-1/2 left-0 h-[4px] w-[18%] -translate-y-1/2 bg-black" />
            <div className="absolute top-1/2 right-0 h-[4px] w-[18%] -translate-y-1/2 bg-black" />
            <div className="absolute left-1/2 bottom-0 w-[4px] h-[18%] -translate-x-1/2 bg-black" />
            {/* Mil-dot rangefinder ticks */}
            {[-28, -20, -12, 12, 20, 28].map((pct) => (
              <div
                key={`mx-${pct}`}
                className="absolute top-1/2 w-[1.5px] h-2.5 -translate-y-1/2 bg-black/85"
                style={{ left: `${50 + pct}%` }}
              />
            ))}
            {[-20, -12, 12, 20, 28].map((pct) => (
              <div
                key={`my-${pct}`}
                className="absolute left-1/2 h-[1.5px] w-2.5 -translate-x-1/2 bg-black/85"
                style={{ top: `${50 + pct}%` }}
              />
            ))}
            {/* Illuminated center dot */}
            <div
              className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-black/40"
              style={{ backgroundColor: activeSkinLv >= 2 ? activeScopeAccent : '#ef4444' }}
            />
            {/* 8X Rangefinder badge */}
            <div
              className="font-display absolute left-1/2 bottom-[22%] -translate-x-1/2 rounded border border-sky-400/50 px-2.5 py-0.5 text-xs font-bold tracking-widest text-sky-200"
              style={{ backgroundColor: 'rgba(6, 12, 18, 0.86)' }}
            >
              8X
            </div>
          </div>
        </div>
      )}

      {/* AK47 2X Tactical Holo/Red-Dot Rifle Scope */}
      {isRifleScope && (
        <div
          className="pointer-events-none fixed inset-0 -z-10 flex items-center justify-center"
          data-testid="rifle-scope"
        >
          <div
            className="relative rounded-full border-[6px] border-[#0f172a]"
            style={{
              width: 'min(56vh, 56vw)',
              height: 'min(56vh, 56vw)',
              boxShadow: '0 0 0 100vmax rgba(6, 12, 18, 0.44), inset 0 0 24px rgba(0, 0, 0, 0.42)',
            }}
          >
            {/* Outer lens bezel accent */}
            <div
              className="pointer-events-none absolute inset-1.5 rounded-full border"
              style={{ borderColor: `${activeScopeAccent}88` }}
            />
            {/* High-contrast tactical crosshair ticks (visible on both dark and white walls) */}
            <div className="absolute top-1/2 left-[10%] h-[3px] w-[26%] -translate-y-1/2 rounded-full bg-black/80 ring-1 ring-white/50" />
            <div className="absolute top-1/2 right-[10%] h-[3px] w-[26%] -translate-y-1/2 rounded-full bg-black/80 ring-1 ring-white/50" />
            <div className="absolute left-1/2 top-[12%] w-[3px] h-[24%] -translate-x-1/2 rounded-full bg-black/80 ring-1 ring-white/50" />
            <div className="absolute left-1/2 bottom-[16%] w-[3px] h-[20%] -translate-x-1/2 rounded-full bg-black/80 ring-1 ring-white/50" />
            {/* Inner crisp holo circle */}
            <div
              className="absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
              style={{
                borderColor: activeScopeAccent,
                boxShadow: `0 0 6px rgba(0,0,0,0.65), inset 0 0 4px rgba(0,0,0,0.45)`,
              }}
            />
            {/* Glowing center dot */}
            <div
              className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-1 ring-black/60"
              style={{
                backgroundColor: activeScopeAccent,
                boxShadow: `0 0 10px ${activeScopeAccent}`,
              }}
            />
            {/* 2X Scope badge */}
            <div
              className="font-display absolute left-1/2 bottom-[5%] -translate-x-1/2 rounded border px-2 py-0.5 text-[10px] font-bold tracking-widest text-white"
              style={{
                backgroundColor: 'rgba(10, 16, 24, 0.88)',
                borderColor: `${activeScopeAccent}aa`,
              }}
            >
              2X
            </div>
          </div>
        </div>
      )}

      {/* Center Crosshair & Hitmarker */}
      {snap.phase === 'playing' && !isSniperScope && !isRifleScope && !snap.isSpectating && (
        <div className="pointer-events-none fixed left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
          <svg width="42" height="42" viewBox="0 0 42 42">
            {/* Crosshair lines tighten during ADS */}
            {(() => {
              const gap = snap.isAds ? 4 : snap.isSprinting ? 10 : 6.5;
              const col = '#ffffff';
              return (
                <g stroke={col} strokeWidth="2" strokeLinecap="round">
                  <line x1="21" y1={21 - gap - 6} x2="21" y2={21 - gap} />
                  <line x1="21" y1={21 + gap} x2="21" y2={21 + gap + 6} />
                  <line x1={21 - gap - 6} y1="21" x2={21 - gap} y2="21" />
                  <line x1={21 + gap} y1="21" x2={21 + gap + 6} y2="21" />
                  <circle cx="21" cy="21" r="1.4" fill="#fde047" stroke="none" />
                </g>
              );
            })()}
            {/* Hitmarker X */}
            {snap.hitmarkerAlpha > 0.05 && (
              <g
                stroke={
                  snap.hitmarkerType === 'kill'
                    ? '#ef4444'
                    : snap.hitmarkerType === 'headshot'
                      ? '#facc15'
                      : '#ffffff'
                }
                strokeWidth={snap.hitmarkerType === 'normal' ? 2.2 : 3}
                strokeLinecap="round"
                opacity={snap.hitmarkerAlpha}
              >
                <line x1="12" y1="12" x2="17" y2="17" />
                <line x1="30" y1="12" x2="25" y2="17" />
                <line x1="12" y1="30" x2="17" y2="25" />
                <line x1="30" y1="30" x2="25" y2="25" />
              </g>
            )}
          </svg>
        </div>
      )}

      {/* Directional damage indicator arc */}
      {snap.damageIndicatorAlpha > 0.05 && snap.damageIndicatorAngle !== null && (
        <div
          className="pointer-events-none fixed left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2"
          style={{
            transform: `translate(-50%, -50%) rotate(${snap.damageIndicatorAngle}rad)`,
            opacity: snap.damageIndicatorAlpha,
          }}
        >
          <div className="mx-auto h-3 w-16 rounded-full bg-red-500/85" />
        </div>
      )}

      {/* Floating 3D-projected damage numbers (yellow-gold on Headshot!) */}
      {snap.damagePops.map((dp) => (
        <div
          key={dp.id}
          className={`font-display pointer-events-none fixed z-20 font-bold hud-stroke ${
            dp.isKill ? 'text-2xl text-red-500' : dp.isHeadshot ? 'text-2xl text-[#fde047]' : 'text-lg text-white'
          }`}
          style={{
            left: dp.screenX,
            top: dp.screenY,
            transform: 'translate(-50%, -50%)',
            opacity: Math.max(0, 1 - dp.age / 0.72),
          }}
        >
          {dp.amount}
        </div>
      ))}

      {/* TOP-LEFT: Tactical Minimap (clickable to open full map) */}
      <div className="fixed left-3 top-3 sm:left-4 sm:top-4">
        <Minimap snap={snap} onOpenMap={onOpenMap} />
      </div>

      {/* TOP-CENTER: Clash Squad 4v4 Scoreboard */}
      {snap.mode === 'clash' && (
        <div
          className="fixed left-1/2 top-3 -translate-x-1/2 flex flex-col items-center gap-1"
          data-testid="clash-scoreboard"
        >
          <div
            className="flex items-center gap-2.5 sm:gap-3.5 rounded-md px-3 py-1.5 border border-white/20 shadow-lg"
            style={{ backgroundColor: 'rgba(10, 17, 26, 0.9)' }}
          >
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#38bdf8]" aria-hidden="true" />
              <span className="text-[10px] font-bold text-sky-300 hidden sm:inline">BẠN</span>
              <span className="font-num text-lg sm:text-xl font-bold text-sky-300 leading-none">
                {snap.clashAllyScore}
              </span>
            </div>

            <div className="flex flex-col items-center px-1.5 border-x border-white/15">
              <span className="text-[9px] font-bold tracking-wider text-amber-300 whitespace-nowrap">
                HIỆP {snap.clashRound}
              </span>
              <span className="text-[9px] font-num text-white/70 whitespace-nowrap">
                {snap.clashAllyAlive}v{snap.clashEnemyAlive}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-num text-lg sm:text-xl font-bold text-red-400 leading-none">
                {snap.clashEnemyScore}
              </span>
              <span className="text-[10px] font-bold text-red-300 hidden sm:inline">ĐỊCH</span>
              <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444]" aria-hidden="true" />
            </div>
          </div>
        </div>
      )}

      {/* Clash Squad round result banner */}
      {snap.mode === 'clash' && snap.clashBanner && (
        <div className="fixed left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2 z-20">
          <div
            className={`font-display rounded-lg border-2 px-7 py-3 text-3xl sm:text-4xl font-bold tracking-wider shadow-2xl whitespace-nowrap ${
              snap.clashBanner.includes('THẮNG') || snap.clashBanner.includes('BẮT ĐẦU')
                ? 'border-[#38bdf8] text-[#fde047]'
                : 'border-red-500 text-red-400'
            }`}
            style={{ backgroundColor: 'rgba(10, 17, 26, 0.92)' }}
          >
            {snap.clashBanner}
          </div>
        </div>
      )}

      {/* Clash Squad 10-second Safe-Zone Buy Phase & Weapon Shop */}
      {snap.mode === 'clash' && snap.clashBuyTimeLeft > 0 && snap.phase === 'playing' && (
        <div
          className="pointer-events-auto fixed left-1/2 top-[56px] sm:top-[64px] -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 w-[min(84vw,472px)]"
          data-testid="clash-buy-panel"
        >
          <div
            className="flex items-center justify-between gap-3 w-full rounded-lg border border-cyan-400/75 px-3 py-1.5 shadow-xl"
            style={{ backgroundColor: 'rgba(9, 17, 26, 0.94)' }}
          >
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <ShoppingBag className="h-4 w-4 text-cyan-300" />
              <span className="font-display text-xs sm:text-sm font-bold tracking-wider text-white">
                VÙNG AN TOÀN · MUA SÚNG
              </span>
            </div>
            <div className="flex items-center gap-2 whitespace-nowrap">
              <span
                data-testid="clash-cash"
                className="font-num rounded bg-amber-500/20 border border-amber-400/60 px-2 py-0.5 text-xs font-bold text-[#fde047]"
              >
                ${snap.clashCash}
              </span>
              <span
                data-testid="clash-buy-timer"
                className="font-num rounded bg-cyan-500/25 border border-cyan-300/70 px-2 py-0.5 text-xs font-bold text-cyan-200"
              >
                {snap.clashBuyTimeLeft}s
              </span>
              <button
                type="button"
                data-testid="clash-skip-buy-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onSkipClashBuy();
                }}
                className="cursor-pointer rounded bg-[#f59e0b] px-2 py-0.5 text-[10px] font-bold text-[#0b1219] hover:bg-[#fbbf24]"
              >
                Sẵn sàng
              </button>
            </div>
          </div>

          <div
            className="flex flex-col gap-1 w-full rounded-lg border border-white/15 p-1.5 shadow-2xl"
            style={{ backgroundColor: 'rgba(10, 18, 28, 0.93)' }}
          >
            <div className="grid grid-cols-5 gap-1">
              {(
                [
                  { id: 'mp40', label: 'MP40', price: 400 },
                  { id: 'mp5', label: 'MP5', price: 420 },
                  { id: 'ump', label: 'UMP', price: 450 },
                  { id: 'm1887', label: 'M1887', price: 500 },
                  { id: 'm1014', label: 'M1014', price: 580 },
                  { id: 'ak47', label: 'AK47', price: 600 },
                  { id: 'scar', label: 'SCAR', price: 620 },
                  { id: 'awm', label: 'AWM', price: 1000 },
                  { id: 'gloo', label: 'Keo +2', price: 200 },
                  { id: 'medkit', label: 'Máu +1', price: 150 },
                ] as const
              ).map((it) => {
                const canAfford = snap.clashCash >= it.price;
                return (
                  <button
                    key={it.id}
                    type="button"
                    data-testid={`buy-${it.id}`}
                    disabled={!canAfford}
                    onClick={(e) => {
                      e.stopPropagation();
                      onBuyClashItem(it.id);
                    }}
                    className={`flex flex-col items-center justify-center rounded border px-1 py-1 text-center transition-colors ${
                      canAfford
                        ? 'cursor-pointer border-amber-400/60 bg-white/10 hover:bg-amber-500/25 text-white'
                        : 'cursor-not-allowed border-white/10 bg-white/5 text-white/35'
                    }`}
                  >
                    <span className="font-display text-[10px] sm:text-[11px] font-bold leading-tight whitespace-nowrap">
                      {it.label}
                    </span>
                    <span className="font-num text-[9px] sm:text-[10px] font-bold text-[#fde047] leading-tight">
                      ${it.price}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'armor1', lv: 1, label: 'Lv1 (-30%)', price: 150, accent: '#cbd5e1', border: 'border-slate-400/65' },
                  { id: 'armor2', lv: 2, label: 'Lv2 (-50%)', price: 300, accent: '#38bdf8', border: 'border-sky-400/75' },
                  { id: 'armor3', lv: 3, label: 'Lv3 (-70%)', price: 450, accent: '#fde047', border: 'border-amber-400/85' },
                ] as const
              ).map((it) => {
                const maxDur = ARMOR_LEVELS[it.lv].maxDurability;
                const alreadyBetter =
                  (snap.armorLevel === it.lv && snap.armor >= maxDur) ||
                  (snap.armorLevel > it.lv && snap.armor > 0);
                const canBuy = snap.clashCash >= it.price && !alreadyBetter;
                return (
                  <button
                    key={it.id}
                    type="button"
                    data-testid={`buy-${it.id}`}
                    disabled={!canBuy}
                    onClick={(e) => {
                      e.stopPropagation();
                      onBuyClashItem(it.id);
                    }}
                    className={`flex items-center justify-center gap-1 rounded border px-1.5 py-1 text-center transition-colors whitespace-nowrap ${
                      canBuy
                        ? `cursor-pointer ${it.border} bg-white/10 hover:bg-white/20 text-white`
                        : 'cursor-not-allowed border-white/10 bg-white/5 text-white/35'
                    }`}
                  >
                    <Shield className="h-3 w-3 shrink-0" style={{ color: canBuy ? it.accent : '#64748b' }} />
                    <span className="font-display text-[10px] sm:text-[11px] font-bold leading-tight whitespace-nowrap">
                      Giáp {it.label}
                    </span>
                    <span
                      className="font-num text-[9px] sm:text-[10px] font-bold leading-tight whitespace-nowrap"
                      style={{ color: canBuy ? '#fde047' : '#64748b' }}
                    >
                      {alreadyBetter ? 'Đã có' : `$${it.price}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TOP-RIGHT: Alive / Kills / Utility Square Buttons + Kill Feed */}
      <div className="fixed right-3 top-3 sm:right-4 sm:top-4 flex flex-col items-end gap-1.5 sm:gap-2">
        <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 sm:gap-2">
          {/* Alive & Kills crisp dark scoreboard (hidden on mobile / short landscape in Clash mode to prevent overlap with 4v4 header) */}
          <div
            className={`${snap.mode === 'clash' ? 'hud-clash-alive-desktop flex' : 'flex'} items-center gap-2.5 sm:gap-3 rounded-md px-2.5 sm:px-3 py-1 sm:py-1.5`}
            style={{ backgroundColor: 'rgba(13, 20, 27, 0.86)', border: '1px solid rgba(255,255,255,0.16)' }}
          >
            <div className="flex items-baseline gap-1 sm:gap-1.5">
              <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-white/65">Còn sống</span>
              <span className="font-num text-lg sm:text-xl font-bold text-[#fde047] leading-none" data-testid="alive-count">
                {snap.alive}
              </span>
            </div>
            {snap.mode === 'survival' && snap.survivalTeamSize > 1 && (
              <>
                <div className="h-4 sm:h-5 w-[1px] bg-white/20" />
                <div className="flex items-baseline gap-1 sm:gap-1.5" data-testid="team-alive-count">
                  <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-sky-300">Đội</span>
                  <span className="font-num text-lg sm:text-xl font-bold text-sky-300 leading-none">
                    {snap.teamAliveCount}/{snap.survivalTeamSize}
                  </span>
                </div>
              </>
            )}
            <div className="h-4 sm:h-5 w-[1px] bg-white/20" />
            <div className="flex items-baseline gap-1 sm:gap-1.5">
              <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-white/65">Hạ</span>
              <span className="font-num text-lg sm:text-xl font-bold text-white leading-none" data-testid="kill-count">
                {snap.kills}
              </span>
            </div>
          </div>

          {/* Utility icon buttons */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-fullscreen-btn"
              aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình ngang'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleFullscreen();
              }}
              className="flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-md text-amber-300 hover:text-amber-200 transition-colors"
              style={{ backgroundColor: 'rgba(13, 20, 27, 0.86)', border: '1px solid rgba(255,255,255,0.16)' }}
            >
              {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label={snap.muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-md text-white/90 hover:text-white transition-colors"
              style={{ backgroundColor: 'rgba(13, 20, 27, 0.86)', border: '1px solid rgba(255,255,255,0.16)' }}
            >
              {snap.muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Chơi lại"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-md text-white/90 hover:text-white transition-colors"
              style={{ backgroundColor: 'rgba(13, 20, 27, 0.86)', border: '1px solid rgba(255,255,255,0.16)' }}
            >
              <RotateCcw size={15} />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Tạm dừng"
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              className="flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-md text-white/90 hover:text-white transition-colors"
              style={{ backgroundColor: 'rgba(13, 20, 27, 0.86)', border: '1px solid rgba(255,255,255,0.16)' }}
            >
              <Pause size={15} />
            </button>
          </div>
        </div>

        {/* Compact Kill Feed */}
        {snap.killFeed.length > 0 && (
          <div className="flex flex-col items-end gap-1">
            {snap.killFeed.map((kf) => (
              <div
                key={kf.id}
                className="flex items-center gap-1.5 rounded px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap"
                style={{
                  backgroundColor: kf.skinAccent
                    ? 'rgba(12, 18, 28, 0.92)'
                    : kf.isPlayerInvolved
                      ? 'rgba(180, 83, 9, 0.85)'
                      : 'rgba(13, 20, 27, 0.72)',
                  border: kf.skinAccent ? `1px solid ${kf.skinAccent}` : undefined,
                }}
              >
                <span className="text-[#fde047]">{kf.killer}</span>
                <span
                  className="font-bold"
                  style={{ color: kf.skinAccent ?? 'rgba(255,255,255,0.75)' }}
                >
                  [{kf.weapon}{kf.isHeadshot ? ' ★' : ''}]
                </span>
                <span className="text-white">{kf.victim}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Special Free Fire Lv4 Evo Kill Banner (unique accent & icon per weapon) */}
      {snap.evoKillBanner && snap.phase === 'playing' && (
        <div
          className="anim-banner-pop fixed left-1/2 top-[15%] z-20 flex flex-col items-center pointer-events-none"
          data-testid="evo-kill-banner"
        >
          <div
            className="relative overflow-hidden rounded-lg border-2 px-6 py-2.5 text-center shadow-2xl"
            style={{
              backgroundColor: 'rgba(8, 12, 20, 0.94)',
              borderColor: snap.evoKillBanner.accent,
            }}
          >
            <div
              className="absolute inset-x-0 top-0 h-1"
              style={{ backgroundColor: snap.evoKillBanner.accent }}
            />
            <div
              className="flex items-center justify-center gap-1.5 text-[10px] font-bold tracking-[0.22em] uppercase"
              style={{ color: snap.evoKillBanner.accent }}
            >
              {(snap.evoKillBanner.weaponId === 'mp40' ||
                snap.evoKillBanner.weaponId === 'ump' ||
                snap.evoKillBanner.weaponId === 'mp5') && <Zap className="h-3.5 w-3.5" />}
              {(snap.evoKillBanner.weaponId === 'ak47' ||
                snap.evoKillBanner.weaponId === 'scar') && <Sparkles className="h-3.5 w-3.5" />}
              {(snap.evoKillBanner.weaponId === 'm1887' ||
                snap.evoKillBanner.weaponId === 'm1014') && <Flame className="h-3.5 w-3.5" />}
              {snap.evoKillBanner.weaponId === 'awm' && <Crosshair className="h-3.5 w-3.5" />}
              <span>
                {snap.evoKillBanner.weaponName} · Cấp {snap.evoKillBanner.level}
              </span>
            </div>
            <div className="font-display text-2xl font-bold tracking-wider text-white">
              {snap.evoKillBanner.title}
            </div>
            <div className="text-[11px] font-semibold text-amber-200">
              Đã hạ gục {snap.evoKillBanner.victim}
            </div>
          </div>
        </div>
      )}

      {/* Airplane Phase Flight Status + Prominent Jump Button (Cabin Intro -> Exterior) */}
      {isInPlane && snap.plane && (
        <>
          <div
            className="fixed left-1/2 top-[54px] lg:top-4 -translate-x-1/2 z-20 flex flex-col items-center gap-1"
            data-testid={snap.plane.view === 'cabin' ? 'plane-cabin-banner' : 'plane-exterior-banner'}
          >
            <div
              className="flex items-center gap-2 rounded-lg border border-[#fde047]/70 px-3.5 py-1.5 shadow-xl whitespace-nowrap"
              style={{ backgroundColor: 'rgba(10, 17, 26, 0.92)' }}
            >
              <Plane className="h-4 w-4 text-[#fde047]" />
              <span className="font-display text-xs sm:text-sm font-bold tracking-wider text-white">
                {snap.plane.view === 'cabin' ? 'KHOANG MÁY BAY' : 'TRÊN MÁY BAY'}
              </span>
              <span className="text-white/40">·</span>
              <span className="font-num text-xs font-bold text-[#fde047]">
                {snap.plane.view === 'cabin' ? `${snap.plane.cabinTimeLeft}s` : `${snap.plane.timeLeft}s`}
              </span>
              {snap.plane.view === 'exterior' && (
                <>
                  <span className="text-white/40">·</span>
                  <span className="text-[11px] font-semibold text-sky-300">
                    Địch: {snap.plane.enemiesInPlane}
                  </span>
                </>
              )}
            </div>
            <span className="text-[10px] sm:text-[11px] font-semibold text-white hud-shadow whitespace-nowrap">
              {snap.plane.view === 'cabin'
                ? 'Ngồi chờ mở cửa nhảy · Sắp đổ bộ xuống đảo'
                : 'Vuốt màn hình để quan sát đảo · Chọn điểm hạ cánh'}
            </span>
          </div>

          <div className="pointer-events-auto fixed bottom-6 sm:bottom-9 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5">
            <button
              type="button"
              data-testid="plane-jump-btn"
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
                onJumpFromPlane();
              }}
              className={`flex cursor-pointer items-center gap-2.5 rounded-full border-2 px-7 py-3 text-sm sm:text-base font-display font-bold tracking-wider shadow-2xl transition-transform active:scale-95 whitespace-nowrap ${
                snap.plane.view === 'cabin'
                  ? 'border-amber-200 bg-amber-500/95 text-[#0b1219] hover:bg-amber-400'
                  : 'border-[#fef08a] bg-[#f59e0b] text-[#0b1219] hover:bg-[#fbbf24]'
              }`}
            >
              <ArrowDown className="h-5 w-5" strokeWidth={2.8} />
              <span>{snap.plane.view === 'cabin' ? 'RA CỬA NHẢY' : 'NHẢY DÙ'}</span>
              <span className="hidden sm:inline rounded bg-[#0b1219]/20 px-1.5 py-0.5 text-[11px] font-num">
                Space
              </span>
            </button>
          </div>
        </>
      )}

      {/* Storm / Parachute / Loot prompts */}
      {snap.phase === 'dropping' && (
        <div className="fixed left-1/2 top-[54px] lg:top-4 -translate-x-1/2 flex flex-col items-center gap-1">
          <div
            className="font-display rounded-md px-4 py-1.5 text-xs sm:text-sm font-bold text-[#fde047] whitespace-nowrap"
            style={{ backgroundColor: 'rgba(13, 20, 27, 0.88)', border: '1px solid rgba(245,158,11,0.55)' }}
          >
            Đang nhảy dù · Độ cao {snap.parachuteAlt}m
            {snap.airborneEnemiesCount > 0 && (
              <span className="ml-2 text-sky-300">· {snap.airborneEnemiesCount} địch đang đáp</span>
            )}
          </div>
          <span className="text-[10px] sm:text-[11px] font-semibold text-white hud-shadow whitespace-nowrap">
            Điều hướng hạ cánh · Giữ Space lao nhanh xuống
          </span>
        </div>
      )}

      {snap.inStorm && snap.phase === 'playing' && (
        <div className="fixed left-1/2 top-16 -translate-x-1/2">
          <span
            className="rounded px-3 py-1 text-xs font-bold text-sky-200"
            style={{ backgroundColor: 'rgba(12, 74, 110, 0.88)' }}
          >
            Bạn đang ngoài vùng an toàn!
          </span>
        </div>
      )}

      {snap.nearbyWeaponDrop && snap.phase === 'playing' ? (
        <div className="pointer-events-auto fixed left-1/2 bottom-[170px] sm:bottom-[142px] -translate-x-1/2 z-20">
          <button
            type="button"
            tabIndex={-1}
            data-testid="pickup-weapon-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onPickupWeapon();
            }}
            className="flex cursor-pointer items-center gap-2 rounded-lg border-2 border-[#fde047] px-3.5 py-2 text-xs font-bold text-white shadow-xl transition-transform active:scale-95 whitespace-nowrap"
            style={{ backgroundColor: 'rgba(13, 20, 27, 0.94)' }}
          >
            <ArrowLeftRight className="h-4 w-4 text-[#fde047]" />
            <span className="rounded bg-[#f59e0b] px-1.5 py-0.5 text-[10px] font-bold text-[#0d141b]">
              V
            </span>
            <span>
              {snap.nearbyWeaponDrop.action === 'ammo'
                ? `Nạp thêm đạn ${snap.nearbyWeaponDrop.name}`
                : snap.nearbyWeaponDrop.action === 'pickup'
                  ? `Nhặt ${snap.nearbyWeaponDrop.name}`
                  : `Đổi ${snap.nearbyWeaponDrop.replaceName} ⇄ ${snap.nearbyWeaponDrop.name}`}
            </span>
          </button>
        </div>
      ) : (
        snap.nearbyLootLabel &&
        snap.phase === 'playing' && (
          <div className="fixed left-1/2 bottom-28 -translate-x-1/2">
            <span
              className="rounded px-2.5 py-1 text-xs font-semibold text-[#fde047]"
              style={{ backgroundColor: 'rgba(13, 20, 27, 0.82)' }}
            >
              Tiến gần nhặt: {snap.nearbyLootLabel}
            </span>
          </div>
        )
      )}

      {/* Spectating living ally teammate camera banner after bleeding out in Clash Squad */}
      {snap.isSpectating && snap.phase === 'playing' && (
        <div
          data-testid="spectate-banner"
          className="pointer-events-auto fixed left-1/2 bottom-5 -translate-x-1/2 z-30 flex items-center gap-3 rounded-xl border-2 border-sky-400 px-4 py-2.5 shadow-2xl"
          style={{ backgroundColor: 'rgba(9, 18, 30, 0.94)' }}
        >
          <Eye className="h-5 w-5 text-sky-300 shrink-0" />
          <div className="flex flex-col leading-tight">
            <span className="text-[10px] font-bold uppercase tracking-widest text-sky-300/90">
              Bạn đã bị loại · Chờ đồng đội
            </span>
            <span className="font-display text-sm sm:text-base font-bold text-white whitespace-nowrap">
              ĐANG XEM ĐỒNG ĐỘI: {snap.spectateName ?? 'Đồng đội'}
            </span>
          </div>
          <button
            type="button"
            tabIndex={-1}
            data-testid="spectate-switch-btn"
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              onCycleSpectate();
            }}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-sky-300/70 bg-sky-500/25 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500/40 active:scale-95 whitespace-nowrap"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-sky-200" />
            <span>Đổi góc nhìn [Q]</span>
          </button>
        </div>
      )}

      {/* Knocked-down alert banner + bleed-out & ally revive progress (shows decaying bar on interruption!) */}
      {snap.isKnocked && snap.phase === 'playing' && (
        <div
          data-testid="knocked-banner"
          className="fixed left-1/2 top-[28%] -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 rounded-xl border-2 border-orange-400 px-5 py-2.5 shadow-2xl"
          style={{ backgroundColor: 'rgba(18, 10, 8, 0.94)' }}
        >
          <div className="font-display text-lg sm:text-xl font-bold tracking-wider text-orange-300">
            {snap.beingRevived
              ? 'ĐỒNG ĐỘI ĐANG CỨU...'
              : snap.reviveProgress > 0.01
                ? 'CỨU BỊ GIÁN ĐOẠN!'
                : 'BẠN ĐÃ BỊ GỤC!'}
          </div>
          {(snap.beingRevived || snap.reviveProgress > 0.01) && (
            <div className="h-2 w-48 overflow-hidden rounded-full bg-white/15" data-testid="revive-progress-track">
              <div
                className={snap.beingRevived ? 'h-full bg-emerald-400 transition-[width] duration-75' : 'h-full bg-amber-400 transition-[width] duration-75'}
                style={{ width: `${Math.round(Math.max(0, Math.min(1, snap.reviveProgress)) * 100)}%` }}
              />
            </div>
          )}
          <div className="h-2 w-48 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full bg-orange-500 transition-[width] duration-75"
              style={{ width: `${Math.round(Math.max(0, Math.min(100, snap.knockHp)))}%` }}
            />
          </div>
          <div className="text-[10px] font-semibold text-white/85">
            {snap.beingRevived
              ? `Đang hồi phục ${Math.round(snap.reviveProgress * 100)}% · Máu gục ${snap.knockHp}%`
              : snap.reviveProgress > 0.01
                ? `Thanh cứu đang tụt (${Math.round(snap.reviveProgress * 100)}%) · Máu gục ${snap.knockHp}%`
                : `Máu gục còn ${snap.knockHp}% · Chờ 1 đồng đội chạy lại cứu!`}
          </div>
        </div>
      )}

      {/* Revive nearby knocked ally button [H] */}
      {snap.nearbyKnockedAlly && !snap.isKnocked && !snap.isSpectating && snap.phase === 'playing' && (
        <div className="pointer-events-auto fixed left-1/2 bottom-[216px] sm:bottom-[184px] -translate-x-1/2 z-20 flex flex-col items-center gap-1">
          <button
            type="button"
            tabIndex={-1}
            data-testid="revive-btn"
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              onRevive();
            }}
            className="flex cursor-pointer items-center gap-2 rounded-lg border-2 border-emerald-400 px-4 py-2 text-xs font-bold text-white shadow-xl active:scale-95 whitespace-nowrap"
            style={{ backgroundColor: 'rgba(6, 32, 22, 0.94)' }}
          >
            <HeartPulse className="h-4 w-4 text-emerald-300" />
            <span className="rounded bg-emerald-400 px-1.5 py-0.5 text-[10px] font-bold text-[#052e16]">H</span>
            <span>
              {snap.reviveProgress > 0.01
                ? `Cứu ${snap.nearbyKnockedAlly.name} (${Math.round(snap.reviveProgress * 100)}%)`
                : `Cứu ${snap.nearbyKnockedAlly.name} (${snap.nearbyKnockedAlly.knockHp}%)`}
            </span>
          </button>
          {snap.reviveProgress > 0.01 && (
            <div className="h-1.5 w-44 overflow-hidden rounded-full bg-black/70">
              <div className="h-full bg-emerald-400 transition-[width] duration-75" style={{ width: `${Math.round(snap.reviveProgress * 100)}%` }} />
            </div>
          )}
        </div>
      )}

      {(snap.reloading || snap.healing) && !snap.isSpectating && (
        <div className="fixed left-1/2 top-[60%] -translate-x-1/2 w-36">
          <div className="text-center text-[11px] font-bold text-white hud-shadow mb-1">
            {snap.reloading ? 'Đang nạp đạn...' : 'Đang hồi máu...'}
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-black/70">
            <div
              className={`h-full ${snap.reloading ? 'bg-[#f59e0b]' : 'bg-[#22c55e]'}`}
              style={{ width: `${Math.round((snap.reloading ? snap.reloadProgress : snap.healProgress) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* BOTTOM-CENTER: HP/EP/Armor + Utility (Skill/Gloo/Medkit) + Weapon Slots (Desktop widescreen) */}
      {!isInPlane && !snap.isSpectating && (
      <div className="hud-desktop-only pointer-events-none fixed bottom-3 left-1/2 -translate-x-1/2 flex-col items-center gap-2">
        {/* Weapons + Skill/Gloo/Medkit strip */}
        <div className="pointer-events-auto flex items-end gap-2">
          {/* Active Character Skill [E] */}
          <button
            type="button"
            tabIndex={-1}
            data-testid="skill-button"
            disabled={snap.skillPhase !== 'ready'}
            onClick={(e) => {
              e.currentTarget.blur();
              onSkill();
            }}
            className="relative flex min-w-[98px] flex-col items-center justify-center overflow-hidden rounded-md px-2.5 py-1.5 cursor-pointer transition-colors disabled:cursor-default"
            style={{
              backgroundColor:
                snap.skillPhase === 'active'
                  ? 'rgba(20, 32, 46, 0.96)'
                  : snap.skillPhase === 'ready'
                    ? 'rgba(13, 20, 27, 0.88)'
                    : 'rgba(13, 20, 27, 0.72)',
              border:
                snap.skillPhase === 'active' || snap.skillPhase === 'ready'
                  ? `2px solid ${activeChar.skill.accentHex}`
                  : '1px solid rgba(255,255,255,0.2)',
            }}
          >
            {/* Progress fill background during active or cooldown */}
            {snap.skillPhase !== 'ready' && (
              <div
                className="pointer-events-none absolute inset-y-0 left-0 opacity-25"
                style={{
                  width: `${skillProgressPct}%`,
                  backgroundColor: snap.skillPhase === 'active' ? activeChar.skill.accentHex : '#94a3b8',
                }}
              />
            )}
            <div className="relative flex items-center gap-1">
              <SkillIcon size={13} style={{ color: snap.skillPhase === 'cooldown' ? '#94a3b8' : activeChar.skill.accentHex }} />
              <span className="font-num text-xs font-bold text-white leading-none">
                {snap.skillPhase === 'ready'
                  ? '[E]'
                  : snap.skillPhase === 'active'
                    ? `${snap.skillTimer.toFixed(1)}s`
                    : `${Math.ceil(snap.skillTimer)}s`}
              </span>
            </div>
            <span
              className="relative text-[10px] font-semibold whitespace-nowrap mt-0.5"
              style={{ color: snap.skillPhase === 'cooldown' ? '#cbd5e1' : activeChar.skill.accentHex }}
            >
              {activeChar.skill.name}
            </span>
            <div className="relative mt-0.5 flex items-center gap-1" title={`${passiveA.name} · ${passiveB.name}`}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: passiveA.accentHex }} />
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: passiveB.accentHex }} />
            </div>
          </button>

          {/* Bom Keo & Medkit compact action slots */}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onMedkit();
            }}
            className="flex flex-col items-center justify-center rounded-md px-3 py-1.5 cursor-pointer transition-colors hover:bg-white/10"
            style={{ backgroundColor: 'rgba(13, 20, 27, 0.85)', border: '1px solid rgba(34,197,94,0.55)' }}
          >
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-emerald-300">[F]</span>
              <span className="font-num text-base font-bold text-white leading-none">{snap.medkitCount}</span>
            </div>
            <span className="text-[10px] text-white/80 whitespace-nowrap">Cứu thương</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onGloo();
            }}
            className="flex flex-col items-center justify-center rounded-md px-3 py-1.5 cursor-pointer transition-colors hover:bg-white/10"
            style={{ backgroundColor: 'rgba(13, 20, 27, 0.85)', border: '1px solid rgba(56,189,248,0.65)' }}
          >
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-sky-300">[G]</span>
              <span className="font-num text-base font-bold text-white leading-none">{snap.glooCount}</span>
            </div>
            <span className="text-[10px] text-white/80 whitespace-nowrap">Bom keo</span>
          </button>

          {/* Crouch Toggle [C] */}
          <button
            type="button"
            tabIndex={-1}
            data-testid="crouch-btn"
            aria-pressed={snap.isCrouching}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleCrouch();
            }}
            className="flex flex-col items-center justify-center rounded-md px-3 py-1.5 cursor-pointer transition-colors hover:bg-white/10"
            style={{
              backgroundColor: snap.isCrouching ? 'rgba(126, 34, 206, 0.45)' : 'rgba(13, 20, 27, 0.85)',
              border: snap.isCrouching ? '2px solid #c084fc' : '1px solid rgba(192,132,252,0.55)',
            }}
          >
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-bold text-purple-300">[C]</span>
              <ArrowDown size={13} className="text-purple-200" />
            </div>
            <span className="text-[10px] text-white/85 whitespace-nowrap">
              {snap.isCrouching ? 'Đang ngồi' : 'Ngồi'}
            </span>
          </button>

          {/* Prone Toggle [Z] */}
          <button
            type="button"
            tabIndex={-1}
            data-testid="desktop-prone-btn"
            aria-pressed={snap.isProne}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleProne();
            }}
            className="flex flex-col items-center justify-center rounded-md px-3 py-1.5 cursor-pointer transition-colors hover:bg-white/10"
            style={{
              backgroundColor: snap.isProne ? 'rgba(13, 148, 136, 0.5)' : 'rgba(13, 20, 27, 0.85)',
              border: snap.isProne ? '2px solid #2dd4bf' : '1px solid rgba(45,212,191,0.55)',
            }}
          >
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-bold text-teal-300">[Z]</span>
              <span className="h-[3px] w-3.5 rounded-full bg-teal-200" aria-hidden="true" />
            </div>
            <span className="text-[10px] text-white/85 whitespace-nowrap">
              {snap.isProne ? 'Đang nằm' : 'Nằm'}
            </span>
          </button>

          {/* Tactical Scope Toggle [X / Right-Click] for AK47/SCAR (2X) & AWM (8X) */}
          {hasScope && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="scope-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleAds();
              }}
              className="flex min-w-[78px] flex-col items-center justify-center rounded-md px-3 py-1.5 cursor-pointer transition-colors hover:bg-white/10"
              style={{
                backgroundColor: snap.isAds ? 'rgba(245, 158, 11, 0.25)' : 'rgba(13, 20, 27, 0.85)',
                border: snap.isAds ? `2px solid ${activeScopeAccent}` : '1px solid rgba(250,204,21,0.55)',
              }}
            >
              <div className="flex items-center gap-1">
                <Crosshair size={13} style={{ color: snap.isAds ? activeScopeAccent : '#fde047' }} />
                <span className="font-num text-xs font-bold text-white leading-none">
                  {weaponSpec?.id === 'awm' ? '8X' : '2X'}
                </span>
              </div>
              <span className="text-[10px] text-amber-200 whitespace-nowrap mt-0.5">Ngắm [X]</span>
            </button>
          )}

          {/* Weapon Slots (or Unarmed Survival hint) */}
          {snap.weapons.length === 0 ? (
            <div
              data-testid="unarmed-indicator"
              className="flex min-w-[146px] flex-col items-start rounded-md px-3 py-1.5"
              style={{
                backgroundColor: 'rgba(13, 20, 27, 0.86)',
                border: '1px solid rgba(253,224,71,0.5)',
              }}
            >
              <span className="font-display text-sm font-bold text-[#fde047] whitespace-nowrap">
                Tay không
              </span>
              <span className="text-[10px] font-semibold text-white/75 whitespace-nowrap">
                Đi gần nhặt súng &amp; đạn
              </span>
            </div>
          ) : (
            snap.weapons.map((w, idx) => {
              const spec = WEAPONS[w.id];
              const skinLv = snap.profile.skinLevels[w.id] ?? 1;
              const skinAccent =
                skinLv >= 2 ? getEquippedSkinDef(snap.profile, w.id).uiAccent : spec.accentHex;
              const active = idx === snap.activeSlot;
              return (
                <button
                  key={`${w.id}_${idx}`}
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectSlot(idx);
                  }}
                  className="flex min-w-[116px] flex-col items-start rounded-md px-3 py-1.5 cursor-pointer transition-all"
                  style={{
                    backgroundColor: active ? 'rgba(30, 41, 59, 0.94)' : 'rgba(13, 20, 27, 0.78)',
                    border: active ? `2px solid ${skinAccent}` : '1px solid rgba(255,255,255,0.18)',
                  }}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-white whitespace-nowrap">
                      {spec.name}
                      {skinLv >= 2 && (
                        <span className="ml-1 text-[10px] font-bold" style={{ color: skinAccent }}>
                          Lv{skinLv}
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] font-semibold text-white/60">[{idx + 1}]</span>
                  </div>
                  <div className="font-num text-xs font-bold leading-tight">
                    <span className={w.ammo === 0 ? 'text-red-400' : 'text-[#fde047]'}>{w.ammo}</span>
                    <span className="text-white/60"> / {w.reserve}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Vitality Bars (Armor + EP + HP) */}
        <div
          className="flex w-[320px] flex-col gap-1 rounded-md px-3 py-2"
          style={{ backgroundColor: 'rgba(13, 20, 27, 0.84)', border: '1px solid rgba(255,255,255,0.14)' }}
        >
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span className="font-num text-white">
              HP <span data-testid="hp-value">{snap.hp}</span>/{snap.maxHp}
            </span>
            <span className="font-num text-amber-300">EP {snap.ep}</span>
            <span
              className="font-num whitespace-nowrap"
              style={{ color: armorSpec.colorHex }}
              data-testid="armor-value"
            >
              {snap.armorLevel > 0 ? `Giáp Lv${snap.armorLevel} -${armorReductionPct}% (${snap.armor}%)` : 'Không giáp'}
            </span>
          </div>
          {/* EP Bar */}
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div className="h-full bg-[#f59e0b]" style={{ width: `${epPct}%` }} />
          </div>
          {/* HP Bar */}
          <div className="h-3 w-full overflow-hidden rounded-full bg-white/20">
            <div
              className={`h-full transition-all duration-100 ${lowHp ? 'bg-[#ef4444]' : 'bg-[#f8fafc]'}`}
              style={{ width: `${hpPct}%` }}
            />
          </div>
          {/* Armor thin bar (color-coded by tier: slate/blue/gold) */}
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full transition-all duration-150"
              style={{ width: `${armorPct}%`, backgroundColor: armorSpec.colorHex }}
            />
          </div>
        </div>
      </div>
      )}

      {/* MOBILE / LANDSCAPE-PHONE EDGE-TO-EDGE HUD + ZERO-JITTER MULTI-TOUCH CONTROLS */}
      {!snap.isSpectating && (
      <div className="hud-touch-only">
        {/* Look swipe zone (Pointer-Event captured, independent pointerId from joystick & fire!) */}
        <div
          className={`pointer-events-auto fixed touch-none select-none ${
            isInPlane ? 'inset-x-0 top-14 bottom-24' : 'right-0 top-14 bottom-32 w-[54%]'
          }`}
          onPointerDown={(e) => {
            if (lookPointerRef.current) return;
            e.stopPropagation();
            safeCapture(e.currentTarget, e.pointerId);
            lookPointerRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          }}
          onPointerMove={(e) => {
            const cur = lookPointerRef.current;
            if (!cur || cur.id !== e.pointerId) return;
            const dx = clampTouchDelta(e.clientX - cur.x);
            const dy = clampTouchDelta(e.clientY - cur.y);
            if (dx !== 0 || dy !== 0) {
              onSwipeLook(dx * 1.25, dy * 1.25);
            }
            cur.x = e.clientX;
            cur.y = e.clientY;
          }}
          onPointerUp={(e) => {
            if (lookPointerRef.current?.id === e.pointerId) {
              lookPointerRef.current = null;
            }
          }}
          onPointerCancel={(e) => {
            if (lookPointerRef.current?.id === e.pointerId) {
              lookPointerRef.current = null;
            }
          }}
        />

        {!isInPlane && (
          <>
            {/* Compact HP bar positioned cleanly above left joystick (clear of right-side buttons) */}
            <div
              className="fixed bottom-[122px] left-3 w-[178px] rounded px-2.5 py-1.5"
              style={{ backgroundColor: 'rgba(13, 20, 27, 0.86)', border: '1px solid rgba(255,255,255,0.14)' }}
            >
              <div className="flex justify-between text-[10px] font-bold font-num">
                <span className="text-white">HP {snap.hp}</span>
                <span className="text-amber-300">EP {snap.ep}</span>
                <span className="text-[#fde047]" data-testid="mobile-weapon-readout">
                  {weaponSpec && activeWeapon ? `${weaponSpec.name} ${activeWeapon.ammo}` : 'Tay không'}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/20 mt-1">
                <div className={`h-full ${lowHp ? 'bg-red-500' : 'bg-white'}`} style={{ width: `${hpPct}%` }} />
              </div>
              <div className="flex items-center gap-1.5 mt-1">
                <Shield className="h-2.5 w-2.5 shrink-0" style={{ color: armorSpec.colorHex }} />
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full transition-all duration-150"
                    style={{ width: `${armorPct}%`, backgroundColor: armorSpec.colorHex }}
                  />
                </div>
                <span
                  className="font-num text-[9px] font-bold leading-none whitespace-nowrap"
                  style={{ color: armorSpec.colorHex }}
                  data-testid="mobile-armor-value"
                >
                  {snap.armorLevel > 0 ? `Lv${snap.armorLevel} -${armorReductionPct}%` : 'Lv0'}
                </span>
              </div>
            </div>

            {/* Virtual Movement Joystick (Bottom-Left) — Pointer-Event captured + zero re-render knob */}
            <div
              data-testid="mobile-joystick"
              className="pointer-events-auto fixed bottom-5 left-4 flex h-[92px] w-[92px] touch-none select-none items-center justify-center rounded-full border-2 border-white/35"
              style={{ backgroundColor: 'rgba(13, 20, 27, 0.55)' }}
              onPointerDown={(e) => {
                if (joyPointerRef.current) return;
                e.stopPropagation();
                safeCapture(e.currentTarget, e.pointerId);
                joyPointerRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
                if (joyKnobRef.current) {
                  joyKnobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
                }
              }}
              onPointerMove={(e) => {
                const origin = joyPointerRef.current;
                if (!origin || origin.id !== e.pointerId) return;
                const rawDx = e.clientX - origin.x;
                const rawDy = e.clientY - origin.y;
                const dist = Math.hypot(rawDx, rawDy);
                const maxR = 36;
                const clampedR = Math.min(dist, maxR);
                const nx = dist > 0.01 ? (rawDx / dist) * (clampedR / maxR) : 0;
                const ny = dist > 0.01 ? (rawDy / dist) * (clampedR / maxR) : 0;
                if (joyKnobRef.current) {
                  joyKnobRef.current.style.transform = `translate3d(${(nx * 24).toFixed(1)}px, ${(ny * 24).toFixed(1)}px, 0)`;
                }
                onMobileInput({ moveX: nx, moveY: ny });
              }}
              onPointerUp={(e) => {
                if (joyPointerRef.current?.id === e.pointerId) {
                  joyPointerRef.current = null;
                  if (joyKnobRef.current) {
                    joyKnobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
                  }
                  onMobileInput({ moveX: 0, moveY: 0 });
                }
              }}
              onPointerCancel={(e) => {
                if (joyPointerRef.current?.id === e.pointerId) {
                  joyPointerRef.current = null;
                  if (joyKnobRef.current) {
                    joyKnobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
                  }
                  onMobileInput({ moveX: 0, moveY: 0 });
                }
              }}
            >
              <div
                ref={joyKnobRef}
                className="pointer-events-none h-9 w-9 rounded-full bg-white/70 shadow-md will-change-transform"
              />
            </div>

            {/* Customizable Action Buttons positioned from hudLayout */}
            <button
              type="button"
              disabled={snap.skillPhase !== 'ready'}
              onPointerDown={(e) => {
                e.stopPropagation();
                if (snap.skillPhase === 'ready') onSkill();
              }}
              style={{
                left: `${hudLayout.buttons.skill.xPct}%`,
                top: `${hudLayout.buttons.skill.yPct}%`,
                transform: `translate(-50%, -50%) scale(${hudLayout.buttons.skill.scale})`,
                opacity: hudLayout.buttons.skill.opacity,
                backgroundColor: 'rgba(13, 20, 27, 0.9)',
                border: `2px solid ${snap.skillPhase === 'cooldown' ? 'rgba(255,255,255,0.22)' : activeChar.skill.accentHex}`,
              }}
              className="pointer-events-auto fixed flex h-12 w-12 touch-none select-none flex-col items-center justify-center rounded-full text-[9px] font-bold text-white"
            >
              <SkillIcon size={14} style={{ color: activeChar.skill.accentHex }} />
              <span className="leading-none mt-0.5">
                {snap.skillPhase === 'ready' ? 'KN' : `${Math.ceil(snap.skillTimer)}s`}
              </span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onReload();
              }}
              style={{
                left: `${hudLayout.buttons.reload.xPct}%`,
                top: `${hudLayout.buttons.reload.yPct}%`,
                transform: `translate(-50%, -50%) scale(${hudLayout.buttons.reload.scale})`,
                opacity: hudLayout.buttons.reload.opacity,
                backgroundColor: 'rgba(13, 20, 27, 0.88)',
              }}
              className="pointer-events-auto fixed flex h-12 w-12 touch-none select-none items-center justify-center rounded-full border border-amber-400/75 text-[10px] font-bold text-amber-200"
            >
              Nạp
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onGloo();
              }}
              style={{
                left: `${hudLayout.buttons.gloo.xPct}%`,
                top: `${hudLayout.buttons.gloo.yPct}%`,
                transform: `translate(-50%, -50%) scale(${hudLayout.buttons.gloo.scale})`,
                opacity: hudLayout.buttons.gloo.opacity,
                backgroundColor: 'rgba(13, 20, 27, 0.88)',
              }}
              className="pointer-events-auto fixed flex h-12 w-12 touch-none select-none items-center justify-center rounded-full border border-sky-400/75 text-[10px] font-bold text-sky-200"
            >
              Keo {snap.glooCount}
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onMedkit();
              }}
              style={{
                left: `${hudLayout.buttons.medkit.xPct}%`,
                top: `${hudLayout.buttons.medkit.yPct}%`,
                transform: `translate(-50%, -50%) scale(${hudLayout.buttons.medkit.scale})`,
                opacity: hudLayout.buttons.medkit.opacity,
                backgroundColor: 'rgba(13, 20, 27, 0.88)',
              }}
              className="pointer-events-auto fixed flex h-12 w-12 touch-none select-none items-center justify-center rounded-full border border-emerald-400/75 text-[10px] font-bold text-emerald-300"
            >
              Máu {snap.medkitCount}
            </button>

            <button
              type="button"
              data-testid="mobile-crouch-btn"
              aria-pressed={snap.isCrouching}
              onPointerDown={(e) => {
                e.stopPropagation();
                onToggleCrouch();
              }}
              style={{
                left: `${hudLayout.buttons.crouch.xPct}%`,
                top: `${hudLayout.buttons.crouch.yPct}%`,
                transform: `translate(-50%, -50%) scale(${hudLayout.buttons.crouch.scale})`,
                opacity: hudLayout.buttons.crouch.opacity,
                backgroundColor: snap.isCrouching ? 'rgba(126, 34, 206, 0.85)' : 'rgba(13, 20, 27, 0.88)',
                borderColor: snap.isCrouching ? '#e9d5ff' : 'rgba(192,132,252,0.75)',
              }}
              className={`pointer-events-auto fixed flex h-12 w-12 touch-none select-none flex-col items-center justify-center rounded-full border-2 text-[9px] font-bold text-white ${
                snap.isCrouching ? 'ring-2 ring-purple-300/80' : ''
              }`}
            >
              <ArrowDown size={13} className="text-purple-200" />
              <span className="leading-none mt-0.5">{snap.isCrouching ? 'Đứng' : 'Ngồi'}</span>
            </button>

            <button
              type="button"
              data-testid="prone-btn"
              aria-pressed={snap.isProne}
              onPointerDown={(e) => {
                e.stopPropagation();
                onToggleProne();
              }}
              style={{
                left: `${Math.max(40, hudLayout.buttons.crouch.xPct - 10.5)}%`,
                top: `${Math.min(88, hudLayout.buttons.crouch.yPct + 1)}%`,
                transform: 'translate(-50%, -50%)',
                backgroundColor: snap.isProne ? 'rgba(13, 148, 136, 0.88)' : 'rgba(13, 20, 27, 0.88)',
                borderColor: snap.isProne ? '#99f6e4' : 'rgba(45,212,191,0.75)',
              }}
              className={`pointer-events-auto fixed flex h-11 w-11 touch-none select-none flex-col items-center justify-center rounded-full border-2 text-[9px] font-bold text-white ${
                snap.isProne ? 'ring-2 ring-teal-300/80' : ''
              }`}
            >
              <span className="h-[3px] w-4 rounded-full bg-teal-200 mb-0.5" aria-hidden="true" />
              <span className="leading-none">{snap.isProne ? 'Đứng' : 'Nằm'}</span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onJump();
              }}
              style={{
                left: `${hudLayout.buttons.jump.xPct}%`,
                top: `${hudLayout.buttons.jump.yPct}%`,
                transform: `translate(-50%, -50%) scale(${hudLayout.buttons.jump.scale})`,
                opacity: hudLayout.buttons.jump.opacity,
                backgroundColor: 'rgba(13, 20, 27, 0.88)',
              }}
              className="pointer-events-auto fixed flex h-12 w-12 touch-none select-none items-center justify-center rounded-full border border-white/35 text-[10px] font-bold text-white"
            >
              Nhảy
            </button>

            <button
              type="button"
              data-testid="mobile-fire-btn"
              onPointerDown={(e) => {
                if (fireDragLastRef.current) return;
                e.stopPropagation();
                safeCapture(e.currentTarget, e.pointerId);
                fireDragLastRef.current = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
                onMobileInput({ firing: true });
              }}
              onPointerMove={(e) => {
                const last = fireDragLastRef.current;
                if (!last || last.pointerId !== e.pointerId) return;
                const dx = clampTouchDelta(e.clientX - last.x);
                const dy = clampTouchDelta(e.clientY - last.y);
                if (dx !== 0 || dy !== 0) {
                  onSwipeLook(dx * 1.42, dy * 1.42);
                }
                last.x = e.clientX;
                last.y = e.clientY;
              }}
              onPointerUp={(e) => {
                if (fireDragLastRef.current?.pointerId === e.pointerId) {
                  fireDragLastRef.current = null;
                  onMobileInput({ firing: false });
                }
              }}
              onPointerCancel={(e) => {
                if (fireDragLastRef.current?.pointerId === e.pointerId) {
                  fireDragLastRef.current = null;
                  onMobileInput({ firing: false });
                }
              }}
              style={{
                left: `${hudLayout.buttons.fire.xPct}%`,
                top: `${hudLayout.buttons.fire.yPct}%`,
                transform: `translate(-50%, -50%) scale(${hudLayout.buttons.fire.scale})`,
                opacity: hudLayout.buttons.fire.opacity,
              }}
              className="pointer-events-auto fixed flex h-14 w-14 touch-none select-none items-center justify-center rounded-full border-2 border-[#fef08a] bg-[#f59e0b] text-xs font-bold text-[#0f172a] shadow-lg active:scale-95 active:ring-2 active:ring-white/80"
            >
              Bắn
            </button>

            {/* Mobile Scope button (shown when AK47/AWM equipped) */}
            {hasScope && (
              <button
                type="button"
                data-testid="mobile-scope-btn"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                  onToggleAds();
                }}
                style={{
                  right: 'max(14px, env(safe-area-inset-right))',
                  top: '40%',
                  transform: 'translateY(-50%)',
                  backgroundColor: snap.isAds ? 'rgba(245, 158, 11, 0.32)' : 'rgba(13, 20, 27, 0.88)',
                  border: snap.isAds ? `2px solid ${activeScopeAccent}` : '1.5px solid rgba(250,204,21,0.75)',
                }}
                className="pointer-events-auto fixed flex h-12 w-12 touch-none select-none flex-col items-center justify-center rounded-full text-[9px] font-bold text-white shadow-lg active:scale-95"
              >
                <Crosshair size={15} style={{ color: snap.isAds ? activeScopeAccent : '#fde047' }} />
                <span className="leading-none mt-0.5">{weaponSpec?.id === 'awm' ? '8X' : '2X'}</span>
              </button>
            )}
          </>
        )}
      </div>
      )}
    </div>
  );
}
