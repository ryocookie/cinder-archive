// Card and relic definitions for Cinder Archive.
//
// A card instance in a deck is { id, upgraded }. The definition below
// carries two effect lists: `effects` for the plain card and `upEffects`
// for its upgraded form, plus matching rules text. Effect kinds the
// combat engine understands:
//
//   damage   { amount, hits }      deal damage to the target (or all)
//   block    { amount }            gain Block
//   draw     { amount }            draw cards
//   energy   { amount }            gain energy this turn
//   apply    { status, amount }    vulnerable / weak / poison / strength
//   heal     { amount }            restore HP (combat only, rare)
//   power    { power }             install a persistent combat power
//   exhaustSelf                    flag: card exhausts instead of discarding
//
// target: 'enemy' (needs a click), 'all' (every enemy), 'self'.

export const CARD_DEFS = [
  // ---- starters -------------------------------------------------------
  {
    id: 'quill_slash', name: 'Quill Slash', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', icon: 'quill',
    text: 'Deal 7 damage.', upText: 'Deal 10 damage.',
    effects: [{ kind: 'damage', amount: 7, hits: 1 }], upEffects: [{ kind: 'damage', amount: 10, hits: 1 }],
  },
  {
    id: 'parchment_guard', name: 'Parchment Guard', cost: 1, type: 'skill', rarity: 'starter', target: 'self', icon: 'shield',
    text: 'Gain 6 Block.', upText: 'Gain 9 Block.',
    effects: [{ kind: 'block', amount: 6 }], upEffects: [{ kind: 'block', amount: 9 }],
  },
  {
    id: 'ink_splash', name: 'Ink Splash', cost: 1, type: 'attack', rarity: 'starter', target: 'enemy', icon: 'drop',
    text: 'Deal 5 damage. Apply 2 Poison.', upText: 'Deal 7 damage. Apply 3 Poison.',
    effects: [{ kind: 'damage', amount: 5, hits: 1 }, { kind: 'apply', status: 'poison', amount: 2 }],
    upEffects: [{ kind: 'damage', amount: 7, hits: 1 }, { kind: 'apply', status: 'poison', amount: 3 }],
  },

  // ---- commons --------------------------------------------------------
  {
    id: 'marginalia', name: 'Marginalia', cost: 0, type: 'skill', rarity: 'common', target: 'self', icon: 'scroll',
    text: 'Draw 1 card.', upText: 'Draw 2 cards.',
    effects: [{ kind: 'draw', amount: 1 }], upEffects: [{ kind: 'draw', amount: 2 }],
  },
  {
    id: 'candle_flicker', name: 'Candle Flicker', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'flame',
    text: 'Deal 3 damage twice.', upText: 'Deal 4 damage twice.',
    effects: [{ kind: 'damage', amount: 3, hits: 2 }], upEffects: [{ kind: 'damage', amount: 4, hits: 2 }],
  },
  {
    id: 'wax_seal', name: 'Wax Seal', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: 'seal',
    text: 'Gain 7 Block.', upText: 'Gain 10 Block.',
    effects: [{ kind: 'block', amount: 7 }], upEffects: [{ kind: 'block', amount: 10 }],
  },
  {
    id: 'draft_current', name: 'Draft Current', cost: 1, type: 'skill', rarity: 'common', target: 'enemy', icon: 'wind',
    text: 'Apply 2 Weak. Draw 1 card.', upText: 'Apply 3 Weak. Draw 1 card.',
    effects: [{ kind: 'apply', status: 'weak', amount: 2 }, { kind: 'draw', amount: 1 }],
    upEffects: [{ kind: 'apply', status: 'weak', amount: 3 }, { kind: 'draw', amount: 1 }],
  },
  {
    id: 'shelf_collapse', name: 'Shelf Collapse', cost: 2, type: 'attack', rarity: 'common', target: 'all', icon: 'shelf',
    text: 'Deal 7 damage to ALL enemies.', upText: 'Deal 10 damage to ALL enemies.',
    effects: [{ kind: 'damage', amount: 7, hits: 1 }], upEffects: [{ kind: 'damage', amount: 10, hits: 1 }],
  },
  {
    id: 'blot', name: 'Blot', cost: 1, type: 'attack', rarity: 'common', target: 'enemy', icon: 'blot',
    text: 'Deal 5 damage. Apply 1 Vulnerable.', upText: 'Deal 7 damage. Apply 2 Vulnerable.',
    effects: [{ kind: 'damage', amount: 5, hits: 1 }, { kind: 'apply', status: 'vulnerable', amount: 1 }],
    upEffects: [{ kind: 'damage', amount: 7, hits: 1 }, { kind: 'apply', status: 'vulnerable', amount: 2 }],
  },
  {
    id: 'quick_index', name: 'Quick Index', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: 'index',
    text: 'Draw 2 cards.', upText: 'Draw 3 cards.',
    effects: [{ kind: 'draw', amount: 2 }], upEffects: [{ kind: 'draw', amount: 3 }],
  },
  {
    id: 'binding_stitch', name: 'Binding Stitch', cost: 1, type: 'skill', rarity: 'common', target: 'self', icon: 'stitch',
    text: 'Gain 4 Block. Draw 1 card.', upText: 'Gain 6 Block. Draw 1 card.',
    effects: [{ kind: 'block', amount: 4 }, { kind: 'draw', amount: 1 }],
    upEffects: [{ kind: 'block', amount: 6 }, { kind: 'draw', amount: 1 }],
  },

  // ---- uncommons ------------------------------------------------------
  {
    id: 'ember_lance', name: 'Ember Lance', cost: 2, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'lance',
    text: 'Deal 14 damage.', upText: 'Deal 19 damage.',
    effects: [{ kind: 'damage', amount: 14, hits: 1 }], upEffects: [{ kind: 'damage', amount: 19, hits: 1 }],
  },
  {
    id: 'venom_vellum', name: 'Venom Vellum', cost: 1, type: 'skill', rarity: 'uncommon', target: 'enemy', icon: 'venom',
    text: 'Apply 5 Poison.', upText: 'Apply 8 Poison.',
    effects: [{ kind: 'apply', status: 'poison', amount: 5 }], upEffects: [{ kind: 'apply', status: 'poison', amount: 8 }],
  },
  {
    id: 'iron_bookplate', name: 'Iron Bookplate', cost: 2, type: 'skill', rarity: 'uncommon', target: 'self', icon: 'plate',
    text: 'Gain 12 Block.', upText: 'Gain 16 Block.',
    effects: [{ kind: 'block', amount: 12 }], upEffects: [{ kind: 'block', amount: 16 }],
  },
  {
    id: 'second_candle', name: 'Second Candle', cost: 1, type: 'skill', rarity: 'uncommon', target: 'self', icon: 'candle2', exhaust: true,
    text: 'Gain 1 Energy. Exhaust.', upText: 'Gain 2 Energy. Exhaust.',
    effects: [{ kind: 'energy', amount: 1 }], upEffects: [{ kind: 'energy', amount: 2 }],
  },
  {
    id: 'cross_reference', name: 'Cross-Reference', cost: 1, type: 'attack', rarity: 'uncommon', target: 'enemy', icon: 'cross',
    text: 'Deal 4 damage. Draw 1 card.', upText: 'Deal 6 damage. Draw 2 cards.',
    effects: [{ kind: 'damage', amount: 4, hits: 1 }, { kind: 'draw', amount: 1 }],
    upEffects: [{ kind: 'damage', amount: 6, hits: 1 }, { kind: 'draw', amount: 2 }],
  },
  {
    id: 'expose_margin', name: 'Expose Margin', cost: 1, type: 'skill', rarity: 'uncommon', target: 'enemy', icon: 'expose',
    text: 'Apply 3 Vulnerable.', upText: 'Apply 4 Vulnerable. Draw 1 card.',
    effects: [{ kind: 'apply', status: 'vulnerable', amount: 3 }],
    upEffects: [{ kind: 'apply', status: 'vulnerable', amount: 4 }, { kind: 'draw', amount: 1 }],
  },
  {
    id: 'thicket_of_thorns', name: 'Thicket of Thorns', cost: 2, type: 'power', rarity: 'uncommon', target: 'self', icon: 'thorns',
    text: 'Power: whenever you are attacked, deal 3 damage back.', upText: 'Power: whenever you are attacked, deal 5 damage back.',
    effects: [{ kind: 'power', power: 'thorns', amount: 3 }], upEffects: [{ kind: 'power', power: 'thorns', amount: 5 }],
  },
  {
    id: 'steady_hand', name: 'Steady Hand', cost: 1, type: 'power', rarity: 'uncommon', target: 'self', icon: 'hand',
    text: 'Power: gain 1 Strength.', upText: 'Power: gain 2 Strength.',
    effects: [{ kind: 'power', power: 'strength', amount: 1 }], upEffects: [{ kind: 'power', power: 'strength', amount: 2 }],
  },
  {
    id: 'paper_storm', name: 'Paper Storm', cost: 2, type: 'attack', rarity: 'uncommon', target: 'all', icon: 'storm',
    text: 'Deal 4 damage to ALL enemies twice.', upText: 'Deal 5 damage to ALL enemies twice.',
    effects: [{ kind: 'damage', amount: 4, hits: 2 }], upEffects: [{ kind: 'damage', amount: 5, hits: 2 }],
  },

  // ---- rares ----------------------------------------------------------
  {
    id: 'grand_candle', name: 'The Grand Candle', cost: 3, type: 'power', rarity: 'rare', target: 'self', icon: 'grandcandle',
    text: 'Power: at the start of your turn, gain 1 Energy.', upText: 'Power: at the start of your turn, gain 1 Energy and draw 1 card.',
    effects: [{ kind: 'power', power: 'grandCandle', amount: 1 }], upEffects: [{ kind: 'power', power: 'grandCandlePlus', amount: 1 }],
  },
  {
    id: 'final_chapter', name: 'Final Chapter', cost: 3, type: 'attack', rarity: 'rare', target: 'enemy', icon: 'chapter',
    text: 'Deal 26 damage.', upText: 'Deal 34 damage.',
    effects: [{ kind: 'damage', amount: 26, hits: 1 }], upEffects: [{ kind: 'damage', amount: 34, hits: 1 }],
  },
  {
    id: 'archivist_mend', name: "Archivist's Mend", cost: 2, type: 'skill', rarity: 'rare', target: 'self', icon: 'mend', exhaust: true,
    text: 'Heal 10 HP. Exhaust.', upText: 'Heal 14 HP. Exhaust.',
    effects: [{ kind: 'heal', amount: 10 }], upEffects: [{ kind: 'heal', amount: 14 }],
  },
  {
    id: 'ink_deluge', name: 'Ink Deluge', cost: 2, type: 'attack', rarity: 'rare', target: 'all', icon: 'deluge',
    text: 'Apply 4 Poison to ALL enemies. Deal 5 damage to ALL enemies.', upText: 'Apply 6 Poison to ALL enemies. Deal 7 damage to ALL enemies.',
    effects: [{ kind: 'apply', status: 'poison', amount: 4 }, { kind: 'damage', amount: 5, hits: 1 }],
    upEffects: [{ kind: 'apply', status: 'poison', amount: 6 }, { kind: 'damage', amount: 7, hits: 1 }],
  },
  {
    id: 'everburning', name: 'Everburning', cost: 2, type: 'power', rarity: 'rare', target: 'self', icon: 'everburn',
    text: 'Power: at the start of your turn, gain 2 Strength.', upText: 'Power: at the start of your turn, gain 3 Strength.',
    effects: [{ kind: 'power', power: 'everburning', amount: 2 }], upEffects: [{ kind: 'power', power: 'everburning', amount: 3 }],
  },
];

