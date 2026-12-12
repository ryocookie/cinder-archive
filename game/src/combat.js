// Turn-based card combat. The engine is pure state transitions on the
// run object: it never draws, it only records floating-text effects the
// renderer animates. Player turn: energy refills, Block mostly falls
// away, draw up to hand size, play cards, End Turn. Enemy turn: poison
// ticks, then each living enemy performs the intent it displayed.

import { PLAYER_TUNING, RUN_TUNING } from './config.js';
import { CARD_BY_ID, cardEffects, RELIC_BY_ID } from './cards.js';
import { ENEMY_BY_ID, rollEncounter, spawnEnemy } from './enemies.js';

function freshStatuses() {
  return { strength: 0, vulnerable: 0, weak: 0, poison: 0 };
}

export function hasRelic(run, relicId) {
  return run.player.relics.includes(relicId);
}

function relicAmount(run, hook) {
  let total = 0;
  for (const id of run.player.relics) {
    const def = RELIC_BY_ID.get(id);
    if (def && def.hook === hook) total += def.amount;
  }
  return total;
}

function pushFloat(combat, who, text, color) {
  combat.fx.push({ kind: 'float', who, text, color, t: 0 });
}

function pushBurst(combat, who, color) {
  combat.fx.push({ kind: 'burst', who, color, t: 0 });
}

/** Open a combat for a map node of kind battle / elite / boss. */
export function startCombat(run, node) {
  const combat = {
    nodeId: node.id,
    kind: node.kind,
    row: node.row,
    enemies: rollEncounter(run.rng, node.row, node.kind),
    drawPile: run.rng.shuffle(run.player.deck.map((card) => ({ ...card }))),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    energy: 0,
    maxEnergy: PLAYER_TUNING.energyPerTurn,
    turn: 0,
    playerBlock: 0,
    playerStatuses: freshStatuses(),
    powers: { thorns: 0, grandCandle: 0, grandCandlePlus: 0, everburning: 0 },
    selected: -1,
    phase: 'player',
    fx: [],
    banner: '',
    bannerT: 0,
    cardsPlayed: 0,
  };
  run.combat = combat;
  combat.playerStatuses.strength += relicAmount(run, 'combatStartStrength');
  combat.powers.thorns += relicAmount(run, 'combatStartThorns');
  for (const enemy of combat.enemies) setIntent(run, enemy);
  startPlayerTurn(run, true);
  return combat;
}

function setIntent(run, enemy) {
  if (!enemy.alive) {
    enemy.intent = null;
    return;
  }
  enemy.intent = enemy.pattern[enemy.patternIndex % enemy.pattern.length];
}

/** Damage an enemy attack will actually deal right now (for the badge). */
export function intentDamage(run, enemy) {
  const combat = run.combat;
  if (!enemy.intent || enemy.intent.kind !== 'attack') return 0;
  let amount = enemy.intent.amount + enemy.statuses.strength;
  if (enemy.statuses.weak > 0) amount = Math.floor(amount * 0.75);
  if (combat.playerStatuses.vulnerable > 0) amount = Math.floor(amount * 1.5);
  return Math.max(0, amount);
}

export function totalIncoming(run) {
  return run.combat.enemies.reduce((sum, enemy) => {
    if (!enemy.alive || !enemy.intent || enemy.intent.kind !== 'attack') return sum;
    return sum + intentDamage(run, enemy) * (enemy.intent.hits || 1);
  }, 0);
}

