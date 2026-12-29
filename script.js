const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

let width = 0;
let height = 0;

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  width = Math.max(1, Math.floor(rect.width));
  height = Math.max(1, Math.floor(rect.height));

  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

// ---------- Procedural Volcanic Sound Effects (Web Audio API) ----------
let audioCtx = null;

function ensureAudio() {
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, endFreq, duration, type = "sine", volume = 0.08) {
  const ctxAudio = ensureAudio();
  if (!ctxAudio) return;
  const now = ctxAudio.currentTime;
  const osc = ctxAudio.createOscillator();
  const gain = ctxAudio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctxAudio.destination);
  osc.start(now);
  osc.stop(now + duration);
}

const soundFX = {
  jump: () => playTone(180, 340, 0.12, "triangle", 0.06),
  orb: () => playTone(520, 880, 0.18, "sine", 0.08),
  valve: () => playTone(260, 110, 0.22, "sawtooth", 0.04),
  bridgeActivate: () => playTone(280, 660, 0.28, "triangle", 0.07),
  victory: () => {
    playTone(440, 554, 0.18, "triangle", 0.08);
    setTimeout(() => playTone(554, 659, 0.24, "triangle", 0.08), 140);
  },
  gameOver: () => playTone(160, 55, 0.35, "sawtooth", 0.07),
};

// Rising glowing particles (embers/sparks)
const embers = Array.from({ length: 48 }, (_, i) => ({
  x: ((i * 73) % 1000) / 1000,
  y: Math.random(),
  radius: 1.2 + Math.random() * 2.4,
  speed: 0.035 + Math.random() * 0.09,
  drift: (Math.random() - 0.5) * 0.04,
  alpha: 0.35 + Math.random() * 0.6,
  phase: Math.random() * Math.PI * 2,
}));

// Falling volcanic dust and ash
const ashDust = Array.from({ length: 44 }, (_, i) => ({
  x: ((i * 131) % 1000) / 1000,
  y: Math.random(),
  size: 1 + Math.random() * 2.1,
  speed: 0.015 + Math.random() * 0.035,
  sway: 0.006 + Math.random() * 0.012,
  phase: Math.random() * Math.PI * 2,
  alpha: 0.14 + Math.random() * 0.24,
}));

// Animated lava flows cascading from shafts into the main lava pool
const lavaFlows = [
  { x: 0.172, w: 0.018, top: 0.14, speed: 0.85, phase: 0.4 },
  { x: 0.468, w: 0.026, top: 0.1, speed: 1.05, phase: 2.1 },
  { x: 0.775, w: 0.02, top: 0.12, speed: 0.9, phase: 4.0 },
];

// Vertical shafts in the basalt cavern (normalized x, width, depth)
const shafts = [
  { x: 0.14, w: 0.075, top: 0, bottom: 0.88, glow: 0.24 },
  { x: 0.42, w: 0.11, top: 0, bottom: 0.9, glow: 0.32 },
  { x: 0.74, w: 0.085, top: 0, bottom: 0.86, glow: 0.22 },
  { x: 0.89, w: 0.055, top: 0, bottom: 0.82, glow: 0.16 },
];

// Basalt rock columns framing the background and midground
const basaltColumns = [
  { x: 0.0, w: 0.08, top: 0.0, h: 1.0, shade: "#161113" },
  { x: 0.07, w: 0.055, top: 0.12, h: 0.88, shade: "#1d1517" },
  { x: 0.23, w: 0.06, top: 0.0, h: 0.42, shade: "#191214" },
  { x: 0.28, w: 0.05, top: 0.0, h: 0.28, shade: "#22181a" },
  { x: 0.56, w: 0.065, top: 0.0, h: 0.36, shade: "#1a1315" },
  { x: 0.62, w: 0.05, top: 0.0, h: 0.25, shade: "#23191b" },
  { x: 0.83, w: 0.055, top: 0.0, h: 0.52, shade: "#1a1314" },
  { x: 0.94, w: 0.07, top: 0.0, h: 1.0, shade: "#140f11" },
];

function drawCavernBackdrop(time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 1.4);
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, "#0b080a");
  bg.addColorStop(0.32, "#190f12");
  bg.addColorStop(0.65, "#2d1410");
  bg.addColorStop(0.84, `rgba(92, 26, 12, ${0.95 + pulse * 0.05})`);
  bg.addColorStop(1, "#c4380c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Distant ambient lava haze
  const haze = ctx.createRadialGradient(
    width * 0.5,
    height * 0.92,
    height * 0.05,
    width * 0.5,
    height * 0.82,
    width * 0.62
  );
  haze.addColorStop(0, `rgba(255, 118, 28, ${0.26 + pulse * 0.08})`);
  haze.addColorStop(0.45, "rgba(180, 48, 12, 0.14)");
  haze.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, width, height);
}

function drawVerticalShafts(time) {
  for (let i = 0; i < shafts.length; i++) {
    const s = shafts[i];
    const x = s.x * width;
    const w = s.w * width;
    const yTop = s.top * height;
    const yBot = s.bottom * height;
    const shimmer = 0.85 + 0.15 * Math.sin(time * 1.2 + i * 1.7);

    // Recessed vertical chimney body
    const shaftGrad = ctx.createLinearGradient(x, yTop, x + w, yTop);
    shaftGrad.addColorStop(0, "rgba(8, 5, 7, 0.92)");
    shaftGrad.addColorStop(0.25, "rgba(26, 12, 12, 0.72)");
    shaftGrad.addColorStop(0.5, "rgba(68, 24, 14, 0.5)");
    shaftGrad.addColorStop(0.75, "rgba(26, 12, 12, 0.72)");
    shaftGrad.addColorStop(1, "rgba(8, 5, 7, 0.92)");
    ctx.fillStyle = shaftGrad;
    ctx.fillRect(x, yTop, w, yBot - yTop);

    // Soft heat glow rising up inside the shaft
    const glowGrad = ctx.createLinearGradient(0, yBot, 0, yTop);
    glowGrad.addColorStop(0, `rgba(255, 120, 30, ${s.glow * shimmer})`);
    glowGrad.addColorStop(0.45, `rgba(200, 62, 16, ${s.glow * 0.45 * shimmer})`);
    glowGrad.addColorStop(1, "rgba(255, 90, 20, 0)");
    ctx.fillStyle = glowGrad;
    ctx.fillRect(x + w * 0.08, yTop, w * 0.84, yBot - yTop);

    // Vertical rock rim highlights
    ctx.fillStyle = "rgba(255, 130, 50, 0.1)";
    ctx.fillRect(x, yTop, 2, yBot - yTop);
    ctx.fillRect(x + w - 2, yTop, 2, yBot - yTop);
  }
}

function drawBasaltColumns() {
  for (const col of basaltColumns) {
    const x = col.x * width;
    const w = col.w * width;
    const y = col.top * height;
    const h = col.h * height;

    // Column face
    ctx.fillStyle = col.shade;
    ctx.fillRect(x, y, w, h);

    // Beveled basalt facet highlight
    const facet = ctx.createLinearGradient(x, y, x + w, y);
    facet.addColorStop(0, "rgba(255, 140, 75, 0.12)");
    facet.addColorStop(0.18, "rgba(255, 120, 60, 0.03)");
    facet.addColorStop(0.85, "rgba(0, 0, 0, 0.25)");
    facet.addColorStop(1, "rgba(255, 100, 40, 0.08)");
    ctx.fillStyle = facet;
    ctx.fillRect(x, y, w, h);

    // Horizontal basalt fracture lines
    ctx.strokeStyle = "rgba(5, 3, 4, 0.55)";
    ctx.lineWidth = 1.5;
    const step = 38;
    for (let fy = y + step; fy < y + h - 8; fy += step) {
      ctx.beginPath();
      ctx.moveTo(x, fy);
      ctx.lineTo(x + w * 0.5, fy + 4);
      ctx.lineTo(x + w, fy - 2);
      ctx.stroke();
    }
  }
}

function drawCavernCeilingAndWalls() {
  // Jagged basalt ceiling overhang
  ctx.fillStyle = "#100b0d";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width, 0);
  ctx.lineTo(width, height * 0.13);
  const ceilingPoints = [
    [0.92, 0.09],
    [0.85, 0.16],
    [0.78, 0.07],
    [0.71, 0.14],
    [0.64, 0.11],
    [0.57, 0.19],
    [0.49, 0.08],
    [0.42, 0.13],
    [0.34, 0.1],
    [0.27, 0.18],
    [0.19, 0.08],
    [0.11, 0.15],
    [0.04, 0.11],
    [0, 0.17],
  ];
  for (const [px, py] of ceilingPoints) {
    ctx.lineTo(px * width, py * height);
  }
  ctx.closePath();
  ctx.fill();

  // Warm rim light on underside of ceiling
  ctx.strokeStyle = "rgba(255, 110, 40, 0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width, height * 0.13);
  for (const [px, py] of ceilingPoints) {
    ctx.lineTo(px * width, py * height);
  }
  ctx.stroke();
}

function drawBasaltRocks() {
  // Foreground basalt rock ledges jutting into the lava tube
  const rocks = [
    [
      [0, 0.87],
      [0.11, 0.79],
      [0.22, 0.83],
      [0.29, 0.91],
      [0, 0.93],
    ],
    [
      [0.35, 0.92],
      [0.43, 0.86],
      [0.52, 0.87],
      [0.58, 0.93],
    ],
    [
      [0.68, 0.92],
      [0.77, 0.82],
      [0.88, 0.78],
      [1, 0.82],
      [1, 0.94],
    ],
  ];

  for (const poly of rocks) {
    ctx.fillStyle = "#171012";
    ctx.beginPath();
    ctx.moveTo(poly[0][0] * width, poly[0][1] * height);
    for (let i = 1; i < poly.length; i++) {
      ctx.lineTo(poly[i][0] * width, poly[i][1] * height);
    }
    ctx.closePath();
    ctx.fill();

    // Molten orange edge reflection on rock tops
    ctx.strokeStyle = "rgba(255, 128, 42, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(poly[0][0] * width, poly[0][1] * height);
    for (let i = 1; i < poly.length - 1; i++) {
      ctx.lineTo(poly[i][0] * width, poly[i][1] * height);
    }
    ctx.stroke();
  }
}

