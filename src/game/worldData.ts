import type { BoxCollider, LandmarkDef, LootDef, Vec2 } from './types';
import { ISLAND_RADIUS } from './constants';

export const LANDMARKS: LandmarkDef[] = [
  { id: 'clock_tower', name: 'Tháp Đồng Hồ', x: 0, z: 0, radius: 14 },
  { id: 'lighthouse', name: 'Hải Đăng', x: 34, z: -22, radius: 13 },
  { id: 'warehouse', name: 'Nhà Kho', x: -30, z: -18, radius: 14 },
  { id: 'village', name: 'Làng Biển', x: -20, z: 28, radius: 14 },
  { id: 'harbor', name: 'Trạm Cảng', x: 56, z: 36, radius: 16 },
  { id: 'fortress', name: 'Pháo Đài', x: -56, z: -42, radius: 16 },
  { id: 'radar', name: 'Trạm Radar', x: -18, z: -80, radius: 14 },
  { id: 'reef', name: 'Bãi Đá Nam', x: 34, z: 76, radius: 14 },
];

export type DoorSide = 'south' | 'north' | 'east' | 'west';

export interface BuildingDef {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  roofColor: number;
  wallColor: number;
  kind: 'house' | 'warehouse' | 'tower' | 'lighthouse' | 'shack' | 'villa2';
  rotation?: number; // multiple of PI/2 for clean AABB
  enterable?: boolean;
  doorSide?: DoorSide;
}

export const VILLA_DECK_Y = 3.2;
export const VILLA_STAIR_W = 2.2;
export const VILLA_LANDING_D = 2.4;
export const VILLA_PARAPET_H = 1.05;
export const WALL_THICKNESS = 0.34;
export const DOOR_WIDTH = 2.35;
export const DOOR_HEIGHT = 2.55;

export const BUILDINGS: BuildingDef[] = [
  // Central Clock Tower monument (landmark) — solid base + tall spire
  { id: 'b_clock', x: 0, z: 0, w: 6.2, d: 6.2, h: 16.5, roofColor: 0x3b4958, wallColor: 0xe6d9c3, kind: 'tower' },

  // Signature 2-Story Tactical Villas (enterable ground floor + walkable exterior staircase + 2nd-floor deck!)
  { id: 'b_villa2_plaza', x: 15.5, z: 2.0, w: 8.8, d: 6.8, h: 6.4, roofColor: 0xb84c35, wallColor: 0xf1e5cf, kind: 'villa2', enterable: true, doorSide: 'west' },
  { id: 'b_villa2_north', x: 14.0, z: -42.0, w: 8.8, d: 6.8, h: 6.4, roofColor: 0x2f6d73, wallColor: 0xece0cb, kind: 'villa2', enterable: true, doorSide: 'south' },

  // Coastal Lighthouse (northeast landmark)
  { id: 'b_lighthouse', x: 36, z: -24, w: 5.0, d: 5.0, h: 18.0, roofColor: 0xc93b2b, wallColor: 0xf4f1ea, kind: 'lighthouse' },
  { id: 'b_lh_shed', x: 27, z: -17, w: 7.0, d: 5.2, h: 3.8, roofColor: 0xb85233, wallColor: 0xdfd3be, kind: 'house', enterable: true, doorSide: 'south' },

  // Warehouse Compound (northwest)
  { id: 'b_wh_main', x: -32, z: -20, w: 11.5, d: 7.2, h: 5.2, roofColor: 0x4b5c6b, wallColor: 0xbec5cc, kind: 'warehouse' },
  { id: 'b_wh_side', x: -19, z: -28, w: 6.6, d: 4.8, h: 3.6, roofColor: 0x8f4e37, wallColor: 0xd9cbb8, kind: 'house', enterable: true, doorSide: 'south' },

  // Coastal Village (southwest) — enterable houses with real doors
  { id: 'b_vil_1', x: -24, z: 24, w: 6.8, d: 5.4, h: 3.8, roofColor: 0xc65b36, wallColor: 0xeadbc4, kind: 'house', enterable: true, doorSide: 'east' },
  { id: 'b_vil_2', x: -12, z: 33, w: 6.2, d: 4.8, h: 3.6, roofColor: 0x3f7b70, wallColor: 0xefe2cf, kind: 'house', enterable: true, doorSide: 'north' },
  { id: 'b_vil_3', x: -32, z: 34, w: 5.2, d: 4.2, h: 3.4, roofColor: 0xc07b32, wallColor: 0xe6d6bc, kind: 'shack' },

  // East outpost houses (balanced cover around island)
  { id: 'b_east_1', x: 28, z: 18, w: 6.8, d: 5.2, h: 3.9, roofColor: 0xb84c35, wallColor: 0xe7dac5, kind: 'house', enterable: true, doorSide: 'west' },
  { id: 'b_east_2', x: 16, z: 34, w: 5.6, d: 4.4, h: 3.5, roofColor: 0x3c6f6d, wallColor: 0xe5d6bf, kind: 'shack' },

  // North ridge outpost
  { id: 'b_north_1', x: 4, z: -34, w: 7.4, d: 5.0, h: 3.8, roofColor: 0xa64d36, wallColor: 0xe2d4be, kind: 'house', enterable: true, doorSide: 'south' },

  // Expanded Outer Map POIs — Harbor (SE)
  { id: 'b_harbor_wh', x: 58, z: 34, w: 12.0, d: 7.0, h: 5.2, roofColor: 0x3b5f7a, wallColor: 0xcbd5e1, kind: 'warehouse' },
  { id: 'b_harbor_h1', x: 48, z: 48, w: 6.8, d: 5.0, h: 3.8, roofColor: 0xb85233, wallColor: 0xeadbc4, kind: 'house', enterable: true, doorSide: 'north' },

  // Expanded Outer Map POIs — Fortress (NW)
  { id: 'b_fort_main', x: -56, z: -44, w: 10.5, d: 8.5, h: 6.2, roofColor: 0x334155, wallColor: 0xc6c3b8, kind: 'warehouse' },
  { id: 'b_fort_tower', x: -66, z: -32, w: 5.4, d: 5.4, h: 11.5, roofColor: 0x475569, wallColor: 0xd8d1c4, kind: 'tower' },

  // Expanded North & South coastal outposts
  { id: 'b_far_n', x: 20, z: -60, w: 7.6, d: 5.2, h: 3.9, roofColor: 0x9a3412, wallColor: 0xe6d8c3, kind: 'house', enterable: true, doorSide: 'south' },
  { id: 'b_far_s', x: -16, z: 62, w: 7.4, d: 5.2, h: 3.8, roofColor: 0x3f7b70, wallColor: 0xebe0cc, kind: 'house', enterable: true, doorSide: 'north' },
  { id: 'b_far_e', x: 64, z: -8, w: 6.8, d: 5.0, h: 3.8, roofColor: 0xc07b32, wallColor: 0xe7d6bc, kind: 'house' },
  { id: 'b_far_w', x: -64, z: 18, w: 7.2, d: 5.0, h: 3.9, roofColor: 0xb84c35, wallColor: 0xe5d4be, kind: 'house' },
  // Outer ring POIs for wider survival island
  { id: 'b_radar_hq', x: -18, z: -80, w: 9.0, d: 6.0, h: 5.0, roofColor: 0x334155, wallColor: 0xdbe4ee, kind: 'warehouse' },
  { id: 'b_reef_h1', x: 34, z: 76, w: 7.2, d: 5.2, h: 3.9, roofColor: 0xb85233, wallColor: 0xeadbc4, kind: 'house', enterable: true, doorSide: 'north' },
];

