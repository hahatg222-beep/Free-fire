import * as THREE from 'three';
import type { BotArchetype, LootKind, WeaponId } from './types';
import {
  DOOR_HEIGHT,
  DOOR_WIDTH,
  VILLA_DECK_Y,
  VILLA_LANDING_D,
  VILLA_PARAPET_H,
  VILLA_STAIR_W,
  WALL_THICKNESS,
  type BuildingDef,
  type CrateDef,
  type DoorSide,
  type PalmDef,
  type RockDef,
} from './worldData';
import type { ProceduralTextureSet } from './textures';
import { ARMOR_LEVELS, GLOO_WALL_DEPTH, GLOO_WALL_HEIGHT, GLOO_WALL_WIDTH } from './constants';
import { WEAPON_SKINS, type WeaponSkinDef } from './skins';

export interface SoldierRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headMesh: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArmGroup: THREE.Group;
  gunMesh: THREE.Group;
  muzzlePoint: THREE.Object3D;
  parachuteGroup: THREE.Group;
  hpBarGroup?: THREE.Group;
  hpBarFill?: THREE.Mesh;
  flashMaterials: THREE.MeshStandardMaterial[];
  baseColors: number[];
  jacketMat: THREE.MeshStandardMaterial;
  vestMat: THREE.MeshStandardMaterial;
  helmetMat: THREE.MeshStandardMaterial;
  visorMat: THREE.MeshStandardMaterial;
  auraRing?: THREE.Mesh;
}

export interface WeaponVfxHandle {
  wings: Array<{ obj: THREE.Object3D; baseYaw: number; side: number }>;
  crystals: Array<{ obj: THREE.Object3D; basePos: THREE.Vector3; phase: number }>;
  glowMats: THREE.MeshStandardMaterial[];
  haloGroup?: THREE.Group;
  haloInner?: THREE.Mesh;
}

