// All drawing for Cinder Archive. computeLayout() is the single source
// of truth for where interactive things are: the renderer draws from it
// and input.js hit-tests against it, so the two can never drift apart.

import { CARD_GEOMETRY, FIELD, FONT, PALETTE, RARITY_STYLE } from './config.js';
import { CARD_BY_ID, RELIC_BY_ID, cardText } from './cards.js';
import { intentDamage, restHealAmount, totalIncoming } from './combat.js';
import { NODE_KINDS, reachableNodes } from './map.js';
import { SCREEN, upgradableCards } from './run.js';
import { drawArchivistPlayer, drawCreature, drawIcon } from './art.js';
import { hash01 } from './random.js';

// ---- layout -----------------------------------------------------------

export function computeLayout(run) {
  const layout = { buttons: [], handCards: [], enemies: [], mapNodes: [], rewardCards: [], deckGrid: [], shopCards: [] };
  const button = (id, x, y, w, h, label, enabled = true) => layout.buttons.push({ id, x, y, w, h, label, enabled });

  if (run.screen === SCREEN.TITLE) {
    button('start', FIELD.width / 2 - 130, 520, 260, 56, 'Begin the Climb');
  } else if (run.screen === SCREEN.COMBAT && run.combat) {
    const combat = run.combat;
    const count = combat.enemies.length;
    const size = count <= 1 ? 240 : count === 2 ? 205 : 175;
    combat.enemies.forEach((enemy, index) => {
      const spread = count <= 1 ? 0 : (index - (count - 1) / 2) * (size + 46);
      layout.enemies.push({ index, x: 880 + spread, y: 336, size });
    });
    const hand = combat.hand;
    const step = hand.length <= 1 ? 0 : Math.min(124, 600 / (hand.length - 1));
    hand.forEach((instance, index) => {
      const centre = 640 + (index - (hand.length - 1) / 2) * step;
      const lifted = combat.selected === index || (run.hover.kind === 'card' && run.hover.index === index);
      layout.handCards.push({
        index,
        x: centre - CARD_GEOMETRY.width / 2,
        y: CARD_GEOMETRY.handY - CARD_GEOMETRY.height - (lifted ? CARD_GEOMETRY.lift : 0),
        w: CARD_GEOMETRY.width,
        h: CARD_GEOMETRY.height,
        angle: (index - (hand.length - 1) / 2) * CARD_GEOMETRY.fan,
        lifted,
      });
    });
    button('endTurn', 1090, 622, 160, 52, 'End Turn', combat.phase === 'player');
  } else if (run.screen === SCREEN.MAP) {
    for (const node of run.map.nodes) {
      layout.mapNodes.push({ id: node.id, ...mapNodePos(run, node) });
    }
  } else if (run.screen === SCREEN.REWARD && run.reward) {
    run.reward.cards.forEach((instance, index) => {
      layout.rewardCards.push({ index, x: 640 + (index - 1) * 240 - 95, y: 250, w: 190, h: 264 });
    });
    button('skipReward', FIELD.width / 2 - 90, 560, 180, 48, 'Skip Card');
  } else if (run.screen === SCREEN.REST) {
    if (run.restChoice === 'upgrade') {
      upgradableCards(run).slice(0, 10).forEach(({ index }, slot) => {
        layout.deckGrid.push({ deckIndex: index, x: 190 + (slot % 5) * 185, y: 210 + Math.floor(slot / 5) * 215, w: 150, h: 200 });
      });
      button('restBack', FIELD.width / 2 - 80, 640, 160, 44, 'Back');
    } else {
      button('restHeal', 330, 380, 280, 60, 'Rest & Heal');
      button('restUpgrade', 670, 380, 280, 60, 'Upgrade a Card');
    }
  } else if (run.screen === SCREEN.SHOP && run.shop) {
    if (run.shop.removing) {
      run.player.deck.slice(0, 10).forEach((card, slot) => {
        layout.deckGrid.push({ deckIndex: slot, x: 190 + (slot % 5) * 185, y: 210 + Math.floor(slot / 5) * 215, w: 150, h: 200 });
      });
      button('shopBack', FIELD.width / 2 - 80, 640, 160, 44, 'Back');
    } else {
      run.shop.cards.forEach((item, index) => {
        layout.shopCards.push({ index, x: 250 + index * 200 - 80, y: 200, w: 160, h: 222 });
      });
      button('shopRelic', 250, 500, 240, 50, 'Buy Relic', !!run.shop.relicId && !run.shop.relicSold && run.player.gold >= run.shop.relicPrice);
      button('shopRemove', 520, 500, 240, 50, 'Remove a Card', !run.shop.removeUsed && run.player.gold >= run.shop.removePrice);
      button('leaveRoom', 790, 500, 240, 50, 'Leave Shop');
    }
  } else if (run.screen === SCREEN.EVENT && run.event) {
    run.event.choices.forEach((choice, index) => {
      button(`event${index}`, FIELD.width / 2 - 330, 400 + index * 74, 660, 58, choice.label);
    });
  } else if (run.screen === SCREEN.TREASURE) {
    button('openTreasure', FIELD.width / 2 - 110, 470, 220, 54, 'Open the Chest');
  } else if (run.screen === SCREEN.WIN || run.screen === SCREEN.LOSE) {
    button('playAgain', FIELD.width / 2 - 120, 560, 240, 54, 'New Run');
  }
  return layout;
}

export function mapNodePos(run, node) {
  const rows = run.map.rows + 1;
  const left = 170;
  const right = 1110;
  const top = 615;
  const bottom = 155;
  const y = top - (node.row / (rows - 1)) * (top - bottom);
  const x = left + node.x * (right - left);
  return { x, y, r: node.kind === 'boss' ? 30 : 24 };
}