function drawGlowingLava(time) {
  const lavaTop = height * 0.87;
  const lavaGrad = ctx.createLinearGradient(0, lavaTop, 0, height);
  lavaGrad.addColorStop(0, "#ffaa2b");
  lavaGrad.addColorStop(0.28, "#ff5e12");
  lavaGrad.addColorStop(0.7, "#c92408");
  lavaGrad.addColorStop(1, "#6b0f04");

  ctx.fillStyle = lavaGrad;
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, lavaTop);
  for (let x = 0; x <= width; x += 24) {
    const wave =
      Math.sin(x * 0.015 + time * 1.8) * 3.5 +
      Math.cos(x * 0.032 - time * 1.2) * 2;
    ctx.lineTo(x, lavaTop + wave);
  }
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();

  // Bright molten surface ripples
  ctx.strokeStyle = "rgba(255, 224, 120, 0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= width; x += 20) {
    const wave = Math.sin(x * 0.02 + time * 2.1) * 2.5;
    if (x === 0) ctx.moveTo(x, lavaTop + 10 + wave);
    else ctx.lineTo(x, lavaTop + 10 + wave);
  }
  ctx.stroke();

  // Darker cooled basalt crust patches floating on lava
  ctx.fillStyle = "rgba(38, 12, 8, 0.45)";
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 0.21 + time * 0.012) % 1.15 - 0.08) * width;
    const cy = lavaTop + 26 + (i % 3) * 14;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 36 + (i % 2) * 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLavaFlows(time) {
  const lavaTop = height * 0.87;

  for (const flow of lavaFlows) {
    const x = flow.x * width;
    const w = flow.w * width;
    const yStart = flow.top * height;
    const flowH = lavaTop - yStart + 6;

    // Outer molten stream
    const streamGrad = ctx.createLinearGradient(x, yStart, x + w, yStart);
    streamGrad.addColorStop(0, "rgba(180, 32, 6, 0.25)");
    streamGrad.addColorStop(0.25, "rgba(255, 92, 16, 0.88)");
    streamGrad.addColorStop(0.5, "rgba(255, 198, 72, 0.96)");
    streamGrad.addColorStop(0.75, "rgba(255, 92, 16, 0.88)");
    streamGrad.addColorStop(1, "rgba(180, 32, 6, 0.25)");

    ctx.fillStyle = streamGrad;
    ctx.fillRect(x, yStart, w, flowH);

    // Animated falling magma streaks inside the stream
    const streakCount = 5;
    for (let i = 0; i < streakCount; i++) {
      const progress = (time * flow.speed * 0.55 + flow.phase + i / streakCount) % 1;
      const sy = yStart + progress * (flowH - 26);
      const sw = Math.max(2, w * 0.28);
      const sx = x + w * 0.5 - sw / 2 + Math.sin(time * 3 + i * 2) * (w * 0.14);

      ctx.fillStyle = `rgba(255, 240, 175, ${0.4 + Math.sin(progress * Math.PI) * 0.45})`;
      ctx.fillRect(sx, sy, sw, 18 + (i % 2) * 10);
    }

    // Splash glow where the lava flow meets the pool
    const splashPulse = 0.85 + 0.15 * Math.sin(time * 5 + flow.phase);
    const splash = ctx.createRadialGradient(
      x + w * 0.5,
      lavaTop,
      2,
      x + w * 0.5,
      lavaTop,
      w * 2.6 * splashPulse
    );
    splash.addColorStop(0, "rgba(255, 230, 130, 0.7)");
    splash.addColorStop(0.45, "rgba(255, 102, 24, 0.35)");
    splash.addColorStop(1, "rgba(255, 60, 0, 0)");
    ctx.fillStyle = splash;
    ctx.beginPath();
    ctx.arc(x + w * 0.5, lavaTop, w * 2.6 * splashPulse, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawEmbers(dt, time) {
  for (const ember of embers) {
    ember.y -= ember.speed * dt;
    ember.x += (ember.drift + Math.sin(time * 2 + ember.phase) * 0.008) * dt;

    if (ember.y < -0.05) {
      ember.y = 0.9;
      ember.x = Math.random();
    }
    if (ember.x < -0.05) ember.x = 1.05;
    if (ember.x > 1.05) ember.x = -0.05;

    const px = ember.x * width;
    const py = ember.y * height;
    const flicker = 0.72 + 0.28 * Math.sin(time * 6 + ember.phase);
    const a = ember.alpha * flicker;

    // Soft glowing halo
    ctx.beginPath();
    ctx.arc(px, py, ember.radius * 3.2, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 118, 32, ${a * 0.28})`;
    ctx.fill();

    // Hot ember core
    ctx.beginPath();
    ctx.arc(px, py, ember.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 212, 115, ${a})`;
    ctx.fill();
  }
}

function drawFallingDust(dt, time) {
  for (const d of ashDust) {
    d.y += d.speed * dt;
    d.x += Math.sin(time * 1.1 + d.phase) * d.sway * dt;

    if (d.y > 1.02) {
      d.y = -0.03;
      d.x = Math.random();
    }
    if (d.x < -0.05) d.x = 1.05;
    if (d.x > 1.05) d.x = -0.05;

    const px = d.x * width;
    const py = d.y * height;
    // Dust catches warmer light closer to the lava pool
    const warmth = Math.min(1, Math.max(0, d.y));
    const r = Math.round(130 + warmth * 115);
    const g = Math.round(108 + warmth * 38);
    const b = Math.round(104 - warmth * 40);

    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${d.alpha})`;
    ctx.fillRect(px, py, d.size, d.size);
  }
}

function drawVolcanicLighting(time) {
  const flicker = 0.9 + 0.1 * Math.sin(time * 3.4) * Math.cos(time * 1.9);

  // Additive-style flickering warm light pools around each lava cascade
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  for (const flow of lavaFlows) {
    const lx = (flow.x + flow.w * 0.5) * width;
    const ly = height * 0.58;
    const light = ctx.createRadialGradient(lx, ly, 10, lx, ly, width * 0.22 * flicker);
    light.addColorStop(0, "rgba(255, 110, 32, 0.18)");
    light.addColorStop(0.55, "rgba(180, 46, 12, 0.08)");
    light.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();

  // Enhanced molten lava glow band rising above the surface
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const bandGrad = ctx.createLinearGradient(0, height * 0.68, 0, height * 0.92);
  bandGrad.addColorStop(0, "rgba(255, 95, 20, 0)");
  bandGrad.addColorStop(0.65, `rgba(255, 110, 28, ${0.14 * flicker})`);
  bandGrad.addColorStop(1, `rgba(255, 165, 55, ${0.3 * flicker})`);
  ctx.fillStyle = bandGrad;
  ctx.fillRect(0, height * 0.68, width, height * 0.26);
  ctx.restore();

  // Deep cavern vignette for dramatic contrast
  const vignette = ctx.createRadialGradient(
    width * 0.5,
    height * 0.52,
    Math.min(width, height) * 0.28,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.72
  );
  vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
  vignette.addColorStop(1, "rgba(5, 2, 3, 0.55)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

// ---------- Cycling Basalt Vents (Active in Level 2+) ----------
const basaltVents = [
  { x: 0.34, w: 0.048, cycle: 6.0, phase: 0.0, state: "CRUSTED", progress: 0 },
  { x: 0.56, w: 0.052, cycle: 5.5, phase: 2.4, state: "CRUSTED", progress: 0 },
  { x: 0.81, w: 0.046, cycle: 6.5, phase: 4.1, state: "CRUSTED", progress: 0 },
];

function updateBasaltVents(time) {
  const active = gameState.level >= 2;
  for (const v of basaltVents) {
    if (!active) {
      v.state = "CRUSTED";
      v.progress = 0;
      continue;
    }
    const t = ((time + v.phase) % v.cycle) / v.cycle;
    if (t < 0.52) {
      v.state = "CRUSTED";
      v.progress = t / 0.52;
    } else if (t < 0.74) {
      v.state = "CRACKING";
      v.progress = (t - 0.52) / 0.22;
    } else {
      v.state = "ERUPTING";
      v.progress = (t - 0.74) / 0.26;
    }
  }
}

function getVentPlumeRect(v) {
  const vw = Math.max(28, v.w * width);
  const vx = v.x * width;
  const baseY = height * 0.87;
  const plumeH = v.state === "ERUPTING" ? height * 0.54 * Math.min(1, Math.sin(v.progress * Math.PI) * 1.6) : 0;
  return {
    x: vx + vw * 0.14,
    y: baseY - plumeH,
    w: vw * 0.72,
    h: plumeH,
  };
}

function drawBasaltVents(time) {
  const baseY = height * 0.87;

  ctx.save();
  for (const v of basaltVents) {
    const vw = Math.max(28, v.w * width);
    const vx = v.x * width;
    const nozzleH = 18;

    // Basalt vent mound
    ctx.fillStyle = "#191112";
    ctx.strokeStyle = "rgba(255, 118, 42, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(vx - 8, baseY + 6);
    ctx.lineTo(vx + 4, baseY - nozzleH);
    ctx.lineTo(vx + vw - 4, baseY - nozzleH);
    ctx.lineTo(vx + vw + 8, baseY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crusting / cracking animation on top of the vent
    if (v.state === "CRUSTED") {
      ctx.fillStyle = "#261a1b";
      ctx.fillRect(vx + 5, baseY - nozzleH - 2, vw - 10, 6);
    } else if (v.state === "CRACKING") {
      const glow = 0.4 + 0.6 * v.progress;
      ctx.fillStyle = "#2b1918";
      ctx.fillRect(vx + 5, baseY - nozzleH - 2, vw - 10, 6);

      // Widening glowing fissure cracks
      ctx.strokeStyle = `rgba(255, 168, 46, ${glow})`;
      ctx.lineWidth = 1.5 + v.progress * 2.5;
      ctx.beginPath();
      ctx.moveTo(vx + vw * 0.2, baseY - nozzleH);
      ctx.lineTo(vx + vw * 0.5, baseY - nozzleH - 3 - Math.sin(time * 24) * 1.5);
      ctx.lineTo(vx + vw * 0.8, baseY - nozzleH);
      ctx.stroke();
    } else if (v.state === "ERUPTING") {
      const plume = getVentPlumeRect(v);
      if (plume.h > 4) {
        const grad = ctx.createLinearGradient(0, baseY, 0, plume.y);
        grad.addColorStop(0, "rgba(255, 232, 130, 0.96)");
        grad.addColorStop(0.35, "rgba(255, 108, 22, 0.88)");
        grad.addColorStop(0.8, "rgba(210, 38, 10, 0.65)");
        grad.addColorStop(1, "rgba(255, 140, 40, 0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(plume.x, plume.y, plume.w, plume.h, 8);
        ctx.fill();

        // Hot white-gold core streak
        ctx.fillStyle = "rgba(255, 248, 205, 0.65)";
        ctx.fillRect(
          plume.x + plume.w * 0.34,
          plume.y + plume.h * 0.25,
          plume.w * 0.32,
          plume.h * 0.72
        );
      }
    }
  }
  ctx.restore();
}

// ---------- Game State Management ----------
const GAME_STATES = {
  TITLE: "TITLE",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  LEVEL_COMPLETE: "LEVEL_COMPLETE",
  VICTORY: "VICTORY",
  GAME_OVER: "GAME_OVER",
};

const gameState = {
  mode: GAME_STATES.TITLE,
  menuView: "MAIN", // "MAIN" | "INSTRUCTIONS" | "CONTROLS"
  level: 1,
  score: 0,
  bestScore: 0,
  altitude: 0,
  elapsed: 0,
  timeLimit: 0, // 0 = no timer (Level 1)
  timeLeft: 0,
  timeBonus: 0,
  failReason: "",
  tutorial: {
    hypsometerAligned: false,
    elevationMeasured: false,
    polarityMatched: false,
    completed: false,
  },
  level2: {
    targetLeft: false,  // 120m on left lane (x < 0.5)
    targetRight: false, // 180m on right lane (x >= 0.5)
    completed: false,
  },
};

const input = {
  left: false,
  right: false,
  jump: false,
};

const PHYSICS = {
  gravity: 1380,
  moveAccel: 2200,
  maxSpeedX: 310,
  jumpVelocity: -560,
  groundFriction: 0.82,
  airDrag: 0.94,
  fixedDt: 1 / 60,
};

const player = {
  x: 0.5, // normalized during init, converted to px in resetGame
  y: 0.65,
  w: 26,
  h: 34,
  vx: 0,
  vy: 0,
  onGround: false,
  facing: 1,
};

// Level 1 & Level 2 platform layouts
const level1Platforms = [
  { x: 0.08, y: 0.72, w: 0.18, h: 0.032 },
  { x: 0.38, y: 0.68, w: 0.24, h: 0.032 },
  { x: 0.72, y: 0.64, w: 0.2, h: 0.032 },
  { x: 0.18, y: 0.52, w: 0.2, h: 0.032 },
  { x: 0.54, y: 0.46, w: 0.2, h: 0.032 },
  { x: 0.34, y: 0.31, w: 0.22, h: 0.032 },
];

// Level 2: split left/right lanes across multiple shafts
const level2Platforms = [
  // Center spawn bridge
  { x: 0.42, y: 0.75, w: 0.16, h: 0.03 },
  // Left lane
  { x: 0.11, y: 0.67, w: 0.16, h: 0.03 },
  { x: 0.19, y: 0.53, w: 0.14, h: 0.03 },
  { x: 0.09, y: 0.39, w: 0.15, h: 0.03 },
  // Right lane
  { x: 0.72, y: 0.66, w: 0.16, h: 0.03 },
  { x: 0.64, y: 0.5, w: 0.14, h: 0.03 },
  { x: 0.76, y: 0.35, w: 0.15, h: 0.03 },
  { x: 0.56, y: 0.24, w: 0.15, h: 0.03 },
];

// Active basalt ledges (normalized coordinates for responsive scaling)
let platformDefs = level1Platforms;

// Thermal pressure orbs (hypsometer readings)
const orbDefs = [
  { x: 0.17, y: 0.65, r: 9, collected: false },
  { x: 0.82, y: 0.57, r: 9, collected: false },
  { x: 0.28, y: 0.45, r: 9, collected: false },
  { x: 0.64, y: 0.39, r: 9, collected: false },
  { x: 0.45, y: 0.24, r: 9, collected: false },
];

function getPlatformRects() {
  return platformDefs.map((p) => ({
    x: p.x * width,
    y: p.y * height,
    w: p.w * width,
    h: Math.max(14, p.h * height),
  }));
}

function resetGame(levelNum = gameState.level) {
  gameState.level = levelNum;
  platformDefs = levelNum === 2 ? level2Platforms : level1Platforms;
  polarityBlocks = levelNum === 2 ? level2PolarityBlocks : level1PolarityBlocks;

  const startPlatform = platformDefs[levelNum === 2 ? 0 : 1];
  player.x = (startPlatform.x + startPlatform.w * 0.5) * width - player.w * 0.5;
  player.y = startPlatform.y * height - player.h;
  player.vx = 0;
  player.vy = 0;
  player.onGround = true;
  player.facing = 1;

  gameState.score = 0;
  gameState.altitude = 0;
  gameState.elapsed = 0;
  gameState.timeLimit = levelNum === 2 ? 60 : 0;
  gameState.timeLeft = gameState.timeLimit;
  gameState.timeBonus = 0;
  gameState.failReason = "";
  gameState.mode = GAME_STATES.PLAYING;
  gameState.tutorial.hypsometerAligned = false;
  gameState.tutorial.elevationMeasured = false;
  gameState.tutorial.polarityMatched = false;
  gameState.tutorial.completed = false;
  gameState.level2.targetLeft = false;
  gameState.level2.targetRight = false;
  gameState.level2.completed = false;
  prevBridgeCount = 0;

  for (const b of polarityBlocks) {
    b.vy = 0;
    b.vx = 0;
    b.grounded = false;
  }

  for (const orb of orbDefs) {
    orb.collected = false;
  }
}

function togglePause() {
  if (gameState.mode === GAME_STATES.PLAYING) {
    gameState.mode = GAME_STATES.PAUSED;
  } else if (gameState.mode === GAME_STATES.PAUSED) {
    gameState.mode = GAME_STATES.PLAYING;
  }
}

// ---------- Collision Helpers ----------
function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

function circleIntersectsRect(cx, cy, r, rect) {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= r * r;
}

// ---------- Physics Update ----------
function updatePhysics(dt) {
  if (gameState.mode !== GAME_STATES.PLAYING) return;

  gameState.elapsed += dt;

  // Tighter Level 2 countdown timer
  if (gameState.timeLimit > 0 && !gameState.level2.completed) {
    gameState.timeLeft = Math.max(0, gameState.timeLeft - dt);
    if (gameState.timeLeft <= 0) {
      gameState.mode = GAME_STATES.GAME_OVER;
      gameState.failReason = "Time Expired!";
      if (gameState.score + gameState.altitude > gameState.bestScore) {
        gameState.bestScore = gameState.score + gameState.altitude;
      }
      return;
    }
  }

  // Horizontal acceleration
  if (input.left) {
    player.vx -= PHYSICS.moveAccel * dt;
    player.facing = -1;
  }
  if (input.right) {
    player.vx += PHYSICS.moveAccel * dt;
    player.facing = 1;
  }

  // Clamp horizontal speed
  if (player.vx > PHYSICS.maxSpeedX) player.vx = PHYSICS.maxSpeedX;
  if (player.vx < -PHYSICS.maxSpeedX) player.vx = -PHYSICS.maxSpeedX;

  // Friction / drag
  if (!input.left && !input.right) {
    player.vx *= player.onGround ? PHYSICS.groundFriction : PHYSICS.airDrag;
    if (Math.abs(player.vx) < 4) player.vx = 0;
  }

  // Jump
  if (input.jump && player.onGround) {
    player.vy = PHYSICS.jumpVelocity;
    player.onGround = false;
    soundFX.jump();
  }

  // Gravity
  player.vy += PHYSICS.gravity * dt;

  const prevY = player.y;
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Cavern wall bounds
  const minX = 10;
  const maxX = width - player.w - 10;
  if (player.x < minX) {
    player.x = minX;
    player.vx = 0;
  } else if (player.x > maxX) {
    player.x = maxX;
    player.vx = 0;
  }

  // Ceiling bound
  const ceilingY = height * 0.08;
  if (player.y < ceilingY) {
    player.y = ceilingY;
    if (player.vy < 0) player.vy = 0;
  }

  // Platform & stable polarity bridge collision detection (landing from above)
  player.onGround = false;
  const platforms = getPlatformRects().concat(getActiveBridges());
  for (const plat of platforms) {
    if (
      player.vy >= 0 &&
      prevY + player.h <= plat.y + 10 &&
      rectsOverlap(player, plat)
    ) {
      player.y = plat.y - player.h;
      player.vy = 0;
      player.onGround = true;
    }
  }

  // Track altitude (consistent with elevation measurement system)
  const currentAlt = getElevationAtY(player.y + player.h).meters;
  if (currentAlt > gameState.altitude) {
    gameState.altitude = currentAlt;
  }

  // Thermal orb collection
  let collectedCount = 0;
  for (const orb of orbDefs) {
    if (orb.collected) {
      collectedCount++;
      continue;
    }
    const ox = orb.x * width;
    const oy = orb.y * height;
    if (circleIntersectsRect(ox, oy, orb.r, player)) {
      orb.collected = true;
      collectedCount++;
      gameState.score += 100;
      soundFX.orb();
    }
  }

  // Respawn orbs once all are collected
  if (collectedCount === orbDefs.length) {
    for (const orb of orbDefs) orb.collected = false;
  }

  // Lava hazard collision -> GAME_OVER
  const lavaSurfaceY = height * 0.875;
  if (player.y + player.h >= lavaSurfaceY) {
    player.y = lavaSurfaceY - player.h;
    gameState.failReason = "Melted in the Lava!";
    gameState.mode = GAME_STATES.GAME_OVER;
    soundFX.gameOver();
    if (gameState.score + gameState.altitude > gameState.bestScore) {
      gameState.bestScore = gameState.score + gameState.altitude;
    }
    return;
  }

  // Active erupting basalt vent hazard collision (Level 2+)
  if (gameState.level >= 2) {
    for (const v of basaltVents) {
      if (v.state !== "ERUPTING") continue;
      const plume = getVentPlumeRect(v);
      if (plume.h > 8 && rectsOverlap(player, plume)) {
        gameState.failReason = "Scorched by Basalt Vent!";
        gameState.mode = GAME_STATES.GAME_OVER;
        soundFX.gameOver();
        if (gameState.score + gameState.altitude > gameState.bestScore) {
          gameState.bestScore = gameState.score + gameState.altitude;
        }
        return;
      }
    }
  }

  // Update Level 1 Tutorial progress (no active vents in Level 1)
  if (gameState.level === 1 && !gameState.tutorial.completed) {
    if (Math.abs(hypsometer.offsetX) > 10 || Math.abs(hypsometer.offsetY) > 10 || hypsometer.valveOpen) {
      gameState.tutorial.hypsometerAligned = true;
    }
    const elev = getElevationAtY(player.y + player.h);
    if (elev.meters >= 100) {
      gameState.tutorial.elevationMeasured = true;
    }
    if (matchedPolarityPairs.length > 0 && gameState.score >= 100) {
      gameState.tutorial.polarityMatched = true;
    }
    if (
      gameState.tutorial.hypsometerAligned &&
      gameState.tutorial.elevationMeasured &&
      gameState.tutorial.polarityMatched
    ) {
      gameState.tutorial.completed = true;
      gameState.score += 250;
      if (gameState.score + gameState.altitude > gameState.bestScore) {
        gameState.bestScore = gameState.score + gameState.altitude;
      }
      gameState.mode = GAME_STATES.LEVEL_COMPLETE;
    }
  }

  // Update Level 2 Dual Elevation Targets (split left/right lanes)
  if (gameState.level === 2 && !gameState.level2.completed) {
    const elev = getElevationAtY(player.y + player.h);
    const centerNormX = (player.x + player.w * 0.5) / Math.max(1, width);
    if (centerNormX < 0.5 && elev.meters >= 120) {
      gameState.level2.targetLeft = true;
    }
    if (centerNormX >= 0.5 && elev.meters >= 180) {
      gameState.level2.targetRight = true;
    }
    if (gameState.level2.targetLeft && gameState.level2.targetRight) {
      gameState.level2.completed = true;
      gameState.timeBonus = Math.ceil(gameState.timeLeft) * 10;
      gameState.score += 400 + gameState.timeBonus;
      if (gameState.score + gameState.altitude > gameState.bestScore) {
        gameState.bestScore = gameState.score + gameState.altitude;
      }
      gameState.mode = GAME_STATES.VICTORY;
    }
  }
}

// ---------- Basalt-Crust Hypsometer State ----------
const hypsometer = {
  level: 0.25, // smoothed 0..1 reading
  targetLevel: 0.25,
  valveOpen: false,
  ventTimer: 0,
  hoverY: null,
  isHovering: false,
  steam: [],
  // Movement & alignment controls
  offsetX: 0,
  offsetY: 0,
  isDragging: false,
  dragOffsetX: 0,
  dragOffsetY: 0,
  aligned: false,
  // Measurement adjustment feedback
  feedbackText: "",
  feedbackTimer: 0,
  pulseTimer: 0,
};

function setHypsometerFeedback(text, pulse = false) {
  hypsometer.feedbackText = text;
  hypsometer.feedbackTimer = 1.4;
  if (pulse) hypsometer.pulseTimer = 0.55;
}

function getHypsometerBounds() {
  const w = Math.min(118, Math.max(92, width * 0.13));
  const h = Math.min(290, Math.max(200, height * 0.48));
  const baseX = width - w - 22;
  const baseY = height * 0.22;
  const x = Math.max(12, Math.min(width - w - 12, baseX + hypsometer.offsetX));
  const y = Math.max(height * 0.08, Math.min(height * 0.84 - h, baseY + hypsometer.offsetY));
  return { x, y, w, h };
}

function resetHypsometerAlignment() {
  hypsometer.offsetX = 0;
  hypsometer.offsetY = 0;
  setHypsometerFeedback("Alignment Reset", true);
}

function moveHypsometer(dx, dy) {
  const b = getHypsometerBounds();
  const baseX = width - b.w - 22;
  const baseY = height * 0.22;
  const nextX = Math.max(12, Math.min(width - b.w - 12, b.x + dx));
  const nextY = Math.max(height * 0.08, Math.min(height * 0.84 - b.h, b.y + dy));
  hypsometer.offsetX = nextX - baseX;
  hypsometer.offsetY = nextY - baseY;
  setHypsometerFeedback(`Pos: ${Math.round(hypsometer.offsetX)}, ${Math.round(hypsometer.offsetY)}`);
}

function updateHypsometer(dt, time) {
  // Tie reading to player altitude (0..220m mapped to 0.08..0.95) + ambient tremor
  const altNorm = Math.min(0.95, Math.max(0.08, gameState.altitude / 220));
  const tremor = Math.sin(time * 2.7) * 0.015;
  hypsometer.targetLevel = hypsometer.valveOpen
    ? Math.max(0.06, altNorm * 0.65 + tremor)
    : altNorm + tremor;

  hypsometer.level += (hypsometer.targetLevel - hypsometer.level) * Math.min(1, dt * 4.5);

  if (hypsometer.ventTimer > 0) {
    hypsometer.ventTimer = Math.max(0, hypsometer.ventTimer - dt);
  }
  if (hypsometer.feedbackTimer > 0) {
    hypsometer.feedbackTimer = Math.max(0, hypsometer.feedbackTimer - dt);
  }
  if (hypsometer.pulseTimer > 0) {
    hypsometer.pulseTimer = Math.max(0, hypsometer.pulseTimer - dt);
  }

  // Update steam puffs released from the pressure valve
  for (let i = hypsometer.steam.length - 1; i >= 0; i--) {
    const p = hypsometer.steam[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.r += 14 * dt;
    p.life -= dt;
    if (p.life <= 0) hypsometer.steam.splice(i, 1);
  }
}

function triggerHypsometerValve() {
  hypsometer.valveOpen = !hypsometer.valveOpen;
  hypsometer.ventTimer = 0.7;
  soundFX.valve();
  setHypsometerFeedback(hypsometer.valveOpen ? "Valve Opened" : "Valve Sealed", true);
  const b = getHypsometerBounds();
  for (let i = 0; i < 8; i++) {
    hypsometer.steam.push({
      x: b.x + b.w * 0.5 + (Math.random() - 0.5) * 14,
      y: b.y + 4,
      vx: (Math.random() - 0.5) * 28,
      vy: -35 - Math.random() * 45,
      r: 4 + Math.random() * 4,
      life: 0.6 + Math.random() * 0.45,
      maxLife: 1.0,
    });
  }
}

function drawHypsometer(time) {
  const b = getHypsometerBounds();
  const level = Math.min(1, Math.max(0, hypsometer.level));

  ctx.save();

  // Basalt-crust outer housing
  ctx.fillStyle = "#1a1314";
  ctx.strokeStyle = hypsometer.isHovering ? "rgba(255, 168, 80, 0.8)" : "rgba(255, 118, 42, 0.35)";
  ctx.lineWidth = hypsometer.isHovering ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 10);
  ctx.fill();
  ctx.stroke();

  // Subtle basalt bevel highlight
  ctx.strokeStyle = "rgba(255, 190, 120, 0.14)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(b.x + 3, b.y + 3, b.w - 6, b.h - 6, 8);
  ctx.stroke();

  // Corner magma rivets
  const rivets = [
    [b.x + 10, b.y + 10],
    [b.x + b.w - 10, b.y + 10],
    [b.x + 10, b.y + b.h - 10],
    [b.x + b.w - 10, b.y + b.h - 10],
  ];
  for (const [rx, ry] of rivets) {
    ctx.fillStyle = hypsometer.valveOpen ? "#ffbe55" : "#8c4a26";
    ctx.beginPath();
    ctx.arc(rx, ry, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Title label
  ctx.fillStyle = "#ffd9b3";
  ctx.font = "700 9px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("HYPSOMETER", b.x + b.w * 0.5, b.y + 18);

  // Dual barometric tubes layout
  const tubeTop = b.y + 34;
  const tubeBottom = b.y + b.h - 52;
  const tubeH = tubeBottom - tubeTop;
  const tubeW = 14;
  const tube1X = b.x + b.w * 0.28 - tubeW * 0.5;
  const tube2X = b.x + b.w * 0.72 - tubeW * 0.5;

  // Draw tube backgrounds
  for (const tx of [tube1X, tube2X]) {
    ctx.fillStyle = "#0e0a0b";
    ctx.strokeStyle = "rgba(255, 195, 145, 0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(tx, tubeTop, tubeW, tubeH, 6);
    ctx.fill();
    ctx.stroke();
  }

  // Tube 1: Thermal magma fluid (rises with altitude)
  const fill1H = Math.max(8, tubeH * level);
  const grad1 = ctx.createLinearGradient(0, tubeBottom - fill1H, 0, tubeBottom);
  grad1.addColorStop(0, "#ffe066");
  grad1.addColorStop(0.5, "#ff7b1a");
  grad1.addColorStop(1, "#c42406");
  ctx.fillStyle = grad1;
  ctx.beginPath();
  ctx.roundRect(tube1X + 2, tubeBottom - fill1H + 2, tubeW - 4, fill1H - 4, 4);
  ctx.fill();

  // Tube 2: Barometric pressure fluid (drops slightly with altitude)
  const pressureNorm = Math.min(0.95, Math.max(0.12, 1 - level * 0.72));
  const fill2H = Math.max(8, tubeH * pressureNorm);
  const grad2 = ctx.createLinearGradient(0, tubeBottom - fill2H, 0, tubeBottom);
  grad2.addColorStop(0, "#9be7ff");
  grad2.addColorStop(0.6, "#3ba7d9");
  grad2.addColorStop(1, "#1e4e73");
  ctx.fillStyle = grad2;
  ctx.beginPath();
  ctx.roundRect(tube2X + 2, tubeBottom - fill2H + 2, tubeW - 4, fill2H - 4, 4);
  ctx.fill();

  // Measurement tick marks between the tubes
  const midX = b.x + b.w * 0.5;
  ctx.strokeStyle = "rgba(255, 220, 180, 0.45)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 8; i++) {
    const ty = tubeBottom - (i / 8) * tubeH;
    const len = i % 2 === 0 ? 7 : 4;
    ctx.beginPath();
    ctx.moveTo(midX - len, ty);
    ctx.lineTo(midX + len, ty);
    ctx.stroke();
  }

  // Live indicator needle on Tube 1
  const pointerY = tubeBottom - fill1H;
  ctx.fillStyle = "#ffe6b3";
  ctx.beginPath();
  ctx.moveTo(tube1X + tubeW + 2, pointerY);
  ctx.lineTo(tube1X + tubeW + 8, pointerY - 4);
  ctx.lineTo(tube1X + tubeW + 8, pointerY + 4);
  ctx.closePath();
  ctx.fill();

  // Interactive hover crosshair line
  if (hypsometer.isHovering && hypsometer.hoverY !== null) {
    const cy = Math.max(tubeTop, Math.min(tubeBottom, hypsometer.hoverY));
    ctx.strokeStyle = "rgba(255, 238, 170, 0.55)";
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(b.x + 10, cy);
    ctx.lineTo(b.x + b.w - 10, cy);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Numeric readouts (derived from hypsometer level)
  const hPa = Math.round(1013 - level * 52);
  const boilingC = (100 - level * 1.6).toFixed(1);
  ctx.font = "600 9px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillStyle = "#ffcb8c";
  ctx.fillText(`${boilingC}°C`, b.x + b.w * 0.28, tubeBottom + 13);
  ctx.fillStyle = "#9bd8f5";
  ctx.fillText(`${hPa} hPa`, b.x + b.w * 0.72, tubeBottom + 13);

  // Interactive valve hint
  ctx.font = "500 8px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillStyle = hypsometer.valveOpen
    ? "rgba(255, 210, 110, 0.92)"
    : "rgba(255, 200, 160, 0.62)";
  ctx.fillText(
    hypsometer.valveOpen ? "VALVE: OPEN [H]" : "VALVE: SEALED [H]",
    b.x + b.w * 0.5,
    b.y + b.h - 16
  );

  // Steam puffs from valve
  for (const p of hypsometer.steam) {
    const a = Math.max(0, (p.life / p.maxLife) * 0.5);
    ctx.fillStyle = `rgba(235, 225, 215, ${a})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Calibration pulse outline on interaction
  if (hypsometer.pulseTimer > 0) {
    const t = hypsometer.pulseTimer / 0.55;
    const expand = (1 - t) * 10;
    ctx.strokeStyle = `rgba(255, 215, 115, ${t * 0.8})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(b.x - expand, b.y - expand, b.w + expand * 2, b.h + expand * 2, 12);
    ctx.stroke();
  }

  // Measurement adjustment feedback badge
  if (hypsometer.feedbackTimer > 0 && hypsometer.feedbackText) {
    const alpha = Math.min(1, hypsometer.feedbackTimer / 0.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = "600 10px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    const textW = ctx.measureText(hypsometer.feedbackText).width;
    const badgeW = textW + 14;
    const badgeH = 20;
    const badgeX = b.x + b.w * 0.5 - badgeW * 0.5;
    const badgeY = Math.max(8, b.y - 26);

    ctx.fillStyle = "rgba(24, 15, 14, 0.9)";
    ctx.strokeStyle = "rgba(255, 182, 85, 0.7)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffe6bd";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(hypsometer.feedbackText, badgeX + badgeW * 0.5, badgeY + badgeH * 0.5);
    ctx.restore();
  }

  ctx.restore();
}

// ---------- Entity & HUD Rendering ----------
// Polarity blocks (+ positive amber, - negative cyan)
const level1PolarityBlocks = [
  { id: "p1", x: 0.14, y: 0.62, w: 0.045, h: 0.06, polarity: "+", matched: false },
  { id: "n1", x: 0.21, y: 0.62, w: 0.045, h: 0.06, polarity: "-", matched: false },
  { id: "p2", x: 0.56, y: 0.36, w: 0.045, h: 0.06, polarity: "+", matched: false },
  { id: "n2", x: 0.63, y: 0.36, w: 0.045, h: 0.06, polarity: "-", matched: false },
  { id: "p3", x: 0.39, y: 0.21, w: 0.045, h: 0.06, polarity: "+", matched: false },
  { id: "n3", x: 0.46, y: 0.21, w: 0.045, h: 0.06, polarity: "-", matched: false },
];

// Level 2: tighter staggered block pairs across split lanes
const level2PolarityBlocks = [
  { id: "l2p1", x: 0.14, y: 0.58, w: 0.042, h: 0.056, polarity: "+", matched: false },
  { id: "l2n1", x: 0.22, y: 0.54, w: 0.042, h: 0.056, polarity: "-", matched: false },
  { id: "l2p2", x: 0.12, y: 0.33, w: 0.042, h: 0.056, polarity: "+", matched: false },
  { id: "l2n2", x: 0.2, y: 0.29, w: 0.042, h: 0.056, polarity: "-", matched: false },
  { id: "l2p3", x: 0.66, y: 0.44, w: 0.042, h: 0.056, polarity: "+", matched: false },
  { id: "l2n3", x: 0.74, y: 0.4, w: 0.042, h: 0.056, polarity: "-", matched: false },
  { id: "l2p4", x: 0.58, y: 0.18, w: 0.042, h: 0.056, polarity: "+", matched: false },
  { id: "l2n4", x: 0.66, y: 0.18, w: 0.042, h: 0.056, polarity: "-", matched: false },
];

let polarityBlocks = level1PolarityBlocks;

function getPolarityBlockRects() {
  return polarityBlocks.map((b) => ({
    ...b,
    px: b.x * width,
    py: b.y * height,
    pw: Math.max(30, b.w * width),
    ph: Math.max(30, b.h * height),
  }));
}

// Active opposite-polarity pairs detected each frame
let matchedPolarityPairs = [];

// Collision feedback bursts (sparks & dust on impact)
const collisionBursts = [];

function spawnCollisionBurst(x, y, color = "#ffd082", count = 6) {
  for (let i = 0; i < count; i++) {
    collisionBursts.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 140,
      vy: -30 - Math.random() * 90,
      r: 1.5 + Math.random() * 2.2,
      life: 0.35 + Math.random() * 0.2,
      maxLife: 0.55,
      color,
    });
  }
}

function updateCollisionBursts(dt) {
  for (let i = collisionBursts.length - 1; i >= 0; i--) {
    const p = collisionBursts[i];
    p.vy += 320 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) collisionBursts.splice(i, 1);
  }
}

function drawCollisionBursts() {
  for (const p of collisionBursts) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function updateBlockPhysics(dt) {
  if (gameState.mode !== GAME_STATES.PLAYING) return;

  const platforms = getPlatformRects();
  const blockGravity = 980;

  for (const b of polarityBlocks) {
    if (b.vy === undefined) b.vy = 0;
    if (b.vx === undefined) b.vx = 0;
    if (b.grounded === undefined) b.grounded = false;

    const bw = Math.max(30, b.w * width);
    const bh = Math.max(30, b.h * height);
    let px = b.x * width;
    let py = b.y * height;
    const prevBottom = py + bh;

    // Apply gravity & horizontal damping
    b.vy += blockGravity * dt;
    b.vx *= b.grounded ? 0.78 : 0.94;
    if (Math.abs(b.vx) < 2) b.vx = 0;

    px += b.vx * dt;
    py += b.vy * dt;

    // Wall bounds
    px = Math.max(10, Math.min(width - bw - 10, px));

    // Land on basalt platforms
    b.grounded = false;
    const blockRect = { x: px, y: py, w: bw, h: bh };
    for (const plat of platforms) {
      if (b.vy >= 0 && prevBottom <= plat.y + 12 && rectsOverlap(blockRect, plat)) {
        if (b.vy > 180) {
          spawnCollisionBurst(px + bw * 0.5, plat.y, b.polarity === "+" ? "#ffcc66" : "#8be6ff", 7);
        }
        py = plat.y - bh;
        b.vy = 0;
        b.grounded = true;
        break;
      }
    }

    // Falling-block detection against the player
    if (b.vy > 120 && rectsOverlap(blockRect, player)) {
      spawnCollisionBurst(
        player.x + player.w * 0.5,
        player.y,
        "#ff9966",
        8
      );
      player.vy = Math.max(player.vy, 160);
      player.vx += (player.x + player.w * 0.5 < px + bw * 0.5 ? -1 : 1) * 180;
    }

    // Clamp just above lava floor if unsupported
    const lavaY = height * 0.87;
    if (py + bh > lavaY) {
      py = lavaY - bh;
      b.vy = 0;
      b.grounded = true;
    }

    b.x = px / Math.max(1, width);
    b.y = py / Math.max(1, height);
  }
}

let prevBridgeCount = 0;

function updatePolarityMatching() {
  const blocks = getPolarityBlockRects();
  matchedPolarityPairs = [];

  for (const b of polarityBlocks) {
    b.matched = false;
  }

  for (let i = 0; i < blocks.length; i++) {
    for (let j = i + 1; j < blocks.length; j++) {
      const a = blocks[i];
      const b = blocks[j];
      if (a.polarity === b.polarity) continue; // only opposite polarities match

      const ax = a.px + a.pw * 0.5;
      const ay = a.py + a.ph * 0.5;
      const bx = b.px + b.pw * 0.5;
      const by = b.py + b.ph * 0.5;
      const dist = Math.hypot(ax - bx, ay - by);
      const matchThreshold = Math.max(a.pw, b.pw) * 2.4;

      if (dist <= matchThreshold) {
        polarityBlocks[i].matched = true;
        polarityBlocks[j].matched = true;
        matchedPolarityPairs.push({ ax, ay, bx, by });
      }
    }
  }

  // Trigger bridge activation audio & spark burst when a new bridge forms
  if (matchedPolarityPairs.length > prevBridgeCount) {
    const newest = matchedPolarityPairs[matchedPolarityPairs.length - 1];
    spawnCollisionBurst(
      (newest.ax + newest.bx) * 0.5,
      (newest.ay + newest.by) * 0.5,
      "#9beeff",
      10
    );
    soundFX.bridgeActivate();
  }
  prevBridgeCount = matchedPolarityPairs.length;
}

function getActiveBridges() {
  return matchedPolarityPairs.map((pair) => {
    const leftX = Math.min(pair.ax, pair.bx);
    const rightX = Math.max(pair.ax, pair.bx);
    const bridgeY = Math.min(pair.ay, pair.by) - 4;
    return {
      x: leftX,
      y: bridgeY,
      w: Math.max(20, rightX - leftX),
      h: 12,
    };
  });
}

function drawBridges(time) {
  const bridges = getActiveBridges();
  if (bridges.length === 0) return;

  const shimmer = 0.78 + 0.22 * Math.sin(time * 4.5);
  ctx.save();
  for (const br of bridges) {
    // Under-glow beneath the bridge deck
    ctx.fillStyle = `rgba(120, 232, 255, ${0.18 * shimmer})`;
    ctx.fillRect(br.x - 2, br.y - 3, br.w + 4, br.h + 8);

    // Solid bridge deck
    const deckGrad = ctx.createLinearGradient(br.x, br.y, br.x + br.w, br.y);
    deckGrad.addColorStop(0, "rgba(255, 190, 82, 0.92)");
    deckGrad.addColorStop(0.5, "rgba(215, 248, 255, 0.95)");
    deckGrad.addColorStop(1, "rgba(88, 218, 255, 0.92)");
    ctx.fillStyle = deckGrad;
    ctx.beginPath();
    ctx.roundRect(br.x, br.y, br.w, br.h, 4);
    ctx.fill();

    // Top walkable highlight line
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.fillRect(br.x + 2, br.y + 1, br.w - 4, 2);

    // Dark structural border
    ctx.strokeStyle = "rgba(18, 28, 36, 0.8)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(br.x, br.y, br.w, br.h, 4);
    ctx.stroke();

    // End-cap anchor pylons
    ctx.fillStyle = "#ffcf70";
    ctx.fillRect(br.x - 3, br.y - 2, 6, br.h + 4);
    ctx.fillStyle = "#7be0ff";
    ctx.fillRect(br.x + br.w - 3, br.y - 2, 6, br.h + 4);
  }
  ctx.restore();
}

function drawPolarityMatches(time) {
  if (matchedPolarityPairs.length === 0) return;

  ctx.save();
  for (const pair of matchedPolarityPairs) {
    const midX = (pair.ax + pair.bx) * 0.5;
    const midY = (pair.ay + pair.by) * 0.5 + Math.sin(time * 6) * 4;

    // Outer magnetic glow arc
    ctx.strokeStyle = "rgba(255, 232, 160, 0.35)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(pair.ax, pair.ay);
    ctx.quadraticCurveTo(midX, midY, pair.bx, pair.by);
    ctx.stroke();

    // Inner bright polarity link
    ctx.strokeStyle = "rgba(210, 250, 255, 0.92)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pair.ax, pair.ay);
    ctx.quadraticCurveTo(midX, midY, pair.bx, pair.by);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPolarityBlocks(time) {
  const blocks = getPolarityBlockRects();
  const pulse = 0.78 + 0.22 * Math.sin(time * 3.2);

  ctx.save();
  for (const b of blocks) {
    const isPos = b.polarity === "+";
    const fill = isPos ? "#3c1f0e" : "#0e2a38";
    const border = isPos
      ? `rgba(255, 178, 66, ${0.75 * pulse})`
      : `rgba(82, 214, 255, ${0.75 * pulse})`;
    const glow = isPos ? "rgba(255, 145, 36, 0.28)" : "rgba(56, 198, 255, 0.28)";
    const symbolColor = isPos ? "#ffd685" : "#9beeff";

    // Outer ambient glow
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.roundRect(b.px - 4, b.py - 4, b.pw + 8, b.ph + 8, 8);
    ctx.fill();

    // Block body
    ctx.fillStyle = fill;
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(b.px, b.py, b.pw, b.ph, 6);
    ctx.fill();
    ctx.stroke();

    // Inner bevel
    ctx.strokeStyle = isPos ? "rgba(255, 224, 150, 0.22)" : "rgba(170, 240, 255, 0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(b.px + 3, b.py + 3, b.pw - 6, b.ph - 6, 4);
    ctx.stroke();

    // Polarity emblem (+ or −)
    ctx.fillStyle = symbolColor;
    ctx.font = `700 ${Math.round(Math.min(b.pw, b.ph) * 0.62)}px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isPos ? "+" : "−", b.px + b.pw * 0.5, b.py + b.ph * 0.52);
  }
  ctx.restore();
}

function drawPlatforms() {
  const platforms = getPlatformRects();
  for (const plat of platforms) {
    ctx.fillStyle = "#22181a";
    ctx.fillRect(plat.x, plat.y, plat.w, plat.h);

    ctx.fillStyle = "rgba(255, 138, 56, 0.35)";
    ctx.fillRect(plat.x, plat.y, plat.w, 3);

    ctx.strokeStyle = "#0e090a";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(plat.x, plat.y, plat.w, plat.h);
  }
}

function drawOrbs(time) {
  for (let i = 0; i < orbDefs.length; i++) {
    const orb = orbDefs[i];
    if (orb.collected) continue;
    const ox = orb.x * width;
    const oy = orb.y * height + Math.sin(time * 3.5 + i) * 4;

    const glow = ctx.createRadialGradient(ox, oy, 2, ox, oy, orb.r * 2.4);
    glow.addColorStop(0, "rgba(255, 240, 160, 0.9)");
    glow.addColorStop(0.5, "rgba(255, 140, 32, 0.4)");
    glow.addColorStop(1, "rgba(255, 80, 0, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(ox, oy, orb.r * 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffe699";
    ctx.beginPath();
    ctx.arc(ox, oy, orb.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer() {
  // Subtle glow behind player
  const cx = player.x + player.w * 0.5;
  const cy = player.y + player.h * 0.5;
  const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, player.h * 1.1);
  aura.addColorStop(0, "rgba(255, 190, 95, 0.3)");
  aura.addColorStop(1, "rgba(255, 100, 20, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, player.h * 1.1, 0, Math.PI * 2);
  ctx.fill();

  // Body capsule
  ctx.fillStyle = "#e8d5c4";
  ctx.fillRect(player.x, player.y + 6, player.w, player.h - 6);
  ctx.fillStyle = "#ff7b29";
  ctx.fillRect(player.x + 2, player.y + 2, player.w - 4, 10);

  // Visor facing direction
  const visorX = player.facing > 0 ? player.x + player.w - 11 : player.x + 3;
  ctx.fillStyle = "#1b1416";
  ctx.fillRect(visorX, player.y + 5, 8, 5);
}

// ---------- Elevation Step Measurement System ----------
const ELEVATION = {
  maxMeters: 300,
  stepMeters: 10,
  datumRatio: 0.87, // lava surface baseline
  topRatio: 0.08,   // upper cavern ceiling
};

function getElevationAtY(yPx) {
  const datumY = height * ELEVATION.datumRatio;
  const topY = height * ELEVATION.topRatio;
  const span = Math.max(1, datumY - topY);
  const norm = Math.min(1, Math.max(0, (datumY - yPx) / span));
  const meters = norm * ELEVATION.maxMeters;
  const step = Math.round(meters / ELEVATION.stepMeters);
  return {
    norm,
    meters: Math.round(meters),
    step,
    totalSteps: ELEVATION.maxMeters / ELEVATION.stepMeters,
    stepMeters: step * ELEVATION.stepMeters,
    pressureHpa: Math.round(1013.25 * Math.pow(1 - (2.25577e-5 * meters), 5.25588)),
    boilingC: (100 - meters * 0.00334).toFixed(1),
  };
}

function getActiveShaftIndex(centerX) {
  for (let i = 0; i < shafts.length; i++) {
    const sx = shafts[i].x * width;
    const sw = shafts[i].w * width;
    if (centerX >= sx && centerX <= sx + sw) return i;
  }
  return -1;
}

function drawShaftElevationTicks(time) {
  const datumY = height * ELEVATION.datumRatio;
  const topY = height * ELEVATION.topRatio;
  const span = datumY - topY;
  const hypBounds = getHypsometerBounds();
  const refX =
    gameState.mode === GAME_STATES.PLAYING
      ? player.x + player.w * 0.5
      : hypBounds.x + hypBounds.w * 0.5;
  const activeIdx = getActiveShaftIndex(refX);
  const totalSteps = ELEVATION.maxMeters / ELEVATION.stepMeters;

  ctx.save();
  ctx.font = "600 9px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.textBaseline = "middle";

  for (let i = 0; i < shafts.length; i++) {
    const s = shafts[i];
    const x = s.x * width;
    const w = s.w * width;
    const isActive = i === activeIdx;

    for (let step = 0; step <= totalSteps; step += 2) {
      const y = datumY - (step / totalSteps) * span;
      if (y < topY + 6 || y > datumY - 4) continue;
      const isMajor = step % 5 === 0 || step % 10 === 0;
      const tickW = isMajor ? w * 0.32 : w * 0.16;

      ctx.strokeStyle = isActive
        ? isMajor
          ? "rgba(255, 224, 130, 0.72)"
          : "rgba(255, 185, 100, 0.35)"
        : isMajor
          ? "rgba(255, 185, 120, 0.25)"
          : "rgba(255, 165, 110, 0.12)";
      ctx.lineWidth = isMajor ? 1.5 : 1;

      ctx.beginPath();
      ctx.moveTo(x + 2, y);
      ctx.lineTo(x + 2 + tickW, y);
      ctx.stroke();

      if (isMajor && (isActive || step % 10 === 0)) {
        ctx.fillStyle = isActive
          ? "rgba(255, 236, 175, 0.9)"
          : "rgba(255, 200, 150, 0.42)";
        ctx.textAlign = "left";
        ctx.fillText(`${step * ELEVATION.stepMeters}m`, x + tickW + 5, y);
      }
    }

    // Highlight active shaft outline softly
    if (isActive) {
      const pulse = 0.25 + 0.1 * Math.sin(time * 3);
      ctx.strokeStyle = `rgba(255, 204, 102, ${pulse})`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 1, topY, w - 2, span);
    }
  }
  ctx.restore();
}

function drawHUD() {
  ctx.save();
  const hypBounds = getHypsometerBounds();
  const refX =
    gameState.mode === GAME_STATES.PLAYING
      ? player.x + player.w * 0.5
      : hypBounds.x + hypBounds.w * 0.5;
  const refY =
    gameState.mode === GAME_STATES.PLAYING
      ? player.y + player.h
      : hypBounds.y + hypBounds.h * 0.5;
  const elev = getElevationAtY(refY);
  const shaftIdx = getActiveShaftIndex(refX);
  const shaftLabel = shaftIdx >= 0 ? `Shaft ${shaftIdx + 1}` : "Open Cavern";

  // Live Elevation Measurement HUD pill (visible in all modes)
  const panelX = 16;
  const panelY = 14;
  const panelW = 248;
  const panelH = 44;
  ctx.fillStyle = "rgba(18, 11, 12, 0.78)";
  ctx.strokeStyle = "rgba(255, 148, 66, 0.38)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(panelX, panelY, panelW, panelH, 8);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#ffe6bd";
  ctx.font = "700 12px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(
    `ELEV: ${elev.meters}m  (Step ${elev.step}/${elev.totalSteps})`,
    panelX + 10,
    panelY + 8
  );
  ctx.fillStyle = "rgba(255, 204, 155, 0.8)";
  ctx.font = "500 10px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(
    `${shaftLabel}  •  ${elev.pressureHpa} hPa  •  ${elev.boilingC}°C`,
    panelX + 10,
    panelY + 25
  );

  ctx.font = "600 14px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.textBaseline = "top";

  if (gameState.mode === GAME_STATES.PLAYING || gameState.mode === GAME_STATES.PAUSED) {
    // Top-right HUD panel: Level, Score, Timer, and Player Progress
    const totalObjectives = gameState.level === 2 ? 2 : 3;
    const doneObjectives =
      gameState.level === 2
        ? (gameState.level2.targetLeft ? 1 : 0) + (gameState.level2.targetRight ? 1 : 0)
        : (gameState.tutorial.hypsometerAligned ? 1 : 0) +
          (gameState.tutorial.elevationMeasured ? 1 : 0) +
          (gameState.tutorial.polarityMatched ? 1 : 0);
    const progressPct = Math.round((doneObjectives / totalObjectives) * 100);

    const activeBridgeCount = getActiveBridges().length;
    const totalPairsPossible = Math.floor(polarityBlocks.length / 2);

    const rPanelW = 246;
    const rPanelH = 66;
    const rPanelX = width - 16 - rPanelW;
    const rPanelY = 14;
    ctx.fillStyle = "rgba(18, 11, 12, 0.78)";
    ctx.strokeStyle = "rgba(255, 148, 66, 0.38)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(rPanelX, rPanelY, rPanelW, rPanelH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    const timerText =
      gameState.timeLimit > 0
        ? `Time: ${Math.ceil(gameState.timeLeft)}s`
        : `Time: ${Math.floor(gameState.elapsed)}s`;
    ctx.fillStyle =
      gameState.timeLimit > 0 && gameState.timeLeft <= 15
        ? "#ff8f70"
        : "#ffe6bd";
    ctx.font = "700 12px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(`LVL ${gameState.level}  •  Score: ${gameState.score}`, rPanelX + 10, rPanelY + 8);
    ctx.textAlign = "right";
    ctx.fillText(timerText, rPanelX + rPanelW - 10, rPanelY + 8);

    // Polarity status & Bridge progress row
    ctx.textAlign = "left";
    ctx.font = "500 10px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillStyle = activeBridgeCount > 0 ? "#9beeff" : "rgba(255, 204, 155, 0.78)";
    ctx.fillText(
      `Polarity: +/− (${matchedPolarityPairs.length}/${totalPairsPossible})`,
      rPanelX + 10,
      rPanelY + 26
    );
    ctx.textAlign = "right";
    ctx.fillStyle = activeBridgeCount > 0 ? "#ffd980" : "rgba(255, 204, 155, 0.78)";
    ctx.fillText(
      `Bridges: ${activeBridgeCount}/${totalPairsPossible}`,
      rPanelX + rPanelW - 10,
      rPanelY + 26
    );

    // Player progress bar (+ Level 2 countdown bar overlay)
    const barW = rPanelW - 20;
    const barH = 6;
    const barX = rPanelX + 10;
    const barY = rPanelY + 43;
    ctx.fillStyle = "rgba(40, 26, 26, 0.9)";
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 3);
    ctx.fill();

    ctx.fillStyle = progressPct === 100 ? "#7bf0a8" : "#ffb84d";
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW * (progressPct / 100), barH, 3);
    ctx.fill();

    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(255, 220, 185, 0.78)";
    ctx.font = "500 9px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(`Progress: ${progressPct}%`, barX, rPanelY + 52);
    ctx.textAlign = "right";
    ctx.fillText("A/D • Space • 1/2 • P", barX + barW, rPanelY + 52);

    // Level 2 visual countdown bar directly beneath the right panel
    if (gameState.timeLimit > 0) {
      const tBarY = rPanelY + rPanelH + 5;
      const ratio = Math.max(0, Math.min(1, gameState.timeLeft / gameState.timeLimit));
      const urgent = gameState.timeLeft <= 15;

      ctx.fillStyle = "rgba(20, 12, 12, 0.75)";
      ctx.beginPath();
      ctx.roundRect(rPanelX, tBarY, rPanelW, 5, 3);
      ctx.fill();

      ctx.fillStyle = urgent ? "#ff6b4a" : ratio < 0.5 ? "#ffb84d" : "#ffd966";
      ctx.beginPath();
      ctx.roundRect(rPanelX, tBarY, rPanelW * ratio, 5, 3);
      ctx.fill();
    }

    // Compact objective checklist below elevation readout
    const tx = 16;
    const ty = 66;
    const tw = 248;
    const th = gameState.level === 2 ? 54 : 72;
    const isDone = gameState.level === 2 ? gameState.level2.completed : gameState.tutorial.completed;
    ctx.fillStyle = "rgba(18, 11, 12, 0.72)";
    ctx.strokeStyle = isDone
      ? "rgba(120, 240, 170, 0.65)"
      : "rgba(255, 148, 66, 0.28)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(tx, ty, tw, th, 8);
    ctx.fill();
    ctx.stroke();

    const items =
      gameState.level === 2
        ? [
            { done: gameState.level2.targetLeft, label: "Left lane target: 120m elevation" },
            { done: gameState.level2.targetRight, label: "Right lane target: 180m elevation" },
          ]
        : [
            { done: gameState.tutorial.hypsometerAligned, label: "Align hypsometer (drag / I,J,K,L / H)" },
            { done: gameState.tutorial.elevationMeasured, label: "Reach 100m elevation in a shaft" },
            { done: gameState.tutorial.polarityMatched, label: "Use polarity bridge & collect an orb" },
          ];
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = "600 10px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      ctx.fillStyle = it.done ? "#8cf0b2" : "rgba(255, 220, 185, 0.8)";
      ctx.fillText(`${it.done ? "✓" : "○"} ${it.label}`, tx + 10, ty + 10 + i * 20);
    }

    if (isDone) {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#a8f5c4";
      ctx.font = "700 24px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
      const doneText =
        gameState.level === 2
          ? `Level 2 Complete! (+400, Time Bonus +${gameState.timeBonus})`
          : "Level 1 Complete! (+250) — Press 2";
      ctx.fillText(doneText, width * 0.5, height * 0.2);
    }
  }

function getStartMenuButtons() {
  const btnW = Math.min(220, Math.max(170, width * 0.24));
  const btnH = 42;
  const cx = width * 0.5 - btnW * 0.5;
  const startY = height * 0.44;
  const gap = 54;

  if (gameState.menuView !== "MAIN") {
    return [
      { id: "BACK", label: "BACK", x: cx, y: height * 0.72, w: btnW, h: btnH },
    ];
  }

  return [
    { id: "PLAY", label: "PLAY", x: cx, y: startY, w: btnW, h: btnH },
    { id: "INSTRUCTIONS", label: "INSTRUCTIONS", x: cx, y: startY + gap, w: btnW, h: btnH },
    { id: "CONTROLS", label: "CONTROLS", x: cx, y: startY + gap * 2, w: btnW, h: btnH },
  ];
}

let hoveredMenuBtn = null;

function drawStartMenu() {
  // Subtle dark volcanic backdrop overlay
  ctx.fillStyle = "rgba(10, 5, 6, 0.55)";
  ctx.fillRect(0, 0, width, height);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Glowing title
  ctx.fillStyle = "#ffe6cc";
  ctx.font = "700 42px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText("Magma Hypsometer", width * 0.5, height * 0.28);

  ctx.fillStyle = "rgba(255, 190, 120, 0.85)";
  ctx.font = "500 14px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText("Volcanic Elevation & Polarity Puzzle", width * 0.5, height * 0.35);

  if (gameState.menuView === "INSTRUCTIONS") {
    const pw = Math.min(480, width - 48);
    const ph = 180;
    const px = width * 0.5 - pw * 0.5;
    const py = height * 0.41;

    ctx.fillStyle = "rgba(22, 13, 13, 0.9)";
    ctx.strokeStyle = "rgba(255, 148, 66, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 10);
    ctx.fill();
    ctx.stroke();

    const lines = [
      "1. Align the basalt-crust hypsometer to calibrate readings.",
      "2. Climb vertical shafts to measure accurate elevation steps.",
      "3. Pair opposite polarity blocks (+ and −) to form stable bridges.",
      "4. Collect thermal orbs & beat Level 2 before time expires.",
      "5. Avoid the glowing lava pool and erupting basalt vents.",
    ];
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffe6cc";
    ctx.font = "500 13px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    lines.forEach((line, i) => {
      ctx.fillText(line, px + 22, py + 32 + i * 28);
    });
  } else if (gameState.menuView === "CONTROLS") {
    const pw = Math.min(460, width - 48);
    const ph = 180;
    const px = width * 0.5 - pw * 0.5;
    const py = height * 0.41;

    ctx.fillStyle = "rgba(22, 13, 13, 0.9)";
    ctx.strokeStyle = "rgba(255, 148, 66, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 10);
    ctx.fill();
    ctx.stroke();

    const rows = [
      ["A / D or Arrows", "Move explorer left / right"],
      ["Space / W / Up", "Jump across basalt ledges"],
      ["Drag / I,J,K,L", "Move & align hypsometer"],
      ["H / Click Valve", "Toggle pressure calibration valve"],
      ["1 / 2  •  P  •  R", "Switch level • Pause • Reset alignment"],
    ];
    ctx.font = "600 12px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    rows.forEach(([key, desc], i) => {
      ctx.textAlign = "left";
      ctx.fillStyle = "#ffca7a";
      ctx.fillText(key, px + 22, py + 32 + i * 28);
      ctx.fillStyle = "#ffe8d6";
      ctx.fillText(desc, px + 175, py + 32 + i * 28);
    });
  }

  // Render buttons
  const buttons = getStartMenuButtons();
  for (const btn of buttons) {
    const isHover = hoveredMenuBtn === btn.id;
    const isPrimary = btn.id === "PLAY";

    ctx.fillStyle = isPrimary
      ? isHover
        ? "#e85d17"
        : "#b8400e"
      : isHover
        ? "rgba(68, 34, 24, 0.95)"
        : "rgba(32, 18, 16, 0.88)";
    ctx.strokeStyle = isHover
      ? "rgba(255, 224, 130, 0.95)"
      : isPrimary
        ? "rgba(255, 182, 85, 0.85)"
        : "rgba(255, 140, 62, 0.45)";
    ctx.lineWidth = isHover ? 2 : 1.5;
    ctx.beginPath();
    ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 8);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isPrimary ? "#fff5e6" : "#ffe2c6";
    ctx.font = "700 14px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(btn.label, btn.x + btn.w * 0.5, btn.y + btn.h * 0.5);
  }
}

  if (gameState.mode === GAME_STATES.TITLE) {
    drawStartMenu();
  } else if (gameState.mode === GAME_STATES.LEVEL_COMPLETE) {
    ctx.fillStyle = "rgba(8, 18, 12, 0.68)";
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#8cf0b2";
    ctx.font = "700 38px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText("Level 1 Complete!", width / 2, height * 0.36);

    ctx.fillStyle = "#ffe6cc";
    ctx.font = "500 18px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(
      `Score: ${gameState.score} (+250 Bonus)  •  Max Altitude: ${gameState.altitude}m`,
      width / 2,
      height * 0.47
    );
    ctx.fillStyle = "rgba(255, 224, 150, 0.92)";
    ctx.font = "600 16px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText("Press Enter, Space, or Click for Level 2", width / 2, height * 0.57);
  } else if (gameState.mode === GAME_STATES.VICTORY) {
    ctx.fillStyle = "rgba(18, 12, 4, 0.72)";
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffe066";
    ctx.font = "700 42px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText("Victory!", width / 2, height * 0.34);

    ctx.fillStyle = "#ffe6cc";
    ctx.font = "500 18px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(
      `Final Score: ${gameState.score}  •  Time Bonus: +${gameState.timeBonus}`,
      width / 2,
      height * 0.45
    );
    ctx.fillStyle = "rgba(255, 210, 165, 0.88)";
    ctx.font = "500 16px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(
      `Max Altitude: ${gameState.altitude}m  •  Best: ${gameState.bestScore}`,
      width / 2,
      height * 0.52
    );
    ctx.fillStyle = "rgba(255, 232, 160, 0.95)";
    ctx.font = "600 16px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText("Press Enter, Space, or Click to Play Again", width / 2, height * 0.62);
  } else if (gameState.mode === GAME_STATES.PAUSED) {
    ctx.fillStyle = "rgba(8, 4, 5, 0.5)";
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffe6cc";
    ctx.font = "700 32px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText("Paused", width / 2, height * 0.46);
    ctx.font = "500 16px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText("Press P to Resume", width / 2, height * 0.54);
  } else if (gameState.mode === GAME_STATES.GAME_OVER) {
    ctx.fillStyle = "rgba(20, 4, 2, 0.68)";
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ff9970";
    ctx.font = "700 38px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(gameState.failReason || "Melted in the Lava!", width / 2, height * 0.34);

    ctx.fillStyle = "#ffe6cc";
    ctx.font = "500 18px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(
      `LVL ${gameState.level}  •  Score: ${gameState.score}  •  Max Altitude: ${gameState.altitude}m`,
      width / 2,
      height * 0.44
    );
    ctx.fillStyle = "rgba(255, 210, 165, 0.85)";
    ctx.font = "500 15px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(`Best: ${gameState.bestScore}`, width / 2, height * 0.5);

    // Instant Retry & Main Menu buttons
    const bw = 180;
    const bh = 40;
    const rx = width * 0.5 - bw - 10;
    const mx = width * 0.5 + 10;
    const by = height * 0.58;

    ctx.fillStyle = "#b8400e";
    ctx.strokeStyle = "rgba(255, 198, 110, 0.9)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(rx, by, bw, bh, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(34, 18, 16, 0.9)";
    ctx.strokeStyle = "rgba(255, 148, 72, 0.5)";
    ctx.beginPath();
    ctx.roundRect(mx, by, bw, bh, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fff5e6";
    ctx.font = "700 14px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText("RETRY", rx + bw * 0.5, by + bh * 0.5);
    ctx.fillStyle = "#ffe2c6";
    ctx.fillText("MAIN MENU", mx + bw * 0.5, by + bh * 0.5);
  }
  ctx.restore();
}

