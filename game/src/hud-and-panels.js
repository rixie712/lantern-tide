// Big readable HUD (caught count, coins, day worth, bait, clock), the spot /
// bait buttons, power and tension meters, catch card, log + shop, day summary.
import { SPOTS, BAITS } from "./fish-species.js";
import { drawFish, rarityStars } from "./fish-art.js";
import { W, H } from "./scene-renderer.js";
import { clamp } from "./rng.js";

export function clockText(hour) {
  const h = Math.floor(hour) % 24, m = Math.floor((hour % 1) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
export function dayWorth(st) { return st.log.reduce((s, e) => s + e.value, 0); }

function panel(ctx, x, y, w, h, r = 16, fill = "rgba(7,26,46,0.88)") {
  ctx.fillStyle = fill; ctx.strokeStyle = "rgba(150,210,240,0.5)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke();
}
function label(ctx, text, x, y, size, color = "#ffffff", align = "left", weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.fillStyle = color; ctx.fillText(text, x, y);
}

export function drawHud(ctx, st) {
  ctx.fillStyle = "rgba(5,20,38,0.92)"; ctx.fillRect(0, 0, W, 88);
  ctx.fillStyle = "#ffd23f"; ctx.fillRect(0, 88, W, 4);
  label(ctx, "🏮 LANTERN TIDE", 22, 40, 30, "#ffd98a");
  label(ctx, st.spot.name, 22, 72, 20, "#9fd8e8");
  const stats = [
    ["🐟 CAUGHT", String(st.caught)],
    ["🪙 COINS", String(st.coins)],
    ["📒 DAY WORTH", `${dayWorth(st)}c`],
    ["🪱 BAIT", `${BAITS[st.baitIndex].name} ×${st.baitCounts[st.baitIndex]}`],
    ["🌙 CLOCK", clockText(st.hour)],
  ];
  const cols = [312, 428, 552, 712, 1092];
  stats.forEach(([name, value], i) => {
    label(ctx, name, cols[i], 34, 16, "#8fc3e8");
    label(ctx, value, cols[i], 72, name.includes("BAIT") ? 28 : 31, "#ffffff");
  });
  if (st.message && st.messageT > 0 && !st.panel && st.phase !== "fight") {
    const w = Math.min(760, 40 + st.message.length * 15);
    panel(ctx, W / 2 - w / 2, 104, w, 52, 26, "rgba(7,26,46,0.85)");
    label(ctx, st.message, W / 2, 139, 26, "#ffe9a8", "center");
  }
}

export function layoutButtons(st) {
  const btns = [];
  SPOTS.forEach((s, i) => btns.push({ id: `spot:${i}`, x: 16 + i * 176, y: H - 76, w: 166, h: 60, text: s.name, sub: s.depth, active: st.spotIndex === i }));
  BAITS.forEach((b, i) => btns.push({ id: `bait:${i}`, x: 560 + i * 158, y: H - 76, w: 148, h: 60, text: b.name, sub: `×${st.baitCounts[i]} left`, active: st.baitIndex === i }));
  btns.push({ id: "log", x: 1046, y: H - 76, w: 104, h: 60, text: "📒 Log", sub: `${st.caught} fish`, active: st.panel === "log" });
  btns.push({ id: "shop", x: 1160, y: H - 76, w: 104, h: 60, text: "🛒 Shop", sub: `${st.coins} coins`, active: st.panel === "shop" });
  return btns;
}

export function drawBottomBar(ctx, st) {
  ctx.fillStyle = "rgba(5,20,38,0.92)"; ctx.fillRect(0, H - 88, W, 88);
  ctx.fillStyle = "#ffd23f"; ctx.fillRect(0, H - 92, W, 4);
  for (const b of layoutButtons(st)) {
    ctx.fillStyle = b.active ? "#e8a13a" : "rgba(24,58,88,0.95)";
    ctx.strokeStyle = b.active ? "#ffe9a8" : "rgba(150,210,240,0.45)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 12); ctx.fill(); ctx.stroke();
    label(ctx, b.text, b.x + b.w / 2, b.y + 27, 19, b.active ? "#2a1a05" : "#ffffff", "center");
    label(ctx, b.sub, b.x + b.w / 2, b.y + 50, 15, b.active ? "#5a3d10" : "#9fd8e8", "center", 700);
  }
}

export function drawMeters(ctx, st) {
  if (st.phase === "charging") {
    const x = 390, y = H - 168, w = 500;
    panel(ctx, x - 18, y - 44, w + 36, 92, 16);
    label(ctx, "CAST POWER — release to throw!", W / 2, y - 12, 24, "#ffe9a8", "center");
    ctx.fillStyle = "#12324e"; ctx.beginPath(); ctx.roundRect(x, y, w, 30, 15); ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, "#35c483"); grad.addColorStop(0.65, "#ffd23f"); grad.addColorStop(1, "#e23b3b");
    ctx.fillStyle = grad; ctx.beginPath(); ctx.roundRect(x, y, w * st.power, 30, 15); ctx.fill();
    label(ctx, st.power > 0.72 ? "DEEP WATER — big fish!" : st.power > 0.4 ? "mid water" : "shallow", W / 2, y + 24, 19, "#10233c", "center");
  }
  if (st.phase === "fight") {
    const x = 330, y = 214, w = 540;
    panel(ctx, x - 20, y - 58, w + 40, 176, 16);
    label(ctx, `🎣 ${st.targetFish.sp.name} on the line!`, x + w / 2, y - 34, 27, "#ffffff", "center");
    // tension bar with green safe zone
    ctx.fillStyle = "#5a1f1f"; ctx.beginPath(); ctx.roundRect(x, y, w, 34, 17); ctx.fill();
    ctx.fillStyle = "#2e8b57";
    ctx.fillRect(x + w * st.safeLo, y, w * (st.safeHi - st.safeLo), 34);
    ctx.fillStyle = "#ffd23f"; ctx.fillRect(x + w * 0.86, y, w * 0.14, 34);
    const tx = x + w * clamp(st.tension, 0, 1);
    ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#10233c"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(tx, y - 8); ctx.lineTo(tx - 11, y - 26); ctx.lineTo(tx + 11, y - 26); ctx.closePath(); ctx.fill(); ctx.stroke();
    label(ctx, "LINE TENSION — hold SPACE to reel, release to ease off", x + w / 2, y + 60, 19, "#cfeaff", "center", 700);
    // fish stamina + distance
    ctx.fillStyle = "#12324e"; ctx.beginPath(); ctx.roundRect(x, y + 90, w * 0.48, 16, 8); ctx.fill();
    ctx.fillStyle = "#e86a92"; ctx.beginPath(); ctx.roundRect(x, y + 90, w * 0.48 * clamp(st.fishStamina, 0, 1), 16, 8); ctx.fill();
    label(ctx, "fish stamina", x, y + 84, 14, "#f2b8cc");
    ctx.fillStyle = "#12324e"; ctx.beginPath(); ctx.roundRect(x + w * 0.54, y + 90, w * 0.46, 16, 8); ctx.fill();
    ctx.fillStyle = "#35c483"; ctx.beginPath(); ctx.roundRect(x + w * 0.54, y + 90, w * 0.46 * (1 - clamp(st.fishDistance, 0, 1)), 16, 8); ctx.fill();
    label(ctx, "reel progress", x + w * 0.54, y + 84, 14, "#b8ecd2");
  }
  if (st.phase === "idle" && !st.panel) {
    panel(ctx, W / 2 - 330, H - 168, 660, 56, 28, "rgba(7,26,46,0.85)");
    label(ctx, "Hold SPACE / mouse to charge your cast", W / 2, H - 132, 26, "#ffffff", "center");
  }
  if (st.phase === "waiting" || st.phase === "nibble") {
    panel(ctx, W / 2 - 330, H - 168, 660, 56, 28, "rgba(7,26,46,0.85)");
    label(ctx, st.phase === "nibble" ? "…a nibble. Wait for the real bite!" : "Watch the bobber… press SPACE only on the bite!",
      W / 2, H - 132, 24, "#ffe9a8", "center");
  }
  if (st.phase === "bite") {
    panel(ctx, W / 2 - 250, H - 178, 500, 66, 33, "rgba(122,29,18,0.92)");
    label(ctx, "BITE! Press SPACE now!", W / 2, H - 134, 34, "#ffd23f", "center", 900);
  }
}

export function drawCatchCard(ctx, st, t) {
  const c = st.lastCatch; if (!c) return;
  const x = 700, y = 150, w = 520, h = 420;
  panel(ctx, x, y, w, h, 22, "rgba(8,30,52,0.95)");
  ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.stroke();
  label(ctx, c.perfect ? "✨ PERFECT HOOK! ✨" : "🎣 CAUGHT!", x + w / 2, y + 52, 36, "#ffd23f", "center", 900);
  drawFish(ctx, x + w / 2, y + 168 + Math.sin(t * 3) * 6, 296, 1, c.species, t * 1.6);
  label(ctx, c.species.name, x + w / 2, y + 272, 40, "#ffffff", "center", 900);
  label(ctx, rarityStars(c.species.rarity), x + w / 2, y + 308, 30, "#ffd23f", "center");
  label(ctx, `${c.kg.toFixed(1)} kg    •    worth ${c.value} coins`, x + w / 2, y + 350, 30, "#b8ecd2", "center");
  label(ctx, `Catch #${st.caught} logged — day worth now ${dayWorth(st)} coins`, x + w / 2, y + 390, 21, "#9fd8e8", "center", 700);
}

export function drawLogShop(ctx, st) {
  const x = 190, y = 118, w = 900, h = 556;
  panel(ctx, x, y, w, h, 22, "rgba(7,26,46,0.96)");
  ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 22); ctx.stroke();
  // left: the day's log
  label(ctx, "📒 TONIGHT'S LOG", x + 36, y + 52, 32, "#ffd98a");
  if (st.log.length === 0) label(ctx, "No fish yet — cast your line!", x + 36, y + 104, 22, "#9fd8e8", "left", 700);
  st.log.slice(-8).forEach((e, i) => {
    const ly = y + 102 + i * 44;
    drawFish(ctx, x + 86, ly - 8, 68, 1, e.species, i * 2);
    label(ctx, e.species.name, x + 140, ly, 21, "#ffffff");
    label(ctx, `${e.kg.toFixed(1)} kg`, x + 402, ly, 20, "#9fd8e8", "right", 700);
    label(ctx, `${e.value}c`, x + 472, ly, 22, "#ffd23f", "right");
  });
  ctx.fillStyle = "rgba(255,210,63,0.16)"; ctx.fillRect(x + 28, y + h - 86, 440, 58);
  label(ctx, `DAY WORTH: ${dayWorth(st)} coins`, x + 248, y + h - 48, 28, "#ffd23f", "center", 900);
  label(ctx, `${st.caught} fish caught`, x + 248, y + h - 100, 19, "#9fd8e8", "center", 700);
  // right: the shop
  const sx = x + 510;
  label(ctx, "🛒 PIER SHOP", sx, y + 52, 32, "#ffd98a");
  label(ctx, `You have ${st.coins} coins — click to buy`, sx, y + 84, 19, "#9fd8e8", "left", 700);
  st.shopItems.forEach((item, i) => {
    const iy = y + 108 + i * 84;
    const afford = st.coins >= item.price && !item.owned;
    ctx.fillStyle = item.owned ? "rgba(46,139,87,0.35)" : afford ? "rgba(24,58,88,0.95)" : "rgba(40,40,52,0.8)";
    ctx.strokeStyle = "rgba(150,210,240,0.5)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(sx, iy, 352, 72, 14); ctx.fill(); ctx.stroke();
    label(ctx, `${item.icon} ${item.name}`, sx + 18, iy + 30, 22, "#ffffff");
    label(ctx, item.note, sx + 18, iy + 56, 16, "#9fd8e8", "left", 600);
    label(ctx, item.owned ? "OWNED" : `${item.price}c`, sx + 334, iy + 44, 24, item.owned ? "#7be3a8" : "#ffd23f", "right", 900);
  });
  label(ctx, "Press L / S or click Log / Shop to close", x + w / 2, y + h - 16, 17, "#8fc3e8", "center", 600);
}