export interface CrateDef {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  style: 'wood' | 'container_red' | 'container_blue' | 'sandbag';
}

export const CRATES: CrateDef[] = [
  // Clock tower courtyard cover
  { id: 'c_ct_1', x: 9.5, z: 7.5, w: 2.2, d: 2.2, h: 1.8, style: 'wood' },
  { id: 'c_ct_2', x: -9.5, z: 6.5, w: 3.4, d: 1.4, h: 1.3, style: 'sandbag' },
  { id: 'c_ct_3', x: 8.5, z: -8.5, w: 3.4, d: 1.4, h: 1.3, style: 'sandbag' },
  { id: 'c_ct_4', x: -8.5, z: -9.5, w: 2.2, d: 2.2, h: 1.8, style: 'wood' },
  // Near spawn sightline cover (left/right of path so player spawns facing clear road to Clock Tower!)
  { id: 'c_sp_1', x: -6.5, z: 18, w: 2.4, d: 2.4, h: 1.7, style: 'wood' },
  { id: 'c_sp_2', x: 7.2, z: 17.5, w: 3.6, d: 1.4, h: 1.25, style: 'sandbag' },

  // Warehouse shipping containers
  { id: 'c_wh_1', x: -24, z: -10, w: 5.2, d: 2.3, h: 2.4, style: 'container_red' },
  { id: 'c_wh_2', x: -37, z: -6, w: 2.3, d: 5.2, h: 2.4, style: 'container_blue' },
  { id: 'c_wh_3', x: -17, z: -15, w: 2.2, d: 2.2, h: 1.7, style: 'wood' },
  { id: 'c_wh_4', x: -42, z: -22, w: 2.2, d: 2.2, h: 1.7, style: 'wood' },

  // Lighthouse cover
  { id: 'c_lh_1', x: 25, z: -29, w: 5.0, d: 2.2, h: 2.3, style: 'container_blue' },
  { id: 'c_lh_2', x: 22, z: -10, w: 3.4, d: 1.4, h: 1.3, style: 'sandbag' },
  { id: 'c_lh_3', x: 41, z: -14, w: 2.2, d: 2.2, h: 1.8, style: 'wood' },

  // Village cover
  { id: 'c_vil_1', x: -16, z: 22, w: 3.4, d: 1.4, h: 1.25, style: 'sandbag' },
  { id: 'c_vil_2', x: -34, z: 23, w: 2.2, d: 2.2, h: 1.7, style: 'wood' },

  // East cover
  { id: 'c_east_1', x: 19, z: 12, w: 5.2, d: 2.2, h: 2.3, style: 'container_red' },
  { id: 'c_east_2', x: 38, z: 10, w: 3.4, d: 1.4, h: 1.3, style: 'sandbag' },
  { id: 'c_east_3', x: 22, z: 27, w: 2.2, d: 2.2, h: 1.7, style: 'wood' },

  // North/west connector cover
  { id: 'c_mid_1', x: -4, z: -24, w: 3.4, d: 1.4, h: 1.3, style: 'sandbag' },
  { id: 'c_mid_2', x: 14, z: -20, w: 2.2, d: 2.2, h: 1.7, style: 'wood' },
  { id: 'c_mid_3', x: -42, z: 10, w: 5.0, d: 2.2, h: 2.3, style: 'container_blue' },
  { id: 'c_mid_4', x: 44, z: -2, w: 2.2, d: 2.2, h: 1.7, style: 'wood' },

  // Outer expanded map containers & sandbag bunkers
  { id: 'c_out_1', x: 52, z: 24, w: 5.4, d: 2.3, h: 2.4, style: 'container_red' },
  { id: 'c_out_2', x: 65, z: 24, w: 2.3, d: 5.2, h: 2.4, style: 'container_blue' },
  { id: 'c_out_3', x: -50, z: -30, w: 5.2, d: 2.2, h: 2.3, style: 'container_blue' },
  { id: 'c_out_4', x: -54, z: 8, w: 3.6, d: 1.4, h: 1.3, style: 'sandbag' },
  { id: 'c_out_5', x: 14, z: -50, w: 3.6, d: 1.4, h: 1.3, style: 'sandbag' },
  { id: 'c_out_6', x: -6, z: 54, w: 5.0, d: 2.2, h: 2.3, style: 'container_red' },
  { id: 'c_out_7', x: 56, z: -18, w: 2.4, d: 2.4, h: 1.8, style: 'wood' },
  { id: 'c_out_8', x: -42, z: 52, w: 2.4, d: 2.4, h: 1.8, style: 'wood' },
  { id: 'c_out_9', x: -24, z: -72, w: 5.0, d: 2.2, h: 2.3, style: 'container_blue' },
  { id: 'c_out_10', x: 42, z: 70, w: 3.6, d: 1.4, h: 1.3, style: 'sandbag' },
  { id: 'c_out_11', x: 78, z: -6, w: 5.0, d: 2.2, h: 2.3, style: 'container_red' },
  { id: 'c_out_12', x: -78, z: 10, w: 3.6, d: 1.4, h: 1.3, style: 'sandbag' },
];

