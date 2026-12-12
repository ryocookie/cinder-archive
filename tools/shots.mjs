// shots.mjs — takes Cinder Archive's entry screenshots in a real
// Chromium, and can also play-test the game. Not part of the game;
// lives outside game/.
//
//   node tools/shots.mjs           take the four scene screenshots
//   node tools/shots.mjs --play    play-test: real input + full autopilot run
//
// Serves ../game over a local port, opens each shots.json query at
// 1280x720, waits for the game's window.__shotReady flag, and writes
// JPEGs into ../screenshots, shrinking quality until each is under
// the 256 KiB cap.

import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = resolve(join(here, '..'));
const gameRoot = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');
const PORT = 8923;
const MAX_BYTES = 256 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function serve() {
  return new Promise((resolvePromise) => {
    const server = createServer((req, res) => {
      const url = new URL(req.url ?? '/', 'http://localhost');
      let pathname = decodeURIComponent(url.pathname);
      if (pathname.endsWith('/')) pathname += 'index.html';
      const file = resolve(join(gameRoot, normalize(pathname)));
      if (!file.startsWith(gameRoot + sep)) { res.writeHead(403).end(); return; }
      try {
        const body = readFileSync(file);
        res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
        res.end(body);
      } catch {
        res.writeHead(404).end('not found');
      }
    });
    server.listen(PORT, () => resolvePromise(server));
  });
}

