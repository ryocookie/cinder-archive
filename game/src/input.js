// Mouse and keyboard input. Hit-testing reads the same layout the
// renderer drew (run._layout), so clicks land exactly where things look.

import { CARD_BY_ID } from './cards.js';
import { endTurn, playCard } from './combat.js';
import { reachableNodes } from './map.js';
import { computeLayout } from './render.js';
import {
  SCREEN, chooseEvent, enterNode, leaveRoom, openTreasure, restartRun,
  restHeal, restUpgrade, shopBuyCard, shopBuyRelic, shopRemoveCard, takeRewardCard,
} from './run.js';

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function updateHover(run, x, y) {
  const layout = run._layout || computeLayout(run);
  run.hover = { kind: null, index: -1, id: null };
  for (const b of layout.buttons) {
    if (inside(x, y, b)) { run.hover = { kind: 'button', index: -1, id: b.id }; return; }
  }
  for (const slot of layout.handCards) {
    if (inside(x, y, slot)) { run.hover = { kind: 'card', index: slot.index, id: null }; return; }
  }
  for (const slot of layout.enemies) {
    const dx = x - slot.x;
    const dy = y - slot.y;
    if (dx * dx + dy * dy <= (slot.size * 0.55) ** 2) { run.hover = { kind: 'enemy', index: slot.index, id: null }; return; }
  }
  for (const slot of layout.mapNodes) {
    const dx = x - slot.x;
    const dy = y - slot.y;
    if (dx * dx + dy * dy <= (slot.r + 6) ** 2) { run.hover = { kind: 'node', index: -1, id: slot.id }; return; }
  }
  for (const slot of layout.rewardCards) {
    if (inside(x, y, slot)) { run.hover = { kind: 'rewardCard', index: slot.index, id: null }; return; }
  }
  for (const slot of layout.shopCards) {
    if (inside(x, y, slot)) { run.hover = { kind: 'shopCard', index: slot.index, id: null }; return; }
  }
  layout.deckGrid.forEach((slot, i) => {
    if (inside(x, y, slot)) run.hover = { kind: 'deckCard', index: i, id: null };
  });
}

function clickCard(run, handIndex) {
  const combat = run.combat;
  if (!combat || combat.phase !== 'player') return;
  const instance = combat.hand[handIndex];
  if (!instance) return;
  const def = CARD_BY_ID.get(instance.id);
  if (def.cost > combat.energy) {
    run.audio?.play('select');
    return;
  }
  if (def.target === 'enemy') {
    combat.selected = combat.selected === handIndex ? -1 : handIndex;
    run.audio?.play('select');
  } else {
    playCard(run, handIndex, -1);
  }
}

function handleButton(run, id) {
  const combat = run.combat;
  switch (id) {
    case 'start':
      run.screen = SCREEN.MAP;
      run.audio?.play('pickup');
      break;
    case 'endTurn':
      if (combat) endTurn(run);
      break;
    case 'skipReward':
      takeRewardCard(run, -1);
      break;
    case 'restHeal':
      restHeal(run);
      break;
    case 'restUpgrade':
      run.restChoice = 'upgrade';
      break;
    case 'restBack':
      run.restChoice = null;
      break;
    case 'shopRelic':
      shopBuyRelic(run);
      break;
    case 'shopRemove':
      run.shop.removing = true;
      break;
    case 'shopBack':
      run.shop.removing = false;
      break;
    case 'leaveRoom':
      leaveRoom(run);
      break;
    case 'openTreasure':
      openTreasure(run);
      break;
    case 'playAgain':
      restartRun(run, (run.seed * 9301 + 49297) % 233280 || 7);
      break;
    default:
      if (id.startsWith('event')) chooseEvent(run, Number(id.slice(5)));
      break;
  }
}

