// Pure duel rules: no DOM here, so the same code can be playtested in Node.
import { makeRng, shuffled } from './rng.js';
import {
  buildDeck, tideAtRound, currentSuitAtRound, fightingValue,
} from './cards.js';

export const START_HP = 20;
export const START_HAND = 5;
export const MAX_HAND = 7;

export function newDuel(seed) {
  const rng = makeRng(seed);
  const deck = shuffled(buildDeck(), rng);
  const state = {
    seed,
    rng,
    deck,
    round: 1,
    player: { hp: START_HP, hand: [], roundsWon: 0 },
    rival: { hp: START_HP, hand: [], roundsWon: 0 },
    lastClash: null,
    winner: null, // 'player' | 'rival' | 'draw'
    log: [],
  };
  for (let i = 0; i < START_HAND; i++) {
    state.player.hand.push(state.deck.pop());
    state.rival.hand.push(state.deck.pop());
  }
  return state;
}

export function tideNow(state) {
  return tideAtRound(state.round);
}

export function currentSuitNow(state) {
  return currentSuitAtRound(state.round);
}

function drawUp(state, side) {
  if (state.deck.length > 0 && side.hand.length < MAX_HAND) {
    side.hand.push(state.deck.pop());
  }
}

// The rival never sees the player's hand: it plays its strongest active
// card 70% of the time, otherwise a random pick from its top three.
export function rivalPick(state) {
  const tide = tideNow(state);
  const suit = currentSuitNow(state);
  const ranked = state.rival.hand
    .map((card, index) => ({ index, value: fightingValue(card, tide, suit) }))
    .sort((a, b) => b.value - a.value);
  if (state.rng() < 0.7 || ranked.length === 1) return ranked[0].index;
  const pool = ranked.slice(0, Math.min(3, ranked.length));
  return pool[Math.floor(state.rng() * pool.length)].index;
}

// Resolve one round. playerIndex is the chosen card in the player's hand.
// Returns a clash record describing both cards, values and damage.
export function playRound(state, playerIndex) {
  if (state.winner) return null;
  const tide = tideNow(state);
  const suit = currentSuitNow(state);
  const playerCard = state.player.hand.splice(playerIndex, 1)[0];
  const rivalCard = state.rival.hand.splice(rivalPick(state), 1)[0];
  const playerValue = fightingValue(playerCard, tide, suit);
  const rivalValue = fightingValue(rivalCard, tide, suit);
  const clash = {
    round: state.round, tide, currentSuit: suit,
    playerCard, rivalCard, playerValue, rivalValue,
    damage: Math.abs(playerValue - rivalValue),
    winner: playerValue === rivalValue ? 'tie'
      : playerValue > rivalValue ? 'player' : 'rival',
  };
  if (clash.winner === 'player') {
    state.rival.hp -= clash.damage;
    state.player.roundsWon++;
  } else if (clash.winner === 'rival') {
    state.player.hp -= clash.damage;
    state.rival.roundsWon++;
  }
  state.lastClash = clash;
  state.log.push(clash);
  settle(state);
  if (!state.winner) {
    state.round++;
    drawUp(state, state.player);
    drawUp(state, state.rival);
    if (state.player.hand.length === 0 && state.rival.hand.length === 0) settle(state, true);
  }
  return clash;
}

function settle(state, deckSpent = false) {
  if (state.rival.hp <= 0 && state.player.hp <= 0) state.winner = 'draw';
  else if (state.rival.hp <= 0) state.winner = 'player';
  else if (state.player.hp <= 0) state.winner = 'rival';
  else if (deckSpent || (state.deck.length === 0
      && state.player.hand.length === 0 && state.rival.hand.length === 0)) {
    state.winner = state.player.hp === state.rival.hp ? 'draw'
      : state.player.hp > state.rival.hp ? 'player' : 'rival';
  }
}
