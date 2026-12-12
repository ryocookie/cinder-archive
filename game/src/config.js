// Cinder Archive — shared constants: the logical field, the palette, the
// card geometry and the run tuning every other module reads.

export const FIELD = { width: 1280, height: 720 };

export const PLAYER_TUNING = {
  maxHp: 80,
  energyPerTurn: 3,
  handSize: 5,
  startGold: 60,
};

export const RUN_TUNING = {
  rows: 9, // climb rows before the boss row
  restHealFraction: 0.35,
  shopCardPrices: { common: 45, uncommon: 70, rare: 110 },
  shopRelicPrice: 150,
  shopRemovePrice: 75,
  rewardGold: { battle: [12, 22], elite: [30, 45], boss: [0, 0] },
};

// Candle-lit archive palette: deep umber shelves, parchment, ember gold.
export const PALETTE = {
  ink: '#1c110a',
  bgDeep: '#140b06',
  bgMid: '#2a1a0e',
  shelf: '#3a2413',
  shelfDark: '#241608',
  parchment: '#f2e3c2',
  parchmentDim: '#d9c69c',
  ember: '#ffb347',
  emberDeep: '#e07b2a',
  flame: '#ffd97a',
  wax: '#f6ead2',
  blood: '#c9403d',
  bloodDark: '#7e2422',
  teal: '#4fb3a5',
  tealDark: '#2c6e64',
  violet: '#9a7bd8',
  poison: '#8bc34a',
  gold: '#e8c34a',
  steel: '#9fb4c7',
  textDark: '#2a1a0c',
  textLight: '#f7ecd4',
  muted: '#b9a27e',
  panel: 'rgba(24, 14, 7, 0.88)',
  panelEdge: '#6b4a26',
};

export const RARITY_STYLE = {
  starter: { frame: '#8a7a5c', label: 'Starter', glow: 'rgba(190,170,130,0.25)' },
  common: { frame: '#b9a27e', label: 'Common', glow: 'rgba(220,200,160,0.22)' },
  uncommon: { frame: '#4fb3a5', label: 'Uncommon', glow: 'rgba(79,179,165,0.35)' },
  rare: { frame: '#e8c34a', label: 'Rare', glow: 'rgba(232,195,74,0.45)' },
};

export const CARD_GEOMETRY = {
  width: 148,
  height: 206,
  handY: 700, // bottom edge of resting hand cards
  lift: 34, // hover / selected lift
  fan: 0.055, // radians of fan per step from centre
};

export const FONT = {
  title: 'Georgia, "Times New Roman", serif',
  body: '"Segoe UI", "Helvetica Neue", Arial, sans-serif',
};