function makeExtrudedBlade(
  points: Array<[number, number]>,
  depth: number,
  bevelSize = 0.008
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

export function createWeaponModel(
  weaponId: WeaponId,
  skinLevel = 0,
  skinDefOverride?: WeaponSkinDef
): THREE.Group {
  const g = new THREE.Group();
  const skin = skinLevel > 0 ? (skinDefOverride ?? WEAPON_SKINS[weaponId]) : null;
  const lv = Math.max(0, skinLevel);

  const primaryHex = skin ? skin.primaryHex : 0x1e252e;
  const secondaryHex = skin
    ? skin.secondaryHex
    : weaponId === 'mp40' || weaponId === 'mp5'
      ? 0x3b4252
      : weaponId === 'ump'
        ? 0x334155
        : weaponId === 'scar'
          ? 0xa1885c
          : weaponId === 'ak47'
            ? 0x7c4324
            : weaponId === 'm1887' || weaponId === 'm1014'
              ? 0x6b3e24
              : 0x2e5e3f;
  const accentHex = skin
    ? skin.accentHex
    : weaponId === 'mp40'
      ? 0xd4a02c
      : weaponId === 'ump'
        ? 0x38bdf8
        : weaponId === 'mp5'
          ? 0x94a3b8
          : weaponId === 'scar'
            ? 0xd6c398
            : weaponId === 'ak47'
              ? 0x9ca3af
              : weaponId === 'm1887' || weaponId === 'm1014'
                ? 0x94a3b8
                : 0x64748b;
  const emissiveHex = skin ? skin.emissiveHex : 0x38bdf8;

  const vfx: WeaponVfxHandle = {
    wings: [],
    crystals: [],
    glowMats: [],
  };

  // Rich Free Fire metallic PBR materials (saturated glow, crisp obsidian contrast)
  const bodyMat = new THREE.MeshStandardMaterial({
    color: primaryHex,
    metalness: lv >= 2 ? 0.82 : 0.65,
    roughness: lv >= 2 ? 0.24 : 0.38,
  });
  const plateMat = new THREE.MeshStandardMaterial({
    color: secondaryHex,
    metalness: lv >= 2 ? 0.72 : 0.32,
    roughness: lv >= 2 ? 0.26 : 0.56,
    emissive: lv >= 3 ? emissiveHex : 0x000000,
    emissiveIntensity: lv >= 4 ? 0.22 : lv >= 3 ? 0.1 : 0,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    metalness: 0.9,
    roughness: 0.2,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: lv >= 2 ? emissiveHex : accentHex,
    emissive: lv >= 2 ? emissiveHex : 0x000000,
    emissiveIntensity: lv >= 4 ? 0.95 : lv >= 3 ? 0.65 : lv >= 2 ? 0.42 : 0.05,
    metalness: 0.2,
    roughness: 0.18,
  });
  const wingEdgeMat = new THREE.MeshStandardMaterial({
    color: lv >= 4 ? accentHex : secondaryHex,
    metalness: 0.82,
    roughness: 0.22,
    emissive: lv >= 3 ? emissiveHex : 0x000000,
    emissiveIntensity: lv >= 4 ? 0.32 : 0.14,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x111827,
    metalness: 0.85,
    roughness: 0.3,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.88,
    roughness: 0.26,
  });

  if (lv >= 2) vfx.glowMats.push(coreMat);

  // Sculpted pistol grip + trigger guard helper
  const addGrip = (x: number, y: number, z: number, rotX = 0.26) => {
    const gripGeo = makeExtrudedBlade(
      [
        [0, 0],
        [0.088, 0],
        [0.068, -0.175],
        [-0.014, -0.18],
      ],
      0.044,
      0.005
    );
    const grip = new THREE.Mesh(gripGeo, bodyMat);
    grip.rotation.y = -Math.PI / 2;
    grip.rotation.z = rotX;
    grip.position.set(x, y, z);
    g.add(grip);

    // Subtle colored grip inlay
    const inlay = new THREE.Mesh(new THREE.BoxGeometry(0.049, 0.11, 0.024), trimMat);
    inlay.rotation.x = -rotX;
    inlay.position.set(x, y - 0.012, z + 0.008);
    g.add(inlay);

    // Trigger guard + trigger
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, 0.098), trimMat);
    guard.position.set(x, y + 0.032, z - 0.056);
    const guardFront = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.058, 0.014), trimMat);
    guardFront.position.set(x, y + 0.062, z - 0.1);
    const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.036, 0.012), steelMat);
    trigger.rotation.x = 0.35;
    trigger.position.set(x, y + 0.062, z - 0.052);
    g.add(guard, guardFront, trigger);
  };

  if (weaponId === 'mp40') {
    // ===== MP40 RẮN HỔ MANG (PREDATORY COBRA) =====
    // Sculpted angular upper receiver
    const upperGeo = makeExtrudedBlade(
      [
        [-0.27, -0.04],
        [0.24, -0.04],
        [0.27, 0.058],
        [-0.21, 0.06],
        [-0.31, 0.018],
      ],
      0.076,
      0.008
    );
    const upper = new THREE.Mesh(upperGeo, plateMat);
    upper.rotation.y = Math.PI / 2;
    upper.position.set(0, 0.018, -0.02);
    g.add(upper);

    // Lower obsidian chassis & vented handguard jacket
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.058, 0.38), bodyMat);
    lower.position.set(0, -0.04, 0.0);
    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.068, 0.2), bodyMat);
    shroud.position.set(0, 0.016, -0.32);
    const shroudGlow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.018, 0.15), coreMat);
    shroudGlow.position.set(0, 0.016, -0.32);
    g.add(lower, shroud, shroudGlow);

    // Side cobra venom energy chamber & diagonal gold ribs
    for (const side of [-1, 1]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 0.3), coreMat);
      strip.position.set(side * 0.045, 0.024, -0.05);
      g.add(strip);
      for (let i = 0; i < 4; i++) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.056, 0.016), trimMat);
        rib.position.set(side * 0.047, 0.02, -0.17 + i * 0.068);
        rib.rotation.x = 0.48;
        g.add(rib);
      }
      // Cobra side eye gem near front receiver
      const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.016, 0), coreMat);
      eye.position.set(side * 0.048, 0.044, -0.25);
      g.add(eye);
    }

    // Sleek folding twin-bar stock with sculpted cobra buttplate
    const stockBarL = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6), trimMat);
    stockBarL.rotation.x = Math.PI / 2;
    stockBarL.position.set(-0.032, 0.012, 0.35);
    const stockBarR = stockBarL.clone();
    stockBarR.position.x = 0.032;
    const stockCross = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.024, 0.03), darkMetal);
    stockCross.position.set(0, 0.012, 0.28);
    const butt = new THREE.Mesh(
      makeExtrudedBlade(
        [
          [0, 0.075],
          [0.055, 0.04],
          [0.04, -0.09],
          [-0.015, -0.075],
        ],
        0.068,
        0.005
      ),
      bodyMat
    );
    butt.rotation.y = -Math.PI / 2;
    butt.position.set(0, -0.015, 0.495);
    const buttPad = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.125, 0.016), coreMat);
    buttPad.position.set(0, -0.015, 0.52);
    g.add(stockBarL, stockBarR, stockCross, butt, buttPad);

    // Heavy suppressor barrel + glowing Cobra fangs muzzle brake
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.34, 10), darkMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.015, -0.44);
    const muzzleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.09, 8), trimMat);
    muzzleCollar.rotation.x = Math.PI / 2;
    muzzleCollar.position.set(0, 0.015, -0.58);
    const muzzleCore = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.06, 8), coreMat);
    muzzleCore.rotation.x = Math.PI / 2;
    muzzleCore.position.set(0, 0.015, -0.62);
    g.add(barrel, muzzleCollar, muzzleCore);

    const fangGeo = makeExtrudedBlade(
      [
        [0, 0],
        [0.15, 0.022],
        [0.095, -0.038],
        [-0.02, -0.018],
      ],
      0.018,
      0.003
    );
    const fangTop = new THREE.Mesh(fangGeo, lv >= 2 ? coreMat : trimMat);
    fangTop.rotation.y = Math.PI / 2;
    fangTop.position.set(0, 0.06, -0.56);
    const fangBot = new THREE.Mesh(fangGeo, lv >= 2 ? coreMat : trimMat);
    fangBot.rotation.y = Math.PI / 2;
    fangBot.rotation.x = Math.PI;
    fangBot.position.set(0, -0.03, -0.56);
    g.add(fangTop, fangBot);

    // Curved extended stick magazine with neon core window & gold baseplate
    const magGeo = makeExtrudedBlade(
      [
        [-0.042, 0],
        [0.042, 0],
        [0.012, -0.28],
        [-0.072, -0.265],
      ],
      0.048,
      0.004
    );
    const mag = new THREE.Mesh(magGeo, bodyMat);
    mag.rotation.y = Math.PI / 2;
    mag.position.set(0, -0.175, -0.11);
    const magTrim = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.032, 0.082), trimMat);
    magTrim.position.set(0, -0.3, -0.125);
    const magCore = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.165, 0.02), coreMat);
    magCore.position.set(0, -0.175, -0.112);
    magCore.rotation.x = 0.12;
    g.add(mag, magTrim, magCore);

    // Top holographic reflex sight with glowing reticle ring
    const sightRail = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.016, 0.2), darkMetal);
    sightRail.position.set(0, 0.074, -0.02);
    const sightFrame = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.05, 0.088), bodyMat);
    sightFrame.position.set(0, 0.102, 0.01);
    const sightRing = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.004, 6, 12), coreMat);
    sightRing.position.set(0, 0.102, -0.026);
    g.add(sightRail, sightFrame, sightRing);

    // Symmetric Flared Cobra Hood Wings (Lv3+) — sweeping backward & wide
    if (lv >= 3) {
      const hoodOuterGeo = makeExtrudedBlade(
        [
          [0, -0.04],
          [-0.22, -0.01],
          [-0.36, 0.09],
          [-0.2, 0.16],
          [-0.02, 0.09],
        ],
        0.014,
        0.004
      );
      const hoodInnerGeo = makeExtrudedBlade(
        [
          [-0.02, -0.02],
          [-0.18, 0.01],
          [-0.28, 0.08],
          [-0.14, 0.12],
          [-0.02, 0.06],
        ],
        0.018,
        0.003
      );
      for (const side of [-1, 1]) {
        const wingGroup = new THREE.Group();
        const outer = new THREE.Mesh(hoodOuterGeo, wingEdgeMat);
        const inner = new THREE.Mesh(hoodInnerGeo, lv >= 4 ? coreMat : plateMat);
        inner.position.set(-0.01, 0.005, 0);
        wingGroup.add(outer, inner);
        const baseYaw = Math.PI / 2 - side * 0.56;
        wingGroup.position.set(side * 0.055, 0.045, -0.18);
        wingGroup.rotation.y = baseYaw;
        wingGroup.rotation.x = 0.06;
        g.add(wingGroup);
        vfx.wings.push({ obj: wingGroup, baseYaw, side });
      }
    }

    addGrip(0, -0.095, 0.12, 0.28);
  } else if (weaponId === 'ak47') {
    // ===== AK47 RỒNG XANH (BLUE FLAME DRACO) =====
    // Layered obsidian & cobalt receiver
    const receiverGeo = makeExtrudedBlade(
      [
        [-0.3, -0.048],
        [0.26, -0.048],
        [0.29, 0.064],
        [-0.24, 0.066],
        [-0.34, 0.022],
      ],
      0.086,
      0.009
    );
    const receiver = new THREE.Mesh(receiverGeo, bodyMat);
    receiver.rotation.y = Math.PI / 2;
    receiver.position.set(0, 0.015, 0.0);
    g.add(receiver);

    // Armored cobalt upper cover plate + gold trim rails
    const coverPlate = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.042, 0.42), plateMat);
    coverPlate.position.set(0, 0.056, 0.04);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.016, 0.46), trimMat);
    topRail.position.set(0, 0.082, 0.02);
    g.add(coverPlate, topRail);

    // Sculpted dragon-scale handguard + ventilated barrel shroud
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.104, 0.096, 0.3), plateMat);
    handguard.position.set(0, 0.014, -0.32);
    const barrelJacket = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.078, 0.26), bodyMat);
    barrelJacket.position.set(0, 0.024, -0.54);
    const jacketTrim = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.024, 0.22), trimMat);
    jacketTrim.position.set(0, 0.058, -0.54);
    g.add(handguard, barrelJacket, jacketTrim);

    // Sculpted jagged dragon-tail buttstock with gold spine & core slit
    const stockGeo = makeExtrudedBlade(
      [
        [0, 0.045],
        [0.34, 0.015],
        [0.39, -0.11],
        [0.27, -0.098],
        [0.14, -0.06],
        [0, -0.048],
      ],
      0.062,
      0.008
    );
    const stock = new THREE.Mesh(stockGeo, plateMat);
    stock.rotation.y = -Math.PI / 2;
    stock.position.set(0, -0.01, 0.41);
    const stockSpine = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.026, 0.3), trimMat);
    stockSpine.position.set(0, 0.04, 0.38);
    const stockCore = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.022, 0.22), coreMat);
    stockCore.position.set(0, -0.018, 0.38);
    const stockSpike = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 4), trimMat);
    stockSpike.rotation.x = Math.PI / 2;
    stockSpike.position.set(0, -0.09, 0.62);
    g.add(stock, stockSpine, stockCore, stockSpike);

    // Iconic curved AK47 banana magazine with layered armor bands & glowing dragon heart
    const magGeo = makeExtrudedBlade(
      [
        [-0.048, 0],
        [0.048, 0],
        [0.09, -0.18],
        [0.042, -0.32],
        [-0.04, -0.295],
        [-0.01, -0.16],
      ],
      0.052,
      0.005
    );
    const mag = new THREE.Mesh(magGeo, bodyMat);
    mag.rotation.y = Math.PI / 2;
    mag.position.set(0, -0.17, -0.14);
    const magCore = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.16, 0.026), coreMat);
    magCore.position.set(0, -0.165, -0.13);
    magCore.rotation.x = -0.3;
    const magBand1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.022, 0.088), trimMat);
    magBand1.position.set(0, -0.11, -0.14);
    const magBand2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.028, 0.084), trimMat);
    magBand2.position.set(0, -0.265, -0.155);
    magBand2.rotation.x = -0.35;
    g.add(mag, magCore, magBand1, magBand2);

    // Gas tube + barrel + angular dragon-head muzzle shroud
    const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.34, 8), trimMat);
    gasTube.rotation.x = Math.PI / 2;
    gasTube.position.set(0, 0.072, -0.36);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.42, 10), darkMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.026, -0.62);
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.074, 0.13), plateMat);
    muzzle.position.set(0, 0.026, -0.78);
    const muzzleGlow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.024, 0.095), coreMat);
    muzzleGlow.position.set(0, 0.026, -0.77);
    const muzzleHornGeo = makeExtrudedBlade(
      [
        [0, 0],
        [-0.12, 0.045],
        [-0.06, 0.0],
      ],
      0.016,
      0.003
    );
    const jawTop = new THREE.Mesh(muzzleHornGeo, trimMat);
    jawTop.rotation.y = Math.PI / 2;
    jawTop.position.set(0, 0.072, -0.78);
    g.add(gasTube, barrel, muzzle, muzzleGlow, jawTop);

    // 4 unmistakable dorsal flame spines running down the dragon's back
    const spineGeo = new THREE.ConeGeometry(0.026, 0.095, 4);
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Mesh(spineGeo, lv >= 2 ? coreMat : trimMat);
      sp.position.set(0, 0.122, 0.06 - i * 0.13);
      sp.rotation.x = -0.52;
      g.add(sp);
    }

    // Glowing side energy conduits
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.024, 0.56), coreMat);
      rail.position.set(side * 0.055, 0.018, -0.18);
      g.add(rail);
    }

    // Symmetric Swept Blue Flame Dragon Wings (Lv3+) — flared cleanly out & back!
    if (lv >= 3) {
      const wingOuterGeo = makeExtrudedBlade(
        [
          [0, 0],
          [-0.14, 0.18],
          [-0.42, 0.25],
          [-0.28, 0.1],
          [-0.38, 0.03],
          [-0.15, -0.04],
        ],
        0.016,
        0.004
      );
      const wingInnerGeo = makeExtrudedBlade(
        [
          [-0.03, 0.01],
          [-0.13, 0.13],
          [-0.3, 0.17],
          [-0.2, 0.06],
          [-0.09, -0.01],
        ],
        0.02,
        0.003
      );
      for (const side of [-1, 1]) {
        const wingGroup = new THREE.Group();
        const outer = new THREE.Mesh(wingOuterGeo, wingEdgeMat);
        const inner = new THREE.Mesh(wingInnerGeo, lv >= 4 ? coreMat : plateMat);
        wingGroup.add(outer, inner);
        const baseYaw = Math.PI / 2 - side * 0.44;
        wingGroup.position.set(side * 0.065, 0.06, -0.1);
        wingGroup.rotation.y = baseYaw;
        wingGroup.rotation.x = 0.04;
        g.add(wingGroup);
        vfx.wings.push({ obj: wingGroup, baseYaw, side });
      }
    }

    addGrip(0, -0.1, 0.14, 0.3);
  } else if (weaponId === 'm1887') {
    // ===== M1887 HỎA KỲ LÂN (PHOENIX FLAME) =====
    // Heavy sculpted break-action receiver with recessed molten core
    const receiverGeo = makeExtrudedBlade(
      [
        [-0.2, -0.07],
        [0.19, -0.07],
        [0.22, 0.072],
        [-0.17, 0.078],
      ],
      0.112,
      0.01
    );
    const receiver = new THREE.Mesh(receiverGeo, plateMat);
    receiver.rotation.y = Math.PI / 2;
    receiver.position.set(0, 0.01, 0.02);
    const topCrest = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.024, 0.32), trimMat);
    topCrest.position.set(0, 0.088, 0.0);
    g.add(receiver, topCrest);

    // Side ember core crests & gold filigree bars
    for (const side of [-1, 1]) {
      const bezel = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), trimMat);
      bezel.scale.set(0.35, 1, 1);
      bezel.position.set(side * 0.062, 0.018, 0.02);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), coreMat);
      orb.position.set(side * 0.068, 0.018, 0.02);
      const trimBar = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.022, 0.28), trimMat);
      trimBar.position.set(side * 0.062, -0.032, 0.02);
      g.add(bezel, orb, trimBar);
    }

    // Swept phoenix shotgun stock + gold recoil plate
    const stockGeo = makeExtrudedBlade(
      [
        [0, 0.04],
        [0.36, -0.055],
        [0.4, -0.185],
        [0.25, -0.18],
        [0.06, -0.075],
      ],
      0.072,
      0.008
    );
    const stock = new THREE.Mesh(stockGeo, bodyMat);
    stock.rotation.y = -Math.PI / 2;
    stock.position.set(0, -0.02, 0.37);
    const stockTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.028), trimMat);
    stockTrim.position.set(0, -0.135, 0.545);
    const stockGlow = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.02, 0.22), coreMat);
    stockGlow.rotation.x = -0.26;
    stockGlow.position.set(0, -0.06, 0.38);
    g.add(stock, stockTrim, stockGlow);

    // Classic M1887 lever-action loop under grip!
    const leverLoop = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.011, 8, 16), trimMat);
    leverLoop.scale.set(0.55, 1.0, 1.5);
    leverLoop.rotation.y = Math.PI / 2;
    leverLoop.position.set(0, -0.125, 0.08);
    g.add(leverLoop);

    // Twin gleaming over-under heavy barrels + thermal vents + plasma heat strip
    const topBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.032, 0.66, 12), darkMetal);
    topBarrel.rotation.x = Math.PI / 2;
    topBarrel.position.set(0, 0.042, -0.42);
    const botBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.62, 12), trimMat);
    botBarrel.rotation.x = Math.PI / 2;
    botBarrel.position.set(0, -0.018, -0.4);
    const plasmaRib = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.016, 0.54), coreMat);
    plasmaRib.position.set(0, 0.012, -0.42);
    const muzzleCrown = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.11, 0.075), bodyMat);
    muzzleCrown.position.set(0, 0.012, -0.72);
    g.add(topBarrel, botBarrel, plasmaRib, muzzleCrown);

    for (const cz of [-0.26, -0.48, -0.66]) {
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.108, 0.048), plateMat);
      clamp.position.set(0, 0.014, cz);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.026, 0.024), coreMat);
      glow.position.set(0, 0.014, cz);
      g.add(clamp, glow);
    }

    // Symmetric Swept Phoenix Flame Crest Wings (Lv3+)
    if (lv >= 3) {
      const featherOuterGeo = makeExtrudedBlade(
        [
          [0, 0],
          [-0.16, 0.17],
          [-0.36, 0.14],
          [-0.22, 0.04],
          [-0.32, -0.03],
          [-0.08, -0.055],
        ],
        0.016,
        0.004
      );
      const featherInnerGeo = makeExtrudedBlade(
        [
          [-0.03, 0.01],
          [-0.14, 0.11],
          [-0.26, 0.09],
          [-0.14, 0.01],
        ],
        0.02,
        0.003
      );
      for (const side of [-1, 1]) {
        const wingGroup = new THREE.Group();
        const outer = new THREE.Mesh(featherOuterGeo, wingEdgeMat);
        const inner = new THREE.Mesh(featherInnerGeo, lv >= 4 ? coreMat : plateMat);
        wingGroup.add(outer, inner);
        const baseYaw = Math.PI / 2 - side * 0.42;
        wingGroup.position.set(side * 0.072, 0.052, -0.14);
        wingGroup.rotation.y = baseYaw;
        wingGroup.rotation.x = 0.05;
        g.add(wingGroup);
        vfx.wings.push({ obj: wingGroup, baseYaw, side });
      }
    }

    addGrip(0, -0.095, 0.16, 0.36);
  } else if (weaponId === 'awm') {
    // ===== AWM BĂNG ĐẾ (GLACIER EMPEROR) =====
    // Long futuristic skeletonized sniper chassis with obsidian & cobalt armor
    const chassisGeo = makeExtrudedBlade(
      [
        [-0.4, -0.052],
        [0.44, -0.052],
        [0.46, 0.056],
        [-0.34, 0.062],
      ],
      0.086,
      0.009
    );
    const chassis = new THREE.Mesh(chassisGeo, plateMat);
    chassis.rotation.y = Math.PI / 2;
    chassis.position.set(0, 0.006, 0.04);
    g.add(chassis);

    // Side dark obsidian armor panels + glowing frost conduits
    for (const side of [-1, 1]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.068, 0.44), bodyMat);
      panel.position.set(side * 0.048, 0.008, -0.08);
      const conduit = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.56), coreMat);
      conduit.position.set(side * 0.05, 0.014, -0.12);
      g.add(panel, conduit);
    }

    // Thumbhole cheek rest stock + recoil pad + frost trim
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.046, 0.22), bodyMat);
    cheek.position.set(0, 0.076, 0.33);
    const cheekTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.014, 0.18), trimMat);
    cheekTrim.position.set(0, 0.098, 0.33);
    const buttPlate = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.155, 0.04), trimMat);
    buttPlate.position.set(0, -0.01, 0.5);
    const buttGlow = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.12, 0.018), coreMat);
    buttGlow.position.set(0, -0.01, 0.52);
    g.add(cheek, cheekTrim, buttPlate, buttGlow);

    // Heavy fluted barrel SHROUD + crystalline angular muzzle brake
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.72, 10), darkMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.028, -0.64);
    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.074, 0.38), bodyMat);
    shroud.position.set(0, 0.024, -0.48);
    const shroudTrim = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.018, 0.34), trimMat);
    shroudTrim.position.set(0, 0.06, -0.48);
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.066, 0.13), plateMat);
    muzzle.position.set(0, 0.028, -0.94);
    const iceTip = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.15, 6), coreMat);
    iceTip.rotation.x = -Math.PI / 2;
    iceTip.position.set(0, 0.028, -1.04);
    g.add(barrel, shroud, shroudTrim, muzzle, iceTip);

    // Multi-stage tactical 8x scope with glowing sapphire lens & gold turrets
    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 12), darkMetal);
    scopeTube.rotation.x = Math.PI / 2;
    scopeTube.position.set(0, 0.136, -0.06);
    const scopeBellF = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.034, 0.12, 12), bodyMat);
    scopeBellF.rotation.x = Math.PI / 2;
    scopeBellF.position.set(0, 0.136, -0.25);
    const scopeBellRing = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.007, 8, 18), trimMat);
    scopeBellRing.position.set(0, 0.136, -0.305);
    const scopeBellB = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.042, 0.1, 12), bodyMat);
    scopeBellB.rotation.x = Math.PI / 2;
    scopeBellB.position.set(0, 0.136, 0.13);
    const scopeLens = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.01, 12), coreMat);
    scopeLens.rotation.x = Math.PI / 2;
    scopeLens.position.set(0, 0.136, -0.312);
    const mount1 = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.062, 0.032), trimMat);
    mount1.position.set(0, 0.088, -0.14);
    const mount2 = mount1.clone();
    mount2.position.z = 0.04;
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.036, 8), trimMat);
    turret.position.set(0, 0.175, -0.06);
    g.add(scopeTube, scopeBellF, scopeBellRing, scopeBellB, scopeLens, mount1, mount2, turret);

    // Frost core box magazine & sleek folding bipod
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.165, 0.11), bodyMat);
    mag.position.set(0, -0.115, -0.08);
    const magGlow = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.115, 0.032), coreMat);
    magGlow.position.set(0, -0.115, -0.08);
    const bipodL = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.24, 6), trimMat);
    bipodL.position.set(-0.075, -0.095, -0.34);
    bipodL.rotation.z = 0.42;
    const bipodR = bipodL.clone();
    bipodR.position.x = 0.075;
    bipodR.rotation.z = -0.42;
    g.add(mag, magGlow, bipodL, bipodR);

    // Floating Glacier Ice Crystal Shards (Lv3+) — larger, faceted & unmistakably royal
    if (lv >= 3) {
      const shardGeo = new THREE.OctahedronGeometry(0.048, 0);
      shardGeo.scale(0.62, 2.0, 0.62);
      const positions = [
        new THREE.Vector3(-0.135, 0.14, -0.36),
        new THREE.Vector3(0.135, 0.14, -0.36),
        new THREE.Vector3(-0.12, -0.08, -0.6),
        new THREE.Vector3(0.12, -0.08, -0.6),
        new THREE.Vector3(-0.11, 0.11, -0.78),
        new THREE.Vector3(0.11, 0.11, -0.78),
      ];
      positions.forEach((bp, i) => {
        const shard = new THREE.Mesh(shardGeo, i % 2 === 0 ? coreMat : trimMat);
        shard.position.copy(bp);
        g.add(shard);
        vfx.crystals.push({ obj: shard, basePos: bp.clone(), phase: i * 1.15 });
      });
    }

    addGrip(0, -0.098, 0.16, 0.22);
  } else if (weaponId === 'ump') {
    // ===== UMP TACTICAL SMG =====
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.088, 0.44), plateMat);
    upper.position.set(0, 0.02, -0.04);
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.058, 0.34), bodyMat);
    lower.position.set(0, -0.038, 0.0);
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.018, 0.36), trimMat);
    railTop.position.set(0, 0.072, -0.05);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.24, 10), darkMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.36);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.032, 0.07, 8), trimMat);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0.02, -0.49);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.068), bodyMat);
    mag.position.set(0, -0.18, -0.12);
    const magGlow = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.18, 0.02), coreMat);
    magGlow.position.set(0, -0.18, -0.12);
    const foregrip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.12, 0.044), darkMetal);
    foregrip.position.set(0, -0.09, -0.22);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.078, 0.26), bodyMat);
    stock.position.set(0, 0.008, 0.31);
    const butt = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.135, 0.026), trimMat);
    butt.position.set(0, -0.01, 0.45);
    const holo = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.054, 0.088), bodyMat);
    holo.position.set(0, 0.106, 0.01);
    const holoLens = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.034, 0.01), coreMat);
    holoLens.position.set(0, 0.106, -0.03);
    g.add(upper, lower, railTop, barrel, muzzle, mag, magGlow, foregrip, stock, butt, holo, holoLens);
    for (const side of [-1, 1]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 0.28), coreMat);
      strip.position.set(side * 0.048, 0.022, -0.04);
      g.add(strip);
      if (lv >= 3) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.065, 0.22), wingEdgeMat);
        wing.position.set(side * 0.075, 0.035, -0.14);
        wing.rotation.y = side * 0.38;
        g.add(wing);
      }
    }
    addGrip(0, -0.095, 0.12, 0.24);
  } else if (weaponId === 'mp5') {
    // ===== MP5 SLEEK SMG =====
    const receiver = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, 0.42, 10), plateMat);
    receiver.rotation.x = Math.PI / 2;
    receiver.position.set(0, 0.022, -0.03);
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.052, 0.3), bodyMat);
    lower.position.set(0, -0.03, 0.02);
    const handguard = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.2, 8), bodyMat);
    handguard.rotation.x = Math.PI / 2;
    handguard.position.set(0, 0.018, -0.27);
    const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.24, 10), darkMetal);
    suppressor.rotation.x = Math.PI / 2;
    suppressor.position.set(0, 0.02, -0.47);
    const supRing = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.005, 6, 12), coreMat);
    supRing.position.set(0, 0.02, -0.56);
    const frontHood = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.005, 6, 12), trimMat);
    frontHood.position.set(0, 0.07, -0.34);
    const mag = new THREE.Mesh(
      makeExtrudedBlade(
        [
          [-0.03, 0],
          [0.03, 0],
          [0.06, -0.24],
          [0.0, -0.25],
          [-0.02, -0.12],
        ],
        0.04,
        0.004
      ),
      bodyMat
    );
    mag.rotation.y = Math.PI / 2;
    mag.position.set(0, -0.145, -0.1);
    const magGlow = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.14, 0.018), coreMat);
    magGlow.position.set(0, -0.145, -0.11);
    magGlow.rotation.x = 0.16;
    const stockBarL = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.28, 6), steelMat);
    stockBarL.rotation.x = Math.PI / 2;
    stockBarL.position.set(-0.028, 0.016, 0.31);
    const stockBarR = stockBarL.clone();
    stockBarR.position.x = 0.028;
    const butt = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.125, 0.024), bodyMat);
    butt.position.set(0, 0.0, 0.45);
    const buttTrim = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.12, 0.01), coreMat);
    buttTrim.position.set(0, 0.0, 0.466);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.014, 0.18), trimMat);
    rail.position.set(0, 0.07, -0.02);
    g.add(receiver, lower, handguard, suppressor, supRing, frontHood, mag, magGlow, stockBarL, stockBarR, butt, buttTrim, rail);
    if (lv >= 3) {
      for (const side of [-1, 1]) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.06, 0.24), wingEdgeMat);
        fin.position.set(side * 0.072, 0.04, -0.12);
        fin.rotation.y = side * 0.42;
        g.add(fin);
      }
    }
    addGrip(0, -0.088, 0.12, 0.25);
  } else if (weaponId === 'scar') {
    // ===== SCAR MODULAR ASSAULT RIFLE =====
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.092, 0.62), plateMat);
    upper.position.set(0, 0.026, -0.1);
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.056, 0.34), bodyMat);
    lower.position.set(0, -0.038, 0.0);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.018, 0.58), trimMat);
    topRail.position.set(0, 0.08, -0.1);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.36, 10), darkMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.026, -0.54);
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.048, 0.09), trimMat);
    muzzle.position.set(0, 0.026, -0.71);
    // Iconic SCAR boxy angled boot stock
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.115, 0.32), plateMat);
    stock.position.set(0, 0.012, 0.35);
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.032, 0.2), trimMat);
    cheek.position.set(0, 0.074, 0.32);
    const butt = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.145, 0.03), bodyMat);
    butt.position.set(0, -0.005, 0.52);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.24, 0.088), bodyMat);
    mag.position.set(0, -0.16, -0.11);
    mag.rotation.x = 0.08;
    const magCore = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.16, 0.024), coreMat);
    magCore.position.set(0, -0.16, -0.11);
    magCore.rotation.x = 0.08;
    // Tactical 2X scope
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.2, 10), darkMetal);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.122, -0.04);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.012, 10), coreMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.122, -0.142);
    g.add(upper, lower, topRail, barrel, muzzle, stock, cheek, butt, mag, magCore, scope, lens);
    for (const side of [-1, 1]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.022, 0.42), coreMat);
      strip.position.set(side * 0.05, 0.026, -0.14);
      g.add(strip);
      if (lv >= 3) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.085, 0.28), wingEdgeMat);
        wing.position.set(side * 0.08, 0.048, -0.18);
        wing.rotation.y = side * 0.42;
        g.add(wing);
      }
    }
    addGrip(0, -0.098, 0.13, 0.26);
  } else if (weaponId === 'm1014') {
    // ===== M1014 COMBAT SEMI-AUTO SHOTGUN =====
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.102, 0.38), plateMat);
    receiver.position.set(0, 0.016, 0.0);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.62, 10), darkMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.04, -0.46);
    const shellTube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.56, 10), trimMat);
    shellTube.rotation.x = Math.PI / 2;
    shellTube.position.set(0, -0.012, -0.43);
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.072, 0.26), bodyMat);
    handguard.position.set(0, 0.0, -0.32);
    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.045), trimMat);
    clamp.position.set(0, 0.016, -0.64);
    const glowBar = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.02, 0.26), coreMat);
    glowBar.position.set(0, 0.02, -0.32);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.092, 0.3), bodyMat);
    stock.position.set(0, -0.02, 0.34);
    stock.rotation.x = -0.1;
    const butt = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.145, 0.028), trimMat);
    butt.position.set(0, -0.035, 0.5);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.016, 0.26), darkMetal);
    rail.position.set(0, 0.075, -0.02);
    const dot = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.044, 0.068), bodyMat);
    dot.position.set(0, 0.104, 0.01);
    const dotLens = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.028, 0.01), coreMat);
    dotLens.position.set(0, 0.104, -0.025);
    g.add(receiver, barrel, shellTube, handguard, clamp, glowBar, stock, butt, rail, dot, dotLens);
    // Side red shotgun shell caddy!
    for (let i = 0; i < 4; i++) {
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.078, 8), coreMat);
      shell.position.set(0.054, 0.012, -0.09 + i * 0.042);
      g.add(shell);
    }
    if (lv >= 3) {
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.09, 0.24), wingEdgeMat);
        wing.position.set(side * 0.082, 0.032, -0.12);
        wing.rotation.y = side * 0.44;
        g.add(wing);
      }
    }
    addGrip(0, -0.096, 0.14, 0.28);
  }

  // ===== Lv4 ULTIMATE EVO DOUBLE ENERGY HALO =====
  if (skin && lv >= 4) {
    const haloGroup = new THREE.Group();
    haloGroup.position.set(0, 0.028, weaponId === 'awm' ? -0.58 : -0.34);

    const outerMat = new THREE.MeshBasicMaterial({
      color: emissiveHex,
      transparent: true,
      opacity: 0.88,
    });
    const innerMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.92,
    });

    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.008, 8, 32), outerMat);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.006, 8, 28), innerMat);
    haloGroup.add(outerRing, innerRing);

    // 4 orbiting diamond rune nodes around the outer ring
    const nodeGeo = new THREE.OctahedronGeometry(0.022, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const node = new THREE.Mesh(nodeGeo, innerMat);
      node.position.set(Math.cos(a) * 0.165, Math.sin(a) * 0.165, 0);
      haloGroup.add(node);
    }

    g.add(haloGroup);
    vfx.haloGroup = haloGroup;
    vfx.haloInner = innerRing;
  }

  g.userData.evoVfx = vfx;
  return g;
}