// ---- small helpers ----------------------------------------------------

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, r = 12) {
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function text(ctx, str, x, y, { font = `16px ${FONT.body}`, color = PALETTE.textLight, align = 'left', baseline = 'alphabetic' } = {}) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, maxWidth) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

function drawButton(ctx, b, run, t) {
  const hovered = run.hover.kind === 'button' && run.hover.id === b.id;
  const focused = run.focusButtonId === b.id;
  roundRect(ctx, b.x, b.y, b.w, b.h, 10);
  const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  if (!b.enabled) { grad.addColorStop(0, '#3a2c1c'); grad.addColorStop(1, '#2a1f14'); }
  else if (hovered || focused) { grad.addColorStop(0, '#8a5a24'); grad.addColorStop(1, '#6b431a'); }
  else { grad.addColorStop(0, '#5d3f1e'); grad.addColorStop(1, '#452d13'); }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = focused ? PALETTE.flame : PALETTE.panelEdge;
  ctx.lineWidth = focused ? 3 : 2;
  ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, {
    font: `bold ${b.h > 52 ? 19 : 16}px ${FONT.body}`,
    color: b.enabled ? PALETTE.textLight : PALETTE.muted,
    align: 'center', baseline: 'middle',
  });
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

// ---- background -------------------------------------------------------

function drawBackground(ctx, run, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, '#1e1208');
  grad.addColorStop(0.55, '#2a1a0e');
  grad.addColorStop(1, '#170d06');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Bookshelves: three tiers of book spines behind everything.
  for (let shelf = 0; shelf < 3; shelf += 1) {
    const y = 92 + shelf * 128;
    ctx.fillStyle = PALETTE.shelfDark;
    ctx.fillRect(0, y + 84, FIELD.width, 10);
    let x = -10;
    let i = 0;
    while (x < FIELD.width + 10) {
      const h1 = hash01(shelf * 1000 + i * 17);
      const w = 16 + h1 * 16;
      const h = 62 + hash01(shelf * 500 + i * 31) * 22;
      const hue = ['#5d2f24', '#31435c', '#3f5a3a', '#6e5a26', '#4a3560', '#704a2a'][Math.floor(hash01(i * 7 + shelf) * 6)];
      ctx.fillStyle = hue;
      ctx.fillRect(x, y + 84 - h, w - 2, h);
      ctx.fillStyle = 'rgba(242,227,194,0.16)';
      ctx.fillRect(x + 2, y + 84 - h + 6, w - 6, 3);
      x += w;
      i += 1;
    }
    ctx.fillStyle = 'rgba(20,11,6,0.45)';
    ctx.fillRect(0, y, FIELD.width, 94);
  }

  // Candle glows along the shelves.
  for (let i = 0; i < 7; i += 1) {
    const cx = 90 + i * 185 + hash01(i * 13) * 40;
    const cy = 150 + (i % 3) * 128;
    const flicker = 0.85 + 0.15 * Math.sin(t * 7 + i * 2.3);
    const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 90 * flicker);
    glow.addColorStop(0, 'rgba(255,217,122,0.28)');
    glow.addColorStop(1, 'rgba(255,179,71,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, 90 * flicker, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 3.5, 6 * flicker, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Floor boards.
  ctx.fillStyle = '#201307';
  ctx.fillRect(0, 470, FIELD.width, 250);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, 492 + i * 30);
    ctx.lineTo(FIELD.width, 492 + i * 30);
    ctx.stroke();
  }
  const vignette = ctx.createRadialGradient(640, 360, 320, 640, 360, 780);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

// ---- top bar + mini map strip ----------------------------------------

function drawTopBar(ctx, run, t) {
  ctx.fillStyle = 'rgba(16,9,4,0.92)';
  ctx.fillRect(0, 0, FIELD.width, 54);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 54);
  ctx.lineTo(FIELD.width, 54);
  ctx.stroke();

  const p = run.player;
  drawIcon(ctx, 'heart', 30, 27, 24, '#e05a4e');
  text(ctx, `${p.hp}/${p.maxHp}`, 48, 34, { font: `bold 19px ${FONT.body}` });
  drawIcon(ctx, 'coin', 150, 27, 22, PALETTE.gold);
  text(ctx, `${p.gold}`, 168, 34, { font: `bold 19px ${FONT.body}`, color: PALETTE.gold });
  const floor = run.currentNodeId === null ? 0 : run.map.nodes[run.currentNodeId].row + 1;
  text(ctx, `Floor ${floor} / ${run.map.rows + 1}`, 250, 34, { font: `bold 17px ${FONT.body}`, color: PALETTE.parchmentDim });
  text(ctx, `Deck ${p.deck.length}`, 392, 34, { font: `16px ${FONT.body}`, color: PALETTE.parchmentDim });
  text(ctx, formatTime(run.elapsed), 480, 34, { font: `16px ${FONT.body}`, color: PALETTE.muted });

  // Relic icons.
  p.relics.forEach((relicId, i) => {
    const def = RELIC_BY_ID.get(relicId);
    if (!def) return;
    const x = 560 + i * 34;
    roundRect(ctx, x - 14, 13, 28, 28, 6);
    ctx.fillStyle = '#2e1d0e';
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawIcon(ctx, def.icon, x, 27, 20, PALETTE.gold);
  });

  drawMiniMapStrip(ctx, run, t);
  text(ctx, run.audio?.muted ? 'M: sound off' : 'M: sound on', 1246, 34, { font: `13px ${FONT.body}`, color: PALETTE.muted, align: 'right' });
}

