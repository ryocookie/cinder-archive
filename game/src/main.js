// Cinder Archive boot: canvas setup, the frame loop, effect ageing,
// combat resolution timing, and the ?shot= / ?seed= URL handling.

import { FIELD } from './config.js';
import { makeAudio } from './audio.js';
import { attachInput } from './input.js';
import { drawScene } from './render.js';
import { SCREEN, autopilotRun, newRun, resolveCombat } from './run.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 20261213;
const shotName = params.get('shot');

const run = newRun(seed, makeAudio());
let shotReadyFrames = 0;
if (shotName) {
  stageShot(shotName, run);
} else {
  run.screen = SCREEN.TITLE;
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}

function viewTransform() {
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  const offsetX = (canvas.width - FIELD.width * scale) / 2;
  const offsetY = (canvas.height - FIELD.height * scale) / 2;
  return { scale, offsetX, offsetY };
}

function toGame(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const { scale, offsetX, offsetY } = viewTransform();
  const px = (clientX - rect.left) * (canvas.width / rect.width);
  const py = (clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - offsetX) / scale, y: (py - offsetY) / scale };
}

resize();
window.addEventListener('resize', resize);
attachInput(canvas, run, toGame);

let resolveTimer = 0;
let lastStatus = '';

function updateStatus() {
  let message = '';
  if (run.screen === SCREEN.TITLE) message = 'Cinder Archive title screen. Press Enter to begin the climb.';
  else if (run.screen === SCREEN.MAP) message = `Map. HP ${run.player.hp} of ${run.player.maxHp}. Choose a glowing room.`;
  else if (run.screen === SCREEN.COMBAT && run.combat) {
    const c = run.combat;
    const enemies = c.enemies.filter((e) => e.alive).map((e) => `${e.name} ${e.hp} HP`).join(', ');
    message = `Combat turn ${c.turn}. Energy ${c.energy} of ${c.maxEnergy}. Your HP ${run.player.hp}, Block ${c.playerBlock}. Enemies: ${enemies}.`;
  } else if (run.screen === SCREEN.REWARD) message = 'Victory. Choose one of three cards, or skip.';
  else if (run.screen === SCREEN.WIN) message = 'You defeated the Ashen Archivist. Run complete.';
  else if (run.screen === SCREEN.LOSE) message = 'You fell in the archive. Run over.';
  if (message && message !== lastStatus) {
    statusLine.textContent = message;
    lastStatus = message;
  }
}

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const t = now / 1000;

  if (run.screen !== SCREEN.TITLE && run.screen !== SCREEN.WIN && run.screen !== SCREEN.LOSE) {
    run.elapsed += dt;
  }
  if (run.messageT > 0) run.messageT -= dt;

  const combat = run.combat;
  if (combat) {
    combat.shake = Math.max(0, (combat.shake || 0) - dt * 3);
    combat.playerFlash = Math.max(0, (combat.playerFlash || 0) - dt * 4);
    if (combat.bannerT > 0 && combat.bannerT < 90) combat.bannerT -= dt;
    for (const enemy of combat.enemies) enemy.flash = Math.max(0, enemy.flash - dt * 4);
    for (const fx of combat.fx) fx.t += dt;
    combat.fx = combat.fx.filter((fx) => fx.t < 1.15);
    if (run.screen === SCREEN.COMBAT && combat.phase !== 'player') {
      resolveTimer += dt;
      if (resolveTimer > 0.9) {
        resolveTimer = 0;
        resolveCombat(run);
      }
    } else {
      resolveTimer = 0;
    }
  }

  const { scale, offsetX, offsetY } = viewTransform();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#120b08';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  drawScene(ctx, run, t);
  updateStatus();

  if (shotName && !window.__shotReady) {
    shotReadyFrames += 1;
    if (shotReadyFrames >= 6) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Debug / play-test surface used by tools/shots.mjs.
window.__archive = {
  get screen() { return run.screen; },
  get hp() { return run.player.hp; },
  get maxHp() { return run.player.maxHp; },
  get gold() { return run.player.gold; },
  get floors() { return run.floorsCleared; },
  get deckSize() { return run.player.deck.length; },
  get relics() { return run.player.relics.length; },
  get combatPhase() { return run.combat ? run.combat.phase : null; },
  get handSize() { return run.combat ? run.combat.hand.length : 0; },
  get energy() { return run.combat ? run.combat.energy : 0; },
  get enemiesAlive() { return run.combat ? run.combat.enemies.filter((e) => e.alive).length : 0; },
  run,
  autopilotRun: (steps) => autopilotRun(run, steps),
  summary: () => ({
    screen: run.screen,
    hp: run.player.hp,
    floors: run.floorsCleared,
    deckSize: run.player.deck.length,
    relics: run.player.relics.length,
    nodeRow: run.currentNodeId === null ? -1 : run.map.nodes[run.currentNodeId].row,
  }),
};