export function updateWeaponVfx(gunMesh: THREE.Group | null, elapsedTime: number): void {
  if (!gunMesh) return;
  const vfx = gunMesh.userData.evoVfx as WeaponVfxHandle | undefined;
  if (!vfx) return;

  // Breathing emissive energy cores (controlled range so colors stay vibrant)
  const pulse = 0.8 + Math.sin(elapsedTime * 4.8) * 0.22;
  for (let i = 0; i < vfx.glowMats.length; i++) {
    const m = vfx.glowMats[i];
    if (m.emissiveIntensity > 0.15) {
      m.emissiveIntensity = Math.min(1.25, 0.88 * pulse);
    }
  }

  // Symmetric breathing sway on dragon wings / cobra hood / phoenix feathers
  for (let i = 0; i < vfx.wings.length; i++) {
    const w = vfx.wings[i];
    w.obj.rotation.y = w.baseYaw - w.side * Math.sin(elapsedTime * 3.4) * 0.075;
  }

  // Floating bobbing crystals (AWM Băng Đế)
  for (let i = 0; i < vfx.crystals.length; i++) {
    const c = vfx.crystals[i];
    c.obj.position.y = c.basePos.y + Math.sin(elapsedTime * 3.5 + c.phase) * 0.03;
    c.obj.rotation.y = elapsedTime * 2.1 + c.phase;
  }

  // Spinning Lv4 double halo ring + rune nodes
  if (vfx.haloGroup) {
    vfx.haloGroup.rotation.z = elapsedTime * 2.4;
    const s = 0.96 + Math.sin(elapsedTime * 4.2) * 0.06;
    vfx.haloGroup.scale.set(s, s, 1);
  }
  if (vfx.haloInner) {
    vfx.haloInner.rotation.z = -elapsedTime * 3.6;
  }
}

export function createArmoryPedestal(accentHex: number): THREE.Group {
  const ped = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x0b1120,
    metalness: 0.88,
    roughness: 0.26,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.85,
    roughness: 0.3,
  });
  const glowMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.9,
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: accentHex,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.36, 0.16, 36), baseMat);
  base.position.y = -0.08;
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.96, 0.07, 28), trimMat);
  inner.position.y = 0.035;
  const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.026, 8, 48), glowMat);
  ringOuter.rotation.x = Math.PI / 2;
  ringOuter.position.y = 0.025;
  const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.02, 8, 36), glowMat);
  ringInner.rotation.x = Math.PI / 2;
  ringInner.position.y = 0.075;
  const holoBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.92, 1.35, 24, 1, true), beamMat);
  holoBeam.position.y = 0.72;

  ped.add(base, inner, ringOuter, ringInner, holoBeam);
  ped.userData.ringMat = glowMat;
  return ped;
}

