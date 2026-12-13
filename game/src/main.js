// Boot, input (keyboard + mouse), the render loop, and deterministic
// screenshot scenes (?shot=fight|bite|catch|log) that pose real game states.
import { FishingGame } from "./fishing-game.js";
import { drawScene, W, H, SURFACE } from "./scene-renderer.js";
import { drawHud, drawBottomBar, drawMeters, drawCatchCard, drawLogShop, drawSummary, drawTitle, layoutButtons, shopItemRects } from "./hud-and-panels.js";
import { SPECIES } from "./fish-species.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 7);
const game = new FishingGame(seed);
const shot = params.get("shot");

function species(id) { return SPECIES.find((s) => s.id === id); }
function logEntry(id, kg, value) { return { species: species(id), kg, value }; }

function poseShot(name) {
  game.phase = "idle"; game.panel = null;
  if (name === "fight") {
    game.spotIndex = 2; game.baitIndex = 2; game.hour = 22.4;
    game.caught = 7; game.coins = 386; game.baitCounts = [9, 3, 2];
    game.log = [logEntry("perch", 1.8, 34), logEntry("snapper", 3.9, 108), logEntry("grouper", 7.2, 238)];
    game.spawnAmbient();
    game.phase = "fight"; game.tension = 0.62; game.fishStamina = 0.45; game.fishDistance = 0.58;
    game.targetFish = { sp: species("sail"), x: 1085, y: 268, size: 205, dir: -1 };
    game.splash(1085, SURFACE, 26); game.splash(1000, SURFACE, 14);
    game.say("It leaps! Ease off before the line snaps!", 99);
  } else if (name === "bite") {
    game.spotIndex = 1; game.baitIndex = 1; game.hour = 20.2;
    game.caught = 3; game.coins = 142; game.baitCounts = [11, 4, 2];
    game.log = [logEntry("minnow", 0.6, 9), logEntry("snapper", 2.8, 76)];
    game.spawnAmbient();
    game.phase = "bite"; game.power = 0.68;
    game.bobber = { x: 935, y: SURFACE, visible: true, dip: 16 };
    game.targetFish = { sp: species("ribbon"), x: 935, y: 398, size: 196, dir: -1 };
    game.splash(935, SURFACE, 8);
    game.say("Something took the Glow Shrimp!", 99);
  } else if (name === "catch") {
    game.spotIndex = 2; game.baitIndex = 1; game.hour = 23.6;
    game.caught = 8; game.coins = 694; game.baitCounts = [8, 2, 1];
    game.log = [logEntry("grouper", 6.1, 201), logEntry("golden", 6.4, 612)];
    game.spawnAmbient();
    game.phase = "caught";
    game.lastCatch = { species: species("golden"), kg: 6.4, value: 612, perfect: true };
    game.splash(520, SURFACE, 26);
    game.say("Golden Tidefish sold for 612 coins!", 99);
  } else if (name === "log") {
    game.spotIndex = 1; game.baitIndex = 1; game.hour = 24.7;
    game.caught = 8; game.coins = 274; game.baitCounts = [9, 3, 1];
    game.log = [
      logEntry("minnow", 0.7, 11), logEntry("perch", 1.9, 36), logEntry("moonbelly", 2.4, 78),
      logEntry("snapper", 4.2, 116), logEntry("ribbon", 2.6, 94), logEntry("glass", 3.1, 183),
      logEntry("grouper", 7.8, 262), logEntry("snapper", 3.3, 89),
    ];
    game.spawnAmbient();
    game.panel = "log";
    game.say("Halfway through the night — check the log, upgrade the rod?", 99);
  }
  // settle splash particles into a readable spray for the still frame
  for (const p of game.particles) { p.y -= 40 + Math.abs(p.vy) * 0.22; p.life = 0.95; }
}
if (shot) poseShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = shot ? 2.35 : now / 1000;
  if (!shot) game.update(dt);
  drawScene(ctx, game, t);
  if (game.phase === "title" && !shot) drawTitle(ctx, game, t);
  if (game.phase === "caught") drawCatchCard(ctx, game, t);
  if (game.panel) drawLogShop(ctx, game);
  if (game.phase === "summary") drawSummary(ctx, game);
  drawHud(ctx, game);
  drawMeters(ctx, game);
  drawBottomBar(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- input ----
function pressAction() { game.held = true; game.press(); }
function releaseAction() { game.held = false; game.release(); }

addEventListener("keydown", (e) => {
  if (e.repeat) return;
  if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); pressAction(); }
  else if (e.key >= "1" && e.key <= "3") game.setSpot(Number(e.key) - 1);
  else if (e.key === "q" || e.key === "Q") game.setBait((game.baitIndex + 1) % 3);
  else if (e.key === "l" || e.key === "L") game.panel = game.panel ? null : "log";
  else if (e.key === "s" || e.key === "S") game.panel = game.panel ? null : "shop";
  else if (e.key === "Escape") game.panel = null;
});
addEventListener("keyup", (e) => {
  if (e.code === "Space" || e.code === "Enter") releaseAction();
});

function canvasPoint(e) {
  const r = canvas.getBoundingClientRect();
  const scale = Math.min(r.width / W, r.height / H);
  const ox = r.left + (r.width - W * scale) / 2;
  const oy = r.top + (r.height - H * scale) / 2;
  return { x: (e.clientX - ox) / scale, y: (e.clientY - oy) / scale };
}
const inside = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

canvas.addEventListener("pointerdown", (e) => {
  const p = canvasPoint(e);
  if (game.panel) {
    for (const r of shopItemRects(game)) if (inside(p, r)) { game.buy(r.item); return; }
    for (const b of layoutButtons(game)) if (inside(p, b) && (b.id === "log" || b.id === "shop")) { game.panel = null; return; }
    return;
  }
  for (const b of layoutButtons(game)) {
    if (!inside(p, b)) continue;
    if (b.id.startsWith("spot:")) game.setSpot(Number(b.id.slice(5)));
    else if (b.id.startsWith("bait:")) game.setBait(Number(b.id.slice(5)));
    else if (b.id === "log") game.panel = "log";
    else if (b.id === "shop") game.panel = "shop";
    return;
  }
  pressAction();
});
canvas.addEventListener("pointerup", () => releaseAction());
canvas.addEventListener("pointerleave", () => { if (game.held) releaseAction(); });
