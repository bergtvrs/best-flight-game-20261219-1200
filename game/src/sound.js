// POS LANGIT sound: tiny WebAudio blips, created only after a user
// gesture. Ring chime, landing thump, warning buzz, win fanfare.
// No audio files, no network — oscillators only, silent if unavailable.

let audioContext = null;

export function unlockSound() {
  if (audioContext) return;
  try {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    audioContext = null;
  }
}

function tone(freq, start, duration, type, gainValue) {
  if (!audioContext) return;
  const osc = audioContext.createOscillator();
  const gain = audioContext.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const at = audioContext.currentTime + start;
  gain.gain.setValueAtTime(gainValue, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  osc.connect(gain).connect(audioContext.destination);
  osc.start(at);
  osc.stop(at + duration + 0.02);
}

export function playRingChime() {
  tone(880, 0, 0.16, "sine", 0.16);
  tone(1318, 0.09, 0.22, "sine", 0.14);
}

export function playLandingThump() {
  tone(96, 0, 0.28, "triangle", 0.22);
  tone(64, 0.05, 0.34, "sine", 0.18);
}

export function playWarningBuzz() {
  tone(196, 0, 0.18, "square", 0.05);
  tone(196, 0.22, 0.18, "square", 0.05);
}

export function playWinFanfare() {
  [523, 659, 784, 1046].forEach((freq, i) => tone(freq, i * 0.14, 0.34, "triangle", 0.16));
}

export function playLossTone() {
  [392, 330, 262].forEach((freq, i) => tone(freq, i * 0.2, 0.4, "triangle", 0.14));
}
