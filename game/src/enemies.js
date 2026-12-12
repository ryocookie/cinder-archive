// Enemy definitions. Each enemy carries an intent pattern: a list of
// moves it cycles through (with a little seeded shuffling between
// cycles). A move is one of:
//
//   { kind: 'attack', amount, hits }   strike the player
//   { kind: 'defend', amount }         gain Block
//   { kind: 'buff', status, amount }   strength on itself
//   { kind: 'debuff', status, amount } vulnerable / weak on the player
//   { kind: 'summon' }                 boss only: call a minion
//
// `art` names the vector drawing in art.js. `tier` gates which rows an
// enemy may appear on; elites and the boss scale separately.

export const ENEMY_DEFS = [
  {
    id: 'ink_moth', name: 'Ink Moth', art: 'moth', hp: [14, 18], tier: 1,
    pattern: [
      { kind: 'attack', amount: 5, hits: 1 },
      { kind: 'attack', amount: 3, hits: 2 },
      { kind: 'debuff', status: 'weak', amount: 1 },
    ],
  },
  {
    id: 'dust_wraith', name: 'Dust Wraith', art: 'wraith', hp: [17, 22], tier: 1,
    pattern: [
      { kind: 'attack', amount: 6, hits: 1 },
      { kind: 'defend', amount: 6 },
      { kind: 'attack', amount: 5, hits: 1 },
    ],
  },
  {
    id: 'candle_imp', name: 'Candle Imp', art: 'imp', hp: [15, 19], tier: 1,
    pattern: [
      { kind: 'buff', status: 'strength', amount: 2 },
      { kind: 'attack', amount: 5, hits: 1 },
      { kind: 'attack', amount: 7, hits: 1 },
    ],
  },
  {
    id: 'page_hound', name: 'Page Hound', art: 'hound', hp: [20, 25], tier: 1,
    pattern: [
      { kind: 'attack', amount: 4, hits: 2 },
      { kind: 'attack', amount: 8, hits: 1 },
      { kind: 'defend', amount: 5 },
    ],
  },
  {
    id: 'mirror_shade', name: 'Mirror Shade', art: 'shade', hp: [22, 27], tier: 2,
    pattern: [
      { kind: 'debuff', status: 'vulnerable', amount: 2 },
      { kind: 'attack', amount: 8, hits: 1 },
      { kind: 'attack', amount: 5, hits: 2 },
    ],
  },
  {
    id: 'bell_keeper', name: 'Bell Keeper', art: 'bell', hp: [28, 33], tier: 2,
    pattern: [
      { kind: 'defend', amount: 9 },
      { kind: 'attack', amount: 10, hits: 1 },
      { kind: 'buff', status: 'strength', amount: 2 },
      { kind: 'attack', amount: 12, hits: 1 },
    ],
  },
  {
    id: 'tome_golem', name: 'Tome Golem', art: 'golem', hp: [33, 40], tier: 2,
    pattern: [
      { kind: 'attack', amount: 9, hits: 1 },
      { kind: 'defend', amount: 11 },
      { kind: 'attack', amount: 6, hits: 2 },
    ],
  },
  {
    id: 'crane_swarm', name: 'Paper Crane Swarm', art: 'cranes', hp: [19, 24], tier: 2,
    pattern: [
      { kind: 'attack', amount: 2, hits: 4 },
      { kind: 'debuff', status: 'weak', amount: 2 },
      { kind: 'attack', amount: 3, hits: 3 },
    ],
  },
  {
    id: 'ash_choir', name: 'Ash Choir', art: 'choir', hp: [26, 31], tier: 3,
    pattern: [
      { kind: 'buff', status: 'strength', amount: 3 },
      { kind: 'attack', amount: 5, hits: 3 },
      { kind: 'debuff', status: 'vulnerable', amount: 1 },
      { kind: 'attack', amount: 12, hits: 1 },
    ],
  },
  {
    id: 'stack_serpent', name: 'Stack Serpent', art: 'serpent', hp: [35, 42], tier: 3,
    pattern: [
      { kind: 'attack', amount: 11, hits: 1 },
      { kind: 'attack', amount: 5, hits: 3 },
      { kind: 'defend', amount: 9 },
      { kind: 'attack', amount: 14, hits: 1 },
    ],
  },
];