export interface RockDef {
  x: number;
  z: number;
  r: number;
  h: number;
}

export const ROCKS: RockDef[] = [
  { x: 50, z: -32, r: 2.8, h: 2.6 },
  { x: 52, z: 18, r: 2.5, h: 2.2 },
  { x: -49, z: 22, r: 3.0, h: 2.8 },
  { x: -48, z: -36, r: 2.8, h: 2.4 },
  { x: 12, z: -50, r: 2.6, h: 2.3 },
  { x: -8, z: 48, r: 2.4, h: 2.1 },
  { x: 38, z: 38, r: 2.6, h: 2.2 },
  { x: -38, z: 44, r: 2.4, h: 2.0 },
  { x: 16, z: -8, r: 1.6, h: 1.35 },
  { x: -16, z: 10, r: 1.7, h: 1.4 },
  { x: 74, z: 18, r: 3.2, h: 2.9 },
  { x: 72, z: -38, r: 3.0, h: 2.6 },
  { x: -74, z: 36, r: 3.2, h: 2.8 },
  { x: -72, z: -14, r: 2.8, h: 2.5 },
  { x: -34, z: -68, r: 3.0, h: 2.6 },
  { x: 40, z: 66, r: 3.1, h: 2.8 },
  { x: 4, z: 74, r: 2.8, h: 2.4 },
  { x: -8, z: -74, r: 2.9, h: 2.5 },
  { x: 84, z: 14, r: 3.1, h: 2.7 },
  { x: -86, z: -6, r: 3.2, h: 2.8 },
  { x: 22, z: 84, r: 2.9, h: 2.5 },
  { x: -46, z: -72, r: 3.0, h: 2.7 },
];

export interface PalmDef {
  x: number;
  z: number;
  scale: number;
  rot: number;
  lean: number;
}

