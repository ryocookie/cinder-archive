// Run state and screen flow: title → map → rooms (combat / rest / shop /
// event / treasure) → reward → map … → boss → win or lose. The renderer
// reads this state; input and the autopilot mutate it through the
// functions here.

import { PLAYER_TUNING, RUN_TUNING } from './config.js';
import { makeRng } from './random.js';
import { CARD_BY_ID, RELIC_BY_ID, rollRelic, rollRewardCards, starterDeck } from './cards.js';
import { generateMap, nodeById, reachableNodes } from './map.js';
import { endTurn, hasRelic, playCard, restHealAmount, settleVictory, startCombat, totalIncoming } from './combat.js';

export const SCREEN = {
  TITLE: 'title',
  MAP: 'map',
  COMBAT: 'combat',
  REWARD: 'reward',
  REST: 'rest',
  SHOP: 'shop',
  EVENT: 'event',
  TREASURE: 'treasure',
  WIN: 'win',
  LOSE: 'lose',
};

export function newRun(seed, audio) {
  const rng = makeRng(seed);
  const run = {
    seed,
    rng,
    audio,
    screen: SCREEN.TITLE,
    player: {
      hp: PLAYER_TUNING.maxHp,
      maxHp: PLAYER_TUNING.maxHp,
      gold: PLAYER_TUNING.startGold,
      deck: starterDeck(),
      relics: [],
    },
    map: generateMap(rng),
    currentNodeId: null,
    path: [],
    floorsCleared: 0,
    cardsCollected: 0,
    elitesSlain: 0,
    elapsed: 0,
    combat: null,
    reward: null,
    shop: null,
    event: null,
    restChoice: null,
    message: '',
    messageT: 0,
    hover: { kind: null, index: -1 },
    focusIndex: 0,
  };
  return run;
}

/** Restart in place with a fresh seed (no page reload). */
export function restartRun(run, seed) {
  const fresh = newRun(seed, run.audio);
  Object.assign(run, fresh);
  run.screen = SCREEN.MAP;
  return run;
}

export function showMessage(run, text, seconds = 2.4) {
  run.message = text;
  run.messageT = seconds;
}

/** Enter a reachable map node and open its room. */
export function enterNode(run, nodeId) {
  const node = nodeById(run.map, nodeId);
  const reachable = reachableNodes(run.map, run.currentNodeId).some((n) => n.id === nodeId);
  if (!reachable) return false;
  node.visited = true;
  run.currentNodeId = nodeId;
  run.path.push(nodeId);
  run.focusIndex = 0;
  if (node.kind === 'battle' || node.kind === 'elite' || node.kind === 'boss') {
    startCombat(run, node);
    run.screen = SCREEN.COMBAT;
    run.audio?.play(node.kind === 'boss' ? 'boss' : 'combat');
  } else if (node.kind === 'rest') {
    run.restChoice = null;
    run.screen = SCREEN.REST;
  } else if (node.kind === 'shop') {
    openShop(run);
    run.screen = SCREEN.SHOP;
  } else if (node.kind === 'event') {
    openEvent(run);
    run.screen = SCREEN.EVENT;
  } else if (node.kind === 'treasure') {
    run.screen = SCREEN.TREASURE;
  }
  return true;
}

/** Called by the main loop when combat phase becomes won / lost. */
export function resolveCombat(run) {
  const combat = run.combat;
  if (!combat) return;
  if (combat.phase === 'lost') {
    run.screen = SCREEN.LOSE;
    run.audio?.play('lose');
    return;
  }
  if (combat.phase !== 'won') return;
  run.floorsCleared += 1;
  if (combat.kind === 'elite') run.elitesSlain += 1;
  const gold = settleVictory(run);
  run.audio?.play('victory');
  if (combat.kind === 'boss') {
    run.screen = SCREEN.WIN;
    return;
  }
  const boost = combat.kind === 'elite' ? 0.1 : 0;
  run.reward = {
    cards: rollRewardCards(run.rng, 3, boost),
    gold,
    relicId: combat.kind === 'elite' ? rollRelic(run.rng, run.player.relics) : null,
    relicTaken: false,
  };
  run.screen = SCREEN.REWARD;
  run.focusIndex = 0;
}

