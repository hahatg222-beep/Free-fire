import assert from 'node:assert/strict';
import test from 'node:test';
import { CROUCH_SPEED, PRONE_SPEED, SPRINT_SPEED, WALK_SPEED } from './constants';
import {
  DEFAULT_PLAYER_IDENTITY,
  loadPlayerIdentity,
  persistPlayerIdentity,
  sanitizeBio,
  sanitizeNickname,
} from './playerIdentity';
import { rayIntersectAabb } from './rules';
import {
  BUILDINGS,
  VILLA_DECK_Y,
  VILLA_LANDING_D,
  VILLA_STAIR_W,
  buildStaticColliders,
  createInitialLoot,
  walkableSurfaceHeightAt,
} from './worldData';
import {
  assignSingleRescuers,
  cycleSpectateAlly,
  pickSpectateAlly,
  stepKnockReviveState,
} from './revive';
import {
  buildSurvivalRoster,
  loadSurvivalTeamSize,
  normalizeSurvivalTeamSize,
  persistSurvivalTeamSize,
} from './team';

test('posture speed ordering: prone < crouch < walk < sprint', () => {
  assert.ok(PRONE_SPEED > 0 && PRONE_SPEED < CROUCH_SPEED);
  assert.ok(CROUCH_SPEED < WALK_SPEED);
  assert.ok(WALK_SPEED < SPRINT_SPEED);
});

test('player identity sanitizes and persists to storage', () => {
  assert.equal(sanitizeNickname('   '), DEFAULT_PLAYER_IDENTITY.nickname);
  assert.equal(sanitizeNickname('  Pro   Player 1234567890 '), 'Pro Player 1234567');
  assert.equal(sanitizeBio('  BOOYAH   moi ngay!  '), 'BOOYAH moi ngay!');

  const map = new Map<string, string>();
  const mockStore = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
  persistPlayerIdentity(
    { nickname: 'Tiến Pro', avatarId: 'crown', frameId: 'cyber', bio: 'Đảo Sinh Tồn' },
    mockStore
  );
  const loaded = loadPlayerIdentity(mockStore);
  assert.deepEqual(loaded, {
    nickname: 'Tiến Pro',
    avatarId: 'crown',
    frameId: 'cyber',
    bio: 'Đảo Sinh Tồn',
  });
});

test('enterable houses have real open doorways in static colliders', () => {
  const colliders = buildStaticColliders();
  const enterables = BUILDINGS.filter((b) => b.enterable && b.doorSide);
  assert.ok(enterables.length >= 6);

  for (const b of enterables) {
    const hw = b.w / 2;
    const hd = b.d / 2;
    // Shoot a waist-height horizontal ray straight through the primary doorway center
    const origin =
      b.doorSide === 'south'
        ? { x: b.x, y: 1.2, z: b.z + hd + 1.5 }
        : b.doorSide === 'north'
          ? { x: b.x, y: 1.2, z: b.z - hd - 1.5 }
          : b.doorSide === 'east'
            ? { x: b.x + hw + 1.5, y: 1.2, z: b.z }
            : { x: b.x - hw - 1.5, y: 1.2, z: b.z };
    const dir =
      b.doorSide === 'south'
        ? { x: 0, y: 0, z: -1 }
        : b.doorSide === 'north'
          ? { x: 0, y: 0, z: 1 }
          : b.doorSide === 'east'
            ? { x: -1, y: 0, z: 0 }
            : { x: 1, y: 0, z: 0 };

    const wallHits = colliders.filter(
      (c) => c.id.startsWith(`${b.id}_`) && rayIntersectAabb(origin, dir, c, 2.5) !== null
    );
    assert.equal(wallHits.length, 0, `Expected open doorway on ${b.id} (${b.doorSide})`);
  }
});

test('2-story villa supports walking underneath, climbing stairs, and standing on 2nd floor', () => {
  const villa = BUILDINGS.find((b) => b.kind === 'villa2');
  assert.ok(villa, 'At least one villa2 building must exist');
  const hw = villa.w / 2;
  const hd = villa.d / 2;

  // Under the 2nd floor at ground level -> stays on ground floor (0)
  assert.equal(walkableSurfaceHeightAt(villa.x, villa.z, 0), 0);

  // On top of the 2nd-floor deck -> stays at VILLA_DECK_Y
  assert.equal(walkableSurfaceHeightAt(villa.x, villa.z, VILLA_DECK_Y), VILLA_DECK_Y);

  // Midpoint along the exterior stair ramp on east side (+X) -> ~half height
  const stairX = villa.x + hw + VILLA_STAIR_W / 2;
  const landingMaxZ = villa.z - hd + VILLA_LANDING_D;
  const midZ = (villa.z + hd + landingMaxZ) / 2;
  const midY = walkableSurfaceHeightAt(stairX, midZ, VILLA_DECK_Y * 0.5);
  assert.ok(
    Math.abs(midY - VILLA_DECK_Y * 0.5) < 0.2,
    `Expected mid-stair height ~${VILLA_DECK_Y * 0.5}, got ${midY}`
  );

  // High-tier loot spawned on 2nd floor deck
  const upperLoot = createInitialLoot().filter(
    (l) => l.y !== undefined && l.y >= VILLA_DECK_Y - 0.1
  );
  assert.ok(upperLoot.length >= 2);
});

test('survival map provides ample starter weapons and ammo near central drop zones', () => {
  const loot = createInitialLoot();
  const nearWeapons = loot.filter(
    (l) => l.kind === 'weapon' && Math.hypot(l.x, l.z - 15) <= 22
  );
  const nearAmmo = loot.filter(
    (l) => l.kind === 'ammo' && Math.hypot(l.x, l.z - 15) <= 24
  );
  assert.ok(nearWeapons.length >= 6, `Expected >=6 starter weapons near central drop, got ${nearWeapons.length}`);
  assert.ok(nearAmmo.length >= 3, `Expected >=3 ammo packs near central drop, got ${nearAmmo.length}`);
});