// ---------- Input Listeners ----------
window.addEventListener("keydown", (e) => {
  if (e.code === "ArrowLeft" || e.code === "KeyA") input.left = true;
  if (e.code === "ArrowRight" || e.code === "KeyD") input.right = true;
  if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
    if (gameState.mode === GAME_STATES.LEVEL_COMPLETE) {
      resetGame(2);
    } else if (gameState.mode === GAME_STATES.VICTORY) {
      resetGame(1);
    } else if (gameState.mode === GAME_STATES.TITLE || gameState.mode === GAME_STATES.GAME_OVER) {
      resetGame();
    } else {
      input.jump = true;
    }
    e.preventDefault();
  }
  if (e.code === "Enter") {
    if (gameState.mode === GAME_STATES.LEVEL_COMPLETE) {
      resetGame(2);
    } else if (gameState.mode === GAME_STATES.VICTORY) {
      resetGame(1);
    } else if (gameState.mode === GAME_STATES.TITLE || gameState.mode === GAME_STATES.GAME_OVER) {
      resetGame();
    }
  }
  if (e.code === "KeyP" || e.code === "Escape") {
    if (gameState.mode === GAME_STATES.TITLE && gameState.menuView !== "MAIN") {
      gameState.menuView = "MAIN";
    } else {
      togglePause();
    }
  }
  if (e.code === "Digit1") {
    resetGame(1);
  }
  if (e.code === "Digit2") {
    resetGame(2);
  }
  if (e.code === "KeyH") {
    triggerHypsometerValve();
  }
  // Keyboard controls for hypsometer movement & alignment
  const nudge = e.shiftKey ? 20 : 8;
  if (e.code === "KeyJ" || e.code === "BracketLeft") moveHypsometer(-nudge, 0);
  if (e.code === "KeyL" || e.code === "BracketRight") moveHypsometer(nudge, 0);
  if (e.code === "KeyI") moveHypsometer(0, -nudge);
  if (e.code === "KeyK") moveHypsometer(0, nudge);
  if (e.code === "KeyR") resetHypsometerAlignment();
});

