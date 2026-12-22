import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PASSIVE_SKILLS,
  activateSkill,
  computePassiveModifiers,
  createInitialSkillState,
  getActiveModifiers,
  getCharacterById,
  normalizePassiveLoadout,
  stepSkillState,
} from './characters';

test('activateSkill transitions from ready to active and rejects while active or on cooldown', () => {
  const flash = getCharacterById('flash');
  const ready = createInitialSkillState();
  const res1 = activateSkill(ready, flash);
  assert.equal(res1.activated, true);
  assert.equal(res1.next.phase, 'active');
  assert.equal(res1.next.timer, flash.skill.duration);

  const res2 = activateSkill(res1.next, flash);
  assert.equal(res2.activated, false);
  assert.equal(res2.next.phase, 'active');
});

test('stepSkillState transitions active -> cooldown -> ready cleanly', () => {
  const medic = getCharacterById('medic');
  let state = activateSkill(createInitialSkillState(), medic).next;
  state = stepSkillState(state, medic, medic.skill.duration + 0.1);
  assert.equal(state.phase, 'cooldown');
  assert.equal(state.timer, medic.skill.cooldown);

  state = stepSkillState(state, medic, medic.skill.cooldown + 0.1);
  assert.equal(state.phase, 'ready');
  assert.equal(state.timer, 0);
});

test('getActiveModifiers returns each character special bonus only while active', () => {
  const flash = getCharacterById('flash');
  const medic = getCharacterById('medic');
  const iron = getCharacterById('iron');
  const hawkeye = getCharacterById('hawkeye');
  const chrono = getCharacterById('chrono');
  const phantom = getCharacterById('phantom');

  const idle = createInitialSkillState();
  assert.equal(getActiveModifiers(idle, flash).speedMult, 1);
  assert.equal(getActiveModifiers(idle, iron).damageTakenMult, 1);

  assert.ok(getActiveModifiers(activateSkill(idle, flash).next, flash).speedMult > 1.3);
  assert.ok(getActiveModifiers(activateSkill(idle, medic).next, medic).healPerSec >= 10);
  assert.ok(getActiveModifiers(activateSkill(idle, iron).next, iron).damageTakenMult < 0.7);
  assert.ok(getActiveModifiers(activateSkill(idle, hawkeye).next, hawkeye).weaponDamageMult > 1.15);
  assert.ok(getActiveModifiers(activateSkill(idle, hawkeye).next, hawkeye).spreadMult < 0.6);

  const chronoMods = getActiveModifiers(activateSkill(idle, chrono).next, chrono);
  assert.ok(chronoMods.damageTakenMult < 0.5);
  assert.ok(chronoMods.fireRateMult > 1.15);

  const phantomMods = getActiveModifiers(activateSkill(idle, phantom).next, phantom);
  assert.ok(phantomMods.speedMult > 1.4);
  assert.ok(phantomMods.armorPenBonus >= 0.15);
});

test('passive skill loadout has 8 unique skills, normalizes duplicates, and combines modifiers', () => {
  assert.ok(PASSIVE_SKILLS.length >= 8);
  const deduped = normalizePassiveLoadout(['p_vampire', 'p_vampire']);
  assert.notEqual(deduped[0], deduped[1]);

  const mods = computePassiveModifiers(['p_speed', 'p_vampire']);
  assert.ok(mods.speedMult > 1.05);
  assert.ok(mods.killHealHp >= 20);
  assert.ok(mods.killHealEp >= 10);

  const mods2 = computePassiveModifiers(['p_quick_reload', 'p_armor_smith']);
  assert.ok(mods2.reloadMult < 0.85);
  assert.ok(mods2.damageTakenMult < 0.95);
  assert.ok(mods2.startArmorBonus >= 20);
});
