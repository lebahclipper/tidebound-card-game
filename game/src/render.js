// DOM rendering for the harbour table: cards, tide meter, HP bars, arena.
import {
  SUITS, TIDE_NAMES, suitOf, activeValue, fightingValue, nextTide,
} from './cards.js';
import { START_HP, tideNow, currentSuitNow } from './duel.js';

const $ = (id) => document.getElementById(id);

export function cardElement(card, tide, currentSuit, extraClass = '') {
  const suit = suitOf(card);
  const isCurrent = card.suit === currentSuit;
  const el = document.createElement('div');
  el.className = `card ${extraClass}${isCurrent ? ' current' : ''}`;
  const lowLive = tide <= 1 ? ' live' : '';
  const highLive = tide >= 3 ? ' live' : '';
  el.innerHTML = `
    ${isCurrent ? '<div class="bonus-badge">+2 current</div>' : ''}
    <div class="suit-icon">${suit.icon}</div>
    <div class="suit-name">${suit.name}</div>
    <div class="active-value">${fightingValue(card, tide, currentSuit)}</div>
    <div class="active-tag">${isCurrent ? `${activeValue(card, tide)} + 2 CURRENT` : 'ACTIVE VALUE'}</div>
    <div class="faces">
      <div class="face${lowLive}"><div class="f-label">▼ LOW</div><div class="f-value">${card.low}</div></div>
      <div class="face${highLive}"><div class="f-label">▲ HIGH</div><div class="f-value">${card.high}</div></div>
    </div>`;
  return el;
}

export function renderTide(state) {
  const tide = tideNow(state);
  const upcoming = nextTide(state.round);
  const meter = $('tide-meter');
  meter.innerHTML = '';
  TIDE_NAMES.forEach((name, i) => {
    const step = document.createElement('div');
    step.className = 'tide-step' + (i === tide ? ' now' : i === upcoming ? ' next' : '');
    step.innerHTML = `${name}<span class="lvl" style="width:${18 + i * 18}%"></span>`;
    meter.appendChild(step);
  });
  const arrow = upcoming > tide ? 'rising ▲' : upcoming < tide ? 'falling ▼' : 'holding';
  $('tide-label').textContent =
    `${TIDE_NAMES[tide]} tide — next: ${TIDE_NAMES[upcoming]} (${arrow})`;
  const suit = SUITS.find((s) => s.id === currentSuitNow(state));
  $('current-suit').innerHTML =
    `Current suit: ${suit.icon} <b>${suit.name}</b><span class="plus">+2</span>`;
}

export function renderFighters(state) {
  const pct = (hp) => `${Math.max(0, Math.min(100, (hp / START_HP) * 100))}%`;
  $('rival-hp-num').textContent = Math.max(0, state.rival.hp);
  $('player-hp-num').textContent = Math.max(0, state.player.hp);
  $('rival-hp-fill').style.width = pct(state.rival.hp);
  $('player-hp-fill').style.width = pct(state.player.hp);
  $('rival-hand-count').textContent =
    `${state.rival.hand.length} card${state.rival.hand.length === 1 ? '' : 's'} in hand`;
  $('deck-count').textContent = `Deck: ${state.deck.length} cards left`;
  $('round-label').textContent = `Round ${state.round}`;
  $('score-label').textContent =
    `Rounds won ${state.player.roundsWon} – ${state.rival.roundsWon}`;
  const backs = $('rival-hand');
  backs.innerHTML = '';
  state.rival.hand.forEach(() => {
    const back = document.createElement('div');
    back.className = 'card-back';
    back.textContent = '🌊';
    backs.appendChild(back);
  });
}

export function renderHand(state, selected, onPick, onPlay) {
  const tide = tideNow(state);
  const suit = currentSuitNow(state);
  const hand = $('hand');
  hand.innerHTML = '';
  state.player.hand.forEach((card, i) => {
    const el = cardElement(card, tide, suit,
      `hand-card${i === selected ? ' selected' : ''}`);
    el.addEventListener('click', () => onPick(i));
    el.addEventListener('dblclick', () => onPlay(i));
    hand.appendChild(el);
  });
  $('play-btn').disabled = selected < 0 || Boolean(state.winner);
}

