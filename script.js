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

const embers = Array.from({ length: 28 }, (_, i) => ({
  x: (i * 97) % 1000 / 1000,
  y: Math.random(),
  radius: 1.2 + Math.random() * 2.2,
  speed: 0.04 + Math.random() * 0.08,
  drift: (Math.random() - 0.5) * 0.03,
  alpha: 0.35 + Math.random() * 0.55,
}));

function drawBackground() {
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "#120c0f");
  grad.addColorStop(0.62, "#241312");
  grad.addColorStop(0.88, "#4d1a0f");
  grad.addColorStop(1, "#a8320a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}

function drawEmbers(dt) {
  for (const ember of embers) {
    ember.y -= ember.speed * dt;
    ember.x += ember.drift * dt;

    if (ember.y < -0.05) {
      ember.y = 1.05;
      ember.x = Math.random();
    }
    if (ember.x < -0.05) ember.x = 1.05;
    if (ember.x > 1.05) ember.x = -0.05;

    const px = ember.x * width;
    const py = ember.y * height;

    ctx.beginPath();
    ctx.arc(px, py, ember.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 162, 64, ${ember.alpha})`;
    ctx.fill();
  }
}

function drawTitle() {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "#ffe5cc";
  ctx.font = "700 42px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText("Magma Hypsometer", width / 2, height * 0.44);

  ctx.fillStyle = "rgba(255, 200, 150, 0.78)";
  ctx.font = "400 18px system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText("HTML5 Canvas Ready", width / 2, height * 0.53);
}

let lastTime = performance.now();

function render(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  drawBackground();
  drawEmbers(dt);
  drawTitle();

  requestAnimationFrame(render);
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
requestAnimationFrame(render);