window.addEventListener("keyup", (e) => {
  if (e.code === "ArrowLeft" || e.code === "KeyA") input.left = false;
  if (e.code === "ArrowRight" || e.code === "KeyD") input.right = false;
  if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") input.jump = false;
});

function getCanvasPointer(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: e.clientX - rect.left,
    y: e.clientY - rect.top,
  };
}

let pointerMovedDuringDrag = false;

canvas.addEventListener("mousedown", (e) => {
  const p = getCanvasPointer(e);
  const b = getHypsometerBounds();
  if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
    hypsometer.isDragging = true;
    hypsometer.dragOffsetX = p.x - b.x;
    hypsometer.dragOffsetY = p.y - b.y;
    pointerMovedDuringDrag = false;
    canvas.style.cursor = "grabbing";
  }
});

window.addEventListener("mouseup", () => {
  if (hypsometer.isDragging) {
    hypsometer.isDragging = false;
    canvas.style.cursor = hypsometer.isHovering ? "grab" : "default";
  }
});

canvas.addEventListener("mousemove", (e) => {
  const p = getCanvasPointer(e);
  const b = getHypsometerBounds();

  if (hypsometer.isDragging) {
    const baseX = width - b.w - 22;
    const baseY = height * 0.22;
    const targetX = Math.max(12, Math.min(width - b.w - 12, p.x - hypsometer.dragOffsetX));
    const targetY = Math.max(height * 0.08, Math.min(height * 0.84 - b.h, p.y - hypsometer.dragOffsetY));
    if (Math.abs(targetX - b.x) > 2 || Math.abs(targetY - b.y) > 2) {
      pointerMovedDuringDrag = true;
    }
    hypsometer.offsetX = targetX - baseX;
    hypsometer.offsetY = targetY - baseY;
    hypsometer.hoverY = p.y;
    hypsometer.isHovering = true;
    return;
  }

  if (gameState.mode === GAME_STATES.TITLE) {
    const buttons = getStartMenuButtons();
    hoveredMenuBtn = null;
    for (const btn of buttons) {
      if (p.x >= btn.x && p.x <= btn.x + btn.w && p.y >= btn.y && p.y <= btn.y + btn.h) {
        hoveredMenuBtn = btn.id;
        break;
      }
    }
    canvas.style.cursor = hoveredMenuBtn ? "pointer" : "default";
    return;
  }

  hypsometer.isHovering =
    p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  hypsometer.hoverY = hypsometer.isHovering ? p.y : null;
  canvas.style.cursor = hypsometer.isHovering ? "grab" : "default";
});