export function renderArena(state) {
  const clash = state.lastClash;
  const playerSlot = $('player-slot');
  const rivalSlot = $('rival-slot');
  playerSlot.innerHTML = '';
  rivalSlot.innerHTML = '';
  if (!clash) {
    playerSlot.innerHTML = '<div class="empty-mark">🃏</div>';
    rivalSlot.innerHTML = '<div class="empty-mark">🃏</div>';
    return;
  }
  const pClass = clash.winner === 'player' ? 'winner' : clash.winner === 'rival' ? 'loser' : '';
  const rClass = clash.winner === 'rival' ? 'winner' : clash.winner === 'player' ? 'loser' : '';
  playerSlot.appendChild(cardElement(clash.playerCard, clash.tide, clash.currentSuit,
    `arena-card ${pClass}`));
  rivalSlot.appendChild(cardElement(clash.rivalCard, clash.tide, clash.currentSuit,
    `arena-card ${rClass}`));
}

export function clashMessage(clash) {
  const p = suitOf(clash.playerCard);
  const r = suitOf(clash.rivalCard);
  if (clash.winner === 'tie') {
    return `Dead heat at ${clash.playerValue} — no damage. The tide moves on.`;
  }
  if (clash.winner === 'player') {
    return `Your ${p.icon} ${p.name} ${clash.playerValue} beats ${r.icon} ${r.name} ` +
      `${clash.rivalValue} — rival takes ${clash.damage} damage!`;
  }
  return `Rival's ${r.icon} ${r.name} ${clash.rivalValue} beats your ${p.icon} ${p.name} ` +
    `${clash.playerValue} — you take ${clash.damage} damage!`;
}

export function renderLog(state) {
  const recent = state.log.slice(-3).map((c) => {
    const mark = c.winner === 'player' ? '✔ you' : c.winner === 'rival' ? '✘ rival' : '= tie';
    return `R${c.round}: ${c.playerValue} vs ${c.rivalValue} (${mark}${c.damage ? `, ${c.damage} dmg` : ''})`;
  });
  $('log').textContent = recent.length ? recent.join('   ·   ') : 'First clash of the duel — make it count.';
}

export function showFloater(text, side) {
  const el = document.createElement('div');
  el.className = 'floater';
  el.textContent = text;
  el.style.left = side === 'rival' ? '21%' : '71%';
  el.style.top = '16%';
  $('floaters').appendChild(el);
  if (!document.body.classList.contains('frozen')) {
    setTimeout(() => el.remove(), 1600);
  }
}

export function renderEnd(state) {
  const won = state.winner === 'player';
  const drew = state.winner === 'draw';
  $('end-icon').textContent = won ? '🏆' : drew ? '🤝' : '🌊';
  $('end-title').textContent = won ? 'VICTORY!' : drew ? 'A DRAW' : 'DEFEAT';
  $('end-text').textContent = won
    ? 'The tide was yours — the harbour crown is yours.'
    : drew
      ? 'Both duelists stand as the water settles. Honours even.'
      : 'The rival rode the tide better this time. Rematch?';
  $('end-stats').innerHTML = `
    <div class="stat"><div class="s-value">${Math.max(0, state.player.hp)} – ${Math.max(0, state.rival.hp)}</div><div class="s-label">FINAL HP (YOU – RIVAL)</div></div>
    <div class="stat"><div class="s-value">${state.log.length}</div><div class="s-label">ROUNDS PLAYED</div></div>
    <div class="stat"><div class="s-value">${state.player.roundsWon} – ${state.rival.roundsWon}</div><div class="s-label">ROUNDS WON</div></div>`;
  $('end-screen').classList.remove('hidden');
}
