// Boot, input and screen flow for Tidebound.
// Query hooks: ?seed=N deals a fixed duel; ?shot=start|play|play2|end|lose
// freezes a representative frame for screenshots; ?autoplay=1 lets the
// strongest-card strategy play the whole duel hands-free.
import { newDuel, playRound, tideNow, currentSuitNow } from './duel.js';
import { fightingValue } from './cards.js';
import {
  cardElement, renderTide, renderFighters, renderHand, renderArena,
  clashMessage, renderLog, showFloater, renderEnd,
} from './render.js';
import { sounds } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');
const frozen = Boolean(shot);
if (frozen) document.body.classList.add('frozen');

let state = newDuel(seed);
let selected = -1;
let busy = false;
let duelCounter = 0;

const $ = (id) => document.getElementById(id);

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  $('stage').style.transform = `translate(-50%, -50%) scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

function refresh(message) {
  renderTide(state);
  renderFighters(state);
  renderHand(state, selected, pick, play);
  renderArena(state);
  renderLog(state);
  if (message) $('message').textContent = message;
}

function pick(index) {
  if (busy || state.winner) return;
  selected = index;
  sounds.pick();
  refresh();
}

function play(index = selected) {
  if (busy || state.winner || index < 0 || index >= state.player.hand.length) return;
  busy = true;
  selected = -1;
  sounds.play();
  const clash = playRound(state, index);
  refresh(clashMessage(clash));
  if (clash.winner === 'player') { showFloater(`-${clash.damage}`, 'rival'); sounds.winRound(); }
  if (clash.winner === 'rival') { showFloater(`-${clash.damage}`, 'player'); sounds.loseRound(); }
  if (clash.winner === 'tie') sounds.tie();
  const finish = () => {
    busy = false;
    if (state.winner) {
      renderEnd(state);
      if (state.winner === 'player') sounds.victory();
      else if (state.winner === 'rival') sounds.defeat();
    } else {
      refresh('Your move — check the tide, then play a card.');
    }
  };
  if (frozen || params.get('autoplay')) finish();
  else setTimeout(finish, 1150);
}

function startDuel(newSeed) {
  duelCounter++;
  state = newDuel(newSeed ?? seed + duelCounter * 101);
  selected = -1;
  busy = false;
  $('title-screen').classList.add('hidden');
  $('end-screen').classList.add('hidden');
  refresh('Pick a card, then press Play Card. Mind the tide!');
}

function strongestIndex() {
  const tide = tideNow(state);
  const suit = currentSuitNow(state);
  let best = 0;
  state.player.hand.forEach((card, i) => {
    if (fightingValue(card, tide, suit)
        > fightingValue(state.player.hand[best], tide, suit)) best = i;
  });
  return best;
}

// --- title screen sample cards: one per tide face ---
function renderTitleCards() {
  const samples = [
    { card: { suit: 'anchor', base: 8, low: 8, high: 3 }, tide: 0, suit: 'shell' },
    { card: { suit: 'wave', base: 2, low: 2, high: 9 }, tide: 4, suit: 'wave' },
    { card: { suit: 'shell', base: 5, low: 5, high: 6 }, tide: 2, suit: 'anchor' },
  ];
  const wrap = $('title-cards');
  samples.forEach(({ card, tide, suit }) => wrap.appendChild(cardElement(card, tide, suit)));
}

// --- frozen screenshot frames ---
function playScriptedRounds(rounds) {
  for (let i = 0; i < rounds && !state.winner; i++) {
    playRound(state, strongestIndex());
  }
}

function setupShot() {
  $('title-screen').classList.add('hidden');
  if (shot === 'start') {
    $('title-screen').classList.remove('hidden');
    refresh();
    return;
  }
  if (shot === 'play') playScriptedRounds(3);
  else if (shot === 'play2') playScriptedRounds(8);
  else if (shot === 'end' || shot === 'lose') {
    const wanted = shot === 'end' ? 'player' : 'rival';
    const loserHp = () => (wanted === 'player' ? state.rival.hp : state.player.hp);
    let fallback = null;
    for (let s = seed; s < seed + 400; s++) {
      state = newDuel(s);
      while (!state.winner) playRound(state, strongestIndex());
      if (state.winner === wanted && loserHp() <= 0) { fallback = null; break; }
      if (state.winner === wanted && !fallback) fallback = state;
    }
    if (fallback) state = fallback;
    refresh(clashMessage(state.lastClash));
    renderEnd(state);
    return;
  }
  const clash = state.lastClash;
  refresh(clash ? clashMessage(clash) : undefined);
  if (clash && clash.damage > 0) {
    showFloater(`-${clash.damage}`, clash.winner === 'player' ? 'rival' : 'player');
  }
  selected = Math.min(1, state.player.hand.length - 1);
  renderHand(state, selected, pick, play);
}

// --- wiring ---
$('start-btn').addEventListener('click', () => startDuel(seed));
$('rematch-btn').addEventListener('click', () => startDuel());
$('restart-btn').addEventListener('click', () => startDuel());
$('end-title-btn').addEventListener('click', () => {
  $('end-screen').classList.add('hidden');
  $('title-screen').classList.remove('hidden');
});
$('play-btn').addEventListener('click', () => play());
const toggleHow = (show) => $('how-screen').classList.toggle('hidden', !show);
$('how-btn').addEventListener('click', () => toggleHow(true));
$('title-how-btn').addEventListener('click', () => toggleHow(true));
$('how-close-btn').addEventListener('click', () => toggleHow(false));

addEventListener('keydown', (event) => {
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    const step = event.key === 'ArrowRight' ? 1 : -1;
    const n = state.player.hand.length;
    if (n) pick(((selected < 0 ? 0 : selected + step) + n) % n);
  } else if (event.key === 'Enter') {
    if (!$('title-screen').classList.contains('hidden')) startDuel(seed);
    else play();
  } else if (event.key === 'r' || event.key === 'R') {
    if (!$('title-screen').classList.contains('hidden')) return;
    startDuel();
  }
});

renderTitleCards();
if (shot) setupShot();
else refresh();

if (params.get('autoplay')) {
  $('title-screen').classList.add('hidden');
  const timer = setInterval(() => {
    if (state.winner) { clearInterval(timer); return; }
    play(strongestIndex());
  }, 300);
}