export function shopItemRects(st) {
  const x = 190 + 510, y = 118;
  return st.shopItems.map((item, i) => ({ item, x, y: y + 108 + i * 84, w: 352, h: 72 }));
}

export function drawSummary(ctx, st) {
  const x = 300, y = 140, w = 680, h = 470;
  panel(ctx, x, y, w, h, 24, "rgba(7,26,46,0.96)");
  ctx.strokeStyle = "#ffd23f"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 24); ctx.stroke();
  label(ctx, "🌅 DAWN — NIGHT OVER", x + w / 2, y + 64, 40, "#ffd98a", "center", 900);
  const best = st.log.reduce((a, e) => (e.value > (a?.value || 0) ? e : a), null);
  if (best) drawFish(ctx, x + w / 2, y + 168, 300, 1, best.species, 2);
  label(ctx, best ? `Best catch: ${best.species.name} (${best.kg.toFixed(1)} kg, ${best.value}c)` : "No fish tonight…",
    x + w / 2, y + 262, 26, "#ffffff", "center");
  label(ctx, `🐟 ${st.caught} fish caught      📒 Day worth ${dayWorth(st)} coins`, x + w / 2, y + 316, 29, "#b8ecd2", "center");
  const grade = dayWorth(st) >= 900 ? "S — Legend of the Lantern Pier!" : dayWorth(st) >= 550 ? "A — Master angler!"
    : dayWorth(st) >= 320 ? "B — Fine night's fishing" : dayWorth(st) >= 150 ? "C — A decent haul" : "D — The fish won tonight";
  label(ctx, `Grade: ${grade}`, x + w / 2, y + 368, 30, "#ffd23f", "center", 900);
  label(ctx, "Press SPACE for a new night", x + w / 2, y + 424, 24, "#9fd8e8", "center", 700);
}

export function drawTitle(ctx, st, t) {
  ctx.fillStyle = "rgba(4,14,28,0.45)"; ctx.fillRect(0, 92, W, H - 180);
  label(ctx, "🏮 LANTERN TIDE 🏮", W / 2, 250, 84, "#ffd98a", "center", 900);
  label(ctx, "Night pier fishing — one night, three spots, ten species", W / 2, 306, 30, "#ffffff", "center", 700);
  const lines = [
    "🎣 Hold SPACE to charge, release to cast — far casts reach deep, heavy fish",
    "👀 Watch the bobber: nibbles lie, the real bite flashes ! — press SPACE then",
    "💪 Reel with SPACE, ease off when tension hits yellow — red snaps the line",
    "📒 Log every catch, spend coins in the shop on bait and better gear",
    "🌙 Fish change by spot, bait and hour — the rarest bite after midnight",
  ];
  lines.forEach((s, i) => label(ctx, s, W / 2, 372 + i * 44, 25, "#cfeaff", "center", 600));
  if (Math.sin(t * 3.4) > -0.25) label(ctx, "Press SPACE to start fishing", W / 2, 640, 34, "#ffd23f", "center", 900);
}