export const CARD_BY_ID = new Map(CARD_DEFS.map((def) => [def.id, def]));

/** The deck every run starts with. */
export function starterDeck() {
  const deck = [];
  for (let i = 0; i < 5; i += 1) deck.push({ id: 'quill_slash', upgraded: false });
  for (let i = 0; i < 4; i += 1) deck.push({ id: 'parchment_guard', upgraded: false });
  deck.push({ id: 'ink_splash', upgraded: false });
  return deck;
}

/** Effects of a card instance, honouring its upgrade. */
export function cardEffects(instance) {
  const def = CARD_BY_ID.get(instance.id);
  return instance.upgraded ? def.upEffects : def.effects;
}

export function cardText(instance) {
  const def = CARD_BY_ID.get(instance.id);
  return instance.upgraded ? def.upText : def.text;
}

/** Weighted reward pool: commons common, rares rare. */
export function rollRewardCards(rng, count, rarityBoost = 0) {
  const pool = CARD_DEFS.filter((def) => def.rarity !== 'starter');
  const chosen = [];
  let guard = 0;
  while (chosen.length < count && guard < 60) {
    guard += 1;
    const roll = rng.next();
    const wanted = roll < 0.1 + rarityBoost ? 'rare' : roll < 0.42 + rarityBoost ? 'uncommon' : 'common';
    const ofRarity = pool.filter((def) => def.rarity === wanted && !chosen.some((c) => c.id === def.id));
    if (ofRarity.length === 0) continue;
    chosen.push({ id: rng.pick(ofRarity).id, upgraded: rng.chance(0.12) });
  }
  return chosen;
}