export const PALMS: PalmDef[] = [
  // Coastal ring + oasis clusters (placed outside roads & buildings)
  { x: -50, z: -6, scale: 1.15, rot: 0.4, lean: 0.14 },
  { x: -52, z: 10, scale: 0.95, rot: 1.8, lean: 0.18 },
  { x: -44, z: 28, scale: 1.1, rot: 2.3, lean: 0.12 },
  { x: -24, z: 46, scale: 1.2, rot: 0.8, lean: 0.16 },
  { x: -2, z: 50, scale: 1.0, rot: 3.1, lean: 0.15 },
  { x: 24, z: 46, scale: 1.12, rot: 1.2, lean: 0.14 },
  { x: 46, z: 28, scale: 1.05, rot: 2.7, lean: 0.18 },
  { x: 52, z: 6, scale: 1.18, rot: 0.3, lean: 0.12 },
  { x: 50, z: -18, scale: 0.98, rot: 1.9, lean: 0.15 },
  { x: 42, z: -40, scale: 1.15, rot: 2.4, lean: 0.13 },
  { x: 20, z: -48, scale: 1.08, rot: 0.7, lean: 0.16 },
  { x: -14, z: -48, scale: 1.12, rot: 2.1, lean: 0.14 },
  { x: -34, z: -42, scale: 0.96, rot: 1.0, lean: 0.15 },
  { x: -46, z: -26, scale: 1.1, rot: 2.9, lean: 0.12 },
  // Interior tropical accents
  { x: 14, z: 22, scale: 0.92, rot: 1.3, lean: 0.1 },
  { x: -10, z: 16, scale: 0.88, rot: 2.5, lean: 0.1 },
  { x: 18, z: -32, scale: 0.95, rot: 0.6, lean: 0.11 },
  { x: -12, z: -36, scale: 0.9, rot: 2.2, lean: 0.1 },
  { x: 40, z: 2, scale: 1.0, rot: 1.7, lean: 0.11 },
  { x: -38, z: 2, scale: 0.96, rot: 0.2, lean: 0.12 },
  { x: 30, z: -34, scale: 0.9, rot: 2.8, lean: 0.1 },
  { x: -6, z: 40, scale: 0.94, rot: 0.9, lean: 0.12 },
  { x: 32, z: 30, scale: 1.02, rot: 1.5, lean: 0.13 },
  { x: -28, z: 12, scale: 0.9, rot: 3.0, lean: 0.1 },
  // Outer coastal palm ring for expanded island
  { x: -78, z: 0, scale: 1.25, rot: 0.5, lean: 0.15 },
  { x: -74, z: -28, scale: 1.15, rot: 1.4, lean: 0.13 },
  { x: -58, z: -62, scale: 1.2, rot: 2.2, lean: 0.16 },
  { x: -24, z: -76, scale: 1.1, rot: 0.9, lean: 0.14 },
  { x: 16, z: -78, scale: 1.25, rot: 2.7, lean: 0.15 },
  { x: 54, z: -62, scale: 1.15, rot: 1.1, lean: 0.12 },
  { x: 76, z: -26, scale: 1.2, rot: 0.3, lean: 0.16 },
  { x: 78, z: 10, scale: 1.12, rot: 2.0, lean: 0.14 },
  { x: 68, z: 46, scale: 1.22, rot: 1.7, lean: 0.15 },
  { x: 32, z: 72, scale: 1.18, rot: 2.9, lean: 0.13 },
  { x: -10, z: 78, scale: 1.12, rot: 0.6, lean: 0.15 },
  { x: -48, z: 64, scale: 1.24, rot: 2.4, lean: 0.14 },
  { x: -70, z: 42, scale: 1.1, rot: 1.2, lean: 0.16 },
  // Wider outer coastline palms
  { x: -88, z: 18, scale: 1.24, rot: 0.7, lean: 0.15 },
  { x: -82, z: -42, scale: 1.18, rot: 1.9, lean: 0.14 },
  { x: -40, z: -86, scale: 1.22, rot: 2.6, lean: 0.16 },
  { x: 34, z: -84, scale: 1.15, rot: 0.3, lean: 0.13 },
  { x: 86, z: -32, scale: 1.22, rot: 1.5, lean: 0.16 },
  { x: 88, z: 26, scale: 1.2, rot: 2.2, lean: 0.15 },
  { x: 56, z: 74, scale: 1.18, rot: 0.8, lean: 0.14 },
  { x: -24, z: 86, scale: 1.22, rot: 2.9, lean: 0.15 },
];

export const ROAD_SEGMENTS: Array<{ x1: number; z1: number; x2: number; z2: number; width: number }> = [
  { x1: 0, z1: 28, x2: 0, z2: -32, width: 4.8 },
  { x1: -32, z1: -18, x2: 32, z2: -18, width: 4.2 },
  { x1: -24, z1: 26, x2: 28, z2: 18, width: 4.2 },
  { x1: 0, z1: 0, x2: 30, z2: -18, width: 3.8 },
  { x1: 0, z1: 0, x2: -28, z2: -16, width: 3.8 },
  { x1: 0, z1: 0, x2: -20, z2: 26, width: 3.8 },
  // Outer highway spokes
  { x1: 28, z1: 18, x2: 56, z2: 34, width: 4.0 },
  { x1: -32, z1: -20, x2: -56, z2: -44, width: 4.0 },
  { x1: 4, z1: -34, x2: 20, z2: -60, width: 3.8 },
  { x1: -12, z1: 33, x2: -16, z2: 62, width: 3.8 },
  { x1: 36, z1: -24, x2: 64, z2: -8, width: 3.6 },
  { x1: -32, z1: 26, x2: -64, z2: 18, width: 3.6 },
  { x1: -18, z1: -36, x2: -18, z2: -80, width: 3.6 },
  { x1: 24, z1: 42, x2: 34, z2: 76, width: 3.6 },
];

export function groundHeightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);
  // Flat central plaza and village/road corridors
  let h = 0;

  // Gentle coastal slope into sea beyond r=94 (wider tropical island)
  if (r > 94) {
    const t = Math.min(1, (r - 94) / (ISLAND_RADIUS - 94 + 6));
    h -= t * t * 3.8;
  } else {
    // Subtle rolling tropical hills outside the flat central plaza
    const plazaFade = Math.max(0, Math.min(1, (r - 16) / 14));
    const wave =
      Math.sin(x * 0.055 + 0.4) * Math.cos(z * 0.06 - 0.3) * 1.15 +
      Math.sin((x + z) * 0.038) * 0.55;
    h += Math.max(0, wave) * plazaFade;

    // Flatten around major buildings so every prop sits flush without floating corners
    for (let i = 0; i < BUILDINGS.length; i++) {
      const b = BUILDINGS[i];
      const dist = Math.hypot(x - b.x, z - b.z);
      const flatR = Math.max(b.w, b.d) * 0.72 + 2.5;
      if (dist < flatR) {
        return 0;
      }
      if (dist < flatR + 5) {
        const blend = (dist - flatR) / 5;
        h *= blend;
      }
    }
  }
  return h;
}

/**
 * Height-aware walkable floor query for both terrain and multi-story villa stairs/2nd-floor decks.
 */