/** A horizontal strip of the whole climb: columns are floors. */
function drawMiniMapStrip(ctx, run, t) {
  const x0 = 890;
  const y0 = 8;
  const w = 252;
  const h = 38;
  roundRect(ctx, x0, y0, w, h, 7);
  ctx.fillStyle = 'rgba(36,22,8,0.9)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const cols = run.map.rows + 1;
  const colW = w / cols;
  for (const node of run.map.nodes) {
    const cx = x0 + (node.row + 0.5) * colW;
    const cy = y0 + 8 + node.x * (h - 16);
    const isCurrent = node.id === run.currentNodeId;
    const onPath = run.path.includes(node.id);
    ctx.beginPath();
    ctx.arc(cx, cy, node.kind === 'boss' ? 5 : 3.6, 0, Math.PI * 2);
    ctx.fillStyle = isCurrent ? PALETTE.flame : onPath ? PALETTE.emberDeep : node.kind === 'boss' ? '#c9403d' : '#8a6b45';
    ctx.fill();
    if (isCurrent) {
      ctx.strokeStyle = `rgba(255,217,122,${0.6 + 0.4 * Math.sin(t * 4)})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  text(ctx, 'MAP', x0 + w / 2, y0 + h + 13, { font: `bold 10px ${FONT.body}`, color: PALETTE.muted, align: 'center' });
}

// ---- cards ------------------------------------------------------------

export function drawCard(ctx, instance, x, y, w, h, options = {}) {
  const def = CARD_BY_ID.get(instance.id);
  const rarity = RARITY_STYLE[def.rarity];
  const scale = w / CARD_GEOMETRY.width;
  ctx.save();
  if (options.angle) {
    ctx.translate(x + w / 2, y + h);
    ctx.rotate(options.angle);
    ctx.translate(-w / 2, -h);
  } else {
    ctx.translate(x, y);
  }
  if (options.glow || options.selected) {
    ctx.shadowColor = rarity.glow;
    ctx.shadowBlur = options.selected ? 26 : 14;
  }
  // Frame.
  roundRect(ctx, 0, 0, w, h, 12 * scale);
  const frameGrad = ctx.createLinearGradient(0, 0, 0, h);
  frameGrad.addColorStop(0, '#3a2413');
  frameGrad.addColorStop(1, '#241608');
  ctx.fillStyle = frameGrad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = options.selected ? PALETTE.flame : rarity.frame;
  ctx.lineWidth = (options.selected ? 4 : 3) * scale;
  ctx.stroke();
  // Parchment face.
  roundRect(ctx, 6 * scale, 6 * scale, w - 12 * scale, h - 12 * scale, 9 * scale);
  const face = ctx.createLinearGradient(0, 0, 0, h);
  face.addColorStop(0, instance.upgraded ? '#f7e8bd' : '#f2e3c2');
  face.addColorStop(1, instance.upgraded ? '#e8cf96' : '#ddc69c');
  ctx.fillStyle = face;
  ctx.fill();
  // Name, shrunk to fit long titles clear of the cost orb.
  const displayName = def.name + (instance.upgraded ? '+' : '');
  let nameSize = Math.max(11, 15 * scale);
  ctx.font = `bold ${nameSize}px ${FONT.title}`;
  while (ctx.measureText(displayName).width > w - 54 * scale && nameSize > 9) {
    nameSize -= 1;
    ctx.font = `bold ${nameSize}px ${FONT.title}`;
  }
  text(ctx, displayName, w / 2 + 13 * scale, 26 * scale, {
    font: `bold ${nameSize}px ${FONT.title}`, color: PALETTE.textDark, align: 'center',
  });
  // Art window.
  const artY = 34 * scale;
  const artH = 62 * scale;
  roundRect(ctx, 12 * scale, artY, w - 24 * scale, artH, 6 * scale);
  const artGrad = ctx.createLinearGradient(0, artY, 0, artY + artH);
  const artColors = { attack: ['#7e2f26', '#4c1d17'], skill: ['#2c4a6e', '#1c2f45'], power: ['#4a3560', '#2c1e3d'] };
  const [c1, c2] = artColors[def.type] || artColors.skill;
  artGrad.addColorStop(0, c1);
  artGrad.addColorStop(1, c2);
  ctx.fillStyle = artGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(42,26,12,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawIcon(ctx, def.icon, w / 2, artY + artH / 2, 44 * scale, '#f7ecd4');
  // Type line.
  text(ctx, `${def.type[0].toUpperCase()}${def.type.slice(1)} · ${rarity.label}`, w / 2, artY + artH + 17 * scale, {
    font: `bold ${Math.max(9, 11 * scale)}px ${FONT.body}`, color: '#6b4a26', align: 'center',
  });
  // Rules text.
  ctx.font = `${Math.max(10, 12.5 * scale)}px ${FONT.body}`;
  const lines = wrapText(ctx, cardText(instance), w - 26 * scale);
  lines.slice(0, 5).forEach((line, i) => {
    text(ctx, line, w / 2, artY + artH + 36 * scale + i * 16 * scale, {
      font: `${Math.max(10, 12.5 * scale)}px ${FONT.body}`, color: PALETTE.textDark, align: 'center',
    });
  });
  // Cost orb.
  const orbR = 15 * scale;
  const orbGrad = ctx.createRadialGradient(14 * scale, 12 * scale, 2, 16 * scale, 14 * scale, orbR + 4);
  orbGrad.addColorStop(0, '#ffe9a8');
  orbGrad.addColorStop(1, '#e07b2a');
  ctx.beginPath();
  ctx.arc(16 * scale, 14 * scale, orbR, 0, Math.PI * 2);
  ctx.fillStyle = orbGrad;
  ctx.fill();
  ctx.strokeStyle = '#7e4a1e';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, `${def.cost}`, 16 * scale, 15 * scale, {
    font: `bold ${16 * scale}px ${FONT.body}`, color: '#3a1c05', align: 'center', baseline: 'middle',
  });
  if (options.unaffordable) {
    roundRect(ctx, 0, 0, w, h, 12 * scale);
    ctx.fillStyle = 'rgba(20,11,6,0.55)';
    ctx.fill();
  }
  ctx.restore();
}

function drawCardBack(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = '#2e1d0e';
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, 7);
  ctx.strokeStyle = '#6b4a26';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawIcon(ctx, 'lantern', x + w / 2, y + h / 2, w * 0.5, PALETTE.ember);
}

// ---- combat -----------------------------------------------------------

function drawHpBar(ctx, x, y, w, hp, maxHp, block) {
  const h = 17;
  roundRect(ctx, x, y, w, h, 5);
  ctx.fillStyle = '#2a1408';
  ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  roundRect(ctx, x + 2, y + 2, (w - 4) * frac, h - 4, 4);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#e05a4e');
  grad.addColorStop(1, '#a02c26');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = '#120b06';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 5);
  ctx.stroke();
  text(ctx, `${hp} / ${maxHp}`, x + w / 2, y + h / 2 + 1, {
    font: `bold 12px ${FONT.body}`, color: '#fff3e0', align: 'center', baseline: 'middle',
  });
  if (block > 0) {
    const bx = x + w + 6;
    ctx.beginPath();
    ctx.moveTo(bx + 11, y - 2);
    ctx.lineTo(bx + 21, y + 2);
    ctx.lineTo(bx + 21, y + 10);
    ctx.quadraticCurveTo(bx + 21, y + 17, bx + 11, y + 21);
    ctx.quadraticCurveTo(bx + 1, y + 17, bx + 1, y + 10);
    ctx.lineTo(bx + 1, y + 2);
    ctx.closePath();
    ctx.fillStyle = '#5d84a8';
    ctx.fill();
    ctx.strokeStyle = '#2c4a6e';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, `${block}`, bx + 11, y + 10, { font: `bold 12px ${FONT.body}`, color: '#eaf4ff', align: 'center', baseline: 'middle' });
  }
}

const STATUS_STYLE = {
  strength: { label: 'STR', color: '#ffb347', icon: 'buff' },
  vulnerable: { label: 'VULN', color: '#e08a5c', icon: 'expose' },
  weak: { label: 'WEAK', color: '#9fb4c7', icon: 'debuff' },
  poison: { label: 'POISON', color: '#8bc34a', icon: 'drop' },
};

function drawStatusChips(ctx, statuses, cx, y, align = 'center') {
  const active = Object.entries(statuses).filter(([, v]) => v > 0);
  if (active.length === 0) return;
  const chipW = 74;
  const total = active.length * chipW + (active.length - 1) * 6;
  let x = align === 'center' ? cx - total / 2 : cx;
  for (const [status, value] of active) {
    const style = STATUS_STYLE[status];
    roundRect(ctx, x, y, chipW, 22, 6);
    ctx.fillStyle = 'rgba(20,11,6,0.85)';
    ctx.fill();
    ctx.strokeStyle = style.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    drawIcon(ctx, style.icon, x + 13, y + 11, 15, style.color);
    text(ctx, `${style.label} ${value}`, x + 24, y + 12, { font: `bold 11px ${FONT.body}`, color: style.color, baseline: 'middle' });
    x += chipW + 6;
  }
}

function drawIntentBadge(ctx, run, enemy, cx, y, t) {
  const intent = enemy.intent;
  if (!intent || !enemy.alive) return;
  let icon = 'sword';
  let label = '';
  let color = '#e05a4e';
  if (intent.kind === 'attack') {
    const dmg = intentDamage(run, enemy);
    label = intent.hits > 1 ? `${dmg}×${intent.hits}` : `${dmg}`;
    icon = 'sword';
    color = '#ff8a7a';
  } else if (intent.kind === 'defend') {
    label = `${intent.amount}`;
    icon = 'shield';
    color = '#9fc4e8';
  } else if (intent.kind === 'buff') {
    label = `+${intent.amount} STR`;
    icon = 'buff';
    color = '#ffb347';
  } else if (intent.kind === 'debuff') {
    label = intent.status === 'vulnerable' ? `VULN ${intent.amount}` : `WEAK ${intent.amount}`;
    icon = 'debuff';
    color = '#c9b8f2';
  } else if (intent.kind === 'summon') {
    label = 'SUMMON';
    icon = 'summon';
    color = '#d9c8ff';
  }
  const w = Math.max(64, 30 + label.length * 9);
  const h = 32;
  const x = cx - w / 2;
  const bob = Math.sin(t * 3 + enemy.bobSeed) * 2;
  roundRect(ctx, x, y + bob, w, h, 9);
  ctx.fillStyle = 'rgba(18,9,4,0.92)';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  drawIcon(ctx, icon, x + 17, y + bob + h / 2, 20, color);
  text(ctx, label, x + 30, y + bob + h / 2 + 1, { font: `bold 15px ${FONT.body}`, color, baseline: 'middle' });
}

function drawCombat(ctx, run, layout, t) {
  const combat = run.combat;
  const shakeX = combat.shake > 0 ? (Math.random() - 0.5) * 8 * combat.shake : 0;
  ctx.save();
  ctx.translate(shakeX, 0);

  // Room title.
  const kindLabel = combat.kind === 'boss' ? 'BOSS — The Ashen Archivist' : combat.kind === 'elite' ? 'ELITE ENCOUNTER' : `Floor ${combat.row + 1} — Battle`;
  text(ctx, kindLabel, 640, 86, { font: `bold 20px ${FONT.title}`, color: PALETTE.parchment, align: 'center' });
  text(ctx, `Turn ${combat.turn}`, 640, 108, { font: `14px ${FONT.body}`, color: PALETTE.muted, align: 'center' });

  // Player.
  const playerX = 218;
  const playerY = 330;
  drawArchivistPlayer(ctx, playerX, playerY, 205, t, combat.playerFlash || 0);
  text(ctx, 'You — the Archivist', playerX, playerY - 132, { font: `bold 16px ${FONT.title}`, color: PALETTE.parchment, align: 'center' });
  drawHpBar(ctx, playerX - 82, playerY + 108, 164, run.player.hp, run.player.maxHp, combat.playerBlock);
  drawStatusChips(ctx, combat.playerStatuses, playerX, playerY + 132);
  // Powers.
  const powerLines = [];
  if (combat.powers.thorns > 0) powerLines.push(`Thorns ${combat.powers.thorns}`);
  if (combat.powers.grandCandle > 0 || combat.powers.grandCandlePlus > 0) powerLines.push('Grand Candle');
  if (combat.powers.everburning > 0) powerLines.push(`Everburning +${combat.powers.everburning}`);
  powerLines.forEach((line, i) => {
    text(ctx, line, playerX, playerY + 172 + i * 17, { font: `bold 12px ${FONT.body}`, color: PALETTE.gold, align: 'center' });
  });

  // Enemies.
  const selectedDef = combat.selected >= 0 ? CARD_BY_ID.get(combat.hand[combat.selected].id) : null;
  const targeting = selectedDef && selectedDef.target === 'enemy';
  for (const slot of layout.enemies) {
    const enemy = combat.enemies[slot.index];
    if (!enemy.alive) continue;
    const bob = Math.sin(t * 2 + enemy.bobSeed) * 4;
    const hovered = run.hover.kind === 'enemy' && run.hover.index === slot.index;
    if (targeting) {
      ctx.beginPath();
      ctx.arc(slot.x, slot.y, slot.size * 0.52, 0, Math.PI * 2);
      ctx.strokeStyle = hovered ? PALETTE.flame : 'rgba(255,217,122,0.45)';
      ctx.lineWidth = hovered ? 3.5 : 2;
      ctx.stroke();
    }
    drawCreature(ctx, enemy.art, slot.x, slot.y + bob, slot.size, t, enemy.flash, enemy.phase2);
    text(ctx, enemy.name, slot.x, slot.y - slot.size * 0.62 - 34, { font: `bold 17px ${FONT.title}`, color: enemy.elite || enemy.boss ? PALETTE.gold : PALETTE.parchment, align: 'center' });
    drawIntentBadge(ctx, run, enemy, slot.x, slot.y - slot.size * 0.62 - 26, t);
    drawHpBar(ctx, slot.x - slot.size * 0.36, slot.y + slot.size * 0.52, slot.size * 0.72, enemy.hp, enemy.maxHp, enemy.block);
    drawStatusChips(ctx, enemy.statuses, slot.x, slot.y + slot.size * 0.52 + 24);
  }

  // Targeting arrow from the selected card to the hovered enemy.
  if (targeting && run.hover.kind === 'enemy') {
    const cardSlot = layout.handCards[combat.selected];
    const enemySlot = layout.enemies[run.hover.index];
    if (cardSlot && enemySlot) {
      ctx.strokeStyle = PALETTE.flame;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(cardSlot.x + cardSlot.w / 2, cardSlot.y);
      ctx.quadraticCurveTo((cardSlot.x + enemySlot.x) / 2, 260, enemySlot.x, enemySlot.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  // Incoming damage warning.
  const incoming = totalIncoming(run);
  if (incoming > 0 && combat.phase === 'player') {
    text(ctx, `Incoming: ${incoming}`, 1186, 438, { font: `bold 15px ${FONT.body}`, color: '#ff8a7a', align: 'center' });
  }

  // Draw pile, energy orb, discard pile.
  drawCardBack(ctx, 52, 452, 84, 118);
  text(ctx, `Draw ${combat.drawPile.length}`, 94, 592, { font: `bold 15px ${FONT.body}`, color: PALETTE.parchment, align: 'center' });
  drawCardBack(ctx, 1144, 452, 84, 118);
  text(ctx, `Discard ${combat.discardPile.length}`, 1186, 592, { font: `bold 15px ${FONT.body}`, color: PALETTE.parchment, align: 'center' });
  if (combat.exhaustPile.length > 0) {
    text(ctx, `Exhaust ${combat.exhaustPile.length}`, 1186, 612, { font: `13px ${FONT.body}`, color: PALETTE.muted, align: 'center' });
  }
  const orbX = 94;
  const orbY = 638;
  const orbGrad = ctx.createRadialGradient(orbX - 10, orbY - 12, 4, orbX, orbY, 44);
  orbGrad.addColorStop(0, '#ffe9a8');
  orbGrad.addColorStop(0.6, '#ffb347');
  orbGrad.addColorStop(1, '#c95f1e');
  ctx.beginPath();
  ctx.arc(orbX, orbY, 40, 0, Math.PI * 2);
  ctx.fillStyle = orbGrad;
  ctx.fill();
  ctx.strokeStyle = '#7e4a1e';
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, `${combat.energy}/${combat.maxEnergy}`, orbX, orbY + 1, { font: `bold 24px ${FONT.body}`, color: '#3a1c05', align: 'center', baseline: 'middle' });
  text(ctx, 'ENERGY', orbX, orbY + 56, { font: `bold 11px ${FONT.body}`, color: PALETTE.ember, align: 'center' });

  // Hand: resting cards first, the lifted/selected one on top.
  const orderedSlots = layout.handCards.slice().sort((a, b) => Number(a.lifted) - Number(b.lifted));
  for (const slot of orderedSlots) {
    const instance = combat.hand[slot.index];
    const def = CARD_BY_ID.get(instance.id);
    drawCard(ctx, instance, slot.x, slot.y, slot.w, slot.h, {
      angle: slot.lifted ? 0 : slot.angle,
      selected: combat.selected === slot.index,
      glow: slot.lifted,
      unaffordable: def.cost > combat.energy,
    });
    text(ctx, `${slot.index + 1}`, slot.x + slot.w - 14, slot.y + 16, { font: `bold 12px ${FONT.body}`, color: PALETTE.muted, align: 'center' });
  }
  if (targeting) {
    text(ctx, 'Choose a target — click an enemy (Esc to cancel)', 640, 130, { font: `bold 16px ${FONT.body}`, color: PALETTE.flame, align: 'center' });
  } else if (combat.hand.length > 0) {
    text(ctx, 'Click a card to play it · 1–5 select · Space ends turn', 640, 130, { font: `14px ${FONT.body}`, color: PALETTE.muted, align: 'center' });
  }

  drawEffects(ctx, run, layout);
  if (combat.bannerT > 0) {
    panel(ctx, 340, 118, 600, 42, 10);
    text(ctx, combat.banner, 640, 140, { font: `bold 18px ${FONT.title}`, color: PALETTE.flame, align: 'center', baseline: 'middle' });
  }
  ctx.restore();
}

function effectAnchor(run, layout, who) {
  if (who === 'player') return { x: 218, y: 300 };
  const index = run.combat.enemies.indexOf(who);
  const slot = layout.enemies[index];
  return slot ? { x: slot.x, y: slot.y - 40 } : { x: 880, y: 300 };
}

function drawEffects(ctx, run, layout) {
  const combat = run.combat;
  for (const fx of combat.fx) {
    const anchor = effectAnchor(run, layout, fx.who);
    if (fx.kind === 'float') {
      const rise = fx.t * 46;
      const alpha = Math.max(0, 1 - fx.t / 1.1);
      ctx.globalAlpha = alpha;
      text(ctx, fx.text, anchor.x, anchor.y - rise, { font: `bold 21px ${FONT.body}`, color: fx.color, align: 'center' });
      ctx.globalAlpha = 1;
    } else if (fx.kind === 'burst') {
      const r = 14 + fx.t * 90;
      ctx.globalAlpha = Math.max(0, 0.7 - fx.t);
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(anchor.x, anchor.y + 30, r, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i += 1) {
        const angle = (i / 8) * Math.PI * 2 + fx.t * 2;
        ctx.beginPath();
        ctx.arc(anchor.x + Math.cos(angle) * r, anchor.y + 30 + Math.sin(angle) * r * 0.6, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = fx.color;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
}

// ---- map --------------------------------------------------------------

function drawMap(ctx, run, layout, t) {
  text(ctx, 'The Climb', 640, 92, { font: `bold 30px ${FONT.title}`, color: PALETTE.parchment, align: 'center' });
  text(ctx, 'Choose your next room. The Ashen Archivist waits at the top.', 640, 116, { font: `15px ${FONT.body}`, color: PALETTE.muted, align: 'center' });
  panel(ctx, 120, 126, 1040, 548, 14);

  const reachable = reachableNodes(run.map, run.currentNodeId);
  const reachableIds = new Set(reachable.map((n) => n.id));
  const focusedNode = reachable[run.focusIndex % Math.max(1, reachable.length)];

  // Edges.
  for (const node of run.map.nodes) {
    const from = mapNodePos(run, node);
    for (const nextId of node.next) {
      const to = mapNodePos(run, run.map.nodes[nextId]);
      const onPath = run.path.includes(node.id) && run.path.includes(nextId);
      const isNext = node.id === run.currentNodeId || (run.currentNodeId === null && node.row === -1);
      ctx.strokeStyle = onPath ? PALETTE.ember : isNext ? 'rgba(255,217,122,0.55)' : 'rgba(185,162,126,0.3)';
      ctx.lineWidth = onPath ? 3.5 : 2;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
  }

  for (const node of run.map.nodes) {
    const pos = mapNodePos(run, node);
    const isReachable = reachableIds.has(node.id);
    const isCurrent = node.id === run.currentNodeId;
    const hovered = run.hover.kind === 'node' && run.hover.id === node.id;
    const focused = focusedNode && focusedNode.id === node.id;
    const pulse = isReachable ? 1 + Math.sin(t * 4) * 0.08 : 1;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, pos.r * pulse, 0, Math.PI * 2);
    ctx.fillStyle = isCurrent ? '#6b431a' : node.visited ? '#3a2c1c' : node.kind === 'boss' ? '#4c1d17' : '#2e1d0e';
    ctx.fill();
    ctx.strokeStyle = isCurrent ? PALETTE.flame : isReachable ? PALETTE.ember : hovered || focused ? PALETTE.parchment : PALETTE.panelEdge;
    ctx.lineWidth = isReachable || isCurrent ? 3 : 2;
    ctx.stroke();
    drawIcon(ctx, NODE_KINDS[node.kind].icon, pos.x, pos.y, node.kind === 'boss' ? 34 : 27, node.visited && !isCurrent ? PALETTE.muted : node.kind === 'boss' ? '#ff8a7a' : PALETTE.parchment);
    if (isReachable || hovered) {
      text(ctx, NODE_KINDS[node.kind].label, pos.x, pos.y + pos.r + 16, { font: `bold 13px ${FONT.body}`, color: PALETTE.flame, align: 'center' });
    }
  }

  // Legend.
  const legend = [['swords', 'Battle'], ['skull', 'Elite'], ['candle', 'Rest'], ['coin', 'Shop'], ['question', 'Event'], ['chest', 'Treasure'], ['crown', 'Boss']];
  legend.forEach(([icon, label], i) => {
    const x = 210 + i * 140;
    drawIcon(ctx, icon, x, 696, 20, PALETTE.parchmentDim);
    text(ctx, label, x + 16, 701, { font: `14px ${FONT.body}`, color: PALETTE.parchmentDim });
  });
  text(ctx, 'Click a glowing room, or use ← → and Enter', 640, 662, { font: `14px ${FONT.body}`, color: PALETTE.muted, align: 'center' });
}

// ---- reward / rest / shop / event / treasure --------------------------

function drawReward(ctx, run, layout, t) {
  const reward = run.reward;
  panel(ctx, 190, 110, 900, 540, 16);
  text(ctx, 'Victory!', 640, 168, { font: `bold 36px ${FONT.title}`, color: PALETTE.flame, align: 'center' });
  text(ctx, `You plunder ${reward.gold} gold from the ashes. Choose a card to add to your deck:`, 640, 200, { font: `16px ${FONT.body}`, color: PALETTE.parchment, align: 'center' });
  if (reward.relicId) {
    const def = RELIC_BY_ID.get(reward.relicId);
    text(ctx, `Elite relic claimed: ${def.name} — ${def.text}`, 640, 226, { font: `bold 15px ${FONT.body}`, color: PALETTE.gold, align: 'center' });
  }
  for (const slot of layout.rewardCards) {
    const hovered = run.hover.kind === 'rewardCard' && run.hover.index === slot.index;
    const focused = run.focusIndex === slot.index;
    drawCard(ctx, reward.cards[slot.index], slot.x, slot.y - (hovered || focused ? 10 : 0), slot.w, slot.h, { glow: hovered || focused, selected: focused });
    text(ctx, `${slot.index + 1}`, slot.x + slot.w / 2, slot.y + slot.h + 22, { font: `bold 14px ${FONT.body}`, color: PALETTE.muted, align: 'center' });
  }
}

function drawDeckGrid(ctx, run, layout, t, heading, subheading) {
  text(ctx, heading, 640, 130, { font: `bold 28px ${FONT.title}`, color: PALETTE.parchment, align: 'center' });
  text(ctx, subheading, 640, 160, { font: `15px ${FONT.body}`, color: PALETTE.muted, align: 'center' });
  layout.deckGrid.forEach((slot, i) => {
    const card = run.player.deck[slot.deckIndex];
    const hovered = run.hover.kind === 'deckCard' && run.hover.index === i;
    drawCard(ctx, card, slot.x, slot.y - (hovered ? 8 : 0), slot.w, slot.h, { glow: hovered });
  });
  if (layout.deckGrid.length === 0) {
    text(ctx, 'No cards can be chosen here.', 640, 320, { font: `16px ${FONT.body}`, color: PALETTE.muted, align: 'center' });
  }
}

function drawRest(ctx, run, layout, t) {
  if (run.restChoice === 'upgrade') {
    drawDeckGrid(ctx, run, layout, t, 'Upgrade a Card', 'Choose a card to improve for the rest of the run.');
    return;
  }
  panel(ctx, 240, 170, 800, 360, 16);
  drawIcon(ctx, 'candle', 640, 250, 70, PALETTE.ember);
  text(ctx, 'A Reading Nook', 640, 330, { font: `bold 30px ${FONT.title}`, color: PALETTE.parchment, align: 'center' });
  text(ctx, `A guttering candle, a soft chair. Rest to heal ${restHealAmount(run)} HP,`, 640, 362, { font: `16px ${FONT.body}`, color: PALETTE.parchmentDim, align: 'center' });
  text(ctx, 'or spend the quiet improving a card.', 640, 386, { font: `16px ${FONT.body}`, color: PALETTE.parchmentDim, align: 'center' });
}

function drawShop(ctx, run, layout, t) {
  const shop = run.shop;
  if (shop.removing) {
    drawDeckGrid(ctx, run, layout, t, 'Remove a Card', `The merchant will burn one card from your deck for ${shop.removePrice} gold.`);
    return;
  }
  text(ctx, "The Moth Merchant's Stall", 640, 110, { font: `bold 28px ${FONT.title}`, color: PALETTE.parchment, align: 'center' });
  text(ctx, `You carry ${run.player.gold} gold.`, 640, 138, { font: `16px ${FONT.body}`, color: PALETTE.gold, align: 'center' });
  for (const slot of layout.shopCards) {
    const item = shop.cards[slot.index];
    if (item.sold) {
      panel(ctx, slot.x, slot.y, slot.w, slot.h, 10);
      text(ctx, 'SOLD', slot.x + slot.w / 2, slot.y + slot.h / 2, { font: `bold 20px ${FONT.body}`, color: PALETTE.muted, align: 'center', baseline: 'middle' });
      continue;
    }
    const hovered = run.hover.kind === 'shopCard' && run.hover.index === slot.index;
    drawCard(ctx, item.instance, slot.x, slot.y - (hovered ? 8 : 0), slot.w, slot.h, { glow: hovered, unaffordable: run.player.gold < item.price });
    drawIcon(ctx, 'coin', slot.x + slot.w / 2 - 26, slot.y + slot.h + 20, 20, PALETTE.gold);
    text(ctx, `${item.price}`, slot.x + slot.w / 2 - 8, slot.y + slot.h + 27, { font: `bold 17px ${FONT.body}`, color: run.player.gold >= item.price ? PALETTE.gold : '#e05a4e' });
  }
  if (shop.relicId) {
    const def = RELIC_BY_ID.get(shop.relicId);
    panel(ctx, 230, 452, 820, 40, 8);
    drawIcon(ctx, def.icon, 262, 472, 26, PALETTE.gold);
    text(ctx, shop.relicSold ? `${def.name} — sold` : `${def.name} — ${def.text} (${shop.relicPrice} gold)`, 286, 478, { font: `15px ${FONT.body}`, color: shop.relicSold ? PALETTE.muted : PALETTE.parchment });
  }
}

function drawEvent(ctx, run, layout, t) {
  const event = run.event;
  panel(ctx, 240, 150, 800, 230, 16);
  drawIcon(ctx, 'question', 640, 205, 44, PALETTE.violet);
  text(ctx, event.title, 640, 262, { font: `bold 28px ${FONT.title}`, color: PALETTE.parchment, align: 'center' });
  ctx.font = `16px ${FONT.body}`;
  wrapText(ctx, event.body, 700).forEach((line, i) => {
    text(ctx, line, 640, 296 + i * 23, { font: `16px ${FONT.body}`, color: PALETTE.parchmentDim, align: 'center' });
  });
}

function drawTreasure(ctx, run, layout, t) {
  panel(ctx, 340, 180, 600, 260, 16);
  const bob = Math.sin(t * 2.5) * 4;
  drawIcon(ctx, 'chest', 640, 270 + bob, 110, PALETTE.gold);
  text(ctx, 'A Forgotten Strongbox', 640, 368, { font: `bold 26px ${FONT.title}`, color: PALETTE.parchment, align: 'center' });
  text(ctx, 'Dust thick as felt. Something inside still glitters.', 640, 398, { font: `16px ${FONT.body}`, color: PALETTE.parchmentDim, align: 'center' });
}

// ---- title / endings --------------------------------------------------

function drawTitle(ctx, run, layout, t) {
  drawArchivistPlayer(ctx, 250, 380, 260, t);
  drawCreature(ctx, 'archivist', 1040, 360, 300, t, 0, false);
  text(ctx, 'CINDER ARCHIVE', 640, 150, { font: `bold 64px ${FONT.title}`, color: PALETTE.flame, align: 'center' });
  text(ctx, 'a roguelike deckbuilder', 640, 186, { font: `italic 22px ${FONT.title}`, color: PALETTE.parchmentDim, align: 'center' });
  panel(ctx, 330, 220, 620, 262, 14);
  const lines = [
    'Climb the haunted archive room by room.',
    'Fight ink-wraiths with cards: spend Energy,',
    'watch enemy intents, block what you can.',
    'Win cards, relics and gold; rest, shop, gamble',
    'on strange events — then face the Ashen Archivist.',
    '',
    'Mouse: click cards, enemies and rooms.',
    'Keys: 1–5 play cards · Space end turn · ←→ Enter choose · M mute',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 640, 258 + i * 26, { font: `${i >= 6 ? 'bold ' : ''}16px ${FONT.body}`, color: i >= 6 ? PALETTE.flame : PALETTE.parchment, align: 'center' });
  });
  text(ctx, `Seed ${run.seed} — add ?seed=N to the URL for a repeatable climb`, 640, 612, { font: `14px ${FONT.body}`, color: PALETTE.muted, align: 'center' });
}

function drawEnding(ctx, run, layout, t, won) {
  panel(ctx, 290, 150, 700, 380, 16);
  text(ctx, won ? 'The Archive Breathes Again' : 'Lost Among the Stacks', 640, 230, { font: `bold 36px ${FONT.title}`, color: won ? PALETTE.flame : '#e05a4e', align: 'center' });
  text(ctx, won ? 'The Ashen Archivist crumbles to warm ash. Dawn finds the reading rooms.' : 'Your lantern gutters out between the shelves. The archive keeps your story.', 640, 268, { font: `16px ${FONT.body}`, color: PALETTE.parchmentDim, align: 'center' });
  const rows = [
    ['Floors cleared', `${run.floorsCleared}`],
    ['Cards collected', `${run.cardsCollected}`],
    ['Final deck size', `${run.player.deck.length}`],
    ['Relics held', `${run.player.relics.length}`],
    ['Elites slain', `${run.elitesSlain}`],
    ['Gold remaining', `${run.player.gold}`],
    ['Run time', formatTime(run.elapsed)],
    ['Seed', `${run.seed}`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 312 + i * 26;
    text(ctx, label, 470, y, { font: `16px ${FONT.body}`, color: PALETTE.muted });
    text(ctx, value, 810, y, { font: `bold 16px ${FONT.body}`, color: PALETTE.parchment, align: 'right' });
  });
}

// ---- scene ------------------------------------------------------------

export function drawScene(ctx, run, t) {
  const layout = computeLayout(run);
  run._layout = layout;
  drawBackground(ctx, run, t);
  if (run.screen === SCREEN.TITLE) drawTitle(ctx, run, layout, t);
  else if (run.screen === SCREEN.MAP) drawMap(ctx, run, layout, t);
  else if (run.screen === SCREEN.COMBAT && run.combat) drawCombat(ctx, run, layout, t);
  else if (run.screen === SCREEN.REWARD && run.reward) drawReward(ctx, run, layout, t);
  else if (run.screen === SCREEN.REST) drawRest(ctx, run, layout, t);
  else if (run.screen === SCREEN.SHOP && run.shop) drawShop(ctx, run, layout, t);
  else if (run.screen === SCREEN.EVENT && run.event) drawEvent(ctx, run, layout, t);
  else if (run.screen === SCREEN.TREASURE) drawTreasure(ctx, run, layout, t);
  else if (run.screen === SCREEN.WIN) drawEnding(ctx, run, layout, t, true);
  else if (run.screen === SCREEN.LOSE) drawEnding(ctx, run, layout, t, false);

  for (const b of layout.buttons) drawButton(ctx, b, run, t);
  if (run.screen !== SCREEN.TITLE) drawTopBar(ctx, run, t);

  if (run.messageT > 0 && run.message) {
    ctx.font = `bold 16px ${FONT.body}`;
    const w = ctx.measureText(run.message).width + 36;
    panel(ctx, 640 - w / 2, 66, w, 36, 8);
    text(ctx, run.message, 640, 89, { font: `bold 16px ${FONT.body}`, color: PALETTE.flame, align: 'center' });
  }
}