// ---- relics -----------------------------------------------------------
// hook names the combat/run code calls: combatStart, turnStart, onKill,
// restHeal (returns bonus fraction), goldBonus (multiplier), maxHp,
// firstTurnDraw, retainBlock (fraction of Block kept between turns).

export const RELIC_DEFS = [
  { id: 'brass_lantern', name: 'Brass Lantern', icon: 'lantern', text: 'Start each combat with 1 extra Energy on turn 1.', hook: 'firstTurnEnergy', amount: 1 },
  { id: 'wax_heart', name: 'Wax Heart', icon: 'heart', text: 'Raise Max HP by 12 and heal 12.', hook: 'maxHp', amount: 12 },
  { id: 'silver_bookmark', name: 'Silver Bookmark', icon: 'bookmark', text: 'Draw 1 extra card on the first turn of each combat.', hook: 'firstTurnDraw', amount: 1 },
  { id: 'ember_ring', name: 'Ember Ring', icon: 'ring', text: 'Start each combat with 1 Strength.', hook: 'combatStartStrength', amount: 1 },
  { id: 'iron_binding', name: 'Iron Binding', icon: 'binding', text: 'Keep half your Block between turns.', hook: 'retainBlock', amount: 0.5 },
  { id: 'gilded_index', name: 'Gilded Index', icon: 'index', text: 'Gain 30% more gold from victories.', hook: 'goldBonus', amount: 1.3 },
  { id: 'restful_quill', name: 'Restful Quill', icon: 'quill', text: 'Resting heals 15% more of your Max HP.', hook: 'restHeal', amount: 0.15 },
  { id: 'thorned_cover', name: 'Thorned Cover', icon: 'thorns', text: 'Start each combat with 4 Thorns.', hook: 'combatStartThorns', amount: 4 },
  { id: 'moth_charm', name: 'Moth Charm', icon: 'moth', text: 'Heal 2 HP whenever you win a combat.', hook: 'onWinHeal', amount: 2 },
];

export const RELIC_BY_ID = new Map(RELIC_DEFS.map((def) => [def.id, def]));

export function rollRelic(rng, ownedIds) {
  const pool = RELIC_DEFS.filter((def) => !ownedIds.includes(def.id));
  return pool.length === 0 ? null : rng.pick(pool).id;
}
