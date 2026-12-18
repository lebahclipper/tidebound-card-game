// The 40-card harbour deck: four sea suits, base values 1-10.
// Every card carries two faces: Low = base, High = 11 - base.
export const SUITS = [
  { id: 'anchor', name: 'Anchor', icon: '⚓' },
  { id: 'shell', name: 'Shell', icon: '🐚' },
  { id: 'wave', name: 'Wave', icon: '🌊' },
  { id: 'starfish', name: 'Starfish', icon: '⭐' },
];

export function buildDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (let base = 1; base <= 10; base++) {
      deck.push({ suit: suit.id, base, low: base, high: 11 - base });
    }
  }
  return deck;
}

export function suitOf(card) {
  return SUITS.find((s) => s.id === card.suit);
}

// Tide positions 0..4 run Low, Rising, Mid, Falling, High.
// The active value slides from the Low face to the High face as the
// tide climbs, so mid tide (2) pulls every card toward 6.
export const TIDE_NAMES = ['Low', 'Rising', 'Mid', 'Falling', 'High'];
export const TIDE_CYCLE = [0, 1, 2, 3, 4, 3, 2, 1];

export function tideAtRound(round) {
  return TIDE_CYCLE[(round - 1) % TIDE_CYCLE.length];
}

export function nextTide(round) {
  return TIDE_CYCLE[round % TIDE_CYCLE.length];
}

export function activeValue(card, tide) {
  return Math.round(card.low + (card.high - card.low) * (tide / 4));
}

// One suit rides the current each round for +2; it rotates in suit order.
export function currentSuitAtRound(round) {
  return SUITS[(round - 1) % SUITS.length].id;
}

export const CURRENT_BONUS = 2;

export function fightingValue(card, tide, currentSuit) {
  return activeValue(card, tide) + (card.suit === currentSuit ? CURRENT_BONUS : 0);
}
