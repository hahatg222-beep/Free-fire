import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDamageWithArmor,
  calculateWeaponDamage,
  chooseBotWeaponForRange,
  computeMatchScore,
  convertEpToHp,
  createInitialSafeZone,
  getArmorReduction,
  isOutsideSafeZone,
  rayIntersectAabb,
  rayIntersectSphere,
  resolveCircleVsAabbs,
  stepSafeZone,
} from './rules';
import type { BoxCollider } from './types';

test('calculateWeaponDamage applies headshot multiplier and distance falloff', () => {
  const closeBody = calculateWeaponDamage('awm', 15, false);
  const closeHead = calculateWeaponDamage('awm', 15, true);
  const farBody = calculateWeaponDamage('awm', 120, false);

  assert.equal(closeBody, 108);
  assert.ok(closeHead > closeBody * 2);
  assert.ok(farBody < closeBody);
});

test('applyDamageWithArmor applies exact Lv1 (30%), Lv2 (50%), Lv3 (70%) damage reduction', () => {
  assert.equal(getArmorReduction(0), 0);
  assert.equal(getArmorReduction(1), 0.3);
  assert.equal(getArmorReduction(2), 0.5);
  assert.equal(getArmorReduction(3), 0.7);

  const lv1 = applyDamageWithArmor(200, 50, 1, 100, false);
  assert.equal(lv1.armorAbsorbed, 30);
  assert.equal(lv1.hpDamage, 70);
  assert.equal(lv1.newHp, 130);
  assert.ok(lv1.newArmor < 50);

  const lv2 = applyDamageWithArmor(200, 75, 2, 100, false);
  assert.equal(lv2.armorAbsorbed, 50);
  assert.equal(lv2.hpDamage, 50);
  assert.equal(lv2.newHp, 150);

  const lv3 = applyDamageWithArmor(200, 100, 3, 100, false);
  assert.equal(lv3.armorAbsorbed, 70);
  assert.equal(lv3.hpDamage, 30);
  assert.equal(lv3.newHp, 170);
  assert.ok(lv3.newArmor < 100);
  assert.equal(lv3.killed, false);

  const headBypass = applyDamageWithArmor(200, 100, 3, 100, true);
  assert.ok(headBypass.hpDamage > lv3.hpDamage);

  const lethal = applyDamageWithArmor(30, 0, 0, 50, true);
  assert.equal(lethal.newHp, 0);
  assert.equal(lethal.killed, true);
});

test('chooseBotWeaponForRange switches weapons like a real player', () => {
  assert.equal(chooseBotWeaponForRange('awm', 'mp40', 8), 'mp40');
  assert.equal(chooseBotWeaponForRange('awm', 'mp40', 40), 'awm');
  assert.equal(chooseBotWeaponForRange('m1887', 'ak47', 6), 'm1887');
  assert.equal(chooseBotWeaponForRange('m1887', 'ak47', 32), 'ak47');
});

test('convertEpToHp transfers EP to HP without exceeding caps', () => {
  const res = convertEpToHp(150, 50, 2);
  assert.equal(res.hp, 162);
  assert.equal(res.ep, 38);

  const capped = convertEpToHp(198, 20, 5);
  assert.equal(capped.hp, 200);
  assert.equal(capped.ep, 18);
});

test('safe zone shrinks smoothly and detects outside players', () => {
  let zone = createInitialSafeZone({ x: 0, z: 0 });
  assert.equal(zone.phaseState, 'waiting');
  assert.equal(isOutsideSafeZone(10, 0, zone), false);
  assert.equal(isOutsideSafeZone(110, 0, zone), true);

  // Fast-forward waiting timer into shrinking
  zone = stepSafeZone(zone, 20, () => 0.5);
  assert.equal(zone.phaseState, 'shrinking');

  const prevR = zone.currentRadius;
  zone = stepSafeZone(zone, 10, () => 0.5);
  assert.ok(zone.currentRadius < prevR);
  assert.ok(zone.currentRadius > zone.targetRadius);
});

test('resolveCircleVsAabbs pushes actor out of solid building box', () => {
  const box: BoxCollider = {
    id: 'wall',
    cx: 0,
    cz: 0,
    hx: 2,
    hz: 2,
    minY: 0,
    maxY: 4,
    kind: 'building',
  };
  const resolved = resolveCircleVsAabbs(2.2, 0.2, 0, 0.6, 1.8, [box]);
  assert.ok(resolved.x >= 2.59);
});

test('rayIntersectAabb and rayIntersectSphere detect hits accurately', () => {
  const box: BoxCollider = {
    id: 'gloo',
    cx: 0,
    cz: -10,
    hx: 2,
    hz: 0.5,
    minY: 0,
    maxY: 2.6,
    kind: 'gloo',
  };
  const hitWall = rayIntersectAabb({ x: 0, y: 1.5, z: 0 }, { x: 0, y: 0, z: -1 }, box, 30);
  assert.ok(hitWall !== null && Math.abs(hitWall - 9.5) < 0.01);

  const missWall = rayIntersectAabb({ x: 5, y: 1.5, z: 0 }, { x: 0, y: 0, z: -1 }, box, 30);
  assert.equal(missWall, null);

  const hitHead = rayIntersectSphere(
    { x: 0, y: 1.6, z: 0 },
    { x: 0, y: 0, z: -1 },
    { x: 0, y: 1.6, z: -12 },
    0.35,
    30
  );
  assert.ok(hitHead !== null && Math.abs(hitHead - 11.65) < 0.01);
});

test('computeMatchScore rewards victory, kills, and headshots', () => {
  const loseScore = computeMatchScore(false, 8, 1, 0, 120, 30);
  const winScore = computeMatchScore(true, 1, 6, 3, 950, 120);
  assert.ok(winScore > loseScore * 3);
});