test('single rescuer assignment: only 1 teammate rushes each knocked actor across both teams', () => {
  const { botToTarget, targetToRescuer } = assignSingleRescuers(
    [
      { key: 'player', team: 'ally', x: 0, z: 0, currentRescuerId: null },
      { key: 'bot:20', team: 'enemy', x: 10, z: 0, currentRescuerId: null },
    ],
    [
      { id: 1, team: 'ally', x: 8, z: 0 },
      { id: 2, team: 'ally', x: 3, z: 0 }, // closer to player
      { id: 3, team: 'ally', x: 15, z: 0 },
      { id: 21, team: 'enemy', x: 12, z: 0 }, // closer to enemy 20
      { id: 22, team: 'enemy', x: 18, z: 0 },
    ]
  );

  // Player gets only bot 2 (nearest ally); bots 1 and 3 stay free to fight
  assert.equal(targetToRescuer.get('player'), 2);
  assert.equal(botToTarget.get(2), 'player');
  assert.equal(botToTarget.has(1), false);
  assert.equal(botToTarget.has(3), false);

  // Knocked enemy 20 gets only enemy bot 21 (nearest enemy); enemy 22 stays free
  assert.equal(targetToRescuer.get('bot:20'), 21);
  assert.equal(botToTarget.get(21), 'bot:20');
  assert.equal(botToTarget.has(22), false);
});

test('single rescuer assignment honors player revive lock (-1) and avoids double-rescuing', () => {
  const { botToTarget, targetToRescuer } = assignSingleRescuers(
    [{ key: 'bot:5', team: 'ally', x: 0, z: 0, currentRescuerId: -1 }],
    [{ id: 6, team: 'ally', x: 1, z: 0 }]
  );
  assert.equal(targetToRescuer.get('bot:5'), -1);
  assert.equal(botToTarget.size, 0);
});

test('single rescuer assignment reassigns when previous rescuer is gone', () => {
  const { targetToRescuer } = assignSingleRescuers(
    [{ key: 'player', team: 'ally', x: 0, z: 0, currentRescuerId: 99 }],
    [{ id: 4, team: 'ally', x: 5, z: 0 }]
  );
  assert.equal(targetToRescuer.get('player'), 4);
});

test('revive progress climbs when active, decays and bleeds out to death when interrupted', () => {
  // Active revive advances progress and pauses bleed-out
  const active = stepKnockReviveState({
    knockHp: 80,
    reviveProgress: 0.2,
    activelyReviving: true,
    dt: 1.5,
  });
  assert.equal(active.knockHp, 80);
  assert.ok(active.reviveProgress > 0.65 && active.reviveProgress < 0.75);
  assert.equal(active.revived, false);
  assert.equal(active.died, false);

  // Interrupted revive decays progress downward while knockHp keeps dropping
  const decayed = stepKnockReviveState({
    knockHp: active.knockHp,
    reviveProgress: active.reviveProgress,
    activelyReviving: false,
    dt: 1.0,
  });
  assert.ok(decayed.reviveProgress < active.reviveProgress);
  assert.ok(decayed.reviveProgress > 0);
  assert.ok(decayed.knockHp < active.knockHp);
  assert.equal(decayed.died, false);

  // Continuing without revive eventually drains knockHp to 0 and kills the actor
  const dead = stepKnockReviveState({
    knockHp: 5,
    reviveProgress: 0.4,
    activelyReviving: false,
    dt: 2.0,
  });
  assert.equal(dead.died, true);
  assert.equal(dead.knockHp, 0);
  assert.equal(dead.reviveProgress, 0);
});

test('spectate ally picker keeps living ally, falls back, and cycles cleanly', () => {
  assert.equal(pickSpectateAlly(2, [1, 2, 3]), 2);
  assert.equal(pickSpectateAlly(2, [1, 3]), 1);
  assert.equal(pickSpectateAlly(2, []), null);
  assert.equal(cycleSpectateAlly(1, [1, 2, 3]), 2);
  assert.equal(cycleSpectateAlly(3, [1, 2, 3]), 1);
  assert.equal(cycleSpectateAlly(null, [10, 20]), 10);
  assert.equal(cycleSpectateAlly(10, []), null);
});

test('survival team roster supports Solo (1), Team 2 (Duo), and Team 4 (Squad)', () => {
  assert.deepEqual(buildSurvivalRoster(1, 12), {
    teamSize: 1,
    allyCount: 0,
    enemyCount: 11,
    totalPlayers: 12,
  });
  assert.deepEqual(buildSurvivalRoster(2, 12), {
    teamSize: 2,
    allyCount: 1,
    enemyCount: 10,
    totalPlayers: 12,
  });
  assert.deepEqual(buildSurvivalRoster(4, 12), {
    teamSize: 4,
    allyCount: 3,
    enemyCount: 8,
    totalPlayers: 12,
  });
  assert.equal(normalizeSurvivalTeamSize('3'), 1);
  assert.equal(normalizeSurvivalTeamSize('2'), 2);
  assert.equal(normalizeSurvivalTeamSize('4'), 4);

  const mem = new Map<string, string>();
  const store = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
  };
  persistSurvivalTeamSize(4, store);
  assert.equal(loadSurvivalTeamSize(store), 4);
  persistSurvivalTeamSize(2, store);
  assert.equal(loadSurvivalTeamSize(store), 2);
});