export function takeRewardCard(run, index) {
  const reward = run.reward;
  if (!reward) return;
  if (index >= 0 && reward.cards[index]) {
    run.player.deck.push({ ...reward.cards[index] });
    run.cardsCollected += 1;
    run.audio?.play('pickup');
  }
  if (reward.relicId && !reward.relicTaken) gainRelic(run, reward.relicId);
  run.reward = null;
  run.screen = SCREEN.MAP;
  run.focusIndex = 0;
}

export function gainRelic(run, relicId) {
  if (!relicId || hasRelic(run, relicId)) return;
  run.player.relics.push(relicId);
  const def = RELIC_BY_ID.get(relicId);
  if (def && def.hook === 'maxHp') {
    run.player.maxHp += def.amount;
    run.player.hp = Math.min(run.player.maxHp, run.player.hp + def.amount);
  }
  showMessage(run, `Relic gained: ${def ? def.name : relicId}`);
  run.audio?.play('relic');
}

// ---- rest -------------------------------------------------------------

export function restHeal(run) {
  const amount = restHealAmount(run);
  run.player.hp = Math.min(run.player.maxHp, run.player.hp + amount);
  run.audio?.play('heal');
  run.screen = SCREEN.MAP;
}

export function restUpgrade(run, deckIndex) {
  const card = run.player.deck[deckIndex];
  if (!card || card.upgraded) return false;
  card.upgraded = true;
  run.audio?.play('upgrade');
  run.screen = SCREEN.MAP;
  return true;
}

export function upgradableCards(run) {
  return run.player.deck
    .map((card, index) => ({ card, index }))
    .filter(({ card }) => !card.upgraded);
}

// ---- shop -------------------------------------------------------------

function openShop(run) {
  const cards = rollRewardCards(run.rng, 4, 0.05).map((instance) => ({
    instance,
    price: RUN_TUNING.shopCardPrices[CARD_BY_ID.get(instance.id).rarity] || 50,
    sold: false,
  }));
  run.shop = {
    cards,
    relicId: rollRelic(run.rng, run.player.relics),
    relicPrice: RUN_TUNING.shopRelicPrice,
    relicSold: false,
    removePrice: RUN_TUNING.shopRemovePrice,
    removeUsed: false,
    removing: false,
  };
}

export function shopBuyCard(run, index) {
  const item = run.shop?.cards[index];
  if (!item || item.sold || run.player.gold < item.price) return false;
  run.player.gold -= item.price;
  item.sold = true;
  run.player.deck.push({ ...item.instance });
  run.cardsCollected += 1;
  run.audio?.play('buy');
  return true;
}

export function shopBuyRelic(run) {
  const shop = run.shop;
  if (!shop || shop.relicSold || !shop.relicId || run.player.gold < shop.relicPrice) return false;
  run.player.gold -= shop.relicPrice;
  shop.relicSold = true;
  gainRelic(run, shop.relicId);
  return true;
}

export function shopRemoveCard(run, deckIndex) {
  const shop = run.shop;
  if (!shop || shop.removeUsed || run.player.gold < shop.removePrice) return false;
  if (deckIndex < 0 || deckIndex >= run.player.deck.length) return false;
  run.player.gold -= shop.removePrice;
  run.player.deck.splice(deckIndex, 1);
  shop.removeUsed = true;
  shop.removing = false;
  run.audio?.play('buy');
  return true;
}

export function leaveRoom(run) {
  run.screen = SCREEN.MAP;
  run.focusIndex = 0;
}

// ---- events -----------------------------------------------------------

