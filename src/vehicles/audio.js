// Synthetic engine, latch and two-tone horn; no network fetches or sample licences.
export function engineSpeed(car, throttle, dt, model) {
  const m5 = model === "m5",
    cla = model === "cla" || model === true;
  const speed = Math.abs(car.v) * 3.6;
  const gear = m5
    ? [54, 86, 119, 151, 181, 211, 239].filter((v) => speed >= v).length
    : Math.min(5, Math.floor(Math.round(speed) / 34));
  const load = car.braking ? 0 : Math.abs(throttle);
  const target = Math.min(
    m5 ? 7200 : cla ? 6600 : 4800,
    Math.max(
      cla ? 760 : 820,
      speed *
        (m5
          ? [121, 77, 56, 44, 37, 32, 28, 25]
          : cla
            ? [142, 84, 57, 44, 35, 27]
            : [102, 58, 41, 32, 26, 22])[gear],
    ) +
      load * (m5 ? 540 : cla ? 650 : 375),
  );
  car.rpm =
    (car.rpm || 820) + (target - (car.rpm || 820)) * (1 - Math.exp(-dt * 9));
  return load;
}

export function vehicleAudio() {
  let ctx,
    master,
    noise,
    engine,
    horn,
    muted = false,
    blocked = false;
  function volume() {
    if (master)
      master.gain.setTargetAtTime(
        muted || blocked || document.hidden ? 0 : 0.56,
        ctx.currentTime,
        0.018,
      );
  }
  function unlock() {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    if (!ctx) {
      ctx = new Context();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      volume();
    }
    if (ctx.state === "suspended" || ctx.state === "interrupted")
      ctx.resume().catch(() => {});
  }
  function channel(level = 0) {
    const g = ctx.createGain();
    g.gain.value = level;
    g.connect(master);
    return g;
  }
  function filter(out, freq, type = "lowpass") {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.connect(out);
    return f;
  }
  function oscillator(out, freq, type = "sine") {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.connect(out);
    return o;
  }
  function hiss(out) {
    const n = ctx.createBufferSource();
    n.buffer = noise;
    n.loop = true;
    n.connect(out);
    return n;
  }
  // Short attack + resonant decay, with separate impacts for the latch and seal.
  function hit(delay, duration, level, freq, end) {
    const g = channel(),
      t = ctx.currentTime + delay;
    const source = end
      ? oscillator(g, freq)
      : hiss(filter(g, freq, "bandpass"));
    if (end) source.frequency.exponentialRampToValueAtTime(end, t + duration);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    source.start(t);
    source.stop(t + duration + 0.01);
  }
  function door(closing) {
    if (!ctx) return;
    if (closing) {
      hit(0, 0.18, 0.51, 410);
      hit(0.009, 0.28, 0.65, 151, 47);
      hit(0.041, 0.102, 0.36, 1760);
      hit(0.084, 0.164, 0.24, 95, 51);
    } else {
      hit(0, 0.078, 0.32, 2600);
      hit(0.055, 0.14, 0.35, 740);
      hit(0.069, 0.175, 0.29, 207, 93);
      hit(0.14, 0.32, 0.095, 340);
    }
  }
  function fade(bus) {
    if (!bus) return;
    bus.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.022);
    for (const node of bus.nodes) node.stop(ctx.currentTime + 0.16);
  }
  function honk(on) {
    if (!ctx || on === !!horn) return;
    if (!on) {
      fade(horn);
      horn = null;
      return;
    }
    const gain = channel(),
      tone = filter(gain, 1820);
    const nodes = [397, 504].map((f) => oscillator(tone, f, "sawtooth"));
    for (const node of nodes) node.start();
    gain.gain.setTargetAtTime(0.195, ctx.currentTime, 0.009);
    horn = { gain, nodes };
  }
  function start(model) {
    const m5 = model === "m5",
      cla = model === "cla" || model === true;
    if (!ctx || engine) return;
    for (let i = 0; i < 4; i++) hit(0.065 + i * 0.052, 0.105, 0.16, 154, 81);
    hit(0.045, 0.36, 0.18, 1120);
    const gain = channel(),
      body = filter(gain, 530);
    const pulse = oscillator(body, 31);
    // Combustion pulses at twice crankshaft frequency, with weaker half-order vibration.
    const harmonics = new Float32Array(
      m5
        ? [
            0, 0.32, 0.55, 0.27, 1, 0.12, 0.27, 0.15, 0.55, 0.17, 0.11, 0.08,
            0.2,
          ]
        : cla
          ? [0, 0.07, 0.91, 0.11, 0.64, 0.12, 0.28, 0.19, 0.23, 0.08, 0.05]
          : [
              0, 0.23, 0.86, 0.62, 0.48, 0.38, 0.21, 0.28, 0.15, 0.12, 0.07,
              0.08, 0.04,
            ],
    );
    pulse.setPeriodicWave(
      ctx.createPeriodicWave(new Float32Array(harmonics.length), harmonics),
    );
    const wind = channel(),
      road = hiss(filter(wind, 580));
    pulse.start();
    road.start();
    engine = {
      gain,
      nodes: [pulse],
      pulse,
      body,
      wind,
      road,
      m5,
      cla,
      ignition: ctx.currentTime + 0.2,
    };
  }
  function update(car, load, cockpit) {
    if (!engine) return;
    const t = ctx.currentTime;
    if (t < engine.ignition) return;
    const rpm = car.rpm || 820;
    const rev = rpm / (engine.m5 ? 7200 : engine.cla ? 6600 : 4800);
    const surge = Math.max(0, 1 - (t - engine.ignition) * 2.6);
    engine.pulse.frequency.setTargetAtTime(
      (rpm +
        surge * (engine.m5 ? 1250 : engine.cla ? 990 : 530) +
        10 * Math.sin(t * 16)) /
        30,
      t,
      0.042,
    );
    engine.body.frequency.setTargetAtTime(
      (cockpit ? 315 : 550) + rev * 465 + load * 320,
      t,
      0.07,
    );
    engine.gain.gain.setTargetAtTime(
      (0.11 + 0.132 * rev + 0.085 * load + 0.08 * surge) * (cockpit ? 0.8 : 1),
      t,
      0.062,
    );
    engine.wind.gain.setTargetAtTime(
      Math.min(0.31, Math.abs(car.v) * 0.0055) * (cockpit ? 0.65 : 1),
      t,
      0.13,
    );
  }
  function stop() {
    honk(false);
    if (!engine) return;
    fade(engine);
    fade({ gain: engine.wind, nodes: [engine.road] });
    engine = null;
    hit(0, 0.24, 0.125, 105, 37);
  }
  function pause(v) {
    blocked = v;
    if (v) honk(false);
    volume();
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) honk(false);
    volume();
  });
  return {
    unlock,
    start,
    update,
    stop,
    door,
    honk,
    pause,
    toggle() {
      muted = !muted;
      volume();
      return muted;
    },
  };
}
