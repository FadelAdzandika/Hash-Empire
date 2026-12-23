// All sound is synthesized: filtered noise for air, cardboard and friction, decaying partials for struck metal and wood.
(() => {
  window.HESound = { create(ctx) {
    const R = Math.random, r = (a, b) => a + R() * (b - a), sr = ctx.sampleRate;
    const master = ctx.createGain(), comp = ctx.createDynamicsCompressor(), wet = ctx.createGain(), dry = ctx.createGain();
    comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .18; master.gain.value = .9;
    dry.connect(comp); wet.connect(comp); comp.connect(master).connect(ctx.destination);
    const buffer = (sec, fn) => { const n = sec * sr | 0, b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); fn(d, n); return b; };
    const white = buffer(2.3, (d, n) => { for (let i = 0; i < n; i++) d[i] = R() * 2 - 1; });
    const brown = buffer(3.7, (d, n) => { let v = 0; for (let i = 0; i < n; i++) { v = (v + (R() * 2 - 1) * .06) * .985; d[i] = v * 2.2; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); } });
    // room reverb, one impulse per place
    const conv = ctx.createConvolver(), send = ctx.createGain(); send.connect(conv).connect(wet);
    const room = i => { const len = [.28, .8, 2.1, 1.1][i], damp = [.55, .35, .22, .4][i]; const b = ctx.createBuffer(2, len * sr | 0, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let k = 0; k < d.length; k++) { const t = k / d.length; lp += ((R() * 2 - 1) - lp) * (1 - damp * t); d[k] = lp * Math.pow(1 - t, 3.2); } } conv.buffer = b; wet.gain.value = [.14, .24, .34, .22][i]; };
    const out = (pan, rev = 1) => { const p = ctx.createStereoPanner(); p.pan.value = pan || 0; p.connect(fx); if (rev) p.connect(fxs); return p; };
    const env = (g, t, a, d, v) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
    const fx = ctx.createGain(), fxs = ctx.createGain(); fx.gain.value = fxs.gain.value = 3.4; fx.connect(dry); fxs.connect(send);
    // filtered noise burst
    const air = (o) => { const t = ctx.currentTime + (o.t || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), a = o.a ?? .002; s.buffer = o.b || white; s.loop = true; s.playbackRate.value = o.rate || 1; f.type = o.type || 'bandpass'; f.frequency.setValueAtTime(o.f, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + a + o.d); f.Q.value = o.q ?? .8; env(g, t, a, o.d, o.v); s.connect(f).connect(g).connect(out(o.pan)); s.start(t, R() * 2); s.stop(t + a + o.d + .03); };
    // struck object: partials with their own decay
    const hit = (f, parts, v, t = 0, pan = 0) => { const t0 = ctx.currentTime + t, p = out(pan); for (const [m, a, d] of parts) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * m * r(.994, 1.006); env(g, t0, .0015, d, v * a); o.connect(g).connect(p); o.start(t0); o.stop(t0 + d + .03); } };
    const WOOD = [[1, 1, .09], [2.4, .4, .05], [4.1, .18, .03]], STEEL = [[1, .6, .16], [2.76, .5, .12], [5.4, .35, .07], [8.9, .16, .04]], BELL = [[1, .8, 1.5], [2, .35, .9], [2.98, .22, .55], [5.1, .08, .25]], COIN = [[1, .7, .16], [1.52, .5, .12], [2.31, .32, .07]];
    const glide = (f, to, d, v, t = 0, type = 'sine') => { const t0 = ctx.currentTime + t, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(to, t0 + d); env(g, t0, .004, d, v); o.connect(g).connect(out(0)); o.start(t0); o.stop(t0 + d + .03); };

    // ---- continuous bed: fans, mains hum, room tone
    const loop = (b, rate) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; s.start(0, R()); return s; };
    const fanPan = ctx.createStereoPanner(), fanG = ctx.createGain(), wash = ctx.createBiquadFilter(), bladeA = ctx.createBiquadFilter(), bladeB = ctx.createBiquadFilter(), gW = ctx.createGain(), gA = ctx.createGain(), gB = ctx.createGain(), n1 = loop(white, .83), n2 = loop(brown, 1);
    fanG.gain.value = 0; wash.type = 'lowpass'; wash.frequency.value = 900; wash.Q.value = .3; bladeA.type = bladeB.type = 'bandpass'; bladeA.Q.value = 11; bladeB.Q.value = 14; gW.gain.value = .22; gA.gain.value = .85; gB.gain.value = .5;
    n1.connect(wash).connect(gW).connect(fanG); n1.connect(bladeA).connect(gA).connect(fanG); n1.connect(bladeB).connect(gB).connect(fanG); fanG.connect(fanPan).connect(dry);
    const mains = ctx.createGain(); mains.gain.value = 0; for (const [f, v] of [[60, .5], [120, .8], [180, .16]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = v; o.connect(g).connect(mains); o.start(); } mains.connect(dry);
    const tone = ctx.createGain(), tf = ctx.createBiquadFilter(); tf.type = 'lowpass'; tf.frequency.value = 260; tone.gain.value = .02; n2.connect(tf).connect(tone).connect(dry);
    const ease = (p, v, k = .12) => p.setTargetAtTime(v, ctx.currentTime, k);

    let off = false, vol = 1; const me = {
      mute: m => { off = m; ease(master.gain, off ? 0 : .9 * vol, .02); }, volume: v => { vol = v * v; ease(master.gain, off ? 0 : .9 * vol, .02); }, room,
      // near: cards weighted by distance; speed: 0 stopped, 1 normal, 2 overclocked
      bed({ cards, near, pan, speed, place, muffled }) {
        const load = Math.log2(1 + near) * .03 + cards * .0006;
        ease(fanG.gain, Math.min(.6, load * 3.2) * Math.min(1.5, .1 + speed) * (muffled ? .5 : 1) * (speed < .02 ? 0 : 1)); ease(fanPan.pan, Math.max(-.7, Math.min(.7, pan)), .1);
        ease(wash.frequency, (420 + 620 * speed) * (muffled ? .5 : 1), .15); ease(bladeA.frequency, 90 + 165 * speed, .15); ease(bladeB.frequency, 178 + 334 * speed, .15);
        ease(mains.gain, speed > .3 ? Math.min(.02, .003 + near * .0005) * (speed > 1.3 ? 1.7 : 1) : 0, .1); ease(tone.gain, [.02, .035, .07, .035][place], .3);
      },
      step(place, side) { const f = [150, 105, 95, 125][place] * r(.9, 1.12); air({ f, q: 1, d: .07, v: .85, type: 'lowpass', pan: side * .12 }); air({ f: [900, 2300, 2600, 1300][place] * r(.8, 1.2), q: .7, d: .035, v: .1, pan: side * .12, t: .012 }); if (!place && R() < .08) glide(r(240, 330), r(300, 380), .12, .014, .05, 'triangle'); },
      ui() { air({ f: 2600, q: 1.4, d: .014, v: .38 }); hit(1450, [[1, 1, .012]], .08); air({ f: 1900, q: 1.4, d: .01, v: .18, t: .055 }); },
      buy() { me.ui(); for (let i = 0; i < 2; i++) hit(r(2500, 3000) * (1 + i * .3), COIN, .035, .07 + i * .06); },
      no() { hit(135, WOOD, .3); hit(118, WOOD, .22, .11); },
      sit() { air({ f: 420, d: .16, v: .1, a: .05 }); hit(170, WOOD, .06, .1); },
      rip() { for (let i = 0; i < 9; i++) air({ f: r(1700, 4200), q: 1.1, d: r(.012, .04), v: r(.08, .2), t: i * .016 + R() * .008 }); air({ f: 520, to: 1100, d: .13, v: .16, a: .03, t: .17 }); air({ f: 210, d: .1, v: .28, type: 'lowpass', t: .2 }); },
      thud(k = 1, t = 0) { air({ f: 170, type: 'lowpass', d: .16, v: .75 * k, t }); hit(74, [[1, 1, .15], [1.7, .4, .08]], .4 * k, t); air({ f: 850, d: .06, v: .13 * k, t: t + .008 }); },
      bell() { hit(740, BELL, .13); hit(587, BELL, .13, .42); },
      slide() { air({ f: 1500, to: 3400, q: 1.6, d: .11, a: .05, v: .2 }); },
      // card seating into the slot: rails, latch, board resonance
      seat(tier, gold) { const p = r(.96, 1.05); air({ f: 3300 * p, q: 2.2, d: .012, v: .42 }); hit(1250 * p, STEEL, .06); hit(205 * p, WOOD, .34, .004); air({ f: 2100 * p, q: 3, d: .016, v: .3, t: .038 }); hit(1720 * p, STEEL, .035, .038); me.spin(tier); if (gold) [0, .07, .15].forEach((t, i) => hit([1319, 1661, 1976][i], BELL, .035, .16 + t)); },
      // plug pushed home: scrape, contact click, a small snap of current
      plug() { air({ f: 1100, to: 2300, q: 1.2, d: .07, a: .02, v: .22 }); air({ f: 2900, q: 2, d: .014, v: .6, t: .08 }); hit(185, WOOD, .42, .082); hit(960, STEEL, .07, .084); for (let i = 0; i < 4; i++) air({ f: r(3500, 7000), d: r(.006, .014), v: r(.08, .2), t: .1 + R() * .09 }); },
      boot() { glide(48, 122, 1.1, .1, .05, 'triangle'); for (let i = 0; i < 6; i++) { hit(620 + i * 95, [[1, 1, .05], [2, .2, .03]], .07, .24 + i * .13); me.spinAt(i, .2 + i * .13); } },
      spinAt(i, t) { const f = 160 + i * 9; air({ f: f * .5, to: f * 2, q: 5, a: .25, d: .5, v: .16, t }); },
      tick(i) { hit(520 * Math.pow(1.122, i), BELL, .1); air({ f: 2600, q: 1.4, d: .012, v: .25 }); },
      spin(tier = 1) { const f = 150 + tier * 22; air({ f: f * .5, to: f * 2.1, q: 5, a: .28, d: .5, v: .22, t: .1 }); air({ f: 380, to: 1500, q: .7, a: .3, d: .42, v: .035, t: .1 }); },
      coins(n) { for (let i = 0; i < Math.min(14, n); i++) hit(r(2300, 4300), COIN, r(.02, .05), i * r(.024, .046) + (i > 5 ? .04 : 0), r(-.3, .3)); air({ f: 300, d: .09, v: .14, type: 'lowpass' }); },
      trip() { air({ f: 1900, q: 1.2, d: .03, v: .8 }); hit(130, STEEL, .38); me.thud(.8, .01); glide(220, 34, 1.5, .09, .03, 'triangle'); },
      reset() { hit(155, STEEL, .3); air({ f: 1500, q: 1.3, d: .025, v: .6 }); me.thud(.45, .02); glide(42, 118, .8, .05, .1, 'triangle'); },
      purr() { for (let i = 0; i < 26; i++) air({ f: i % 2 ? 150 : 120, type: 'lowpass', d: .035, a: .012, v: .5 * Math.sin((i + 1) / 27 * Math.PI), t: i * .042 }); },
      meow() { glide(560, 880, .13, .035, 0, 'triangle'); glide(880, 520, .26, .035, .12, 'triangle'); air({ f: 1600, to: 1100, q: 3, d: .3, a: .05, v: .05 }); },
      alarm() { for (let i = 0; i < 2; i++) { air({ f: 3100, q: 9, d: .07, v: .3, t: i * .16 }); hit(1040, [[1, 1, .09], [2, .3, .06]], .07, i * .16); } for (let i = 0; i < 6; i++) air({ f: r(2500, 6000), d: r(.008, .02), v: r(.06, .16), t: .3 + R() * .5 }); },
      spray(d) { air({ f: 5200, q: .5, a: .03, d, v: .2 }); air({ f: 1300, q: .6, a: .05, d, v: .05 }); },
      hiss() { air({ f: 3800, to: 900, q: .5, d: .5, v: .1 }); },
      boom() { me.thud(1.2); air({ f: 900, to: 90, type: 'lowpass', d: .9, v: .6 }); for (let i = 0; i < 12; i++) air({ f: r(1800, 6000), d: r(.01, .03), v: r(.05, .18), t: R() * .6 }); },
      goal() { [523, 784].forEach((f, i) => hit(f, BELL, .075, i * .12)); },
      big() { [392, 494, 587, 784].forEach((f, i) => hit(f, BELL, .08, i * .13)); },
      win() { [262, 330, 392, 523, 659, 784].forEach((f, i) => hit(f, BELL, .08, i * .16)); },
      rally() { [587, 659, 784].forEach((f, i) => hit(f, BELL, .055, i * .1)); },
      crash() { [494, 415, 330].forEach((f, i) => hit(f, BELL, .055, i * .15)); },
      build() { [0, .13, .22].forEach((t, i) => { hit([310, 260, 180][i], STEEL, .16, t); air({ f: 1400, d: .02, v: .2, t }); }); me.thud(.7, .3); },
      // outside: a bird by day, a cricket by night
      chirp(day) { const p = r(-.7, .7); if (day) { const f = r(2300, 3300), n = 2 + R() * 3 | 0; for (let i = 0; i < n; i++) glide(f * r(.95, 1.1), f * r(1.15, 1.35), .06, .012, i * r(.09, .13)); } else for (let i = 0; i < 9; i++) air({ f: 4300, q: 30, d: .018, a: .006, v: .1, t: i * .045 + (i / 3 | 0) * .12, pan: p }); },
      door() { air({ f: 300, type: 'lowpass', d: .3, a: .06, v: .4 }); hit(120, WOOD, .3, .05); hit(260, STEEL, .06, .3); },
      flip() { air({ f: 1300, to: 2600, q: .8, d: .07, a: .02, v: .2 }); hit(900, WOOD, .05, .07); },
      drive() { me.thud(.6); air({ b: brown, f: 260, type: 'lowpass', a: .15, d: 1.1, v: .12 }); }
    };
    room(0); return me;
  } };
})();
