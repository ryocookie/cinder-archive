// The ?shot= screenshot scenes. Each one stages a real mid-run state by
// playing the actual game forward with the autopilot (or by entering a
// room and arranging the combat the way a few turns of play would), so
// every screenshot is a frame the game itself produced.

import { startCombat } from './combat.js';
import { ENEMY_BY_ID, spawnEnemy } from './enemies.js';
import { SCREEN, autopilotRun, autopilotTurn, enterNode } from './run.js';

/** Walk the autopilot until it is standing on the map at `minRow`. */
function advanceToRow(run, minRow) {
  run.screen = SCREEN.MAP;
  let guard = 0;
  while (guard < 200) {
    guard += 1;
    const row = run.currentNodeId === null ? -1 : run.map.nodes[run.currentNodeId].row;
    if (run.screen === SCREEN.MAP && row >= minRow) return;
    if (run.screen === SCREEN.WIN || run.screen === SCREEN.LOSE) return;
    autopilotRun(run, 1);
  }
}

function stageCover(run) {
  // A mid-climb battle: two enemies with intents, statuses up, a varied
  // hand, Block on the player and a relic or two already claimed.
  advanceToRow(run, 2);
  run.screen = SCREEN.MAP;
  const node = run.map.rowNodes[Math.min(3, run.map.rows - 1)].find((n) => n.kind === 'battle') || run.map.rowNodes[3][0];
  node.kind = 'battle';
  run.currentNodeId = run.map.rowNodes[2][0].id;
  run.path = [run.map.rowNodes[0][0].id, run.map.rowNodes[1][0].id, run.currentNodeId];
  for (const id of run.path) run.map.nodes[id].visited = true;
  node.next = [];
  startCombat(run, node);
  run.currentNodeId = node.id;
  node.visited = true;
  run.screen = SCREEN.COMBAT;
  const combat = run.combat;
  combat.enemies = [
    spawnEnemy(run.rng, ENEMY_BY_ID.get('mirror_shade'), 3, false),
    spawnEnemy(run.rng, ENEMY_BY_ID.get('tome_golem'), 3, false),
  ];
  combat.enemies[0].intent = { kind: 'attack', amount: 9, hits: 1 };
  combat.enemies[0].statuses.vulnerable = 2;
  combat.enemies[0].hp -= 7;
  combat.enemies[1].intent = { kind: 'defend', amount: 12 };
  combat.enemies[1].statuses.poison = 3;
  combat.enemies[1].hp -= 11;
  combat.playerBlock = 9;
  combat.playerStatuses.strength = 1;
  combat.energy = 2;
  combat.turn = 3;
  run.player.hp = Math.min(run.player.maxHp, 58);
  if (run.player.relics.length === 0) run.player.relics.push('brass_lantern');
  combat.hand = [
    { id: 'ember_lance', upgraded: true },
    { id: 'wax_seal', upgraded: false },
    { id: 'candle_flicker', upgraded: false },
    { id: 'venom_vellum', upgraded: false },
    { id: 'quick_index', upgraded: false },
  ];
  combat.drawPile = run.player.deck.slice(0, 6).map((c) => ({ ...c }));
  combat.discardPile = run.player.deck.slice(6, 9).map((c) => ({ ...c }));
  combat.fx.push({ kind: 'float', who: combat.enemies[0], text: '-12', color: '#ffd97a', t: 0.25 });
  combat.fx.push({ kind: 'burst', who: combat.enemies[0], color: '#ffb347', t: 0.2 });
  combat.selected = 0;
  run.hover = { kind: 'enemy', index: 0, id: null };
}

function stageMap(run) {
  advanceToRow(run, 3);
  run.screen = SCREEN.MAP;
  run.focusIndex = 0;
}

