/* Fireside. A close hearth with an open flue and rain outside the glass.
   Local Web Audio only. The sound button calls start() in its click handler. */
(function () {
  'use strict';

  const controls = { volume: 0.55, heat: 0.60, rain: 0, wind: 0 };
  const rate = 22050;
  const random = Math.random;
  const between = (a, b) => a + random() * (b - a);
  let scene = null;

  function smooth(param, value, now, time = 0.11) {
    param.cancelScheduledValues(now);
    param.setTargetAtTime(value, now, time);
  }

  // Overlap the ends of each texture so a wrap never sounds like a strike.
  function tape(ctx, seconds, fill) {
    const size = Math.ceil(rate * seconds), tail = 2205;
    const out = ctx.createBuffer(2, size, rate);
    for (let channel = 0; channel < 2; channel++) {
      const dst = out.getChannelData(channel);
      const raw = new Float32Array(size + tail);
      fill(raw, channel);
      for (let i = 0; i < tail; i++) {
        const angle = i / tail * Math.PI / 2;
        raw[i] = raw[i] * Math.sin(angle) + raw[size + i] * Math.cos(angle);
      }
      dst.set(raw.subarray(0, size));
    }
    return out;
  }

  // Slow billows, individual tongues of flame, then the rustle at their edges.
  function air(samples, flue) {
    let low = 0, mid = 0, edge = 0, power = 0.6, goal = 0.6, change = 0;
    const drag = flue ? 0.00016 : 0.0012;
    for (let i = 0; i < samples.length; i++) {
      if (i >= change) {
        change = i + rate * (flue ? between(0.35, 1.8) : between(0.045, 0.45));
        goal = flue ? between(0.1, 1.1) : between(0.48, 0.97);
      }
      power += drag * (goal - power);
      const n = random() * 2 - 1;
      edge += 0.43 * (n - edge);
      mid += (flue ? 0.106 : 0.085) * (edge - mid);
      low += (flue ? 0.049 : 0.065) * (mid - low);
      samples[i] = power * (flue ? 2.0 * low + 0.55 * (mid - low) : 2.5 * low + 0.1 * edge);
    }
  }

  // A single fleck has a woody body, a short noisy split, and a softer tail.
  // Its modes and decay vary even among the small replies to the same split.
  function fleck(dst, at, energy, length, pitch, bright) {
    const start = Math.round(at * rate), count = Math.ceil(length * rate);
    const a = Math.min(0.28, 0.0018 / length);
    const freq = pitch * 2 * Math.PI / rate;
    const loss = Math.exp(-5.2 / count);
    const ring = 2 * Math.cos(freq) * loss;
    let x = 0, prev = 0, y = 0, high = 0, decay = 1;
    for (let k = 0; k < count && start + k < dst.length; k++) {
      const n = random() * 2 - 1;
      high += bright * (n - high);
      const next = ring * x - loss * loss * prev + n * decay * freq * 0.052;
      prev = x;
      x = next;
      y += 0.72 * (high - y);
      const gate = Math.min(1, k / (count * a), (count - k) / (count * 0.18));
      dst[start + k] += gate * energy * (y * decay + x * 0.8);
      decay *= loss;
    }
  }

  function embers(samples) {
    for (let t = 0; t < samples.length / rate; t += between(0.012, 0.20)) {
      const energy = between(0.025, 0.24);
      const count = between(1, 8);
      for (let j = 0; j < count; j++) {
        fleck(samples, t + random() ** 2 * 0.15, energy * between(0.25, 1),
          between(0.01, 0.065), between(370, 1630), between(0.32, 0.82));
      }
    }
  }

  function rain(samples) {
    let mist = 0, glass = 0;
    for (let i = 0; i < samples.length; i++) {
      mist += 0.33 * (2 * random() - 1 - mist);
      glass += 0.18 * (mist - glass);
      samples[i] = glass * 0.82 + mist * 0.13;
    }
    for (let t = 0; t < samples.length / rate; t += between(0.002, 0.025)) {
      fleck(samples, t, 0.1 + 0.45 * random() ** 4, between(0.028, 0.095),
        between(350, 1350), between(0.35, 0.60));
    }
  }

  function makeScene(ctx) {
    function gain(value, dest) {
      const node = ctx.createGain();
      node.gain.value = value;
      node.connect(dest);
      return node;
    }
    function filter(type, hz, dest) {
      const node = ctx.createBiquadFilter();
      node.type = type;
      node.frequency.value = hz;
      node.Q.value = 0.56;
      node.connect(dest);
      return node;
    }
    const master = gain(0, ctx.destination);
    const bassCut = filter('highpass', 48, master);
    const room = filter('lowpass', 5300, bassCut);
    const hearth = gain(1, room);
    // Small room reflections. No feedback, no full-length convolution.
    const soft = filter('lowpass', 1450, room);
    for (const [time, level] of [[0.024, 0.13], [0.059, 0.081], [0.117, 0.05]]) {
      const delay = ctx.createDelay(0.15);
      delay.delayTime.value = time;
      hearth.connect(delay);
      delay.connect(gain(level, soft));
    }
    function layer(seconds, fill, dest) {
      const source = ctx.createBufferSource();
      source.buffer = tape(ctx, seconds, fill);
      source.loop = true;
      const level = gain(0, dest);
      source.connect(level);
      source.start(0, random() * seconds);
      return level.gain;
    }
    const s = {
      ctx, master: master.gain, hearth, layer, active: false, lastPop: -1,
      body: layer(9.13, a => air(a, false), hearth),
      coals: layer(17.47, embers, hearth),
      draft: null, glass: null,
      outdoor: filter('highpass', 175, room)
    };
    return s;
  }

  function apply(s) {
    const now = s.ctx.currentTime;
    const { volume, heat, rain: wet, wind } = controls;
    if (wet && !s.glass) s.glass = s.layer(11.59, rain, s.outdoor);
    if (wind && !s.draft) s.draft = s.layer(13.31, a => air(a, true), s.hearth);
    smooth(s.body, 0.07 + 0.37 * heat, now);
    smooth(s.coals, 0.25 + 0.96 * heat, now);
    if (s.glass) smooth(s.glass, wet * 0.54, now, 0.35);
    if (s.draft) smooth(s.draft, wind * 0.37, now, 0.4);
    smooth(s.master, volume, now, 0.065);
  }

  function split(s, added) {
    const { ctx } = s;
    const now = ctx.currentTime;
    if (ctx.state !== 'running' || !controls.volume || now - s.lastPop < 0.14) return;
    s.lastPop = now;
    const src = ctx.createBufferSource();
    const buf = ctx.createBuffer(1, rate, rate);
    const samples = buf.getChannelData(0);
    const size = added ? 1 : between(0.35, 0.94);
    fleck(samples, 0, 0.78 * size, between(0.075, 0.19), between(190, 630), 0.48);
    const count = added ? 13 : between(2, 8);
    for (let i = 0; i < count; i++) {
      fleck(samples, 0.008 + random() ** 2 * 0.71, size * between(0.12, 0.49),
        between(0.023, 0.099), between(325, 1490), between(0.3, 0.71));
    }
    const amp = ctx.createGain();
    amp.gain.value = 0.18 + 0.28 * controls.heat;
    src.buffer = buf;
    src.connect(amp);
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = between(-0.72, 0.72);
      amp.connect(pan);
      pan.connect(s.hearth);
    } else amp.connect(s.hearth);
    src.start();
  }

  function nextSplit(s) {
    const wait = (0.7 + 4.4 * random() ** 2) / (0.45 + controls.heat);
    s.tick = setTimeout(() => {
      if (s !== scene || !s.active) return;
      split(s, false);
      nextSplit(s);
    }, wait * 1000);
  }

  async function start() {
    if (!scene || scene.ctx.state === 'closed') {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) throw new Error('Audio is unavailable in this browser.');
      const ctx = new Context();
      try { scene = makeScene(ctx); }
      catch (error) { ctx.close().catch(() => {}); throw error; }
    }
    const s = scene;
    clearTimeout(s.sleep);
    s.active = true;
    try { await s.ctx.resume(); }
    catch (error) { if (scene === s) stop(); throw error; }
    if (scene !== s || !s.active) return false;
    apply(s);
    clearTimeout(s.tick);
    nextSplit(s);
    return true;
  }

  function stop() {
    const s = scene;
    if (!s || !s.active) return;
    s.active = false;
    clearTimeout(s.tick);
    smooth(s.master, 0, s.ctx.currentTime, 0.047);
    s.sleep = setTimeout(() => {
      if (scene !== s || s.active) return;
      scene = null;
      s.ctx.close().catch(() => {});
    }, 480);
  }

  function set(values = {}) {
    for (const key of Object.keys(controls)) {
      if (Number.isFinite(values[key])) controls[key] = Math.max(0, Math.min(1, values[key]));
    }
    if (scene && scene.active) apply(scene);
  }

  function pop() {
    if (scene && scene.active) split(scene, true);
  }

  window.hearthSound = Object.freeze({ start, set, stop, pop });
})();