async function takeScreenshots(page) {
  const scenes = JSON.parse(readFileSync(join(repoRoot, 'shots.json'), 'utf8'));
  mkdirSync(shotsDir, { recursive: true });
  for (const { name, query } of scenes) {
    await page.goto(`http://localhost:${PORT}/${query}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 20000 });
    await page.waitForTimeout(200);
    let quality = 84;
    let buffer = await page.screenshot({ type: 'jpeg', quality });
    while (buffer.length > MAX_BYTES && quality > 40) {
      quality -= 10;
      buffer = await page.screenshot({ type: 'jpeg', quality });
    }
    writeFileSync(join(shotsDir, name), buffer);
    const info = await page.evaluate(() => window.__archive.summary());
    console.log(`${name}: ${buffer.length} bytes (jpeg q${quality}) ${JSON.stringify(info)}`);
    if (buffer.length > MAX_BYTES) throw new Error(`${name} still over the 256 KiB cap`);
  }
}

async function playTest(page) {
  const errors = [];
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(`console: ${msg.text()}`); });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

  await page.goto(`http://localhost:${PORT}/?seed=7`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__archive && window.__archive.screen === 'title', null, { timeout: 10000 });
  console.log('play-test: title screen reached');

  // Start with Enter, then enter the first room with Enter again.
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__archive.screen === 'map', null, { timeout: 5000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__archive.screen === 'combat', null, { timeout: 5000 });
  const combatStart = await page.evaluate(() => ({
    hand: window.__archive.handSize,
    energy: window.__archive.energy,
    enemies: window.__archive.enemiesAlive,
    hp: window.__archive.hp,
  }));
  console.log(`play-test: combat started ${JSON.stringify(combatStart)}`);
  if (combatStart.hand !== 5 || combatStart.energy !== 3 || combatStart.enemies < 1) {
    throw new Error('combat did not start with a full hand, 3 energy and an enemy');
  }

  // Play cards with the number keys until energy or playable cards run
  // out; targeted cards get aimed at the first enemy with Enter.
  let played = 0;
  for (let i = 0; i < 12; i += 1) {
    const before = await page.evaluate(() => ({ energy: window.__archive.energy, hand: window.__archive.handSize, phase: window.__archive.combatPhase, cardsPlayed: window.__archive.run.combat.cardsPlayed }));
    if (before.phase !== 'player') break;
    await page.keyboard.press('1');
    await page.waitForTimeout(80);
    const selected = await page.evaluate(() => window.__archive.run.combat.selected);
    if (selected >= 0) {
      await page.keyboard.press('Enter');
      await page.waitForTimeout(80);
    }
    const after = await page.evaluate(() => ({ energy: window.__archive.energy, hand: window.__archive.handSize, phase: window.__archive.combatPhase, cardsPlayed: window.__archive.run.combat.cardsPlayed }));
    if (after.cardsPlayed > before.cardsPlayed) played += 1;
    if (after.cardsPlayed === before.cardsPlayed) break;
  }
  console.log(`play-test: played ${played} cards via keyboard`);
  if (played < 1) throw new Error('no card could be played with the keyboard');

  // Mouse: click End Turn, then click a card (and its target if needed).
  const endTurnCentre = await page.evaluate(() => {
    const b = window.__archive.run._layout.buttons.find((btn) => btn.id === 'endTurn');
    return { x: b.x + b.w / 2, y: b.y + b.h / 2, turn: window.__archive.run.combat.turn };
  });
  await page.mouse.click(endTurnCentre.x, endTurnCentre.y);
  await page.waitForTimeout(150);
  const afterEndTurn = await page.evaluate(() => ({ turn: window.__archive.run.combat.turn, hand: window.__archive.handSize, energy: window.__archive.energy, phase: window.__archive.combatPhase }));
  console.log(`play-test: mouse End Turn ${JSON.stringify(afterEndTurn)}`);
  if (afterEndTurn.phase === 'player' && afterEndTurn.turn !== endTurnCentre.turn + 1) throw new Error('mouse End Turn did not advance the turn');
  if (afterEndTurn.phase === 'player') {
    const clickPlan = await page.evaluate(() => {
      const run = window.__archive.run;
      const slot = run._layout.handCards[0];
      const enemy = run._layout.enemies.find((s) => run.combat.enemies[s.index].alive);
      return {
        card: { x: slot.x + slot.w / 2, y: slot.y + slot.h / 2 },
        enemy: enemy ? { x: enemy.x, y: enemy.y } : null,
        cardsPlayed: run.combat.cardsPlayed,
      };
    });
    await page.mouse.click(clickPlan.card.x, clickPlan.card.y);
    await page.waitForTimeout(120);
    const selected = await page.evaluate(() => window.__archive.run.combat.selected);
    if (selected >= 0 && clickPlan.enemy) {
      await page.mouse.click(clickPlan.enemy.x, clickPlan.enemy.y);
      await page.waitForTimeout(120);
    }
    const afterMouse = await page.evaluate(() => window.__archive.run.combat.cardsPlayed);
    console.log(`play-test: mouse played card, cardsPlayed ${clickPlan.cardsPlayed} -> ${afterMouse}`);
    if (!(afterMouse > clickPlan.cardsPlayed)) throw new Error('mouse click did not play a card');
  }

  // End turns until the fight resolves or 30 turns pass.
  let turns = 0;
  while (turns < 30) {
    const state = await page.evaluate(() => ({ screen: window.__archive.screen, phase: window.__archive.combatPhase, hp: window.__archive.hp }));
    if (state.screen !== 'combat') break;
    if (state.phase === 'player') {
      await page.evaluate(() => window.__archive.run && window.__archive.autopilotRun(1));
    }
    await page.waitForTimeout(120);
    turns += 1;
  }
  const afterFight = await page.evaluate(() => window.__archive.summary());
  console.log(`play-test: after first fight ${JSON.stringify(afterFight)}`);

  // Full-run autopilot across several seeds: the game must be finishable
  // (win or an honest death deep into the climb, never a stall).
  const results = [];
  for (const seed of [7, 11, 23, 42, 99]) {
    await page.goto(`http://localhost:${PORT}/?seed=${seed}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__archive && window.__archive.screen === 'title', null, { timeout: 10000 });
    const result = await page.evaluate(() => window.__archive.autopilotRun(800));
    results.push({ seed, ...result });
    console.log(`play-test: autopilot seed ${seed}: ${JSON.stringify(result)}`);
  }
  const wins = results.filter((r) => r.screen === 'win').length;
  const reachedBoss = results.filter((r) => r.floors >= 8).length;
  console.log(`play-test: autopilot wins ${wins}/5, reached late climb ${reachedBoss}/5`);
  if (wins < 1) throw new Error('autopilot never won a run — balance or flow is broken');

  // Shot scenes must stage without errors.
  for (const scene of ['cover', 'map', 'reward', 'boss']) {
    await page.goto(`http://localhost:${PORT}/?shot=${scene}&seed=7`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 20000 });
    const info = await page.evaluate(() => window.__archive.summary());
    console.log(`play-test: shot ${scene}: ${JSON.stringify(info)}`);
  }

  console.log(`play-test: errors: ${errors.length ? errors.join(' | ') : 'none'}`);
  if (errors.length) throw new Error('console/page errors during play');
  console.log('play-test: PASS');
}

const server = await serve();
const chromeCandidates = [
  join(here, '.chrome', 'chrome-linux64', 'chrome'),
  resolve(join(here, '..', '..', 'maze-game-20261212', 'entry-repo', 'tools', '.chrome', 'chrome-linux64', 'chrome')),
  resolve(join(here, '..', '..', '..', 'riverlight', 'tools', '.chrome', 'chrome-linux64', 'chrome')),
];
const localChrome = chromeCandidates.find((path) => existsSync(path));
const launchOptions = localChrome ? { executablePath: localChrome, args: ['--no-sandbox'] } : { args: ['--no-sandbox'] };
const browser = await chromium.launch(launchOptions);
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  if (process.argv.includes('--play')) await playTest(page);
  else await takeScreenshots(page);
} finally {
  await browser.close();
  server.close();
}