const EVENTS = [
  {
    id: 'moth_lantern',
    title: 'A Moth at the Lantern',
    body: 'A fat ink-moth circles your lantern, spelling half a word with its wings. It seems to be offering a trade.',
    choices: [
      { label: 'Feed it a page (lose 5 HP, gain a relic)', apply(run) { run.player.hp = Math.max(1, run.player.hp - 5); gainRelic(run, rollRelic(run.rng, run.player.relics)); } },
      { label: 'Shoo it away (gain 25 gold it drops)', apply(run) { run.player.gold += 25; } },
    ],
  },
  {
    id: 'fountain',
    title: 'The Inkwell Fountain',
    body: 'Black water bubbles up through a cracked inkwell, smelling of rain and old letters. It might mend you — or mark you.',
    choices: [
      { label: 'Drink (heal 12 HP)', apply(run) { run.player.hp = Math.min(run.player.maxHp, run.player.hp + 12); } },
      { label: 'Dip your quill (upgrade a random card)', apply(run) { const pool = upgradableCards(run); if (pool.length) run.rng.pick(pool).card.upgraded = true; } },
    ],
  },
  {
    id: 'locked_desk',
    title: 'A Locked Desk',
    body: 'A reading desk with a brass lock. Something heavy shifts inside when you knock. The lock is old; so is the desk.',
    choices: [
      { label: 'Force it (gain 40 gold, lose 6 HP)', apply(run) { run.player.gold += 40; run.player.hp = Math.max(1, run.player.hp - 6); } },
      { label: 'Leave it be (gain 10 gold from the floor)', apply(run) { run.player.gold += 10; } },
    ],
  },
  {
    id: 'whispering_stacks',
    title: 'Whispering Stacks',
    body: 'Between the shelves, pages turn by themselves. The whispering is almost a sentence. Listening feels like standing in a draft.',
    choices: [
      { label: 'Listen closely (gain a rare card, lose 4 HP)', apply(run) { const [card] = rollRewardCards(run.rng, 1, 0.6); if (card) { run.player.deck.push(card); run.cardsCollected += 1; } run.player.hp = Math.max(1, run.player.hp - 4); } },
      { label: 'Hum louder and walk on (heal 6 HP)', apply(run) { run.player.hp = Math.min(run.player.maxHp, run.player.hp + 6); } },
    ],
  },
];

function openEvent(run) {
  run.event = run.rng.pick(EVENTS);
}

export function chooseEvent(run, index) {
  const event = run.event;
  if (!event || !event.choices[index]) return;
  event.choices[index].apply(run);
  run.audio?.play('pickup');
  run.event = null;
  run.screen = SCREEN.MAP;
}

// ---- treasure ---------------------------------------------------------

export function openTreasure(run) {
  const relicId = rollRelic(run.rng, run.player.relics);
  if (relicId) gainRelic(run, relicId);
  else run.player.gold += 60;
  run.screen = SCREEN.MAP;
}

// ---- autopilot (screenshot staging + play-test) -----------------------

function cardScore(run, instance) {
  const def = CARD_BY_ID.get(instance.id);
  const combat = run.combat;
  const effects = instance.upgraded ? def.upEffects : def.effects;
  // How much damage gets through if the turn ended right now.
  const exposed = Math.max(0, totalIncoming(run) - combat.playerBlock);
  let score = def.cost * 1.5;
  for (const effect of effects) {
    if (effect.kind === 'damage') {
      const total = effect.amount * (effect.hits || 1);
      score += total * (def.target === 'all' ? combat.enemies.filter((e) => e.alive).length : 1);
      // A killing blow also cancels that enemy's intent: value it highly.
      const weakest = Math.min(...combat.enemies.filter((e) => e.alive).map((e) => e.hp + e.block));
      if (total + combat.playerStatuses.strength >= weakest) score += 14;
    } else if (effect.kind === 'block') {
      score += effect.amount * (exposed > 4 ? 2.4 : exposed > 0 ? 1.4 : 0.45);
    } else if (effect.kind === 'draw') score += effect.amount * 3;
    else if (effect.kind === 'energy') score += combat.hand.length > 2 ? 6 : 1;
    else if (effect.kind === 'heal') score += run.player.hp < run.player.maxHp - 6 ? 9 : 0;
    else if (effect.kind === 'apply') score += effect.amount * (effect.status === 'poison' ? 1.5 : 2.2);
    else if (effect.kind === 'power') score += 10;
  }
  return score;
}