export function createSoldierMesh(
  isPlayer: boolean,
  archetype: BotArchetype | 'player',
  shadowMap: THREE.Texture,
  weaponId: WeaponId = 'mp40',
  team?: 'ally' | 'enemy',
  skinLevel = 0
): SoldierRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const isEnemyTeam = team === 'enemy';
  const isAllyTeam = team === 'ally';

  const jacketColor = isPlayer
    ? 0x162438
    : isAllyTeam
      ? 0x0b4f8c
      : isEnemyTeam
        ? 0x6b1418
        : archetype === 'rusher'
          ? 0x7c1d21
          : archetype === 'sniper'
            ? 0x2f432c
            : 0x2b3644;
  const vestColor = isPlayer
    ? 0xd97706
    : isAllyTeam
      ? 0x0ea5e9
      : isEnemyTeam
        ? 0xf97316
        : archetype === 'rusher'
          ? 0xe11d48
          : archetype === 'sniper'
            ? 0x84a54e
            : 0x475569;
  const trimColor = isPlayer
    ? 0xfde047
    : isAllyTeam
      ? 0x7dd3fc
      : isEnemyTeam || archetype === 'rusher'
        ? 0xfb7185
        : archetype === 'sniper'
          ? 0xbef264
          : 0xfb923c;
  const pantsColor = isPlayer ? 0x1b2430 : isAllyTeam ? 0x152232 : 0x202226;
  const gearColor = 0x1e2228;
  const bootColor = 0x14171c;
  const skinColor = 0xdba987;
  const helmetColor = isPlayer
    ? 0x0f172a
    : isAllyTeam
      ? 0x083b66
      : isEnemyTeam
        ? 0x380c0f
        : archetype === 'rusher'
          ? 0x2a1012
          : archetype === 'sniper'
            ? 0x24331f
            : 0x1a212b;

  const jacketMat = new THREE.MeshStandardMaterial({ color: jacketColor, roughness: 0.68, metalness: 0.12 });
  const vestMat = new THREE.MeshStandardMaterial({ color: vestColor, roughness: 0.42, metalness: 0.35 });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.32,
    metalness: 0.55,
    emissive: trimColor,
    emissiveIntensity: 0.18,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.78, metalness: 0.08 });
  const gearMat = new THREE.MeshStandardMaterial({ color: gearColor, roughness: 0.62, metalness: 0.25 });
  const bootMat = new THREE.MeshStandardMaterial({ color: bootColor, roughness: 0.72, metalness: 0.18 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.68, metalness: 0.0 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: helmetColor, roughness: 0.28, metalness: 0.55 });
  const visorColor = isPlayer ? 0x38bdf8 : isAllyTeam ? 0x7dd3fc : isEnemyTeam || archetype === 'rusher' ? 0xef4444 : 0xf59e0b;
  const visorMat = new THREE.MeshStandardMaterial({
    color: visorColor,
    roughness: 0.1,
    metalness: 0.9,
    emissive: visorColor,
    emissiveIntensity: isPlayer ? 0.38 : isEnemyTeam || archetype === 'rusher' ? 0.45 : 0.22,
  });
  void skinLevel;

  // Sculpted athletic pelvis & waist
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.22, 8), pantsMat);
  pelvis.scale.set(1.12, 1, 0.78);
  pelvis.position.y = 0.78;
  pelvis.castShadow = true;
  bodyGroup.add(pelvis);

  // Tactical utility belt + buckle + side ammo pouches
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.255, 0.085, 10), gearMat);
  belt.scale.set(1.14, 1, 0.8);
  belt.position.y = 0.85;
  bodyGroup.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.05), trimMat);
  buckle.position.set(0, 0.85, -0.21);
  bodyGroup.add(buckle);
  for (const side of [-1, 1]) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.09), gearMat);
    pouch.position.set(side * 0.27, 0.83, -0.02);
    pouch.rotation.z = side * -0.1;
    bodyGroup.add(pouch);
  }

  // Tapered athletic torso jacket
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.22, 0.56, 8), jacketMat);
  torso.scale.set(1.12, 1, 0.74);
  torso.position.y = 1.13;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Contoured tactical chest plate & collar
  const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.31), vestMat);
  chestPlate.position.set(0, 1.15, -0.02);
  chestPlate.castShadow = true;
  bodyGroup.add(chestPlate);
  const chestBevel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.34), gearMat);
  chestBevel.position.set(0, 1.24, -0.03);
  bodyGroup.add(chestBevel);
  const chestStripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.35), trimMat);
  chestStripe.position.set(0, 1.12, -0.03);
  bodyGroup.add(chestStripe);
  // Dual magazine pouches on front chest
  for (const side of [-1, 1]) {
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.05), gearMat);
    mag.position.set(side * 0.12, 1.04, -0.19);
    bodyGroup.add(mag);
  }

  // Sculpted shoulder pauldrons
  for (const side of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.145, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.62), vestMat);
    pauldron.scale.set(1.05, 0.9, 1.05);
    pauldron.position.set(side * 0.32, 1.32, -0.02);
    pauldron.rotation.z = side * -0.45;
    pauldron.castShadow = true;
    bodyGroup.add(pauldron);
    const pRim = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 5, 10), trimMat);
    pRim.rotation.x = Math.PI / 2;
    pRim.position.set(side * 0.34, 1.28, -0.02);
    pRim.rotation.y = side * 0.35;
    bodyGroup.add(pRim);
    // Rusher archetype spikes on shoulders for fierce enemy contrast
    if (archetype === 'rusher' || isEnemyTeam) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 5), trimMat);
      spike.position.set(side * 0.37, 1.44, -0.02);
      spike.rotation.z = side * -0.5;
      bodyGroup.add(spike);
    }
  }

  // Sniper / tactical scarf collar
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, archetype === 'sniper' ? 0.068 : 0.048, 6, 12),
    archetype === 'sniper' ? new THREE.MeshStandardMaterial({ color: 0x3b4a33, roughness: 0.9 }) : gearMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 1.41, -0.01);
  bodyGroup.add(collar);

  // Detailed Tactical Backpack + Bedroll + Radio Antenna
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.38, 0.16), gearMat);
  pack.position.set(0, 1.15, 0.22);
  pack.castShadow = true;
  bodyGroup.add(pack);
  const packAccent = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.18), vestMat);
  packAccent.position.set(0, 1.2, 0.23);
  bodyGroup.add(packAccent);
  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 8), jacketMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.96, 0.26);
  bodyGroup.add(bedroll);
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.42, 5), gearMat);
  antenna.position.set(-0.12, 1.5, 0.26);
  antenna.rotation.x = -0.14;
  bodyGroup.add(antenna);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), trimMat);
  antTip.position.set(-0.12, 1.7, 0.23);
  bodyGroup.add(antTip);

  // Neck + Rounded Head + Curved Tactical Helmet + Headset + Glossy Visor
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.10, 0.13, 8), skinMat);
  neck.position.set(0, 1.45, -0.01);
  bodyGroup.add(neck);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.185, 10, 9), skinMat);
  headMesh.scale.set(0.95, 1.06, 1.0);
  headMesh.position.y = 1.63;
  headMesh.castShadow = true;
  bodyGroup.add(headMesh);

  // Lower face tactical mask for sleek Free Fire operator look
  const mask = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.14, 0.12, 8), gearMat);
  mask.position.set(0, 1.56, -0.04);
  bodyGroup.add(mask);

  // Rounded ballistic helmet dome
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.215, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), helmetMat);
  helmet.scale.set(1.02, 0.96, 1.08);
  helmet.position.set(0, 1.66, 0.01);
  helmet.castShadow = true;
  bodyGroup.add(helmet);

  // Helmet top ridge + accent stripe
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.34), trimMat);
  ridge.position.set(0, 1.855, 0.01);
  bodyGroup.add(ridge);

  // Tactical comms ear-cups
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.055, 8), gearMat);
    ear.rotation.z = Math.PI / 2;
    ear.position.set(side * 0.21, 1.64, 0.0);
    bodyGroup.add(ear);
    const earLed = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.06, 6), trimMat);
    earLed.rotation.z = Math.PI / 2;
    earLed.position.set(side * 0.21, 1.64, 0.0);
    bodyGroup.add(earLed);
  }

  // Sleek tactical visor goggles mounted clearly in front of the helmet face (zero Z-fighting)
  const visorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.115, 0.08), gearMat);
  visorFrame.position.set(0, 1.66, -0.175);
  bodyGroup.add(visorFrame);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.075, 0.045), visorMat);
  visor.position.set(0, 1.66, -0.205);
  bodyGroup.add(visor);

  // Sculpted Legs (pivot at hip) w/ knee pads & combat boots
  const buildLeg = (side: number): THREE.Mesh => {
    const legRoot = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.088, 0.62, 8), pantsMat);
    legRoot.geometry.translate(0, -0.31, 0);
    legRoot.position.set(side * 0.145, 0.74, 0);
    legRoot.castShadow = true;

    // Thigh tactical strap
    const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.104, 0.05, 8), gearMat);
    strap.position.set(0, -0.22, 0);
    legRoot.add(strap);

    // Knee pad
    const knee = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.07), vestMat);
    knee.position.set(0, -0.39, -0.085);
    legRoot.add(knee);

    // Combat boot
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.28), bootMat);
    boot.position.set(0, -0.66, -0.045);
    boot.castShadow = true;
    legRoot.add(boot);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.04, 0.29), gearMat);
    sole.position.set(0, -0.73, -0.045);
    legRoot.add(sole);

    return legRoot;
  };
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  bodyGroup.add(leftLeg, rightLeg);

  // Sculpted Arms w/ elbow pads & tactical gloves (preserving exact pivot positions for parachute & gun poses)
  const buildArmGeo = () => {
    const g = new THREE.CylinderGeometry(0.078, 0.068, 0.46, 8);
    g.translate(0, -0.19, 0);
    return g;
  };
  const leftArm = new THREE.Mesh(buildArmGeo(), jacketMat);
  leftArm.position.set(-0.36, 1.32, -0.06);
  leftArm.rotation.x = 0.72;
  leftArm.rotation.z = -0.22;
  leftArm.castShadow = true;
  const leftGlove = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.11), gearMat);
  leftGlove.position.set(0, -0.45, 0);
  const leftElbow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.09), trimMat);
  leftElbow.position.set(0, -0.22, 0.05);
  leftArm.add(leftGlove, leftElbow);
  bodyGroup.add(leftArm);

  const rightArmGroup = new THREE.Group();
  rightArmGroup.position.set(0.34, 1.28, -0.08);
  const rightArm = new THREE.Mesh(buildArmGeo(), jacketMat);
  rightArm.rotation.x = Math.PI / 2 - 0.15;
  rightArm.castShadow = true;
  const rightGlove = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.11), gearMat);
  rightGlove.position.set(0, -0.45, 0);
  const rightElbow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.09), trimMat);
  rightElbow.position.set(0, -0.22, 0.05);
  rightArm.add(rightGlove, rightElbow);
  rightArmGroup.add(rightArm);

  const gunMesh = createWeaponModel(weaponId);
  gunMesh.position.set(-0.02, -0.04, -0.44);
  rightArmGroup.add(gunMesh);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(-0.02, 0.02, -0.95);
  rightArmGroup.add(muzzlePoint);
  bodyGroup.add(rightArmGroup);

  // Soft contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 18),
    new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false, opacity: 0.72 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  // Player active skill aura ring (hidden until skill activates)
  let auraRing: THREE.Mesh | undefined;
  if (isPlayer) {
    auraRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.05, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.08;
    auraRing.visible = false;
    group.add(auraRing);
  }

  // Smooth curved Free Fire parachute canopy (no floating box stripe!)
  const parachuteGroup = new THREE.Group();
  parachuteGroup.visible = false;
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55, metalness: 0.1, side: THREE.DoubleSide });
  const canopyStripeMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5, side: THREE.DoubleSide });
  const canopyGoldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, metalness: 0.25, side: THREE.DoubleSide });

  // Segmented arched rectangular canopy panels for crisp Free Fire ram-air chute look
  const canopyArc = new THREE.Group();
  canopyArc.position.set(0, 4.15, 0);
  const cells = 7;
  const arcSpan = 1.18;
  const radius = 3.2;
  for (let i = 0; i < cells; i++) {
    const t = (i / (cells - 1)) * 2 - 1; // -1..1
    const ang = t * (arcSpan * 0.5);
    const mat = Math.abs(i - 3) === 1 ? canopyStripeMat : i === 3 ? canopyGoldMat : canopyMat;
    const cell = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 1.95), mat);
    cell.position.set(Math.sin(ang) * radius, (Math.cos(ang) - 1) * radius + 0.55, 0);
    cell.rotation.z = -ang;
    canopyArc.add(cell);
  }
  parachuteGroup.add(canopyArc);

  const lineMat = new THREE.LineBasicMaterial({ color: 0x0f172a });
  const linePositions = [
    [-1.8, 3.85, -0.78], [-0.32, 1.48, 0.16],
    [1.8, 3.85, -0.78], [0.32, 1.48, 0.16],
    [-1.8, 3.85, 0.78], [-0.32, 1.48, 0.16],
    [1.8, 3.85, 0.78], [0.32, 1.48, 0.16],
    [0, 4.55, -0.78], [-0.28, 1.48, 0.16],
    [0, 4.55, 0.78], [0.28, 1.48, 0.16],
  ];
  const lineGeo = new THREE.BufferGeometry().setFromPoints(linePositions.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  parachuteGroup.add(lines);
  group.add(parachuteGroup);

  // Subtle floating enemy HP bar (shown only when enemy is damaged)
  let hpBarGroup: THREE.Group | undefined;
  let hpBarFill: THREE.Mesh | undefined;
  if (!isPlayer) {
    hpBarGroup = new THREE.Group();
    hpBarGroup.position.set(0, 2.25, 0);
    hpBarGroup.visible = false;
    const bg = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 0.11),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide })
    );
    hpBarFill = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.068),
      new THREE.MeshBasicMaterial({ color: team === 'ally' ? 0x38bdf8 : 0xef4444, side: THREE.DoubleSide })
    );
    hpBarFill.position.z = 0.01;
    hpBarGroup.add(bg, hpBarFill);
    group.add(hpBarGroup);
  }

  const flashMaterials = [jacketMat, vestMat, helmetMat];
  const baseColors = flashMaterials.map((m) => m.color.getHex());

  return {
    group,
    bodyGroup,
    headMesh,
    leftLeg,
    rightLeg,
    leftArm,
    rightArmGroup,
    gunMesh,
    muzzlePoint,
    parachuteGroup,
    hpBarGroup,
    hpBarFill,
    flashMaterials,
    baseColors,
    jacketMat,
    vestMat,
    helmetMat,
    visorMat,
    auraRing,
  };
}