export function walkableSurfaceHeightAt(x: number, z: number, curY: number): number {
  const baseY = groundHeightAt(x, z);
  let best = baseY;

  for (let i = 0; i < BUILDINGS.length; i++) {
    const b = BUILDINGS[i];
    if (b.kind !== 'villa2') continue;
    const lx = x - b.x;
    const lz = z - b.z;
    const hw = b.w / 2;
    const hd = b.d / 2;
    const bBase = groundHeightAt(b.x, b.z);
    const deckY = bBase + VILLA_DECK_Y;

    // 2nd-floor main deck footprint (only snap up when already elevated near/above deck!)
    if (lx >= -hw - 0.15 && lx <= hw + 0.15 && lz >= -hd - 0.15 && lz <= hd + 0.15) {
      if (curY >= deckY - 1.15 && deckY > best) {
        best = deckY;
      }
      continue;
    }

    // Attached exterior staircase + upper landing on the east side (+X)
    if (lx >= hw - 0.05 && lx <= hw + VILLA_STAIR_W + 0.15 && lz >= -hd - 0.15 && lz <= hd + 0.35) {
      const landingMaxZ = -hd + VILLA_LANDING_D;
      if (lz <= landingMaxZ) {
        // Upper landing connects flat at deckY
        if (curY >= deckY - 1.25 && deckY > best) {
          best = deckY;
        }
      } else {
        // Linear ramp rising from south (+hd -> bBase) up to landingMaxZ (-> deckY)
        const rampLen = Math.max(0.5, hd - landingMaxZ);
        const t = Math.max(0, Math.min(1, (hd - lz) / rampLen));
        const rampY = bBase + t * VILLA_DECK_Y;
        if (curY >= rampY - 1.2 && rampY > best) {
          best = rampY;
        }
      }
    }
  }

  return best;
}

function pushWallWithDoor(
  out: BoxCollider[],
  b: BuildingDef,
  y0: number,
  wallH: number,
  side: DoorSide,
  hasDoor: boolean
): void {
  const hw = b.w / 2;
  const hd = b.d / 2;
  const ht = WALL_THICKNESS / 2;
  const minY = y0;
  const maxY = y0 + wallH;
  const doorHalf = DOOR_WIDTH / 2;

  if (side === 'south' || side === 'north') {
    const cz = side === 'south' ? b.z + hd - ht : b.z - hd + ht;
    if (!hasDoor) {
      out.push({ id: `${b.id}_${side}`, cx: b.x, cz, hx: hw, hz: ht, minY, maxY, kind: 'building' });
      return;
    }
    const segLen = Math.max(0.25, hw - doorHalf);
    const segHalf = segLen / 2;
    out.push({
      id: `${b.id}_${side}_l`,
      cx: b.x - hw + segHalf,
      cz,
      hx: segHalf,
      hz: ht,
      minY,
      maxY,
      kind: 'building',
    });
    out.push({
      id: `${b.id}_${side}_r`,
      cx: b.x + hw - segHalf,
      cz,
      hx: segHalf,
      hz: ht,
      minY,
      maxY,
      kind: 'building',
    });
    if (wallH > DOOR_HEIGHT + 0.15) {
      out.push({
        id: `${b.id}_${side}_hdr`,
        cx: b.x,
        cz,
        hx: doorHalf,
        hz: ht,
        minY: y0 + DOOR_HEIGHT,
        maxY,
        kind: 'building',
      });
    }
  } else {
    const cx = side === 'east' ? b.x + hw - ht : b.x - hw + ht;
    if (!hasDoor) {
      out.push({ id: `${b.id}_${side}`, cx, cz: b.z, hx: ht, hz: hd, minY, maxY, kind: 'building' });
      return;
    }
    const segLen = Math.max(0.25, hd - doorHalf);
    const segHalf = segLen / 2;
    out.push({
      id: `${b.id}_${side}_n`,
      cx,
      cz: b.z - hd + segHalf,
      hx: ht,
      hz: segHalf,
      minY,
      maxY,
      kind: 'building',
    });
    out.push({
      id: `${b.id}_${side}_s`,
      cx,
      cz: b.z + hd - segHalf,
      hx: ht,
      hz: segHalf,
      minY,
      maxY,
      kind: 'building',
    });
    if (wallH > DOOR_HEIGHT + 0.15) {
      out.push({
        id: `${b.id}_${side}_hdr`,
        cx,
        cz: b.z,
        hx: ht,
        hz: doorHalf,
        minY: y0 + DOOR_HEIGHT,
        maxY,
        kind: 'building',
      });
    }
  }
}