/** Play one full player turn greedily, then end it. Returns cards played. */
export function autopilotTurn(run) {
  const combat = run.combat;
  if (!combat || combat.phase !== 'player') return 0;
  let played = 0;
  for (let guard = 0; guard < 30; guard += 1) {
    if (combat.phase !== 'player') break;
    let bestIndex = -1;
    let bestScore = 0.5;
    combat.hand.forEach((instance, index) => {
      const def = CARD_BY_ID.get(instance.id);
      if (def.cost > combat.energy) return;
      const score = cardScore(run, instance);
      if (score > bestScore) { bestScore = score; bestIndex = index; }
    });
    if (bestIndex < 0) break;
    const def = CARD_BY_ID.get(combat.hand[bestIndex].id);
    let target = -1;
    if (def.target === 'enemy') {
      let lowest = Infinity;
      combat.enemies.forEach((enemy, index) => {
        if (enemy.alive && enemy.hp < lowest) { lowest = enemy.hp; target = index; }
      });
    }
    if (!playCard(run, bestIndex, target)) break;
    played += 1;
  }
  if (combat.phase === 'player') endTurn(run);
  return played;
}

function autopilotPickNode(run) {
  const options = reachableNodes(run.map, run.currentNodeId);
  const hpFraction = run.player.hp / run.player.maxHp;
  const byKind = (kind) => options.find((n) => n.kind === kind);
  if (hpFraction < 0.62 && byKind('rest')) return byKind('rest');
  if (byKind('treasure')) return byKind('treasure');
  if (hpFraction > 0.82 && run.player.deck.length >= 14 && byKind('elite')) return byKind('elite');
  if (byKind('shop') && run.player.gold >= 70) return byKind('shop');
  if (hpFraction < 0.85 && byKind('event')) return byKind('event');
  return byKind('battle') || byKind('event') || options[0];
}

/**
 * Drive the whole run with the greedy autopilot until it wins, loses, or
 * the step budget runs out. Used by screenshot staging and the headless
 * play-test to prove the game is finishable end to end.
 */
export function autopilotRun(run, maxSteps = 600) {
  if (run.screen === SCREEN.TITLE) run.screen = SCREEN.MAP;
  let steps = 0;
  while (steps < maxSteps) {
    steps += 1;
    if (run.screen === SCREEN.WIN || run.screen === SCREEN.LOSE) break;
    if (run.screen === SCREEN.MAP) {
      const node = autopilotPickNode(run);
      if (!node || !enterNode(run, node.id)) break;
    } else if (run.screen === SCREEN.COMBAT) {
      autopilotTurn(run);
      if (run.combat.phase !== 'player') resolveCombat(run);
    } else if (run.screen === SCREEN.REWARD) {
      let best = 0;
      let bestScore = -1;
      run.reward.cards.forEach((instance, index) => {
        const score = cardScore(run, instance);
        if (score > bestScore) { bestScore = score; best = index; }
      });
      takeRewardCard(run, best);
    } else if (run.screen === SCREEN.REST) {
      if (run.player.hp / run.player.maxHp < 0.75) restHeal(run);
      else {
        const pool = upgradableCards(run);
        if (pool.length) restUpgrade(run, pool[0].index);
        else restHeal(run);
      }
    } else if (run.screen === SCREEN.SHOP) {
      if (run.shop.relicId && !run.shop.relicSold && run.player.gold >= run.shop.relicPrice) shopBuyRelic(run);
      else {
        let best = -1;
        let bestScore = -1;
        run.shop.cards.forEach((item, index) => {
          if (item.sold || run.player.gold < item.price) return;
          const score = cardScore(run, item.instance);
          if (score > bestScore) { bestScore = score; best = index; }
        });
        if (best >= 0) shopBuyCard(run, best);
      }
      leaveRoom(run);
    } else if (run.screen === SCREEN.EVENT) {
      chooseEvent(run, 0);
    } else if (run.screen === SCREEN.TREASURE) {
      openTreasure(run);
    } else break;
  }
  return { screen: run.screen, steps, hp: run.player.hp, floors: run.floorsCleared, deckSize: run.player.deck.length, relics: run.player.relics.length };
}