export function createBuildingMesh(b: BuildingDef, tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    color: b.wallColor,
    roughness: 0.84,
    bumpMap: tex.stuccoBump,
    bumpScale: 0.055,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: b.roofColor,
    roughness: 0.56,
    metalness: 0.08,
    map: tex.roofTileMap,
    bumpMap: tex.roofTileMap,
    bumpScale: 0.05,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x4b3829, roughness: 0.72, metalness: 0.06 });
  const winMat = new THREE.MeshStandardMaterial({
    map: tex.windowGlassMap,
    roughness: 0.08,
    metalness: 0.78,
  });
  const sillMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.82 });
  const doorMat = new THREE.MeshStandardMaterial({
    map: tex.woodDoorMap,
    roughness: 0.62,
    metalness: 0.12,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    map: tex.stonePlazaMap,
    bumpMap: tex.stonePlazaBump,
    bumpScale: 0.06,
    roughness: 0.86,
  });

  if (b.kind === 'tower') {
    // Iconic Clock Tower monument w/ textured flagstone plinth, framed door & recessed glass windows
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.w + 1.0, 1.1, b.d + 1.0), plinthMat);
    plinth.position.y = 0.55;
    plinth.receiveShadow = true;
    plinth.castShadow = true;

    const base = new THREE.Mesh(new THREE.BoxGeometry(b.w, 8.6, b.d), wallMat);
    base.position.y = 4.3 + 0.6;
    base.castShadow = true;
    base.receiveShadow = true;

    // Corner masonry pilasters for richer architectural silhouette
    const pilGeo = new THREE.BoxGeometry(0.65, 8.9, 0.65);
    for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const pil = new THREE.Mesh(pilGeo, sillMat);
      pil.position.set(px * (b.w / 2 - 0.12), 4.85, pz * (b.d / 2 - 0.12));
      pil.castShadow = true;
      g.add(pil);
    }

    const midBand = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.65, 0.65, b.d + 0.65), trimMat);
    midBand.position.y = 9.3;

    const clockBody = new THREE.Mesh(new THREE.BoxGeometry(b.w - 0.6, 4.2, b.d - 0.6), wallMat);
    clockBody.position.y = 11.4;
    clockBody.castShadow = true;

    // 4 clock faces (crisp unwashed dark bezel)
    const faceMat = new THREE.MeshStandardMaterial({ map: tex.clockFaceMap, roughness: 0.36, metalness: 0.12 });
    const faceGeo = new THREE.PlaneGeometry(3.0, 3.0);
    const offset = (b.w - 0.6) / 2 + 0.04;
    const dirs = [
      [0, 11.4, offset, 0],
      [0, 11.4, -offset, Math.PI],
      [offset, 11.4, 0, Math.PI / 2],
      [-offset, 11.4, 0, -Math.PI / 2],
    ];
    for (const [fx, fy, fz, ry] of dirs) {
      const f = new THREE.Mesh(faceGeo, faceMat);
      f.position.set(fx, fy, fz);
      f.rotation.y = ry;
      g.add(f);
    }

    const roofCornice = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.45, 0.55, b.d + 0.45), trimMat);
    roofCornice.position.y = 13.75;

    const spire = new THREE.Mesh(new THREE.ConeGeometry((b.w + 0.5) * 0.66, 4.8, 4), roofMat);
    spire.position.y = 16.4;
    spire.rotation.y = Math.PI / 4;
    spire.castShadow = true;

    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.8, 8), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.88, roughness: 0.18 }));
    finial.position.y = 19.3;

    // Framed paneled doorway + stone steps + upper window
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.36, 0.9), plinthMat);
    step.position.set(0, 0.72, b.d / 2 + 0.45);
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.35, 3.4, 0.2), trimMat);
    doorFrame.position.set(0, 2.3, b.d / 2 + 0.02);
    const door = new THREE.Mesh(new THREE.BoxGeometry(2.05, 3.1, 0.24), doorMat);
    door.position.set(0, 2.2, b.d / 2 + 0.05);

    const upperWin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.85, 0.16), winMat);
    upperWin.position.set(0, 6.45, b.d / 2 + 0.03);
    const upperSill = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.18, 0.3), sillMat);
    upperSill.position.set(0, 5.45, b.d / 2 + 0.09);

    const sideWinA = upperWin.clone();
    sideWinA.rotation.y = Math.PI / 2;
    sideWinA.position.set(b.w / 2 + 0.03, 6.45, 0);
    const sideWinB = sideWinA.clone();
    sideWinB.position.x = -b.w / 2 - 0.03;

    g.add(plinth, base, midBand, clockBody, roofCornice, spire, finial, step, doorFrame, door, upperWin, upperSill, sideWinA, sideWinB);
  } else if (b.kind === 'lighthouse') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 3.2, 2.0, 18), plinthMat);
    base.position.y = 1.0;
    base.castShadow = true;
    g.add(base);

    const stripeColors = [0xf4f1ea, 0xc93b2b, 0xf4f1ea, 0xc93b2b, 0xf4f1ea];
    stripeColors.forEach((col, i) => {
      const rBot = 2.45 - i * 0.2;
      const rTop = 2.25 - i * 0.2;
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(rTop, rBot, 2.6, 18),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.68, bumpMap: tex.stuccoBump, bumpScale: 0.03 })
      );
      seg.position.y = 3.2 + i * 2.55;
      seg.castShadow = true;
      g.add(seg);
    });

    const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 1.9, 0.45, 18), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.55 }));
    deck.position.y = 15.0;
    // Balcony safety railing
    const rail = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.06, 6, 20), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 }));
    rail.rotation.x = Math.PI / 2;
    rail.position.y = 15.85;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 6), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 }));
      post.position.set(Math.cos(a) * 2.04, 15.48, Math.sin(a) * 2.04);
      g.add(post);
    }
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.1, 1.8, 14),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 1.05, roughness: 0.1 })
    );
    beacon.position.y = 16.1;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.85, 14), roofMat);
    cap.position.y = 17.8;
    g.add(deck, rail, beacon, cap);
  } else if (b.kind === 'warehouse') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), new THREE.MeshStandardMaterial({
      color: b.wallColor,
      roughness: 0.48,
      metalness: 0.4,
      bumpMap: tex.containerRibMap,
      bumpScale: 0.09,
    }));
    body.position.y = b.h / 2;
    body.castShadow = true;
    body.receiveShadow = true;

    const roof = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.8, 0.45, b.d + 0.8), roofMat);
    roof.position.y = b.h + 0.22;
    roof.castShadow = true;

    const gableShape = new THREE.Shape();
    gableShape.moveTo(-(b.d / 2 + 0.45), 0);
    gableShape.lineTo(0, 1.85);
    gableShape.lineTo(b.d / 2 + 0.45, 0);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: b.w + 0.7, bevelEnabled: false });
    gableGeo.rotateY(Math.PI / 2);
    gableGeo.translate(-(b.w + 0.7) / 2, b.h + 0.4, 0);
    const gable = new THREE.Mesh(gableGeo, roofMat);
    gable.castShadow = true;

    // Large corrugated bay door w/ frame & skylight strips
    const bay = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 3.6, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.4, bumpMap: tex.containerRibMap, bumpScale: 0.06 })
    );
    bay.position.set(0, 1.8, b.d / 2 + 0.05);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.22, 1.55), trimMat);
    awning.position.set(0, 3.9, b.d / 2 + 0.72);
    const skyWin = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 0.14), winMat);
    skyWin.position.set(-b.w * 0.32, b.h - 1.15, b.d / 2 + 0.04);
    const skyWinR = skyWin.clone();
    skyWinR.position.x = b.w * 0.32;

    g.add(body, roof, gable, bay, awning, skyWin, skyWinR);
  } else if (b.kind === 'villa2' || (b.enterable && b.doorSide)) {
    const hw = b.w / 2;
    const hd = b.d / 2;
    const wt = WALL_THICKNESS;
    const isVilla = b.kind === 'villa2';
    const floor1H = isVilla ? VILLA_DECK_Y - 0.18 : b.h;
    const secondDoor: DoorSide | null = isVilla ? (b.doorSide === 'south' ? 'west' : 'south') : null;
    const innerFloorMat = new THREE.MeshStandardMaterial({ color: 0x8f7d65, roughness: 0.9 });

    // Helper: add real hollow wall with open doorway cutout matching BoxCollider coordinates exactly
    const addHollowWall = (side: DoorSide, hasDoor: boolean) => {
      const addWallBox = (w: number, h: number, d: number, x: number, y: number, z: number, cast = true) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
        m.position.set(x, y, z);
        m.castShadow = cast;
        m.receiveShadow = true;
        g.add(m);
      };

      const isNS = side === 'south' || side === 'north';
      const coord = isNS
        ? side === 'south' ? hd - wt / 2 : -hd + wt / 2
        : side === 'east' ? hw - wt / 2 : -hw + wt / 2;

      if (!hasDoor) {
        if (isNS) addWallBox(b.w, floor1H, wt, 0, floor1H / 2, coord);
        else addWallBox(wt, floor1H, b.d, coord, floor1H / 2, 0);
        // Reflective window accent on solid wall
        const win = new THREE.Mesh(new THREE.BoxGeometry(isNS ? 1.5 : 0.14, 1.05, isNS ? 0.14 : 1.5), winMat);
        if (isNS) win.position.set(0, Math.min(1.9, floor1H * 0.58), coord + (side === 'south' ? wt / 2 + 0.03 : -wt / 2 - 0.03));
        else win.position.set(coord + (side === 'east' ? wt / 2 + 0.03 : -wt / 2 - 0.03), Math.min(1.9, floor1H * 0.58), 0);
        g.add(win);
        return;
      }

      const spanHalf = isNS ? hw : hd;
      const doorHalf = DOOR_WIDTH / 2;
      const segLen = Math.max(0.25, spanHalf - doorHalf);
      const off = spanHalf - segLen / 2;

      if (isNS) {
        addWallBox(segLen, floor1H, wt, -off, floor1H / 2, coord);
        addWallBox(segLen, floor1H, wt, off, floor1H / 2, coord);
        if (floor1H > DOOR_HEIGHT + 0.12) {
          const hdrH = floor1H - DOOR_HEIGHT;
          addWallBox(DOOR_WIDTH + 0.04, hdrH, wt, 0, DOOR_HEIGHT + hdrH / 2, coord, false);
        }
        // Timber doorframe trim
        const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.14, DOOR_HEIGHT, wt + 0.08), trimMat);
        jambL.position.set(-doorHalf, DOOR_HEIGHT / 2, coord);
        const jambR = jambL.clone();
        jambR.position.x = doorHalf;
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(DOOR_WIDTH + 0.28, 0.16, wt + 0.12), trimMat);
        lintel.position.set(0, DOOR_HEIGHT, coord);
        g.add(jambL, jambR, lintel);
      } else {
        addWallBox(wt, floor1H, segLen, coord, floor1H / 2, -off);
        addWallBox(wt, floor1H, segLen, coord, floor1H / 2, off);
        if (floor1H > DOOR_HEIGHT + 0.12) {
          const hdrH = floor1H - DOOR_HEIGHT;
          addWallBox(wt, hdrH, DOOR_WIDTH + 0.04, coord, DOOR_HEIGHT + hdrH / 2, 0, false);
        }
        const jambN = new THREE.Mesh(new THREE.BoxGeometry(wt + 0.08, DOOR_HEIGHT, 0.14), trimMat);
        jambN.position.set(coord, DOOR_HEIGHT / 2, -doorHalf);
        const jambS = jambN.clone();
        jambS.position.z = doorHalf;
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(wt + 0.12, 0.16, DOOR_WIDTH + 0.28), trimMat);
        lintel.position.set(coord, DOOR_HEIGHT, 0);
        g.add(jambN, jambS, lintel);
      }
    };

    // Ground floor slab inside room (flush at ground so players walk smoothly in!)
    const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.2, 0.12, b.d + 0.2), innerFloorMat);
    floorSlab.position.y = 0.02;
    floorSlab.receiveShadow = true;
    g.add(floorSlab);

    (['north', 'south', 'east', 'west'] as DoorSide[]).forEach((side) => {
      addHollowWall(side, side === b.doorSide || side === secondDoor);
    });

    // Corner timber posts
    const postGeo = new THREE.BoxGeometry(0.32, floor1H, 0.32);
    [[-hw, -hd], [hw, -hd], [-hw, hd], [hw, hd]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(postGeo, trimMat);
      p.position.set(px, floor1H / 2, pz);
      g.add(p);
    });

    // Subtle interior cover crate or rug visual (no collision needed)
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(2.6, b.w * 0.45), Math.min(2.0, b.d * 0.42)),
      new THREE.MeshStandardMaterial({ color: b.roofColor, roughness: 0.96, side: THREE.DoubleSide })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = 0.095;
    g.add(rug);

    if (!isVilla) {
      // Single-story enterable house: overhanging eave & pitched roof
      const eave = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.7, 0.2, b.d + 0.7), trimMat);
      eave.position.y = b.h + 0.08;
      g.add(eave);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.8, 2.25, 4),
        roofMat
      );
      roof.position.y = b.h + 1.24;
      roof.rotation.y = Math.PI / 4;
      roof.scale.set((b.w / Math.max(b.w, b.d)) * 1.15, 1, (b.d / Math.max(b.w, b.d)) * 1.15);
      roof.castShadow = true;
      g.add(roof);
    } else {
      // 2-Story Tactical Villa!
      const deckMat = new THREE.MeshStandardMaterial({
        map: tex.stonePlazaMap,
        roughness: 0.86,
        color: 0xd9d2c5,
      });
      // 2nd-floor structural slab
      const slab = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.25, 0.24, b.d + 0.25), deckMat);
      slab.position.y = VILLA_DECK_Y - 0.12;
      slab.castShadow = true;
      slab.receiveShadow = true;
      g.add(slab);

      // Waist-high parapet walls around 2nd-floor balcony (leaving east-north landing opening!)
      const pY = VILLA_DECK_Y + VILLA_PARAPET_H / 2;
      const pt = 0.22;
      const pCapMat = new THREE.MeshStandardMaterial({ color: 0x5c4738, roughness: 0.7 });
      const addParapet = (w: number, d: number, x: number, z: number) => {
        const pm = new THREE.Mesh(new THREE.BoxGeometry(w, VILLA_PARAPET_H, d), wallMat);
        pm.position.set(x, pY, z);
        pm.castShadow = true;
        pm.receiveShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.1, d + 0.08), pCapMat);
        cap.position.set(x, VILLA_DECK_Y + VILLA_PARAPET_H + 0.04, z);
        g.add(pm, cap);
      };
      addParapet(b.w, pt, 0, hd - pt / 2); // South
      addParapet(b.w, pt, 0, -hd + pt / 2); // North
      addParapet(pt, b.d, -hw + pt / 2, 0); // West
      const southPartLen = Math.max(1.2, b.d - VILLA_LANDING_D - 0.1);
      addParapet(pt, southPartLen, hw - pt / 2, hd - southPartLen / 2); // East (open north landing!)

      // 4 sturdy upper corner pillars supporting canopy roof
      const colH = b.h - VILLA_DECK_Y;
      const colGeo = new THREE.BoxGeometry(0.36, colH, 0.36);
      [[-hw + 0.25, -hd + 0.25], [hw - 0.25, -hd + 0.25], [-hw + 0.25, hd - 0.25], [hw - 0.25, hd - 0.25]].forEach(([px, pz]) => {
        const col = new THREE.Mesh(colGeo, trimMat);
        col.position.set(px, VILLA_DECK_Y + colH / 2, pz);
        col.castShadow = true;
        g.add(col);
      });

      // Raised villa canopy roof (high enough for clear 3rd-person camera sightline!)
      const eave = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.9, 0.24, b.d + 0.9), trimMat);
      eave.position.y = b.h;
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.78, 1.9, 4),
        roofMat
      );
      roof.position.y = b.h + 1.02;
      roof.rotation.y = Math.PI / 4;
      roof.scale.set((b.w / Math.max(b.w, b.d)) * 1.18, 1, (b.d / Math.max(b.w, b.d)) * 1.18);
      roof.castShadow = true;
      g.add(eave, roof);

      // Exterior walkable staircase + upper landing on the EAST side (+X)
      const stairCX = hw + VILLA_STAIR_W / 2;
      const landingMaxZ = -hd + VILLA_LANDING_D;
      const landingCZ = (-hd + landingMaxZ) / 2;
      const landing = new THREE.Mesh(new THREE.BoxGeometry(VILLA_STAIR_W, 0.24, VILLA_LANDING_D), deckMat);
      landing.position.set(stairCX, VILLA_DECK_Y - 0.12, landingCZ);
      landing.castShadow = true;
      landing.receiveShadow = true;
      g.add(landing);

      // Outer support pillar under upper landing
      const landPost = new THREE.Mesh(new THREE.BoxGeometry(0.28, VILLA_DECK_Y, 0.28), trimMat);
      landPost.position.set(hw + VILLA_STAIR_W - 0.16, VILLA_DECK_Y / 2, -hd + 0.16);
      g.add(landPost);

      // Stair steps rising from z = +hd (y = 0) up to z = landingMaxZ (y = VILLA_DECK_Y)
      const rampLen = Math.max(0.5, hd - landingMaxZ);
      const stepCount = 12;
      const stepH = VILLA_DECK_Y / stepCount;
      const stepD = rampLen / stepCount;
      for (let s = 0; s < stepCount; s++) {
        const yTop = (s + 1) * stepH;
        const zCenter = hd - (s + 0.5) * stepD;
        const stepMesh = new THREE.Mesh(
          new THREE.BoxGeometry(VILLA_STAIR_W - 0.06, Math.max(0.24, stepH + 0.1), stepD + 0.08),
          deckMat
        );
        stepMesh.position.set(stairCX, yTop - Math.max(0.24, stepH + 0.1) / 2, zCenter);
        stepMesh.receiveShadow = true;
        g.add(stepMesh);
      }

      // Outer diagonal stair handrail for unmistakable visual readability
      const railLen = Math.hypot(rampLen, VILLA_DECK_Y);
      const railAngle = Math.atan2(VILLA_DECK_Y, rampLen);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, railLen), pCapMat);
      rail.position.set(hw + VILLA_STAIR_W - 0.08, VILLA_DECK_Y / 2 + 0.9, (hd + landingMaxZ) / 2);
      rail.rotation.x = railAngle;
      g.add(rail);
      // Outer landing edge rail
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, VILLA_LANDING_D), pCapMat);
      topRail.position.set(hw + VILLA_STAIR_W - 0.08, VILLA_DECK_Y + 0.42, landingCZ);
      g.add(topRail);
      const backRail = new THREE.Mesh(new THREE.BoxGeometry(VILLA_STAIR_W, 0.85, 0.1), pCapMat);
      backRail.position.set(stairCX, VILLA_DECK_Y + 0.42, -hd + 0.08);
      g.add(backRail);
    }
  } else {
    // Realistic Tropical House / Shack (solid cover)
    const foundation = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.45, 0.42, b.d + 0.45), plinthMat);
    foundation.position.y = 0.21;
    foundation.receiveShadow = true;

    const walls = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), wallMat);
    walls.position.y = b.h / 2 + 0.28;
    walls.castShadow = true;
    walls.receiveShadow = true;

    // Overhanging eave cornice trim
    const eave = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.55, 0.18, b.d + 0.55), trimMat);
    eave.position.y = b.h + 0.32;
    g.add(eave);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.8, 2.3, 4),
      roofMat
    );
    roof.position.y = b.h + 1.38;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(b.w / Math.max(b.w, b.d) * 1.14, 1, b.d / Math.max(b.w, b.d) * 1.14);
    roof.castShadow = true;

    // Timber corner posts
    const postGeo = new THREE.BoxGeometry(0.28, b.h + 0.22, 0.28);
    [
      [-b.w / 2, -b.d / 2],
      [b.w / 2, -b.d / 2],
      [-b.w / 2, b.d / 2],
      [b.w / 2, b.d / 2],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(postGeo, trimMat);
      p.position.set(px, b.h / 2 + 0.22, pz);
      g.add(p);
    });

    // Door step + paneled timber door & jamb frame
    const step = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.2, 0.72), plinthMat);
    step.position.set(0, 0.12, b.d / 2 + 0.38);
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.58, 2.38, 0.18), trimMat);
    doorFrame.position.set(0, 1.38, b.d / 2 + 0.04);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.26, 2.16, 0.22), doorMat);
    door.position.set(0, 1.28, b.d / 2 + 0.06);

    // Reflective sky-tinted windows with stone sills
    const winGeo = new THREE.BoxGeometry(1.22, 1.0, 0.14);
    const sillGeo = new THREE.BoxGeometry(1.42, 0.14, 0.24);
    const w1 = new THREE.Mesh(winGeo, winMat);
    w1.position.set(-b.w * 0.28, 2.02, b.d / 2 + 0.05);
    const s1 = new THREE.Mesh(sillGeo, sillMat);
    s1.position.set(-b.w * 0.28, 1.48, b.d / 2 + 0.08);
    const w2 = w1.clone();
    w2.position.x = b.w * 0.28;
    const s2 = s1.clone();
    s2.position.x = b.w * 0.28;
    const wBack = w1.clone();
    wBack.position.set(0, 2.02, -b.d / 2 - 0.05);

    g.add(foundation, walls, roof, step, doorFrame, door, w1, s1, w2, s2, wBack);
  }

  g.position.set(b.x, 0, b.z);
  return g;
}

