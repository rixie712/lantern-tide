// Tiny synthesized sound: cast whoosh, splash, bite plip, reel clicks, catch chime.
let ctx = null;
function audio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null) {
  const a = audio(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, a.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
  o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
}
function noise(dur, gain = 0.10, freq = 900) {
  const a = audio(); if (!a) return;
  const len = a.sampleRate * dur, buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination); src.start();
}
export const sfx = {
  cast() { noise(0.35, 0.08, 1400); },
  splash() { noise(0.30, 0.14, 700); tone(320, 0.18, "sine", 0.06, 140); },
  nibble() { tone(880, 0.07, "sine", 0.05); },
  bite() { tone(1240, 0.12, "square", 0.06); setTimeout(() => tone(1560, 0.14, "square", 0.06), 90); },
  hook() { noise(0.18, 0.12, 1800); tone(520, 0.16, "triangle", 0.10, 900); },
  reel() { tone(1900, 0.03, "square", 0.018); },
  snap() { noise(0.12, 0.16, 2600); tone(200, 0.25, "sawtooth", 0.06, 70); },
  catchFish(big) { [523, 659, 784, big ? 1046 : 880].forEach((f, i) => setTimeout(() => tone(f, 0.28, "triangle", 0.11), i * 110)); },
  coin() { tone(1568, 0.10, "square", 0.05); setTimeout(() => tone(2093, 0.16, "square", 0.05), 70); },
  error() { tone(180, 0.18, "square", 0.05, 120); },
};