export function buildStaticColliders(): BoxCollider[] {
  const out: BoxCollider[] = [];

  for (const b of BUILDINGS) {
    const y0 = groundHeightAt(b.x, b.z);
    if (b.kind === 'villa2') {
      const hw = b.w / 2;
      const hd = b.d / 2;
      // Ground floor: hollow 4 walls with 2 open doorways (primary doorSide + south for easy flow)
      const secondDoor: DoorSide = b.doorSide === 'south' ? 'west' : 'south';
      (['north', 'south', 'east', 'west'] as DoorSide[]).forEach((side) => {
        pushWallWithDoor(out, b, y0, VILLA_DECK_Y - 0.18, side, side === b.doorSide || side === secondDoor);
      });
      // Thin 2nd-floor slab collider (blocks bullets/camera vertically; players walk cleanly under or on top!)
      out.push({
        id: `${b.id}_slab`,
        cx: b.x,
        cz: b.z,
        hx: hw,
        hz: hd,
        minY: y0 + VILLA_DECK_Y - 0.24,
        maxY: y0 + VILLA_DECK_Y,
        kind: 'building',
      });
      // 2nd-floor waist-high parapet railings (open on east-north stair landing!)
      const pMin = y0 + VILLA_DECK_Y;
      const pMax = pMin + VILLA_PARAPET_H;
      const pt = 0.18;
      // South parapet
      out.push({ id: `${b.id}_p_s`, cx: b.x, cz: b.z + hd - pt, hx: hw, hz: pt, minY: pMin, maxY: pMax, kind: 'building' });
      // North parapet
      out.push({ id: `${b.id}_p_n`, cx: b.x, cz: b.z - hd + pt, hx: hw, hz: pt, minY: pMin, maxY: pMax, kind: 'building' });
      // West parapet
      out.push({ id: `${b.id}_p_w`, cx: b.x - hw + pt, cz: b.z, hx: pt, hz: hd, minY: pMin, maxY: pMax, kind: 'building' });
      // East parapet (only south portion; leaves north landing gap open to walk onto deck!)
      const southPartLen = Math.max(1.2, b.d - VILLA_LANDING_D - 0.1);
      out.push({
        id: `${b.id}_p_e`,
        cx: b.x + hw - pt,
        cz: b.z + hd - southPartLen / 2,
        hx: pt,
        hz: southPartLen / 2,
        minY: pMin,
        maxY: pMax,
        kind: 'building',
      });
      // Canopy roof slab so camera/bullets respect overhead cover
      out.push({
        id: `${b.id}_roof`,
        cx: b.x,
        cz: b.z,
        hx: hw + 0.4,
        hz: hd + 0.4,
        minY: y0 + b.h - 0.15,
        maxY: y0 + b.h + 0.35,
        kind: 'building',
      });
      continue;
    }

    if (b.enterable && b.doorSide) {
      const hw = b.w / 2;
      const hd = b.d / 2;
      (['north', 'south', 'east', 'west'] as DoorSide[]).forEach((side) => {
        pushWallWithDoor(out, b, y0, b.h, side, side === b.doorSide);
      });
      // Roof ceiling cap
      out.push({
        id: `${b.id}_roof`,
        cx: b.x,
        cz: b.z,
        hx: hw + 0.25,
        hz: hd + 0.25,
        minY: y0 + b.h - 0.1,
        maxY: y0 + b.h + 0.45,
        kind: 'building',
      });
      continue;
    }

    out.push({
      id: b.id,
      cx: b.x,
      cz: b.z,
      hx: b.w / 2,
      hz: b.d / 2,
      minY: y0,
      maxY: y0 + b.h,
      kind: b.kind === 'tower' || b.kind === 'lighthouse' ? 'tower' : 'building',
    });
  }

  for (const c of CRATES) {
    const y0 = groundHeightAt(c.x, c.z);
    out.push({
      id: c.id,
      cx: c.x,
      cz: c.z,
      hx: c.w / 2,
      hz: c.d / 2,
      minY: y0,
      maxY: y0 + c.h,
      kind: 'crate',
    });
  }

  for (let i = 0; i < ROCKS.length; i++) {
    const r = ROCKS[i];
    const y0 = groundHeightAt(r.x, r.z);
    out.push({
      id: `rock_${i}`,
      cx: r.x,
      cz: r.z,
      hx: r.r * 0.85,
      hz: r.r * 0.85,
      minY: y0,
      maxY: y0 + r.h,
      kind: 'rock',
    });
  }

  return out;
}