export function createCrateMesh(c: CrateDef, tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  let mat: THREE.MeshStandardMaterial;

  if (c.style === 'wood') {
    mat = new THREE.MeshStandardMaterial({ map: tex.woodCrateMap, roughness: 0.78 });
  } else if (c.style === 'container_red') {
    mat = new THREE.MeshStandardMaterial({ color: 0xb9382c, roughness: 0.48, metalness: 0.35, bumpMap: tex.containerRibMap, bumpScale: 0.08 });
  } else if (c.style === 'container_blue') {
    mat = new THREE.MeshStandardMaterial({ color: 0x265c8f, roughness: 0.48, metalness: 0.35, bumpMap: tex.containerRibMap, bumpScale: 0.08 });
  } else {
    mat = new THREE.MeshStandardMaterial({ color: 0xc2b08d, roughness: 0.92 });
  }

  if (c.style === 'sandbag') {
    // Stacked sandbag barricade
    const bagGeo = new THREE.BoxGeometry(c.w * 0.34, c.h * 0.38, c.d * 0.56);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const bag = new THREE.Mesh(bagGeo, mat);
        bag.position.set(
          (col - 1) * (c.w * 0.32) + (row % 2) * 0.12,
          row * (c.h * 0.32) + c.h * 0.2,
          (row % 2 === 0 ? -0.15 : 0.15)
        );
        bag.castShadow = true;
        bag.receiveShadow = true;
        g.add(bag);
      }
    }
  } else {
    const main = new THREE.Mesh(new THREE.BoxGeometry(c.w, c.h, c.d), mat);
    main.position.y = c.h / 2;
    main.castShadow = true;
    main.receiveShadow = true;
    g.add(main);

    if (c.style === 'container_red' || c.style === 'container_blue') {
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(c.w + 0.08, 0.16, c.d + 0.08),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.42 })
      );
      cap.position.y = c.h - 0.04;
      g.add(cap);
    }
  }

  g.position.set(c.x, 0, c.z);
  return g;
}

export function createPalmMesh(p: PalmDef, groundY: number): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5838, roughness: 0.9 });
  const coconutMat = new THREE.MeshStandardMaterial({ color: 0x5c3e1e, roughness: 0.8 });

  // Multi-segment curved trunk
  const segCount = 6;
  const segH = 1.35 * p.scale;
  let tx = 0;
  let ty = 0;
  for (let i = 0; i < segCount; i++) {
    const rBot = (0.34 - i * 0.032) * p.scale;
    const rTop = (0.30 - i * 0.032) * p.scale;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH + 0.1, 7), trunkMat);
    const tilt = i * p.lean * 0.25;
    seg.position.set(tx, ty + segH * 0.5, 0);
    seg.rotation.z = -tilt;
    seg.castShadow = true;
    g.add(seg);
    tx += Math.sin(tilt) * segH * 0.88;
    ty += Math.cos(tilt) * segH * 0.95;
  }

  // Radiating arched tropical fronds crown
  const crown = new THREE.Group();
  crown.position.set(tx, ty, 0);
  const frondCount = 8;
  for (let i = 0; i < frondCount; i++) {
    const ang = (i / frondCount) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.rotation.y = ang;
    const baseShade = i % 2 === 0 ? 0x2f6b24 : 0x3f7f2f;
    const fMat = new THREE.MeshStandardMaterial({ color: baseShade, roughness: 0.7, side: THREE.DoubleSide });
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.54 * p.scale, 0.06 * p.scale, 2.0 * p.scale), fMat);
    inner.position.set(0, 0.35 * p.scale, 0.95 * p.scale);
    inner.rotation.x = -0.28;
    inner.castShadow = true;
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.38 * p.scale, 2.2 * p.scale, 4), fMat);
    outer.rotation.x = Math.PI / 2 + 0.56;
    outer.scale.set(1.0, 1.0, 0.22);
    outer.position.set(0, 0.02 * p.scale, 2.65 * p.scale);
    outer.castShadow = true;
    pivot.add(inner, outer);
    crown.add(pivot);
  }
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.18 * p.scale, 7, 7), coconutMat);
    nut.position.set(Math.sin(a) * 0.34 * p.scale, -0.25 * p.scale, Math.cos(a) * 0.34 * p.scale);
    crown.add(nut);
  }
  g.add(crown);

  g.position.set(p.x, groundY - 0.15, p.z);
  g.rotation.y = p.rot;
  return g;
}

export function createRockMesh(r: RockDef, groundY: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x767d77, roughness: 0.92, flatShading: true });
  const main = new THREE.Mesh(new THREE.DodecahedronGeometry(r.r * 0.88, 0), mat);
  main.scale.set(1.15, r.h / (r.r * 1.35), 0.95);
  main.position.y = r.h * 0.38;
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);
  g.position.set(r.x, groundY - 0.12, r.z);
  return g;
}

export function createBushClusterMesh(x: number, z: number, groundY: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const shades = [0x265c23, 0x347528, 0x458c31];
  const puffs: Array<[number, number, number, number, number]> = [
    [0, 0.42, 0, 0.62, 0],
    [-0.44, 0.32, 0.22, 0.46, 1],
    [0.42, 0.30, -0.18, 0.44, 2],
    [0.14, 0.34, 0.40, 0.40, 1],
    [-0.18, 0.56, -0.14, 0.38, 2],
  ];
  for (const [px, py, pz, rad, sIdx] of puffs) {
    const mat = new THREE.MeshStandardMaterial({
      color: shades[sIdx],
      roughness: 0.86,
      flatShading: true,
    });
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(rad * scale, 0), mat);
    m.scale.set(1.12, 0.78, 1.04);
    m.position.set(px * scale, py * scale, pz * scale);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  // Tiny sunlit tropical grass tufts around bush base
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0x5d9938, roughness: 0.9, side: THREE.DoubleSide });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.11 * scale, 0.48 * scale, 3), tuftMat);
    blade.position.set(Math.cos(a) * 0.78 * scale, 0.2 * scale, Math.sin(a) * 0.78 * scale);
    blade.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.28;
    blade.rotation.y = a;
    g.add(blade);
  }
  g.position.set(x, groundY - 0.08, z);
  return g;
}

export function createLootMesh(kind: LootKind, weaponId?: WeaponId, armorLevel = 2): THREE.Group {
  const g = new THREE.Group();
  const clampedArmor = Math.max(1, Math.min(3, armorLevel));
  const armorSpec = ARMOR_LEVELS[clampedArmor] ?? ARMOR_LEVELS[2];
  const ringColor =
    kind === 'weapon'
      ? 0xf59e0b
      : kind === 'medkit'
        ? 0x22c55e
        : kind === 'gloo'
          ? 0x06b6d4
          : kind === 'armor'
            ? armorSpec.ringHex
            : kind === 'mushroom'
              ? 0xa855f7
              : 0xfacc15;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.62, 18),
    new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: kind === 'armor' && clampedArmor === 3 ? 0.92 : 0.78 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  g.add(ring);

  const item = new THREE.Group();
  item.position.y = 0.65;

  if (kind === 'weapon' && weaponId) {
    const gun = createWeaponModel(weaponId);
    gun.scale.setScalar(1.35);
    item.add(gun);
  } else if (kind === 'medkit') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.44, 0.28), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }));
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.3), new THREE.MeshBasicMaterial({ color: 0x16a34a }));
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: 0x16a34a }));
    item.add(box, crossH, crossV);
  } else if (kind === 'gloo') {
    const orb = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.22), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.18, metalness: 0.5, emissive: 0x0284c7, emissiveIntensity: 0.35 }));
    item.add(orb);
  } else if (kind === 'armor') {
    // Detailed Free Fire-style tiered ballistic vest (Lv1 slate, Lv2 cobalt blue, Lv3 obsidian-gold!)
    const baseColor = clampedArmor === 1 ? 0x64748b : clampedArmor === 2 ? 0x1d4ed8 : 0x1e293b;
    const plateColor = clampedArmor === 1 ? 0x94a3b8 : clampedArmor === 2 ? 0x38bdf8 : 0xf59e0b;
    const vestMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      roughness: clampedArmor === 3 ? 0.28 : 0.42,
      metalness: clampedArmor === 3 ? 0.72 : clampedArmor === 2 ? 0.52 : 0.32,
    });
    const plateMat = new THREE.MeshStandardMaterial({
      color: plateColor,
      roughness: 0.24,
      metalness: clampedArmor === 3 ? 0.85 : 0.55,
      emissive: clampedArmor === 3 ? 0xd97706 : clampedArmor === 2 ? 0x0284c7 : 0x000000,
      emissiveIntensity: clampedArmor === 3 ? 0.42 : clampedArmor === 2 ? 0.22 : 0,
    });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.56, 0.24), vestMat);
    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.29), plateMat);
    chestPlate.position.y = 0.05;
    const strapL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.22), vestMat);
    strapL.position.set(-0.2, 0.32, 0);
    const strapR = strapL.clone();
    strapR.position.x = 0.2;
    item.add(torso, chestPlate, strapL, strapR);

    if (clampedArmor >= 2) {
      // Tactical shoulder pads & waist belt on Lv2+
      const pauldronL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.28), plateMat);
      pauldronL.position.set(-0.31, 0.22, 0);
      const pauldronR = pauldronL.clone();
      pauldronR.position.x = 0.31;
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.09, 0.28), plateMat);
      belt.position.y = -0.22;
      item.add(pauldronL, pauldronR, belt);
    }
    if (clampedArmor === 3) {
      // Reinforced collar guard & glowing gold diamond crest for Lv3 (-70% dmg)
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.3), plateMat);
      collar.position.set(0, 0.33, 0);
      const crest = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      crest.position.set(0, 0.07, 0.16);
      const crestBack = crest.clone();
      crestBack.position.z = -0.16;
      item.add(collar, crest, crestBack);
    }
  } else if (kind === 'mushroom') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.28, 8), new THREE.MeshStandardMaterial({ color: 0xf5ecd6, roughness: 0.85 }));
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.26, 9), new THREE.MeshStandardMaterial({ color: 0x9333ea, roughness: 0.48, emissive: 0x581c87, emissiveIntensity: 0.28 }));
    cap.position.y = 0.22;
    item.add(stem, cap);
  } else {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.32, 0.34), new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.55, metalness: 0.35 }));
    item.add(box);
  }

  g.add(item);
  g.userData.floatItem = item;
  return g;
}

