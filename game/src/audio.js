// Tiny WebAudio blips, created lazily on the first user gesture.
// Everything is wrapped so a muted or blocked context stays silent.
let ctx = null;

function ensureContext() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, at, length, type = 'sine', gain = 0.08) {
  const audio = ensureContext();
  if (!audio) return;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, audio.currentTime + at);
  amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + at + length);
  osc.connect(amp).connect(audio.destination);
  osc.start(audio.currentTime + at);
  osc.stop(audio.currentTime + at + length + 0.02);
}

export const sounds = {
  pick() { tone(520, 0, 0.09, 'triangle', 0.05); },
  play() { tone(340, 0, 0.12, 'triangle', 0.07); tone(510, 0.07, 0.14, 'triangle', 0.07); },
  winRound() { tone(660, 0, 0.14, 'sine', 0.09); tone(880, 0.1, 0.2, 'sine', 0.09); },
  loseRound() { tone(220, 0, 0.18, 'sawtooth', 0.045); tone(165, 0.12, 0.24, 'sawtooth', 0.045); },
  tie() { tone(440, 0, 0.16, 'sine', 0.06); },
  victory() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.3, 'triangle', 0.09)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.15, 0.32, 'triangle', 0.08)); },
};
