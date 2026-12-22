import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SPIN_COST_1,
  SPIN_COST_5,
  computeMatchGoldReward,
  createDefaultProfile,
  equipWeaponSkin,
  getEquippedSkinDef,
  getSkinLevelSpec,
  getSkinsForWeapon,
  hasWeaponSkin,
  isSkinOwned,
  rollRoyaleSpins,
  upgradeWeaponSkin,
  type PlayerProfile,
} from './skins';
import { clampButtonTransform, createDefaultHudLayout } from './layout';

test('new players start with 0 coins and no weapon skins until unlocked via Skin Royale', () => {
  const fresh = createDefaultProfile();
  assert.equal(fresh.gold, 0);
  assert.equal(hasWeaponSkin(fresh, 'mp40'), false);
  assert.equal(hasWeaponSkin(fresh, 'ak47'), false);
  assert.equal(fresh.skinLevels.mp40, 0);
  assert.equal(getSkinLevelSpec('mp40', 0).damageMult, 1.0);

  // Cannot equip locked skin or upgrade locked weapon
  const triedEquip = equipWeaponSkin(fresh, 'mp40', 'mp40_cyber');
  assert.equal(isSkinOwned(triedEquip, 'mp40', 'mp40_cyber'), false);
  const triedUp = upgradeWeaponSkin(fresh, 'mp40');
  assert.equal(triedUp.upgraded, false);
  assert.equal(triedUp.reason, 'locked');

  // Cannot spin with 0 coins
  const brokeSpin = rollRoyaleSpins(fresh, 1);
  assert.equal(brokeSpin.ok, false);
  assert.equal(brokeSpin.reason, 'not_enough_gold');
});

test('upgradeWeaponSkin deducts free coins and increments unlocked skin level until Lv4 max', () => {
  let profile = {
    gold: 500,
    skinLevels: { mp40: 1, ump: 0, mp5: 0, ak47: 0, scar: 0, m1887: 0, m1014: 0, awm: 0 },
    ownedSkins: { mp40: ['mp40_cobra'] },
    equippedSkins: { mp40: 'mp40_cobra' },
  };
  const up1 = upgradeWeaponSkin(profile, 'mp40');
  assert.equal(up1.upgraded, true);
  assert.equal(up1.next.skinLevels.mp40, 2);
  assert.equal(up1.next.gold, 300);

  // Next upgrade costs 380 -> insufficient coins
  const up2 = upgradeWeaponSkin(up1.next, 'mp40');
  assert.equal(up2.upgraded, false);
  assert.equal(up2.reason, 'not_enough_gold');

  // With plenty of coins reaches Lv4 then stops
  profile = {
    gold: 2000,
    skinLevels: { mp40: 3, ump: 1, mp5: 1, ak47: 1, scar: 1, m1887: 1, m1014: 1, awm: 1 },
    ownedSkins: { mp40: ['mp40_cobra'] },
    equippedSkins: { mp40: 'mp40_cobra' },
  };
  const up3 = upgradeWeaponSkin(profile, 'mp40');
  assert.equal(up3.upgraded, true);
  assert.equal(up3.next.skinLevels.mp40, 4);

  const upMax = upgradeWeaponSkin(up3.next, 'mp40');
  assert.equal(upMax.upgraded, false);
  assert.equal(upMax.reason, 'max_level');
});

test('upgraded weapon skins boost stats progressively', () => {
  const lv1 = getSkinLevelSpec('ak47', 1);
  const lv4 = getSkinLevelSpec('ak47', 4);
  assert.ok(lv4.damageMult > lv1.damageMult);
  assert.ok(lv4.fireRateMult > lv1.fireRateMult);
  assert.ok(lv4.magBonus > lv1.magBonus);
});

test('computeMatchGoldReward scales with win, kills, headshots, and mode', () => {
  const brLose = computeMatchGoldReward(false, 1, 0, 'survival');
  const brWin = computeMatchGoldReward(true, 5, 2, 'survival');
  assert.ok(brWin > brLose * 3);
  assert.ok(computeMatchGoldReward(true, 4, 1, 'clash') > 300);
});

test('clampButtonTransform bounds custom HUD coordinates, scale, and opacity safely', () => {
  const def = createDefaultHudLayout();
  assert.ok(def.buttons.fire.xPct > 0 && def.buttons.fire.yPct > 0);
  const clamped = clampButtonTransform({ xPct: -20, yPct: 140, scale: 3, opacity: 0.1 });
  assert.equal(clamped.xPct, 5);
  assert.equal(clamped.yPct, 94);
  assert.equal(clamped.scale, 1.4);
  assert.equal(clamped.opacity, 0.5);
});