export function createGlooWallMesh(): THREE.Group {
  const g = new THREE.Group();

  // Translucent glossy crystalline ice-blue armor panels
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.34,
    roughness: 0.14,
    metalness: 0.18,
    clearcoat: 0.9,
    clearcoatRoughness: 0.1,
    transparent: true,
    opacity: 0.88,
  });

  // Deeper faceted frost border trim
  const iceRimMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.42,
    roughness: 0.22,
    metalness: 0.35,
  });

  // Carbon-steel tactical frame & ground anchor base
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.38,
    metalness: 0.72,
  });

  // Neon cyan energy conduit strips
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.92,
  });

  // Center main sculpted crystal panel (slightly wider, arched crest)
  const centerShape = new THREE.Shape();
  centerShape.moveTo(-1.18, 0);
  centerShape.lineTo(1.18, 0);
  centerShape.lineTo(1.06, GLOO_WALL_HEIGHT - 0.18);
  centerShape.quadraticCurveTo(0, GLOO_WALL_HEIGHT + 0.18, -1.06, GLOO_WALL_HEIGHT - 0.18);
  centerShape.closePath();

  const centerGeo = new THREE.ExtrudeGeometry(centerShape, {
    depth: GLOO_WALL_DEPTH * 0.86,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  centerGeo.translate(0, 0, -GLOO_WALL_DEPTH * 0.43);
  const centerPanel = new THREE.Mesh(centerGeo, crystalMat);
  centerPanel.castShadow = true;
  centerPanel.receiveShadow = true;
  g.add(centerPanel);

  // Two angled curved-wrap side wings for authentic Free Fire tactical cover feel
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(1.08, 0);
  wingShape.lineTo(0.92, GLOO_WALL_HEIGHT - 0.45);
  wingShape.lineTo(0, GLOO_WALL_HEIGHT - 0.18);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: GLOO_WALL_DEPTH * 0.76,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  wingGeo.translate(0, 0, -GLOO_WALL_DEPTH * 0.38);

  const rightWing = new THREE.Mesh(wingGeo, crystalMat);
  rightWing.position.set(1.08, 0, -0.02);
  rightWing.rotation.y = 0.24;
  rightWing.castShadow = true;
  g.add(rightWing);

  const leftWing = new THREE.Mesh(wingGeo, crystalMat);
  leftWing.scale.x = -1;
  leftWing.position.set(-1.08, 0, -0.02);
  leftWing.rotation.y = -0.24;
  leftWing.castShadow = true;
  g.add(leftWing);

  // Brushed carbon-steel heavy ground anchor plate
  const basePlate = new THREE.Mesh(
    new THREE.BoxGeometry(GLOO_WALL_WIDTH + 0.18, 0.24, GLOO_WALL_DEPTH + 0.28),
    frameMat
  );
  basePlate.position.set(0, 0.12, 0.06);
  basePlate.castShadow = true;
  g.add(basePlate);

  // Glowing cyan energy ribs framing the panels
  const ribPositions: Array<[number, number, number]> = [
    [-1.08, 0, 0],
    [1.08, 0, 0],
  ];
  for (const [rx] of ribPositions) {
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, GLOO_WALL_HEIGHT - 0.12, GLOO_WALL_DEPTH + 0.18),
      frameMat
    );
    pillar.position.set(rx, (GLOO_WALL_HEIGHT - 0.12) / 2, 0);
    g.add(pillar);

    const vein = new THREE.Mesh(
      new THREE.BoxGeometry(0.065, GLOO_WALL_HEIGHT - 0.34, GLOO_WALL_DEPTH + 0.22),
      glowMat
    );
    vein.position.set(rx, (GLOO_WALL_HEIGHT - 0.12) / 2, 0);
    g.add(vein);
  }

  // Beveled top frost armor crown bar
  const topCrown = new THREE.Mesh(
    new THREE.BoxGeometry(2.38, 0.16, GLOO_WALL_DEPTH + 0.22),
    iceRimMat
  );
  topCrown.position.set(0, GLOO_WALL_HEIGHT - 0.02, 0);
  g.add(topCrown);

  // Glowing center hexagonal / diamond crystal emblem on both faces
  const crestGeo = new THREE.OctahedronGeometry(0.46, 0);
  crestGeo.scale(0.95, 1.35, 0.28);
  const crest = new THREE.Mesh(crestGeo, glowMat);
  crest.position.set(0, GLOO_WALL_HEIGHT * 0.54, 0);
  g.add(crest);

  const crestRing = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.72, 6),
    iceRimMat
  );
  crestRing.position.set(0, GLOO_WALL_HEIGHT * 0.54, GLOO_WALL_DEPTH * 0.51);
  g.add(crestRing);

  const crestRingBack = crestRing.clone();
  crestRingBack.position.z = -GLOO_WALL_DEPTH * 0.51;
  crestRingBack.rotation.y = Math.PI;
  g.add(crestRingBack);

  // Subtle horizontal frost cross-brace
  const brace = new THREE.Mesh(
    new THREE.BoxGeometry(GLOO_WALL_WIDTH - 0.28, 0.09, GLOO_WALL_DEPTH + 0.16),
    iceRimMat
  );
  brace.position.set(0, GLOO_WALL_HEIGHT * 0.54, 0);
  g.add(brace);

  // Ground deployment energy glow strip
  const floorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(GLOO_WALL_WIDTH + 0.55, GLOO_WALL_DEPTH + 0.95),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.set(0, 0.05, 0.05);
  g.add(floorGlow);

  return g;
}

export function createAirdropCrate(): THREE.Group {
  const g = new THREE.Group();
  const crate = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 1.9, 1.9),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.45 })
  );
  crate.position.y = 0.95;
  crate.castShadow = true;
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(1.98, 0.34, 1.98),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.3, emissive: 0xb45309, emissiveIntensity: 0.35 })
  );
  band.position.y = 0.95;
  const smokeBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.65, 22, 10, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
  );
  smokeBeam.position.y = 12;
  g.add(crate, band, smokeBeam);
  return g;
}

export interface EvoKillVfxInstance {
  group: THREE.Group;
  life: number;
  maxLife: number;
  update: (t: number) => void;
}

/**
 * Builds a unique signature 3D kill spectacle for each upgraded Evo weapon skin:
 * - MP40 Rắn Hổ Mang: Rising crimson venom vortex + twin counter-spinning fang coils
 * - AK47 Rồng Xanh: Towering cyan flame pillar + 4 soaring dragon slash blades
 * - M1887 Hỏa Kỳ Lân: Expanding solar shockwave dome + double crossed phoenix rings
 * - AWM Băng Đế: Towering glacier crystal spire + 6 erupting orbiting frost shards
 */
export function createEvoKillVfx(
  weaponId: WeaponId,
  emissiveHex: number,
  accentHex: number,
  scale = 1
): EvoKillVfxInstance {
  const group = new THREE.Group();
  const fadeMats: Array<{ mat: THREE.MeshBasicMaterial; baseOpacity: number }> = [];
  const registerMat = (mat: THREE.MeshBasicMaterial, baseOpacity: number) => {
    mat.opacity = baseOpacity;
    fadeMats.push({ mat, baseOpacity });
    return mat;
  };

  let update: (t: number) => void = () => {};

  if (weaponId === 'mp40' || weaponId === 'ump' || weaponId === 'mp5') {
    // Crimson Cobra Venom Vortex + Twin Tilted Counter-Spinning Fang Rings
    const coneMat = registerMat(
      new THREE.MeshBasicMaterial({
        color: emissiveHex,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      0.72
    );
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.35, 5.4, 14, 1, true), coneMat);
    cone.position.y = 2.7;

    const ringMatA = registerMat(
      new THREE.MeshBasicMaterial({ color: emissiveHex, transparent: true, depthWrite: false }),
      0.92
    );
    const ringMatB = registerMat(
      new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, depthWrite: false }),
      0.92
    );
    const coilA = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.08, 8, 28), ringMatA);
    coilA.rotation.x = Math.PI / 2 + 0.32;
    coilA.position.y = 0.6;
    const coilB = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.07, 8, 24), ringMatB);
    coilB.rotation.x = Math.PI / 2 - 0.32;
    coilB.position.y = 1.1;

    const groundRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.09, 8, 28), ringMatB);
    groundRing.rotation.x = Math.PI / 2;
    groundRing.position.y = 0.18;

    group.add(cone, coilA, coilB, groundRing);
    update = (t) => {
      cone.rotation.y = t * 7.5;
      cone.scale.set(1 + t * 0.5, 1 + t * 0.55, 1 + t * 0.5);
      coilA.position.y = 0.6 + t * 3.8;
      coilA.rotation.z = t * 9.0;
      coilA.scale.setScalar(1 + t * 1.15);
      coilB.position.y = 1.1 + t * 4.2;
      coilB.rotation.z = -t * 10.5;
      coilB.scale.setScalar(1 + t * 0.9);
      groundRing.scale.setScalar(1 + t * 3.2);
    };
  } else if (weaponId === 'ak47' || weaponId === 'scar') {
    // Blue Flame Draco Pillar + 4 Soaring Dragon Slash Blades
    const pillarMat = registerMat(
      new THREE.MeshBasicMaterial({
        color: emissiveHex,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      0.74
    );
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.1, 6.2, 16, 1, true), pillarMat);
    pillar.position.y = 3.1;

    const slashMat = registerMat(
      new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      0.92
    );
    const slashes: THREE.Mesh[] = [];
    const slashGeo = new THREE.ConeGeometry(0.32, 2.2, 4);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const blade = new THREE.Mesh(slashGeo, slashMat);
      blade.position.set(Math.cos(a) * 0.9, 0.9, Math.sin(a) * 0.9);
      blade.rotation.z = Math.cos(a) * 0.55;
      blade.rotation.x = Math.sin(a) * 0.55;
      slashes.push(blade);
      group.add(blade);
    }

    const ringMat = registerMat(
      new THREE.MeshBasicMaterial({ color: emissiveHex, transparent: true, depthWrite: false }),
      0.95
    );
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.1, 8, 28), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.22;
    group.add(pillar, ring);

    update = (t) => {
      pillar.scale.set(1 + t * 0.55, 1 + t * 0.75, 1 + t * 0.55);
      pillar.rotation.y = t * 5.2;
      ring.scale.setScalar(1 + t * 3.5);
      slashes.forEach((b, i) => {
        const a = (i / 4) * Math.PI * 2 + t * 4.4;
        const r = 0.9 + t * 2.1;
        b.position.set(Math.cos(a) * r, 0.8 + t * 4.2, Math.sin(a) * r);
        b.rotation.y = -a;
        b.scale.setScalar(1 + t * 0.5);
      });
    };
  } else if (weaponId === 'm1887' || weaponId === 'm1014') {
    // Phoenix Solar Shockwave Dome + Double Cross-Angled Fiery Rings
    const domeMat = registerMat(
      new THREE.MeshBasicMaterial({
        color: emissiveHex,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
      0.56
    );
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      domeMat
    );
    dome.position.y = 0.05;

    const ringMatA = registerMat(
      new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, depthWrite: false }),
      0.95
    );
    const ringMatB = registerMat(
      new THREE.MeshBasicMaterial({ color: emissiveHex, transparent: true, depthWrite: false }),
      0.95
    );
    const wingRing1 = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.09, 8, 28), ringMatA);
    wingRing1.position.y = 1.1;
    wingRing1.rotation.set(0.55, 0.6, 0);
    const wingRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.09, 8, 28), ringMatB);
    wingRing2.position.y = 1.1;
    wingRing2.rotation.set(-0.55, -0.6, 0);

    const floorRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.11, 8, 28), ringMatB);
    floorRing.rotation.x = Math.PI / 2;
    floorRing.position.y = 0.16;

    group.add(dome, wingRing1, wingRing2, floorRing);
    update = (t) => {
      dome.scale.setScalar(0.8 + t * 2.4);
      wingRing1.scale.setScalar(0.8 + t * 2.1);
      wingRing1.rotation.z = t * 4.5;
      wingRing2.scale.setScalar(0.8 + t * 2.1);
      wingRing2.rotation.z = -t * 4.5;
      wingRing1.position.y = 1.0 + t * 2.1;
      wingRing2.position.y = 1.0 + t * 2.1;
      floorRing.scale.setScalar(1 + t * 3.4);
    };
  } else {
    // AWM Glacier Emperor: Towering Ice Crystal Spire + 6 Erupting Shards
    const spireMat = registerMat(
      new THREE.MeshBasicMaterial({
        color: emissiveHex,
        transparent: true,
        depthWrite: false,
      }),
      0.8
    );
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.85, 5.8, 6), spireMat);
    spire.position.y = 2.1;

    const shardMat = registerMat(
      new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        depthWrite: false,
      }),
      0.94
    );
    const shards: THREE.Mesh[] = [];
    const shardGeo = new THREE.OctahedronGeometry(0.28, 0);
    shardGeo.scale(0.6, 2.2, 0.6);
    for (let i = 0; i < 6; i++) {
      const sh = new THREE.Mesh(shardGeo, shardMat);
      shards.push(sh);
      group.add(sh);
    }

    const ringMat = registerMat(
      new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, depthWrite: false }),
      0.92
    );
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.085, 8, 24), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.2;
    group.add(spire, ring);

    update = (t) => {
      spire.position.y = 0.6 + Math.min(1, t * 2.2) * 2.2;
      spire.scale.set(1 - t * 0.2, 0.6 + Math.min(1, t * 2.5) * 0.8, 1 - t * 0.2);
      ring.scale.setScalar(1 + t * 3.6);
      shards.forEach((sh, i) => {
        const a = (i / 6) * Math.PI * 2 + t * 3.0;
        const r = 0.6 + t * 2.3;
        sh.position.set(Math.cos(a) * r, 0.4 + t * 3.9 + (i % 2) * 0.4, Math.sin(a) * r);
        sh.rotation.y = t * 6.0 + i;
        sh.rotation.z = t * 3.2;
      });
    };
  }

  group.scale.setScalar(scale);

  return {
    group,
    life: 1.25,
    maxLife: 1.25,
    update: (t: number) => {
      update(t);
      const alphaScale = t < 0.15 ? t / 0.15 : Math.max(0, 1 - (t - 0.15) / 0.85);
      for (let i = 0; i < fadeMats.length; i++) {
        fadeMats[i].mat.opacity = fadeMats[i].baseOpacity * alphaScale;
      }
    },
  };
}

