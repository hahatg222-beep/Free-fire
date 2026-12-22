import type { GraphicsQuality } from './types';

export type HudControlKey =
  | 'skill'
  | 'medkit'
  | 'gloo'
  | 'crouch'
  | 'fire'
  | 'jump'
  | 'reload';

export interface HudButtonTransform {
  xPct: number; // 0..100 horizontal percentage offset
  yPct: number; // 0..100 vertical percentage offset
  scale: number; // 0.7..1.4
  opacity: number; // 0.5..1.0
}

export interface HudLayoutConfig {
  sensitivity: number; // 0.5..3.0
  graphicsQuality: GraphicsQuality;
  buttons: Record<HudControlKey, HudButtonTransform>;
}

export const HUD_CONTROL_LABELS: Record<HudControlKey, string> = {
  skill: 'Kỹ năng [E]',
  medkit: 'Cứu thương [F]',
  gloo: 'Bom keo [G]',
  crouch: 'Ngồi [C]',
  fire: 'Bắn',
  jump: 'Nhảy',
  reload: 'Nạp đạn [R]',
};

export const LAYOUT_STORAGE_KEY = 'lua_tu_do_layout_v1';

export function createDefaultHudLayout(): HudLayoutConfig {
  return {
    sensitivity: 1.35,
    graphicsQuality: 'medium',
    buttons: {
      skill: { xPct: 68, yPct: 62, scale: 0.96, opacity: 0.95 },
      medkit: { xPct: 68, yPct: 75, scale: 0.96, opacity: 0.95 },
      crouch: { xPct: 68, yPct: 88, scale: 0.96, opacity: 0.95 },
      jump: { xPct: 79, yPct: 88, scale: 0.96, opacity: 0.95 },
      reload: { xPct: 90, yPct: 62, scale: 0.95, opacity: 0.92 },
      gloo: { xPct: 90, yPct: 75, scale: 0.98, opacity: 0.95 },
      fire: { xPct: 90, yPct: 88, scale: 1.08, opacity: 1.0 },
    },
  };
}

export function clampButtonTransform(t: HudButtonTransform): HudButtonTransform {
  return {
    xPct: Math.max(5, Math.min(95, t.xPct)),
    yPct: Math.max(8, Math.min(94, t.yPct)),
    scale: Math.max(0.7, Math.min(1.4, Number(t.scale.toFixed(2)))),
    opacity: Math.max(0.5, Math.min(1.0, Number(t.opacity.toFixed(2)))),
  };
}

export function loadHudLayout(): HudLayoutConfig {
  try {
    const raw = localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (!raw) return createDefaultHudLayout();
    const parsed = JSON.parse(raw) as Partial<HudLayoutConfig>;
    const def = createDefaultHudLayout();
    const buttons = { ...def.buttons };
    if (parsed.buttons) {
      (Object.keys(def.buttons) as HudControlKey[]).forEach((k) => {
        const b = parsed.buttons?.[k];
        if (b && typeof b.xPct === 'number' && typeof b.yPct === 'number') {
          buttons[k] = clampButtonTransform({
            xPct: b.xPct,
            yPct: b.yPct,
            scale: typeof b.scale === 'number' ? b.scale : def.buttons[k].scale,
            opacity: typeof b.opacity === 'number' ? b.opacity : def.buttons[k].opacity,
          });
        }
      });
    }
    const q = parsed.graphicsQuality;
    const graphicsQuality: GraphicsQuality =
      q === 'low' || q === 'medium' || q === 'high' ? q : 'medium';
    return {
      sensitivity: Math.max(0.5, Math.min(3.0, Number(parsed.sensitivity) || 1.35)),
      graphicsQuality,
      buttons,
    };
  } catch {
    return createDefaultHudLayout();
  }
}

export function persistHudLayout(config: HudLayoutConfig): void {
  try {
    localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }
}