function stageReward(run) {
  advanceToRow(run, 1);
  run.screen = SCREEN.MAP;
  const node = run.map.rowNodes[2].find((n) => n.kind === 'elite') || run.map.rowNodes[2][0];
  node.kind = 'elite';
  run.currentNodeId = run.map.rowNodes[1][0].id;
  enterNode(run, node.id);
  if (run.screen !== SCREEN.COMBAT) {
    // Fall back: force the combat open directly.
    startCombat(run, node);
    run.screen = SCREEN.COMBAT;
  }
  let guard = 0;
  while (run.screen === SCREEN.COMBAT && guard < 40) {
    guard += 1;
    autopilotTurn(run);
    if (run.combat.phase === 'won') {
      run.combat.phase = 'won';
      break;
    }
    if (run.combat.phase === 'lost') break;
  }
  if (run.combat && run.combat.phase === 'won') {
    run.reward = {
      cards: [
        { id: 'final_chapter', upgraded: false },
        { id: 'paper_storm', upgraded: true },
        { id: 'steady_hand', upgraded: false },
      ],
      gold: 38,
      relicId: 'ember_ring',
      relicTaken: false,
    };
    if (!run.player.relics.includes('ember_ring')) run.player.relics.push('ember_ring');
    run.screen = SCREEN.REWARD;
    run.focusIndex = 0;
  }
}

function stageBoss(run) {
  advanceToRow(run, 4);
  const bossNode = run.map.nodes[run.map.bossId];
  run.currentNodeId = run.map.rowNodes[run.map.rows - 1][0].id;
  run.path = run.map.rowNodes.slice(0, run.map.rows).map((row) => row[0].id);
  for (const id of run.path) run.map.nodes[id].visited = true;
  startCombat(run, bossNode);
  run.currentNodeId = bossNode.id;
  bossNode.visited = true;
  run.screen = SCREEN.COMBAT;
  const combat = run.combat;
  const boss = combat.enemies[0];
  boss.hp = Math.floor(boss.maxHp * 0.42);
  boss.phase2 = true;
  boss.pattern = boss.phase2Pattern;
  boss.patternIndex = 1;
  boss.intent = { kind: 'attack', amount: 7, hits: 3 };
  boss.statuses.strength = 2;
  boss.statuses.poison = 4;
  const moth = spawnEnemy(run.rng, ENEMY_BY_ID.get('ink_moth'), 8, false);
  moth.intent = { kind: 'attack', amount: 3, hits: 2 };
  combat.enemies.push(moth);
  combat.playerBlock = 12;
  combat.playerStatuses.strength = 3;
  combat.powers.thorns = 3;
  combat.energy = 3;
  combat.turn = 6;
  run.player.hp = 41;
  if (!run.player.relics.includes('brass_lantern')) run.player.relics.push('brass_lantern');
  if (!run.player.relics.includes('ember_ring')) run.player.relics.push('ember_ring');
  combat.hand = [
    { id: 'grand_candle', upgraded: false },
    { id: 'shelf_collapse', upgraded: true },
    { id: 'iron_bookplate', upgraded: false },
    { id: 'blot', upgraded: false },
    { id: 'second_candle', upgraded: false },
  ];
  combat.drawPile = run.player.deck.slice(0, 8).map((c) => ({ ...c }));
  combat.discardPile = run.player.deck.slice(8, 12).map((c) => ({ ...c }));
  combat.banner = 'The Archivist tears out a burning chapter!';
  combat.bannerT = 99;
  combat.fx.push({ kind: 'float', who: boss, text: '-18', color: '#ffd97a', t: 0.3 });
  combat.fx.push({ kind: 'burst', who: boss, color: '#e07b2a', t: 0.25 });
}

/** Stage the named scene on a fresh run. Returns the screen to show. */
export function stageShot(name, run) {
  if (name === 'cover') stageCover(run);
  else if (name === 'map') stageMap(run);
  else if (name === 'reward') stageReward(run);
  else if (name === 'boss') stageBoss(run);
  else stageCover(run);
  return run.screen;
}