test('Evo skin tiers unlock tracer, hitEffect, killEffect, killBanner, faster reload, and armor pen progressively', () => {
  const lv1 = getSkinLevelSpec('mp40', 1);
  const lv2 = getSkinLevelSpec('mp40', 2);
  const lv3 = getSkinLevelSpec('mp40', 3);
  const lv4 = getSkinLevelSpec('mp40', 4);
  assert.equal(lv1.customTracer, false);
  assert.equal(lv2.customTracer, true);
  assert.equal(lv2.hitEffect, false);
  assert.equal(lv3.hitEffect, true);
  assert.equal(lv3.killEffect, false);
  assert.equal(lv4.killEffect, true);
  assert.equal(lv4.killBanner, true);
  assert.ok(lv4.reloadMult < lv2.reloadMult && lv2.reloadMult < lv1.reloadMult);
  assert.ok(lv4.armorPen > lv3.armorPen && lv3.armorPen > 0);
});

test('SMG (MP40) and AR (AK47) catalogs include at least 5 unique skins and only owned skins can be equipped', () => {
  const mp40Skins = getSkinsForWeapon('mp40');
  const ak47Skins = getSkinsForWeapon('ak47');
  assert.ok(mp40Skins.length >= 5);
  assert.ok(ak47Skins.length >= 5);

  const ids = new Set([...mp40Skins.map((s) => s.id), ...ak47Skins.map((s) => s.id)]);
  assert.equal(ids.size, mp40Skins.length + ak47Skins.length);

  let profile: PlayerProfile = {
    ...createDefaultProfile(),
    skinLevels: { ...createDefaultProfile().skinLevels, mp40: 1, ak47: 1 },
    ownedSkins: { mp40: ['mp40_cobra', 'mp40_cyber'], ak47: ['ak47_dragon', 'ak47_inferno'] },
    equippedSkins: { mp40: 'mp40_cobra', ak47: 'ak47_dragon' },
  };
  profile = equipWeaponSkin(profile, 'mp40', 'mp40_cyber');
  profile = equipWeaponSkin(profile, 'ak47', 'ak47_inferno');
  assert.equal(getEquippedSkinDef(profile, 'mp40').id, 'mp40_cyber');
  assert.equal(getEquippedSkinDef(profile, 'ak47').id, 'ak47_inferno');

  // Unknown or unowned skin id safely keeps currently equipped skin
  profile = equipWeaponSkin(profile, 'mp40', 'does_not_exist');
  assert.equal(getEquippedSkinDef(profile, 'mp40').id, 'mp40_cyber');
});

test('all 8 weapons have at least 3 distinct skins each', () => {
  const all = ['mp40', 'ump', 'mp5', 'ak47', 'scar', 'm1887', 'm1014', 'awm'] as const;
  for (const wid of all) {
    const list = getSkinsForWeapon(wid);
    assert.ok(list.length >= 3, `${wid} should have >= 3 skins`);
    const ids = new Set(list.map((s) => s.id));
    assert.equal(ids.size, list.length, `${wid} skin IDs must be unique`);
  }
});

test('rollRoyaleSpins unlocks skins from locked state, upgrades owned skins, and refunds coins cleanly', () => {
  const broke = { ...createDefaultProfile(), gold: 50 };
  const fail1 = rollRoyaleSpins(broke, 1);
  assert.equal(fail1.ok, false);
  assert.equal(fail1.reason, 'not_enough_gold');

  const base = { ...createDefaultProfile(), gold: 1000 };
  // First deterministic weapon roll (r=0 hits slot 0: AK47) unlocks AK47 skin (0 -> 1) and auto-equips it!
  const r1 = rollRoyaleSpins(base, 1, () => 0);
  assert.equal(r1.ok, true);
  assert.equal(r1.rewards.length, 1);
  assert.equal(r1.next.gold, 1000 - SPIN_COST_1);
  assert.equal(r1.next.skinLevels.ak47, 1);
  assert.equal(hasWeaponSkin(r1.next, 'ak47'), true);

  // Rolling AK47 again upgrades 1 -> 2 and unlocks an additional variant
  const r2 = rollRoyaleSpins(r1.next, 1, () => 0);
  assert.equal(r2.next.skinLevels.ak47, 2);
  assert.ok((r2.next.ownedSkins?.ak47?.length ?? 0) >= 2);

  // Roll x5 jackpot (r=0.98 hits last slot: JACKPOT +80 coins & unlock/upgrade)
  const r5 = rollRoyaleSpins(base, 5, () => 0.98);
  assert.equal(r5.ok, true);
  assert.equal(r5.rewards.length, 5);
  assert.equal(r5.next.gold, 1000 - SPIN_COST_5 + 80 * 5);
  assert.ok(r5.rewards.every((rw) => rw.isJackpot));
});
