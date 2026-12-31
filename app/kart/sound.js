"use strict";
// 16-bit style sound: two-tone FM notes with a short echo, and noise for drums. Nothing is recorded.
const Sound = (() => {
  let ac = null, out, music, echo, noise, engine, engGain, timer = 0, song = null, step = 0, next = 0, muted = false;
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  function wake() {
    if (ac) { if (ac.state === "suspended") ac.resume().catch(() => {}); return; }
    try {
      ac = new AudioContext(); out = ac.createGain(); out.gain.value = muted ? 0 : 0.5; out.connect(ac.destination);
      music = ac.createGain(); music.gain.value = 0.55; music.connect(out);
      echo = ac.createDelay(1); echo.delayTime.value = 0.19; const fb = ac.createGain(); fb.gain.value = 0.28; const wet = ac.createGain(); wet.gain.value = 0.3; echo.connect(fb).connect(echo); echo.connect(wet).connect(out);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      engine = ac.createOscillator(); engine.type = "sawtooth"; engine.frequency.value = 50; const lp = ac.createBiquadFilter(); lp.frequency.value = 420; engGain = ac.createGain(); engGain.gain.value = 0; engine.connect(lp).connect(engGain).connect(out); engine.start();
    } catch { ac = null; }
  }
  function fm(f, at, len, vol, ratio, depth, dest, slide) {
    const c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain();
    c.frequency.setValueAtTime(f, at); m.frequency.value = f * ratio; if (slide) c.frequency.exponentialRampToValueAtTime(slide, at + len);
    mg.gain.setValueAtTime(f * depth, at); mg.gain.exponentialRampToValueAtTime(Math.max(1, f * depth * 0.1), at + len);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.006); g.gain.setValueAtTime(vol, at + len * 0.5); g.gain.linearRampToValueAtTime(0, at + len);
    m.connect(mg).connect(c.frequency); c.connect(g).connect(dest); c.start(at); m.start(at); c.stop(at + len + 0.02); m.stop(at + len + 0.02); return g;
  }
  function hiss(at, len, vol, type, cut, dest, to) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.setValueAtTime(cut, at); if (to) f.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.001, at + len); s.connect(f).connect(g).connect(dest); s.start(at, Math.random() * 0.5); s.stop(at + len);
  }
  // tunes: chords by semitone from the root, a bass pattern, and a lead line (one character is a sixteenth note)
  const SONGS = {
    title: { bpm: 118, root: 60, ch: [[0, 4, 7, 11], [-3, 0, 4, 7], [-7, -3, 0, 4], [-5, -1, 2, 5]], bass: "r..r..r.r..r.r.o", lead: ["4...7...b.9.7...", "4...0...2.4.....", "5...9...7.5.4...", "2...5...7...b..."], drum: 1 },
    hills: { bpm: 152, root: 62, ch: [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [-5, -1, 2]], bass: "r.r.o.r.r.r.o.r.", lead: ["7.7.9.7.4...2.4.", "5.5.7.9.c...9...", "7.7.9.7.4...0...", "2.4.5.4.2...7..."], drum: 2 },
    beach: { bpm: 132, root: 65, ch: [[0, 4, 7, 9], [-5, -1, 2, 5], [-3, 0, 4, 7], [-7, -3, 0, 4]], bass: "r..o..r...o.r.o.", lead: ["4..7..9...7.4...", "2..5..7...b.....", "c..b..9...7.4...", "5..4..2...0....."], drum: 1 },
    night: { bpm: 144, root: 57, ch: [[0, 3, 7, 10], [-4, 0, 3, 7], [-7, -4, 0, 3], [-2, 2, 5, 8]], bass: "rrorrorrorrorror", lead: ["7...a.c...a.7...", "8...7.3.........", "5...7.8...7.5...", "5...2...a...8..."], drum: 2 },
  };
  function tick() {
    if (!ac || !song || ac.state !== "running") return;
    const s16 = 60 / song.bpm / 4; if (next < ac.currentTime) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.14) {
      const i = step % 16, bar = Math.floor(step / 16), ch = song.ch[bar % 4], at = next, up = bar % 8 > 3;
      const b = song.bass[i]; if (b !== ".") fm(hz(song.root + ch[0] - 24 + (b === "o" ? 12 : 0)), at, s16 * 1.4, 0.3, 1, 1.6, music);
      const l = song.lead[bar % 4][i]; if (l !== ".") { const g = fm(hz(song.root + parseInt(l, 16) + 12), at, s16 * (song.lead[bar % 4][i + 1] === "." ? 2.8 : 1.5), 0.13, 2, up ? 1.3 : 0.7, music); g.connect(echo); }
      if (i % 4 === 2 || (up && i % 2 === 0)) ch.forEach((n, k) => (i / 2) % 2 === k % 2 && fm(hz(song.root + n), at, s16 * 0.9, 0.05, 3, 0.6, music));
      if (i % 8 === 0) fm(130, at, 0.12, 0.5, 1, 0.2, music, 42); if (i % 8 === 4) { hiss(at, 0.12, 0.2, "bandpass", 1900, music); fm(210, at, 0.07, 0.18, 1, 0.3, music, 120); }
      if (i % (song.drum === 2 ? 2 : 4) === 2 % (song.drum === 2 ? 2 : 4)) hiss(at, 0.03, 0.07, "highpass", 7000, music);
      step++; next += s16;
    }
  }
  const FX = {
    move: t => fm(520, t, 0.05, 0.12, 2, 0.4, out), pick: t => { fm(520, t, 0.07, 0.15, 2, 0.5, out); fm(780, t + 0.07, 0.12, 0.15, 2, 0.5, out).connect(echo); }, no: t => fm(160, t, 0.18, 0.2, 1.5, 2, out, 110), buy: t => [523, 659, 784, 1047].forEach((f, i) => fm(f, t + i * 0.07, 0.14, 0.14, 2, 0.6, out).connect(echo)),
    beep: t => fm(440, t, 0.18, 0.22, 1, 0.8, out), go: t => fm(880, t, 0.5, 0.24, 1, 0.8, out), coin: t => { fm(988, t, 0.05, 0.12, 2, 0.3, out); fm(1319, t + 0.05, 0.2, 0.12, 2, 0.3, out); }, box: t => { for (let i = 0; i < 6; i++) fm(500 + i * 130, t + i * 0.04, 0.06, 0.09, 3, 0.5, out); }, got: t => { fm(784, t, 0.08, 0.14, 2, 0.6, out); fm(1175, t + 0.08, 0.16, 0.14, 2, 0.6, out).connect(echo); },
    boost: t => { hiss(t, 0.6, 0.22, "bandpass", 500, out, 3200); fm(140, t, 0.5, 0.2, 1.5, 2, out, 520); }, mini: t => { hiss(t, 0.3, 0.14, "bandpass", 800, out, 2600); }, hop: t => fm(260, t, 0.09, 0.14, 1, 0.5, out, 480), slip: t => fm(900, t, 0.5, 0.14, 1.4, 1.2, out, 180), hit: t => { hiss(t, 0.3, 0.3, "lowpass", 1400, out, 200); fm(200, t, 0.3, 0.25, 1.7, 3, out, 60); }, throw: t => fm(700, t, 0.14, 0.14, 1, 0.8, out, 260), bounce: t => fm(330, t, 0.07, 0.1, 1, 0.6, out, 600), coo: t => { fm(420, t, 0.12, 0.13, 1, 0.9, out, 520); fm(400, t + 0.15, 0.22, 0.13, 1, 0.9, out, 330); }, splat: t => hiss(t, 0.25, 0.3, "lowpass", 900, out, 150), rain: t => { hiss(t, 0.9, 0.16, "highpass", 2500, out); fm(90, t + 0.1, 0.5, 0.3, 1.3, 4, out, 40); }, bad: t => { fm(500, t, 0.14, 0.14, 1.4, 1.5, out); fm(350, t + 0.14, 0.26, 0.14, 1.4, 1.5, out); }, shield: t => fm(600, t, 0.3, 0.14, 2, 0.8, out, 900), lucky: t => [659, 784, 988, 1319, 988, 1319].forEach((f, i) => fm(f, t + i * 0.08, 0.1, 0.12, 2, 0.5, out).connect(echo)), lap: t => [784, 988, 1175].forEach((f, i) => fm(f, t + i * 0.09, 0.14, 0.15, 2, 0.6, out).connect(echo)), win: t => [523, 523, 523, 698, 880, 784, 880, 1047].forEach((f, i) => fm(f, t + [0, .12, .24, .36, .6, .78, .9, 1.02][i], i === 7 ? 0.7 : 0.16, 0.17, 2, 0.8, out).connect(echo)),
  };
  setInterval(tick, 40);
  return { wake, fx(n) { if (ac && ac.state === "running") { try { FX[n](ac.currentTime); } catch { /* a missed blip is fine */ } } }, play(n) { song = SONGS[n] || null; step = 0; next = 0; }, engine(v, on) { if (!ac) return; engine.frequency.setTargetAtTime(48 + v * 62, ac.currentTime, 0.05); engGain.gain.setTargetAtTime(on ? 0.05 : 0, ac.currentTime, 0.08); }, mute(m) { muted = m; if (ac) out.gain.value = m ? 0 : 0.5; }, get muted() { return muted; } };
})();