function drawCards(run, count) {
  const combat = run.combat;
  for (let i = 0; i < count; i += 1) {
    if (combat.hand.length >= 10) return;
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = run.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function startPlayerTurn(run, firstTurn = false) {
  const combat = run.combat;
  combat.turn += 1;
  // Block falls away, apart from any retained fraction.
  const retain = relicAmount(run, 'retainBlock');
  combat.playerBlock = Math.floor(combat.playerBlock * retain);
  // Poison ticks on the player at the start of their turn.
  tickPoisonOnPlayer(run);
  if (combat.phase !== 'player') return;
  combat.energy = combat.maxEnergy;
  if (combat.powers.grandCandle > 0 || combat.powers.grandCandlePlus > 0) combat.energy += 1;
  if (firstTurn) combat.energy += relicAmount(run, 'firstTurnEnergy');
  if (combat.powers.everburning > 0) combat.playerStatuses.strength += combat.powers.everburning;
  let draw = PLAYER_TUNING.handSize;
  if (firstTurn) draw += relicAmount(run, 'firstTurnDraw');
  if (combat.powers.grandCandlePlus > 0) draw += 1;
  drawCards(run, draw);
  combat.selected = -1;
}

function tickPoisonOnPlayer(run) {
  const combat = run.combat;
  const poison = combat.playerStatuses.poison;
  if (poison <= 0) return;
  damagePlayer(run, poison, true);
  combat.playerStatuses.poison -= 1;
}

/** Deal damage to the player. Poison damage ignores Block. */
export function damagePlayer(run, amount, ignoreBlock = false) {
  const combat = run.combat;
  let remaining = amount;
  if (!ignoreBlock && combat.playerBlock > 0) {
    const blocked = Math.min(combat.playerBlock, remaining);
    combat.playerBlock -= blocked;
    remaining -= blocked;
    if (blocked > 0) pushFloat(combat, 'player', `Blocked ${blocked}`, '#9fb4c7');
  }
  if (remaining > 0) {
    run.player.hp -= remaining;
    pushFloat(combat, 'player', `-${remaining}`, '#ff7a6b');
    pushBurst(combat, 'player', '#c9403d');
    combat.shake = 1;
  }
  if (run.player.hp <= 0) {
    run.player.hp = 0;
    combat.phase = 'lost';
  }
  return remaining;
}

/** Deal damage to one enemy, applying Block, statuses and death. */
export function damageEnemy(run, enemy, amount, ignoreBlock = false) {
  const combat = run.combat;
  if (!enemy.alive) return 0;
  let remaining = amount;
  if (!ignoreBlock && enemy.block > 0) {
    const blocked = Math.min(enemy.block, remaining);
    enemy.block -= blocked;
    remaining -= blocked;
    if (blocked > 0) pushFloat(combat, enemy, `Blocked ${blocked}`, '#9fb4c7');
  }
  if (remaining > 0) {
    enemy.hp -= remaining;
    enemy.flash = 1;
    pushFloat(combat, enemy, `-${remaining}`, '#ffd97a');
    pushBurst(combat, enemy, '#ffb347');
  }
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.alive = false;
    enemy.intent = null;
    pushFloat(combat, enemy, 'Slain!', '#f2e3c2');
  } else if (enemy.boss && !enemy.phase2 && enemy.hp <= enemy.maxHp / 2) {
    enemy.phase2 = true;
    enemy.pattern = enemy.phase2Pattern;
    enemy.patternIndex = 0;
    setIntent(run, enemy);
    combat.banner = 'The Archivist tears out a burning chapter!';
    combat.bannerT = 2.2;
    pushBurst(combat, enemy, '#e07b2a');
  }
  if (combat.phase === 'player' && combat.enemies.every((e) => !e.alive)) combat.phase = 'won';
  return remaining;
}

function playerAttackDamage(run, enemy, base) {
  const combat = run.combat;
  let amount = base + combat.playerStatuses.strength;
  if (combat.playerStatuses.weak > 0) amount = Math.floor(amount * 0.75);
  if (enemy.statuses.vulnerable > 0) amount = Math.floor(amount * 1.5);
  return Math.max(0, amount);
}

function applyStatusToEnemy(run, enemy, status, amount) {
  enemy.statuses[status] += amount;
  const labels = { vulnerable: 'Vulnerable', weak: 'Weak', poison: 'Poison', strength: 'Strength' };
  pushFloat(run.combat, enemy, `${labels[status]} +${amount}`, '#c9b8f2');
}

function applyStatusToPlayer(run, status, amount) {
  run.combat.playerStatuses[status] += amount;
  const labels = { vulnerable: 'Vulnerable', weak: 'Weak', poison: 'Poison', strength: 'Strength' };
  pushFloat(run.combat, 'player', `${labels[status]} +${amount}`, '#c9b8f2');
}

/**
 * Play hand[handIndex]. Enemy-targeted cards need a living targetIndex.
 * Returns true when the card was played.
 */
export function playCard(run, handIndex, targetIndex = -1) {
  const combat = run.combat;
  if (!combat || combat.phase !== 'player') return false;
  const instance = combat.hand[handIndex];
  if (!instance) return false;
  const def = CARD_BY_ID.get(instance.id);
  if (def.cost > combat.energy) return false;
  let target = null;
  if (def.target === 'enemy') {
    target = combat.enemies[targetIndex];
    if (!target || !target.alive) return false;
  }
  combat.energy -= def.cost;
  combat.hand.splice(handIndex, 1);
  combat.selected = -1;
  combat.cardsPlayed += 1;

  for (const effect of cardEffects(instance)) {
    if (effect.kind === 'damage') {
      const targets = def.target === 'all' ? combat.enemies.filter((e) => e.alive) : [target];
      for (const victim of targets) {
        for (let hit = 0; hit < (effect.hits || 1); hit += 1) {
          if (victim.alive) damageEnemy(run, victim, playerAttackDamage(run, victim, effect.amount));
        }
      }
    } else if (effect.kind === 'block') {
      combat.playerBlock += effect.amount;
      pushFloat(combat, 'player', `+${effect.amount} Block`, '#9fb4c7');
    } else if (effect.kind === 'draw') {
      drawCards(run, effect.amount);
    } else if (effect.kind === 'energy') {
      combat.energy += effect.amount;
      pushFloat(combat, 'player', `+${effect.amount} Energy`, '#ffb347');
    } else if (effect.kind === 'heal') {
      run.player.hp = Math.min(run.player.maxHp, run.player.hp + effect.amount);
      pushFloat(combat, 'player', `+${effect.amount} HP`, '#8bc34a');
    } else if (effect.kind === 'apply') {
      const targets = def.target === 'all' ? combat.enemies.filter((e) => e.alive) : [target];
      for (const victim of targets) applyStatusToEnemy(run, victim, effect.status, effect.amount);
    } else if (effect.kind === 'power') {
      if (effect.power === 'strength') {
        combat.playerStatuses.strength += effect.amount;
        pushFloat(combat, 'player', `Strength +${effect.amount}`, '#ffb347');
      } else {
        combat.powers[effect.power] = (combat.powers[effect.power] || 0) + effect.amount;
        pushFloat(combat, 'player', def.name, '#e8c34a');
      }
    }
  }

  if (def.type === 'power' || def.exhaust) combat.exhaustPile.push(instance);
  else combat.discardPile.push(instance);
  run.audio?.play(def.type === 'attack' ? 'strike' : def.type === 'power' ? 'power' : 'card');
  return true;
}

/** End the player turn: discard the hand, let the enemies act. */
export function endTurn(run) {
  const combat = run.combat;
  if (!combat || combat.phase !== 'player') return;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  combat.selected = -1;
  run.audio?.play('turn');
  enemyTurn(run);
  if (combat.phase === 'player') {
    // Statuses that tick down at the end of the round.
    decayStatuses(combat.playerStatuses);
    for (const enemy of combat.enemies) decayStatuses(enemy.statuses);
    startPlayerTurn(run);
  }
}

function decayStatuses(statuses) {
  if (statuses.vulnerable > 0) statuses.vulnerable -= 1;
  if (statuses.weak > 0) statuses.weak -= 1;
}

function enemyTurn(run) {
  const combat = run.combat;
  for (const enemy of combat.enemies) {
    if (!enemy.alive) continue;
    // Enemy Block falls away at the start of its turn; poison ticks.
    enemy.block = 0;
    if (enemy.statuses.poison > 0) {
      damageEnemy(run, enemy, enemy.statuses.poison, true);
      enemy.statuses.poison -= 1;
      if (!enemy.alive) continue;
    }
    const move = enemy.intent;
    if (move) performMove(run, enemy, move);
    enemy.patternIndex += 1;
    setIntent(run, enemy);
    if (combat.phase !== 'player') return;
  }
}

function performMove(run, enemy, move) {
  const combat = run.combat;
  if (move.kind === 'attack') {
    for (let hit = 0; hit < (move.hits || 1); hit += 1) {
      const amount = intentDamage(run, enemy);
      damagePlayer(run, amount);
      run.audio?.play('hit');
      if (combat.powers.thorns > 0 && enemy.alive) damageEnemy(run, enemy, combat.powers.thorns);
      if (combat.phase !== 'player') return;
    }
  } else if (move.kind === 'defend') {
    enemy.block += move.amount;
    pushFloat(combat, enemy, `+${move.amount} Block`, '#9fb4c7');
  } else if (move.kind === 'buff') {
    enemy.statuses[move.status] += move.amount;
    pushFloat(combat, enemy, `Strength +${move.amount}`, '#ffb347');
  } else if (move.kind === 'debuff') {
    applyStatusToPlayer(run, move.status, move.amount);
  } else if (move.kind === 'summon') {
    if (combat.enemies.filter((e) => e.alive).length < 3) {
      const moth = spawnEnemy(run.rng, ENEMY_BY_ID.get('ink_moth'), combat.row, false);
      setIntent(run, moth);
      combat.enemies.push(moth);
      pushFloat(combat, moth, 'Summoned!', '#c9b8f2');
    } else {
      enemy.block += 10;
      pushFloat(combat, enemy, '+10 Block', '#9fb4c7');
    }
  }
}

/** Victory bookkeeping: gold, on-win heals. Returns the gold gained. */
export function settleVictory(run) {
  const combat = run.combat;
  const ranges = { battle: [12, 22], elite: [30, 45], boss: [0, 0] };
  const [low, high] = ranges[combat.kind] || ranges.battle;
  let gold = low === high ? low : run.rng.int(low, high);
  gold = Math.round(gold * (relicAmount(run, 'goldBonus') || 1));
  run.player.gold += gold;
  const heal = relicAmount(run, 'onWinHeal');
  if (heal > 0) run.player.hp = Math.min(run.player.maxHp, run.player.hp + heal);
  return gold;
}

/** Rest healing fraction including relic bonuses. */
export function restHealAmount(run) {
  const fraction = RUN_TUNING.restHealFraction + relicAmount(run, 'restHeal');
  return Math.floor(run.player.maxHp * fraction);
}