canvas.addEventListener("mouseleave", () => {
  if (!hypsometer.isDragging) {
    hypsometer.isHovering = false;
    hypsometer.hoverY = null;
    canvas.style.cursor = "default";
  }
});

canvas.addEventListener("click", (e) => {
  if (pointerMovedDuringDrag) {
    pointerMovedDuringDrag = false;
    return;
  }
  const p = getCanvasPointer(e);
  const b = getHypsometerBounds();
  const hitHypsometer =
    p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

  if (gameState.mode === GAME_STATES.TITLE) {
    const buttons = getStartMenuButtons();
    for (const btn of buttons) {
      if (p.x >= btn.x && p.x <= btn.x + btn.w && p.y >= btn.y && p.y <= btn.y + btn.h) {
        if (btn.id === "PLAY") {
          gameState.menuView = "MAIN";
          resetGame(1);
        } else if (btn.id === "INSTRUCTIONS") {
          gameState.menuView = "INSTRUCTIONS";
        } else if (btn.id === "CONTROLS") {
          gameState.menuView = "CONTROLS";
        } else if (btn.id === "BACK") {
          gameState.menuView = "MAIN";
        }
        return;
      }
    }
    return;
  }

  if (hitHypsometer) {
    triggerHypsometerValve();
    return;
  }

  if (gameState.mode === GAME_STATES.LEVEL_COMPLETE) {
    resetGame(2);
    return;
  }

  if (gameState.mode === GAME_STATES.VICTORY) {
    resetGame(1);
    return;
  }

  if (gameState.mode === GAME_STATES.GAME_OVER) {
    const bw = 180;
    const bh = 40;
    const rx = width * 0.5 - bw - 10;
    const mx = width * 0.5 + 10;
    const by = height * 0.58;
    if (p.x >= mx && p.x <= mx + bw && p.y >= by && p.y <= by + bh) {
      gameState.mode = GAME_STATES.TITLE;
      gameState.menuView = "MAIN";
      return;
    }
    resetGame(gameState.level);
  }
});