export function createInitialLoot(): LootDef[] {
  const items: LootDef[] = [
    // Right near player spawn & central landing zone (unarmed start friendly!)
    { id: 'l_sp_ak', kind: 'weapon', weaponId: 'ak47', amount: 30, x: -3.0, z: 16.5, collected: false },
    { id: 'l_sp_scar', kind: 'weapon', weaponId: 'scar', amount: 30, x: -5.4, z: 14.5, collected: false },
    { id: 'l_sp_mp40', kind: 'weapon', weaponId: 'mp40', amount: 30, x: 2.6, z: 14.2, collected: false },
    { id: 'l_sp_ammo1', kind: 'ammo', amount: 45, x: -1.8, z: 18.0, collected: false },
    { id: 'l_sp_ammo2', kind: 'ammo', amount: 45, x: 4.8, z: 12.8, collected: false },
    { id: 'l_sp_armor1', kind: 'armor', armorLevel: 1, amount: 50, x: 1.8, z: 17.2, collected: false },
    { id: 'l_sp_gloo', kind: 'gloo', amount: 2, x: 3.4, z: 16.0, collected: false },
    { id: 'l_sp_med', kind: 'medkit', amount: 1, x: 0.4, z: 13.0, collected: false },
    { id: 'l_sp_mush', kind: 'mushroom', amount: 50, x: -3.2, z: 11.2, collected: false },
    // Extra scattered drop-zone weapons & ammo for survival scavenging
    { id: 'l_drop_mp5_w', kind: 'weapon', weaponId: 'mp5', amount: 34, x: -12.0, z: 8.5, collected: false },
    { id: 'l_drop_ammo_w', kind: 'ammo', amount: 40, x: -14.0, z: 6.5, collected: false },
    { id: 'l_drop_ump_e', kind: 'weapon', weaponId: 'ump', amount: 32, x: 16.5, z: 12.5, collected: false },
    { id: 'l_drop_ammo_e', kind: 'ammo', amount: 40, x: 18.5, z: 10.5, collected: false },

    // Clock Tower courtyard
    { id: 'l_ct_m1887', kind: 'weapon', weaponId: 'm1887', amount: 2, x: 7.2, z: 5.0, collected: false },
    { id: 'l_ct_ump', kind: 'weapon', weaponId: 'ump', amount: 32, x: 4.5, z: 9.0, collected: false },
    { id: 'l_ct_armor', kind: 'armor', armorLevel: 2, amount: 75, x: -7.0, z: 4.5, collected: false },
    { id: 'l_ct_gloo', kind: 'gloo', amount: 2, x: 6.5, z: -6.5, collected: false },
    { id: 'l_ct_ammo', kind: 'ammo', amount: 35, x: -6.2, z: -6.8, collected: false },

    // Warehouse compound
    { id: 'l_wh_awm', kind: 'weapon', weaponId: 'awm', amount: 5, x: -24, z: -14, collected: false },
    { id: 'l_wh_armor', kind: 'armor', armorLevel: 2, amount: 75, x: -30, z: -11, collected: false },
    { id: 'l_wh_med', kind: 'medkit', amount: 2, x: -34, z: -9, collected: false },
    { id: 'l_wh_gloo', kind: 'gloo', amount: 2, x: -19, z: -20, collected: false },
    { id: 'l_wh_ammo', kind: 'ammo', amount: 40, x: -22, z: -23, collected: false },

    // Lighthouse
    { id: 'l_lh_awm', kind: 'weapon', weaponId: 'awm', amount: 5, x: 30, z: -22, collected: false },
    { id: 'l_lh_armor', kind: 'armor', armorLevel: 3, amount: 100, x: 26, z: -12, collected: false },
    { id: 'l_lh_gloo', kind: 'gloo', amount: 2, x: 34, z: -14, collected: false },
    { id: 'l_lh_mush', kind: 'mushroom', amount: 65, x: 22, z: -22, collected: false },

    // Village
    { id: 'l_vil_m1887', kind: 'weapon', weaponId: 'm1887', amount: 2, x: -19, z: 24, collected: false },
    { id: 'l_vil_med', kind: 'medkit', amount: 2, x: -14, z: 28, collected: false },
    { id: 'l_vil_gloo', kind: 'gloo', amount: 2, x: -29, z: 27, collected: false },
    { id: 'l_vil_armor1', kind: 'armor', armorLevel: 1, amount: 50, x: -22, z: 29, collected: false },
    { id: 'l_vil_armor', kind: 'armor', armorLevel: 2, amount: 75, x: -26, z: 34, collected: false },

    // East & North outposts
    { id: 'l_e_ak', kind: 'weapon', weaponId: 'ak47', amount: 30, x: 23, z: 16, collected: false },
    { id: 'l_e_armor1', kind: 'armor', armorLevel: 1, amount: 50, x: 20, z: 20, collected: false },
    { id: 'l_e_mush', kind: 'mushroom', amount: 50, x: 25, z: 24, collected: false },
    { id: 'l_e_med', kind: 'medkit', amount: 1, x: 18, z: 28, collected: false },
    { id: 'l_n_mp40', kind: 'weapon', weaponId: 'mp40', amount: 28, x: 4, z: -28, collected: false },
    { id: 'l_n_armor', kind: 'armor', armorLevel: 2, amount: 75, x: 10, z: -32, collected: false },
    { id: 'l_n_gloo', kind: 'gloo', amount: 2, x: -3, z: -32, collected: false },

    // Expanded outer map POIs loot (Harbor, Fortress, coastal houses)
    { id: 'l_hb_awm', kind: 'weapon', weaponId: 'awm', amount: 5, x: 52, z: 32, collected: false },
    { id: 'l_hb_armor', kind: 'armor', armorLevel: 3, amount: 100, x: 56, z: 42, collected: false },
    { id: 'l_hb_med', kind: 'medkit', amount: 2, x: 46, z: 42, collected: false },
    { id: 'l_hb_gloo', kind: 'gloo', amount: 2, x: 62, z: 28, collected: false },
    { id: 'l_ft_ak', kind: 'weapon', weaponId: 'ak47', amount: 30, x: -49, z: -40, collected: false },
    { id: 'l_ft_m1887', kind: 'weapon', weaponId: 'm1887', amount: 2, x: -60, z: -35, collected: false },
    { id: 'l_ft_armor', kind: 'armor', armorLevel: 3, amount: 100, x: -58, z: -50, collected: false },
    { id: 'l_ft_med', kind: 'medkit', amount: 2, x: -48, z: -48, collected: false },
    { id: 'l_fn_mush', kind: 'mushroom', amount: 65, x: 18, z: -54, collected: false },
    { id: 'l_fs_gloo', kind: 'gloo', amount: 3, x: -12, z: 58, collected: false },
    { id: 'l_fe_med', kind: 'medkit', amount: 2, x: 60, z: -6, collected: false },
    { id: 'l_fe_armor2', kind: 'armor', armorLevel: 2, amount: 75, x: 58, z: -12, collected: false },
    { id: 'l_fw_mp40', kind: 'weapon', weaponId: 'mp40', amount: 28, x: -58, z: 16, collected: false },
    { id: 'l_fw_armor1', kind: 'armor', armorLevel: 1, amount: 50, x: -56, z: 12, collected: false },
    // Outer ring POI loot
    { id: 'l_rd_ak', kind: 'weapon', weaponId: 'ak47', amount: 30, x: -16, z: -72, collected: false },
    { id: 'l_rd_scar', kind: 'weapon', weaponId: 'scar', amount: 30, x: -12, z: -76, collected: false },
    { id: 'l_rd_armor3', kind: 'armor', armorLevel: 3, amount: 100, x: -24, z: -78, collected: false },
    { id: 'l_rf_mp40', kind: 'weapon', weaponId: 'mp40', amount: 28, x: 30, z: 70, collected: false },
    { id: 'l_rf_m1014', kind: 'weapon', weaponId: 'm1014', amount: 6, x: 26, z: 72, collected: false },
    { id: 'l_rf_mp5', kind: 'weapon', weaponId: 'mp5', amount: 34, x: 12, z: 10, collected: false },
    { id: 'l_rf_armor2', kind: 'armor', armorLevel: 2, amount: 75, x: 38, z: 72, collected: false },
    { id: 'l_rf_med', kind: 'medkit', amount: 2, x: 32, z: 66, collected: false },
    // Interior & 2-Story Villa High-Tier Loot!
    { id: 'l_v1_top_awm', kind: 'weapon', weaponId: 'awm', amount: 5, x: 14.5, y: VILLA_DECK_Y, z: 2.0, collected: false },
    { id: 'l_v1_top_armor3', kind: 'armor', armorLevel: 3, amount: 100, x: 17.0, y: VILLA_DECK_Y, z: 3.0, collected: false },
    { id: 'l_v1_in_scar', kind: 'weapon', weaponId: 'scar', amount: 30, x: 15.5, y: 0, z: 2.0, collected: false },
    { id: 'l_v1_in_med', kind: 'medkit', amount: 1, x: 13.8, y: 0, z: 0.8, collected: false },
    { id: 'l_v2_top_armor3', kind: 'armor', armorLevel: 3, amount: 100, x: 13.5, y: VILLA_DECK_Y, z: -42.0, collected: false },
    { id: 'l_v2_in_m1014', kind: 'weapon', weaponId: 'm1014', amount: 6, x: 14.5, y: 0, z: -42.0, collected: false },
    { id: 'l_in_east1_med', kind: 'medkit', amount: 1, x: 28, y: 0, z: 18, collected: false },
    { id: 'l_in_vil1_armor2', kind: 'armor', armorLevel: 2, amount: 75, x: -24, y: 0, z: 24, collected: false },
    { id: 'l_in_north1_gloo', kind: 'gloo', amount: 2, x: 4, y: 0, z: -34, collected: false },
    { id: 'l_in_lhshed_ump', kind: 'weapon', weaponId: 'ump', amount: 32, x: 27, y: 0, z: -17, collected: false },
  ];
  return items;
}

