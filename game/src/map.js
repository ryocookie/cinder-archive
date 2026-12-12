// The climb map: RUN_TUNING.rows of rooms, then one boss room. Each row
// holds 2–4 nodes; edges link a node to the nearest nodes on the next
// row so paths branch and rejoin like a proper roguelike climb.

import { RUN_TUNING } from './config.js';

export const NODE_KINDS = {
  battle: { label: 'Battle', icon: 'swords' },
  elite: { label: 'Elite', icon: 'skull' },
  rest: { label: 'Rest', icon: 'candle' },
  shop: { label: 'Shop', icon: 'coin' },
  event: { label: 'Event', icon: 'question' },
  treasure: { label: 'Treasure', icon: 'chest' },
  boss: { label: 'Boss', icon: 'crown' },
};

function rollKind(rng, row, rows) {
  if (row === 0) return 'battle';
  if (row === rows - 1) return rng.chance(0.6) ? 'rest' : 'battle'; // a breather before the boss
  const roll = rng.next();
  if (roll < 0.44) return 'battle';
  if (roll < 0.58) return row >= 2 ? 'elite' : 'battle';
  if (roll < 0.72) return 'event';
  if (roll < 0.84) return 'rest';
  if (roll < 0.93) return 'shop';
  return 'treasure';
}

/**
 * Generate the map. Nodes carry layout fractions (x in 0..1 across the
 * row, row index) so the renderer can place them; `next` lists the node
 * ids reachable from each node.
 */
export function generateMap(rng) {
  const rows = RUN_TUNING.rows;
  const nodes = [];
  let id = 0;
  const rowNodes = [];
  for (let row = 0; row < rows; row += 1) {
    const count = row === 0 ? 3 : rng.int(2, 4);
    const thisRow = [];
    for (let i = 0; i < count; i += 1) {
      const node = {
        id: id++,
        row,
        col: i,
        x: count === 1 ? 0.5 : i / (count - 1),
        kind: rollKind(rng, row, rows),
        next: [],
        visited: false,
      };
      nodes.push(node);
      thisRow.push(node);
    }
    rowNodes.push(thisRow);
  }
  // The boss crowns the climb.
  const boss = { id: id++, row: rows, col: 0, x: 0.5, kind: 'boss', next: [], visited: false };
  nodes.push(boss);
  rowNodes.push([boss]);

  // Link each node to the one or two nearest nodes on the next row, then
  // make sure every next-row node has at least one incoming edge.
  for (let row = 0; row < rowNodes.length - 1; row += 1) {
    const current = rowNodes[row];
    const nextRow = rowNodes[row + 1];
    for (const node of current) {
      const sorted = nextRow.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted.length > 1 && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    for (const target of nextRow) {
      const hasIncoming = current.some((node) => node.next.includes(target.id));
      if (!hasIncoming) {
        const nearest = current.slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
    for (const node of current) node.next = [...new Set(node.next)];
  }
  return { nodes, rowNodes, bossId: boss.id, rows };
}

/** Node lookup by id. */
export function nodeById(map, id) {
  return map.nodes[id];
}

/** The nodes a player standing on `currentId` (or at the start) may enter. */
export function reachableNodes(map, currentId) {
  if (currentId === null || currentId === undefined) return map.rowNodes[0];
  return nodeById(map, currentId).next.map((id) => nodeById(map, id));
}
