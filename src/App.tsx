import { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Smartphone } from 'lucide-react';
import { FreeFireEngine } from './game/engine';
import { loadHudLayout, persistHudLayout, type HudLayoutConfig } from './game/layout';
import {
  loadPlayerIdentity,
  persistPlayerIdentity,
  type PlayerIdentity,
} from './game/playerIdentity';
import { normalizeSurvivalTeamSize } from './game/team';
import type { HudSnapshot } from './game/types';
import { LobbyOverlay } from './components/LobbyOverlay';
import { SettingsModal } from './components/SettingsModal';
import { ProfileModal } from './components/ProfileModal';
import { GameHud } from './components/GameHud';
import { EndModal, PauseModal } from './components/StatusModals';
import { IntroSplash } from './components/IntroSplash';
import { TacticalMapModal } from './components/TacticalMapModal';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FreeFireEngine | null>(null);
  const [snap, setSnap] = useState<HudSnapshot | null>(null);
  const [hudLayout, setHudLayout] = useState<HudLayoutConfig>(() => loadHudLayout());
  const [identity, setIdentity] = useState<PlayerIdentity>(() => loadPlayerIdentity());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [showIntro, setShowIntro] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('autostart') !== '1';
    } catch {
      return true;
    }
  });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [rotateDismissed, setRotateDismissed] = useState(false);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
        try {
          const orientation = screen.orientation as ScreenOrientation & {
            lock?: (o: string) => Promise<void>;
          };
          await orientation.lock?.('landscape');
        } catch {
          // Some browsers only allow orientation lock inside installed PWA / supported devices
        }
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Safe fallback inside restricted iframes
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setIsPortraitMobile(h > w && w < 640);
    };
    onResize();
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('resize', onResize);
    const onMapKey = (e: KeyboardEvent) => {
      if (e.code === 'Tab') {
        e.preventDefault();
        setMapOpen((prev) => !prev);
      } else if (e.code === 'Escape') {
        setMapOpen((prev) => {
          if (prev) {
            e.preventDefault();
            e.stopPropagation();
            return false;
          }
          return prev;
        });
      }
    };
    window.addEventListener('keydown', onMapKey, true);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onMapKey, true);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const reqMode = params.get('mode') === 'clash' ? 'clash' : 'survival';
    const rawTeamParam = params.get('team');
    const reqTeam = rawTeamParam !== null ? normalizeSurvivalTeamSize(Number(rawTeamParam)) : null;
    const isAutostart = params.get('autostart') === '1';

    let disposed = false;
    let bootTimer = 0;

    const bootEngine = () => {
      if (disposed || !mountRef.current) return;
      const engine = new FreeFireEngine(mountRef.current, (next) => {
        setSnap(next);
      });
      engine.setSensitivity(hudLayout.sensitivity);
      engine.setGraphicsQuality(hudLayout.graphicsQuality);
      engineRef.current = engine;

      if (reqTeam !== null) {
        engine.setSurvivalTeamSize(reqTeam);
      }
      if (reqMode === 'clash') {
        engine.setMode('clash');
      }
      if (isAutostart) {
        engine.startMatch(true, reqMode);
      }
    };

    if (isAutostart) {
      bootEngine();
    } else {
      // Paint IntroSplash first, then initialize the 3D scene behind it
      bootTimer = window.setTimeout(bootEngine, 80);
    }

    return () => {
      disposed = true;
      window.clearTimeout(bootTimer);
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleSaveLayout = (next: HudLayoutConfig) => {
    setHudLayout(next);
    persistHudLayout(next);
    engineRef.current?.setSensitivity(next.sensitivity);
    engineRef.current?.setGraphicsQuality(next.graphicsQuality);
    setSettingsOpen(false);
  };

  const handleSaveIdentity = (next: PlayerIdentity) => {
    const clean = persistPlayerIdentity(next);
    setIdentity(clean);
    setProfileOpen(false);
  };

  const rankTier = (() => {
    const wins = snap?.bestStats.totalBooyahs ?? 0;
    if (wins >= 10) return 'Huyền Thoại';
    if (wins >= 5) return 'Cao Thủ';
    if (wins >= 2) return 'Kim Cương';
    return 'Bạch Kim';
  })();

  return (
    <main className="relative h-dvh w-dvw overflow-hidden bg-[#0e1a24]">
      {/* Dedicated isolated WebGL canvas container (edge-to-edge full-bleed) */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {snap && snap.phase === 'title' && !settingsOpen && !profileOpen && (
        <LobbyOverlay
          snap={snap}
          identity={identity}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onStart={() => engineRef.current?.startMatch(false)}
          onSetMode={(m) => engineRef.current?.setMode(m)}
          onSetSurvivalTeamSize={(size) => engineRef.current?.setSurvivalTeamSize(size)}
          onSetDifficulty={(d) => engineRef.current?.setDifficulty(d)}
          onSelectCharacter={(id) => engineRef.current?.setCharacter(id)}
          onSetPassive={(slot, id) => engineRef.current?.setPassiveSkill(slot, id)}
          onSpinRoyale={(count) => engineRef.current?.spinRoyale(count) ?? { ok: false, rewards: [] }}
          onPreviewWeapon={(w) => engineRef.current?.setPreviewWeapon(w)}
          onArmoryInspect={(active) => engineRef.current?.setArmoryInspect(active)}
          onPreviewLevel={(lv) => engineRef.current?.setPreviewSkinLevel(lv)}
          onRotateArmory={(dx) => engineRef.current?.rotateArmory(dx)}
          onUpgradeSkin={(w) => engineRef.current?.upgradeSkin(w)}
          onEquipSkin={(w, skinId) => engineRef.current?.equipSkin(w, skinId)}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenProfile={() => setProfileOpen(true)}
        />
      )}

      {snap && (snap.phase === 'plane' || snap.phase === 'playing' || snap.phase === 'dropping') && (
        <GameHud
          snap={snap}
          hudLayout={hudLayout}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onSelectSlot={(idx) => engineRef.current?.selectSlot(idx)}
          onReload={() => engineRef.current?.triggerReload()}
          onGloo={() => engineRef.current?.triggerGlooWall()}
          onMedkit={() => engineRef.current?.triggerMedkit()}
          onSkill={() => engineRef.current?.triggerSkill()}
          onJump={() => engineRef.current?.triggerJump()}
          onToggleCrouch={() => engineRef.current?.toggleCrouch()}
          onToggleProne={() => engineRef.current?.toggleProne()}
          onJumpFromPlane={() => engineRef.current?.triggerJumpFromPlane()}
          onPickupWeapon={() => engineRef.current?.triggerPickupWeapon()}
          onToggleAds={() => engineRef.current?.toggleAds()}
          onBuyClashItem={(id) => engineRef.current?.buyClashItem(id)}
          onSkipClashBuy={() => engineRef.current?.skipClashBuyPhase()}
          onTogglePause={() => engineRef.current?.togglePause()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onRestart={() => engineRef.current?.startMatch(true)}
          onMobileInput={(patch) => engineRef.current?.setMobileInput(patch)}
          onSwipeLook={(dx, dy) => engineRef.current?.rotateCameraByDelta(dx, dy)}
          onOpenMap={() => setMapOpen(true)}
          onRevive={() => engineRef.current?.triggerRevive()}
          onCycleSpectate={() => engineRef.current?.cycleSpectateTarget()}
        />
      )}

      {mapOpen && snap && (snap.phase === 'plane' || snap.phase === 'playing' || snap.phase === 'dropping') && (
        <TacticalMapModal snap={snap} onClose={() => setMapOpen(false)} />
      )}

      {snap && snap.phase === 'paused' && !settingsOpen && (
        <PauseModal
          onResume={() => engineRef.current?.togglePause()}
          onRestart={() => engineRef.current?.startMatch(false)}
          onOpenSettings={() => setSettingsOpen(true)}
          onTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {snap && (snap.phase === 'victory' || snap.phase === 'defeat') && snap.endSnapshot && (
        <EndModal
          summary={snap.endSnapshot}
          onReplay={() => engineRef.current?.startMatch(false)}
          onTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          layout={hudLayout}
          onSave={handleSaveLayout}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {profileOpen && snap && (
        <ProfileModal
          identity={identity}
          stats={snap.bestStats}
          rankLabel={rankTier}
          onSave={handleSaveIdentity}
          onClose={() => setProfileOpen(false)}
        />
      )}

      {showIntro && (
        <IntroSplash
          onFinish={() => setShowIntro(false)}
          onPlaySound={() => engineRef.current?.playIntroSound()}
          onStopSound={() => engineRef.current?.stopIntroSound()}
        />
      )}

      {/* Sleek landscape-fullscreen suggestion on narrow portrait phones (dismissible) */}
      {isPortraitMobile && !rotateDismissed && (
        <div
          className="fixed inset-x-3 bottom-3 z-50 flex items-center justify-between gap-3 rounded-xl border border-[#f5c451]/60 px-3.5 py-2.5 shadow-2xl"
          style={{ backgroundColor: 'rgba(10, 17, 26, 0.94)' }}
          data-testid="rotate-banner"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Smartphone className="h-5 w-5 shrink-0 -rotate-90 text-[#fde047]" />
            <div className="min-w-0">
              <div className="text-xs font-bold text-white leading-tight">
                Xoay ngang để chơi tràn viền
              </div>
              <div className="text-[10px] text-white/70 truncate">
                Tầm nhìn rộng &amp; thao tác bắn mượt hơn
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                void toggleFullscreen();
                setRotateDismissed(true);
              }}
              className="flex cursor-pointer items-center gap-1 rounded-md bg-[#f59e0b] px-2.5 py-1.5 text-[11px] font-bold text-[#0d141b] whitespace-nowrap"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Toàn màn</span>
            </button>
            <button
              type="button"
              onClick={() => setRotateDismissed(true)}
              className="cursor-pointer rounded-md border border-white/20 px-2 py-1.5 text-[11px] font-semibold text-white/80 whitespace-nowrap"
            >
              Ẩn
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