export function createClashLoot(): LootDef[] {
  return [
    // Accessible pickups around the Clock Tower Clash Squad arena & 2-story plaza villa
    { id: 'cl_awm', kind: 'weapon', weaponId: 'awm', amount: 5, x: 8.2, z: 0.5, collected: false },
    { id: 'cl_m1887', kind: 'weapon', weaponId: 'm1887', amount: 2, x: -8.2, z: 0.5, collected: false },
    { id: 'cl_scar', kind: 'weapon', weaponId: 'scar', amount: 30, x: 9.0, z: 6.5, collected: false },
    { id: 'cl_mp5', kind: 'weapon', weaponId: 'mp5', amount: 34, x: -9.0, z: 6.5, collected: false },
    { id: 'cl_m1014', kind: 'weapon', weaponId: 'm1014', amount: 6, x: -6.8, z: -5.2, collected: false },
    { id: 'cl_ump', kind: 'weapon', weaponId: 'ump', amount: 32, x: 6.8, z: -5.2, collected: false },
    { id: 'cl_v1_top_armor', kind: 'armor', armorLevel: 3, amount: 100, x: 15.5, y: VILLA_DECK_Y, z: 2.0, collected: false },
    { id: 'cl_med_1', kind: 'medkit', amount: 1, x: -4.8, z: 10.5, collected: false },
    { id: 'cl_med_2', kind: 'medkit', amount: 1, x: 4.8, z: -8.5, collected: false },
    { id: 'cl_gloo_1', kind: 'gloo', amount: 2, x: 5.5, z: 9.8, collected: false },
    { id: 'cl_gloo_2', kind: 'gloo', amount: 2, x: -5.5, z: -8.5, collected: false },
    { id: 'cl_armor1', kind: 'armor', armorLevel: 1, amount: 50, x: -2.2, z: 12.2, collected: false },
    { id: 'cl_armor2', kind: 'armor', armorLevel: 2, amount: 75, x: 6.2, z: 4.2, collected: false },
    { id: 'cl_armor', kind: 'armor', armorLevel: 3, amount: 100, x: 0.0, z: -7.5, collected: false },
    { id: 'cl_mush', kind: 'mushroom', amount: 60, x: -3.6, z: 13.5, collected: false },
    { id: 'cl_ammo', kind: 'ammo', amount: 40, x: 3.6, z: 13.5, collected: false },
  ];
}

export const BOT_SPAWN_POINTS: Vec2[] = [
  { x: 22, z: 6 },
  { x: -24, z: 4 },
  { x: 36, z: -18 },
  { x: -38, z: -20 },
  { x: -28, z: 26 },
  { x: 32, z: 28 },
  { x: 8, z: -34 },
  { x: -16, z: -42 },
  { x: 56, z: 26 },
  { x: -54, z: -36 },
  { x: 18, z: -56 },
];

export function nearestLandmarkName(x: number, z: number): string {
  if (Math.hypot(x, z) <= 26) return LANDMARKS[0].name;
  let best = LANDMARKS[0].name;
  let bestDist = Infinity;
  for (const lm of LANDMARKS) {
    const d = Math.hypot(x - lm.x, z - lm.z);
    if (d < bestDist) {
      bestDist = d;
      best = lm.name;
    }
  }
  return best;
}
