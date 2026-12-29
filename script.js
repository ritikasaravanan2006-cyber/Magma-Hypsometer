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

// Rising embers and ash particles
const embers = Array.from({ length: 42 }, (_, i) => ({
  x: ((i * 73) % 1000) / 1000,
  y: Math.random(),
  radius: 1 + Math.random() * 2.4,
  speed: 0.03 + Math.random() * 0.08,
  drift: (Math.random() - 0.5) * 0.035,
  alpha: 0.3 + Math.random() * 0.6,
  phase: Math.random() * Math.PI * 2,
}));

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

    ctx.beginPath();
    ctx.arc(px, py, ember.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 178, 72, ${ember.alpha})`;
    ctx.fill();
  }
}

let lastTime = performance.now();

function render(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  const time = now / 1000;
  lastTime = now;

  drawCavernBackdrop(time);
  drawVerticalShafts(time);
  drawBasaltColumns();
  drawCavernCeilingAndWalls();
  drawGlowingLava(time);
  drawBasaltRocks();
  drawEmbers(dt, time);

  requestAnimationFrame(render);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
requestAnimationFrame(render);