// ---------- Fixed-Timestep Game Loop ----------
let lastTime = performance.now();
let accumulator = 0;

function gameLoop(now) {
  const frameDt = Math.min((now - lastTime) / 1000, 0.1);
  const time = now / 1000;
  lastTime = now;

  accumulator += frameDt;
  while (accumulator >= PHYSICS.fixedDt) {
    updatePhysics(PHYSICS.fixedDt);
    updateBlockPhysics(PHYSICS.fixedDt);
    accumulator -= PHYSICS.fixedDt;
  }
  updateHypsometer(frameDt, time);
  updatePolarityMatching();
  updateBasaltVents(time);
  updateCollisionBursts(frameDt);

  drawCavernBackdrop(time);
  drawVerticalShafts(time);
  drawShaftElevationTicks(time);
  drawLavaFlows(time);
  drawBasaltColumns();
  drawCavernCeilingAndWalls();
  drawPlatforms();
  drawPolarityMatches(time);
  drawBridges(time);
  drawPolarityBlocks(time);
  drawOrbs(time);
  if (gameState.mode !== GAME_STATES.TITLE) {
    drawPlayer();
  }
  drawGlowingLava(time);
  drawBasaltVents(time);
  drawBasaltRocks();
  drawFallingDust(frameDt, time);
  drawEmbers(frameDt, time);
  drawCollisionBursts();
  drawVolcanicLighting(time);
  drawHypsometer(time);
  drawHUD();

  requestAnimationFrame(gameLoop);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
requestAnimationFrame(gameLoop);