/**
 * Detailed military cargo transport airplane (Free Fire-style C-130/tactical airlifter).
 * Forward nose points along local -Z so group.rotation.y = heading aligns with flight path.
 * Exposes group.userData.props (spinning propeller discs) & group.userData.beacon (blinking light).
 */
export function createTransportPlaneMesh(): THREE.Group {
  const group = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0x3b4d58,
    roughness: 0.52,
    metalness: 0.35,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0x26323a,
    roughness: 0.62,
    metalness: 0.25,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0x4b5e68,
    roughness: 0.48,
    metalness: 0.38,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0x92400e,
    emissiveIntensity: 0.25,
    roughness: 0.4,
    metalness: 0.2,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x161f26,
    roughness: 0.38,
    metalness: 0.68,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x67c8f2,
    emissive: 0x1e6b8c,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.85,
  });

  // Main cylindrical cargo fuselage
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.2, 14.5, 16), hullMat);
  fuselage.rotation.x = Math.PI / 2;
  group.add(fuselage);

  // Dark tactical underside belly
  const belly = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.75, 13.4), bellyMat);
  belly.position.set(0, -1.85, 0.2);
  group.add(belly);

  // Orange-gold tactical racing stripes along both sides
  const stripeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 11.8), stripeMat);
  stripeL.position.set(-2.14, 0.25, 0.2);
  const stripeR = stripeL.clone();
  stripeR.position.x = 2.14;
  group.add(stripeL, stripeR);

  // Aerodynamic nose cone pointing -Z
  const nose = new THREE.Mesh(new THREE.SphereGeometry(2.15, 16, 12), hullMat);
  nose.scale.set(1.0, 0.92, 1.85);
  nose.position.set(0, -0.05, -7.2);
  group.add(nose);

  // Cockpit wrap-around armored glass canopy
  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.95, 2.2), glassMat);
  cockpit.position.set(0, 1.15, -7.35);
  cockpit.rotation.x = 0.28;
  group.add(cockpit);

  // Tapered rear tail boom + open rear jump ramp with warm cabin glow
  const tailBoom = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.15, 7.6, 14), hullMat);
  tailBoom.rotation.x = Math.PI / 2;
  tailBoom.position.set(0, 0.58, 10.7);
  group.add(tailBoom);

  const rampGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.15),
    new THREE.MeshBasicMaterial({ color: 0xfde08a, side: THREE.DoubleSide })
  );
  rampGlow.position.set(0, 0.35, 14.52);
  group.add(rampGlow);

  const rearFrame = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.18, 14),
    darkMetal
  );
  rearFrame.position.set(0, 0.58, 14.51);
  group.add(rearFrame);

  const rampDoor = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.2, 3.2), bellyMat);
  rampDoor.position.set(0, -1.9, 8.6);
  rampDoor.rotation.x = 0.36;
  group.add(rampDoor);

  // High-mounted swept cargo wings
  const wingCenter = new THREE.Mesh(new THREE.BoxGeometry(26.5, 0.48, 4.1), wingMat);
  wingCenter.position.set(0, 1.85, -0.8);
  group.add(wingCenter);

  // Subtle wing tips w/ amber stripes & navigation lights
  const tipGeo = new THREE.BoxGeometry(1.9, 0.52, 2.6);
  const tipL = new THREE.Mesh(tipGeo, stripeMat);
  tipL.position.set(-13.6, 1.85, -0.2);
  tipL.rotation.y = -0.18;
  const tipR = new THREE.Mesh(tipGeo, stripeMat);
  tipR.position.set(13.6, 1.85, -0.2);
  tipR.rotation.y = 0.18;
  group.add(tipL, tipR);

  const navRed = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  navRed.position.set(-14.6, 1.88, -0.2);
  const navGreen = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  navGreen.position.set(14.6, 1.88, -0.2);
  group.add(navRed, navGreen);

  // Vertical tail fin + horizontal stabilizers
  const vFinShape = new THREE.Shape();
  vFinShape.moveTo(0, 0);
  vFinShape.lineTo(4.2, 0);
  vFinShape.lineTo(2.1, 4.8);
  vFinShape.lineTo(0.2, 4.8);
  vFinShape.closePath();
  const vFinGeo = new THREE.ExtrudeGeometry(vFinShape, { depth: 0.4, bevelEnabled: false });
  vFinGeo.rotateY(Math.PI / 2);
  const vFin = new THREE.Mesh(vFinGeo, wingMat);
  vFin.position.set(-0.2, 1.5, 13.5);
  group.add(vFin);

  const vStripe = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 2.5), stripeMat);
  vStripe.position.set(0, 4.5, 12.1);
  group.add(vStripe);

  const hStab = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.32, 2.5), wingMat);
  hStab.position.set(0, 1.15, 12.9);
  group.add(hStab);

  // 4 turboprop engine nacelles with spinning propellers
  const props: THREE.Group[] = [];
  const bladeMat = new THREE.MeshBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
  });
  const engineXs = [-9.4, -5.0, 5.0, 9.4];
  for (const ex of engineXs) {
    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.56, 3.6, 10), darkMetal);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(ex, 1.18, -2.1);
    group.add(nacelle);

    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.85, 8), stripeMat);
    spinner.rotation.x = -Math.PI / 2;
    spinner.position.set(ex, 1.18, -4.15);
    group.add(spinner);

    const propGroup = new THREE.Group();
    propGroup.position.set(ex, 1.18, -4.0);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.95, 0.06), bladeMat);
      blade.rotation.z = (b * Math.PI) / 2;
      propGroup.add(blade);
    }
    group.add(propGroup);
    props.push(propGroup);
  }

  // Flashing underside beacon light
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xffb703 });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), beaconMat);
  beacon.position.set(0, -2.35, 1.8);
  group.add(beacon);

  group.userData.props = props;
  group.userData.beacon = beacon;
  return group;
}

/**
 * Detailed military transport cargo cabin interior for the Survival Mode pre-drop intro.
 * Placed high above the world (separate showcase coordinates), open rear bay at +Z looking out at the tropical sky.
 * Exposes group.userData.signalMat (transitions red -> green right before ramp swoosh).
 */
export function createPlaneCabinMesh(): THREE.Group {
  const group = new THREE.Group();

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x26313c,
    roughness: 0.68,
    metalness: 0.42,
    side: THREE.DoubleSide,
  });
  const ribMat = new THREE.MeshStandardMaterial({
    color: 0x161f27,
    roughness: 0.5,
    metalness: 0.65,
  });
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x1b242e,
    roughness: 0.82,
    metalness: 0.3,
  });
  const benchMat = new THREE.MeshStandardMaterial({
    color: 0x7c2d12,
    roughness: 0.72,
    metalness: 0.15,
  });
  const ledMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
  });

  // Cargo deck floor with subtle hazard centerline strips
  const floor = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 10.6), floorMat);
  floor.position.set(0, -0.11, 0);
  group.add(floor);

  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  const guideL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 9.6), stripeMat);
  guideL.position.set(-0.95, 0.02, 0.2);
  const guideR = guideL.clone();
  guideR.position.x = 0.95;
  group.add(guideL, guideR);

  // Curved cylindrical-arch cargo hull shell (open at +Z rear ramp!)
  const hull = new THREE.Mesh(
    new THREE.CylinderGeometry(2.55, 2.55, 10.4, 18, 1, true, Math.PI * 0.1, Math.PI * 1.8),
    wallMat
  );
  hull.rotation.x = Math.PI / 2;
  hull.rotation.z = Math.PI;
  hull.position.set(0, 1.35, 0);
  group.add(hull);

  // Closed forward cockpit bulkhead behind camera (-Z)
  const bulkhead = new THREE.Mesh(new THREE.CircleGeometry(2.58, 18), ribMat);
  bulkhead.position.set(0, 1.35, -5.2);
  group.add(bulkhead);

  // Structural steel interior frame ribs along the cabin
  for (let z = -4.2; z <= 4.4; z += 1.72) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(2.38, 0.1, 6, 18, Math.PI * 1.25), ribMat);
    rib.position.set(0, 1.35, z);
    rib.rotation.z = -Math.PI * 0.125;
    group.add(rib);

    // Overhead warm LED light bar inside each rib bay
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.14), ledMat);
    led.position.set(0, 3.62, z + 0.85);
    group.add(led);
  }

  // Left & right bench seats lining the fuselage
  const benchGeo = new THREE.BoxGeometry(0.68, 0.12, 8.2);
  const benchL = new THREE.Mesh(benchGeo, benchMat);
  benchL.position.set(-1.72, 0.56, -0.2);
  const benchR = benchL.clone();
  benchR.position.x = 1.72;
  group.add(benchL, benchR);

  // Bench support struts
  for (let z = -3.4; z <= 3.0; z += 1.6) {
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.08), ribMat);
    legL.position.set(-1.45, 0.28, z);
    const legR = legL.clone();
    legR.position.x = 1.45;
    group.add(legL, legR);
  }

  // Open rear drop ramp sloping down outward (+Z)
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 3.4), floorMat);
  ramp.position.set(0, -0.35, 6.75);
  ramp.rotation.x = 0.22;
  group.add(ramp);

  // Jump signal light box mounted directly above the open rear bay (red -> green!)
  const sigHousing = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.24), ribMat);
  sigHousing.position.set(0, 3.22, 4.95);
  group.add(sigHousing);

  const signalMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const signalLight = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), signalMat);
  signalLight.position.set(0, 3.22, 4.82);
  group.add(signalLight);

  // Interior warm point lights so seated soldiers look crisp & heroic
  const cabinLightA = new THREE.PointLight(0xffd28a, 4.2, 11);
  cabinLightA.position.set(0, 3.0, -1.2);
  const cabinLightB = new THREE.PointLight(0x93d5ff, 3.2, 9);
  cabinLightB.position.set(0, 2.2, 4.8);
  group.add(cabinLightA, cabinLightB);

  // Seated squad/rival fighters along left & right benches (compact sculpted poses)
  const seatConfigs: Array<{ x: number; z: number; face: number; bodyHex: number; gearHex: number }> = [
    { x: -1.65, z: -2.0, face: Math.PI / 2, bodyHex: 0x2563eb, gearHex: 0xfacc15 },
    { x: -1.65, z: 0.1, face: Math.PI / 2, bodyHex: 0x1e293b, gearHex: 0xef4444 },
    { x: -1.65, z: 2.2, face: Math.PI / 2, bodyHex: 0x166534, gearHex: 0x4ade80 },
    { x: 1.65, z: -1.1, face: -Math.PI / 2, bodyHex: 0x7c2d12, gearHex: 0xf97316 },
    { x: 1.65, z: 1.2, face: -Math.PI / 2, bodyHex: 0x334155, gearHex: 0x38bdf8 },
  ];
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a074, roughness: 0.78 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.75 });
  const visorMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0369a1, emissiveIntensity: 0.4, roughness: 0.15, metalness: 0.8 });

  const seatedFigures: THREE.Group[] = [];
  for (const sc of seatConfigs) {
    const f = new THREE.Group();
    const clothMat = new THREE.MeshStandardMaterial({ color: sc.bodyHex, roughness: 0.65 });
    const armorMat = new THREE.MeshStandardMaterial({ color: sc.gearHex, roughness: 0.45, metalness: 0.35 });

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.58, 0.32), clothMat);
    torso.position.set(0, 0.92, 0);
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.4, 0.36), armorMat);
    vest.position.set(0, 0.96, 0);

    // Head + tactical helmet + visor
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), skinMat);
    head.position.set(0, 1.42, 0.02);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), bootMat);
    helmet.position.set(0, 1.45, 0);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.12), visorMat);
    visor.position.set(0, 1.43, 0.17);

    // Thighs forward + calves down (seated pose!)
    const thighL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.48), bootMat);
    thighL.position.set(-0.14, 0.66, 0.24);
    const thighR = thighL.clone();
    thighR.position.x = 0.14;
    const calfL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.54, 0.16), clothMat);
    calfL.position.set(-0.14, 0.36, 0.46);
    const calfR = calfL.clone();
    calfR.position.x = 0.14;
    const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.14, 0.24), bootMat);
    bootL.position.set(-0.14, 0.07, 0.52);
    const bootR = bootL.clone();
    bootR.position.x = 0.14;

    // Arms angled down resting on knees
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.14), clothMat);
    armL.position.set(-0.32, 0.9, 0.18);
    armL.rotation.x = -0.55;
    const armR = armL.clone();
    armR.position.x = 0.32;

    f.add(torso, vest, head, helmet, visor, thighL, thighR, calfL, calfR, bootL, bootR, armL, armR);
    f.position.set(sc.x, 0, sc.z);
    f.rotation.y = sc.face;
    group.add(f);
    seatedFigures.push(f);
  }

  group.userData.signalMat = signalMat;
  group.userData.seatedFigures = seatedFigures;
  return group;
}