function handleClick(run, x, y) {
  const layout = run._layout || computeLayout(run);
  updateHover(run, x, y);
  const hover = run.hover;
  if (hover.kind === 'button') {
    const b = layout.buttons.find((btn) => btn.id === hover.id);
    if (b && b.enabled) handleButton(run, b.id);
    return;
  }
  if (run.screen === SCREEN.COMBAT && run.combat) {
    const combat = run.combat;
    if (hover.kind === 'card') {
      clickCard(run, hover.index);
      return;
    }
    if (hover.kind === 'enemy' && combat.selected >= 0) {
      playCard(run, combat.selected, hover.index);
      return;
    }
    combat.selected = -1;
    return;
  }
  if (run.screen === SCREEN.MAP && hover.kind === 'node') {
    enterNode(run, hover.id);
    return;
  }
  if (run.screen === SCREEN.REWARD && hover.kind === 'rewardCard') {
    takeRewardCard(run, hover.index);
    return;
  }
  if (run.screen === SCREEN.SHOP && hover.kind === 'shopCard') {
    shopBuyCard(run, hover.index);
    return;
  }
  if (hover.kind === 'deckCard') {
    const slot = layout.deckGrid[hover.index];
    if (!slot) return;
    if (run.screen === SCREEN.REST) restUpgrade(run, slot.deckIndex);
    else if (run.screen === SCREEN.SHOP) shopRemoveCard(run, slot.deckIndex);
  }
}

function handleKey(run, event) {
  const key = event.key;
  if (key === 'm' || key === 'M') {
    run.audio?.toggleMute();
    return;
  }
  if (run.screen === SCREEN.TITLE) {
    if (key === 'Enter' || key === ' ') handleButton(run, 'start');
    return;
  }
  if (run.screen === SCREEN.COMBAT && run.combat) {
    const combat = run.combat;
    if (key >= '1' && key <= '9') {
      const index = Number(key) - 1;
      if (index < combat.hand.length) clickCard(run, index);
      return;
    }
    if (key === ' ' || key === 'e' || key === 'E' || key === 'Enter') {
      if (combat.selected >= 0) {
        const first = combat.enemies.findIndex((e) => e.alive);
        if (first >= 0) playCard(run, combat.selected, first);
      } else endTurn(run);
      event.preventDefault();
      return;
    }
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const dir = key === 'ArrowRight' ? 1 : -1;
      if (combat.selected >= 0) {
        const alive = combat.enemies.map((e, i) => (e.alive ? i : -1)).filter((i) => i >= 0);
        const current = run.hover.kind === 'enemy' ? run.hover.index : alive[0];
        const pos = alive.indexOf(current);
        const next = alive[(pos + dir + alive.length) % alive.length];
        run.hover = { kind: 'enemy', index: next, id: null };
      }
      return;
    }
    if (key === 'Escape') combat.selected = -1;
    return;
  }
  if (run.screen === SCREEN.MAP) {
    const options = reachableNodes(run.map, run.currentNodeId);
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const dir = key === 'ArrowRight' ? 1 : -1;
      run.focusIndex = (run.focusIndex + dir + options.length) % options.length;
    } else if (key === 'Enter' || key === ' ') {
      const node = options[run.focusIndex % options.length];
      if (node) enterNode(run, node.id);
    }
    return;
  }
  if (run.screen === SCREEN.REWARD) {
    if (key >= '1' && key <= '3') takeRewardCard(run, Number(key) - 1);
    else if (key === 'ArrowLeft') run.focusIndex = Math.max(0, run.focusIndex - 1);
    else if (key === 'ArrowRight') run.focusIndex = Math.min(2, run.focusIndex + 1);
    else if (key === 'Enter') takeRewardCard(run, run.focusIndex);
    else if (key === 'Escape') takeRewardCard(run, -1);
    return;
  }
  if (run.screen === SCREEN.WIN || run.screen === SCREEN.LOSE) {
    if (key === 'Enter' || key === 'r' || key === 'R') handleButton(run, 'playAgain');
    return;
  }
  if (key === 'Enter' || key === ' ') {
    const layout = run._layout || computeLayout(run);
    const first = layout.buttons.find((b) => b.enabled);
    if (first) handleButton(run, first.id);
  }
}

/** Attach mouse + keyboard listeners; `toGame` maps client to game coords. */
export function attachInput(canvas, run, toGame) {
  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = toGame(event.clientX, event.clientY);
    updateHover(run, x, y);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const { x, y } = toGame(event.clientX, event.clientY);
    handleClick(run, x, y);
  });
  window.addEventListener('keydown', (event) => handleKey(run, event));
}

export { handleClick, handleKey, updateHover };