export const ENEMY_BY_ID = new Map(ENEMY_DEFS.map((def) => [def.id, def]));

/** Elite versions: same silhouettes, more HP, sharper intents. */
export const ELITE_IDS = ['tome_golem', 'ash_choir', 'stack_serpent', 'bell_keeper'];

export const BOSS_DEF = {
  id: 'ashen_archivist', name: 'The Ashen Archivist', art: 'archivist', hp: [130, 130], tier: 9,
  // Phase 1 until half HP, then phase 2 adds summons and heavier strikes.
  pattern: [
    { kind: 'attack', amount: 11, hits: 1 },
    { kind: 'debuff', status: 'vulnerable', amount: 2 },
    { kind: 'attack', amount: 6, hits: 3 },
    { kind: 'defend', amount: 14 },
    { kind: 'buff', status: 'strength', amount: 2 },
    { kind: 'attack', amount: 14, hits: 1 },
  ],
  phase2Pattern: [
    { kind: 'summon' },
    { kind: 'attack', amount: 7, hits: 3 },
    { kind: 'attack', amount: 17, hits: 1 },
    { kind: 'debuff', status: 'weak', amount: 2 },
    { kind: 'defend', amount: 16 },
    { kind: 'attack', amount: 12, hits: 2 },
  ],
};

/**
 * Build a live enemy from a definition. `row` scales HP and damage a
 * little so later rooms bite harder; elites get a flat multiplier.
 */
export function spawnEnemy(rng, def, row, elite = false) {
  const hpScale = 1 + row * 0.05 + (elite ? 0.5 : 0);
  const dmgScale = 1 + row * 0.03 + (elite ? 0.2 : 0);
  const maxHp = Math.round(rng.int(def.hp[0], def.hp[1]) * hpScale);
  const pattern = def.pattern.map((move) => {
    const scaled = { ...move };
    if (move.amount !== undefined && (move.kind === 'attack' || move.kind === 'defend')) {
      scaled.amount = Math.max(1, Math.round(move.amount * dmgScale));
    }
    return scaled;
  });
  return {
    defId: def.id,
    name: elite ? `Elite ${def.name}` : def.name,
    art: def.art,
    elite,
    boss: def.id === BOSS_DEF.id,
    phase2: false,
    maxHp,
    hp: maxHp,
    block: 0,
    statuses: { strength: 0, vulnerable: 0, weak: 0, poison: 0 },
    pattern,
    patternIndex: rng.int(0, pattern.length - 1),
    intent: null,
    alive: true,
    flash: 0,
    bobSeed: rng.next() * Math.PI * 2,
  };
}

/** The boss, with its second-phase pattern armed. */
export function spawnBoss(rng) {
  const boss = spawnEnemy(rng, BOSS_DEF, 0, false);
  boss.phase2Pattern = BOSS_DEF.phase2Pattern.map((move) => ({ ...move }));
  return boss;
}

/** Choose the enemy group for a combat node on `row` (0-based). */
export function rollEncounter(rng, row, kind) {
  if (kind === 'boss') return [spawnBoss(rng)];
  if (kind === 'elite') {
    const def = ENEMY_BY_ID.get(rng.pick(ELITE_IDS));
    const group = [spawnEnemy(rng, def, row, true)];
    if (row >= 4 && rng.chance(0.5)) {
      const tier1 = ENEMY_DEFS.filter((d) => d.tier === 1);
      group.push(spawnEnemy(rng, rng.pick(tier1), row, false));
    }
    return group;
  }
  const tierCap = row < 3 ? 1 : row < 6 ? 2 : 3;
  const pool = ENEMY_DEFS.filter((d) => d.tier <= tierCap);
  const count = row === 0 ? 1 : rng.chance(0.35) ? 2 : 1;
  const group = [];
  for (let i = 0; i < count; i += 1) group.push(spawnEnemy(rng, rng.pick(pool), row, false));
  if (row >= 6 && rng.chance(0.25)) group.push(spawnEnemy(rng, rng.pick(pool), row, false));
  return group;
}
