// The night pier scene: dusk sky, moon, lanterns, a cutaway sea so the fish
// under the surface are visible, the angler, rod, line, bobber and splashes.
import { drawFish } from "./fish-art.js";
import { clamp, lerp } from "./rng.js";

export const W = 1280, H = 800, SURFACE = 308;
export const ROD_TIP = { x: 452, y: 148 };

function skyColors(hour) {
  const night = clamp((hour - 18.5) / 3.5, 0, 1);      // 18:00 dusk -> 22:00 night
  const mix = (a, b) => a.map((v, i) => Math.round(lerp(v, b[i], night)));
  const css = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
  return {
    top: css(mix([58, 74, 138], [8, 16, 44])),
    mid: css(mix([238, 140, 92], [24, 52, 96])),
    low: css(mix([255, 196, 120], [38, 92, 122])),
    night,
  };
}

export function drawScene(ctx, st, t) {
  const sky = skyColors(st.hour);
  const g = ctx.createLinearGradient(0, 0, 0, SURFACE);
  g.addColorStop(0, sky.top); g.addColorStop(0.62, sky.mid); g.addColorStop(1, sky.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, SURFACE);

  // stars fade in with the night
  ctx.fillStyle = `rgba(255,255,255,${0.25 + sky.night * 0.7})`;
  for (let i = 0; i < 90; i++) {
    const x = (i * 173) % W, y = (i * 97) % 230;
    ctx.globalAlpha = 0.35 + ((i * 31) % 60) / 100;
    ctx.fillRect(x, y, 2.4, 2.4);
  }
  ctx.globalAlpha = 1;

  // moon with halo + reflection path
  const mx = 1090, my = 92;
  const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 130);
  halo.addColorStop(0, "rgba(255,244,200,0.65)"); halo.addColorStop(1, "rgba(255,244,200,0)");
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(mx, my, 130, 0, 7); ctx.fill();
  ctx.fillStyle = "#fff3cf"; ctx.beginPath(); ctx.arc(mx, my, 42, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(220,200,160,0.55)";
  [[-14, -8, 9], [12, 10, 7], [4, -20, 5]].forEach(([dx, dy, r]) => {
    ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, 7); ctx.fill();
  });

  // distant island silhouettes
  ctx.fillStyle = "rgba(18,38,66,0.85)";
  ctx.beginPath();
  ctx.moveTo(560, SURFACE); ctx.quadraticCurveTo(700, 238, 850, SURFACE);
  ctx.quadraticCurveTo(980, 258, 1120, SURFACE); ctx.lineTo(1280, SURFACE);
  ctx.quadraticCurveTo(1210, 268, 1280, 282); ctx.lineTo(1280, SURFACE); ctx.closePath(); ctx.fill();

  // sea: cutaway gradient, lighter at the surface so shapes stay readable
  const sea = ctx.createLinearGradient(0, SURFACE, 0, H);
  sea.addColorStop(0, st.spot.tint); sea.addColorStop(0.45, "#0a3a56"); sea.addColorStop(1, "#061f38");
  ctx.fillStyle = sea; ctx.fillRect(0, SURFACE, W, H - SURFACE);
  // moon glitter on the surface
  ctx.strokeStyle = "rgba(255,240,190,0.5)"; ctx.lineWidth = 3; ctx.lineCap = "round";
  for (let i = 0; i < 16; i++) {
    const y = SURFACE + 8 + i * 7, wob = Math.sin(t * 2 + i * 1.7) * 14;
    const len = 26 + ((i * 41) % 50);
    ctx.beginPath(); ctx.moveTo(mx - len / 2 + wob, y); ctx.lineTo(mx + len / 2 + wob, y); ctx.stroke();
  }
  // gentle surface waves
  ctx.strokeStyle = "rgba(190,235,255,0.55)"; ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = SURFACE + Math.sin(x * 0.02 + t * 2.2) * 3;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  // light rays into the water
  ctx.fillStyle = "rgba(160,220,255,0.06)";
  for (let i = 0; i < 5; i++) {
    const x = 520 + i * 170 + Math.sin(t * 0.4 + i) * 20;
    ctx.beginPath(); ctx.moveTo(x, SURFACE); ctx.lineTo(x + 70, SURFACE);
    ctx.lineTo(x + 190, H); ctx.lineTo(x + 40, H); ctx.closePath(); ctx.fill();
  }

  drawSeabed(ctx, st, t);

  // ambient fish drifting under the surface
  for (const f of st.ambient) drawFish(ctx, f.x, f.y + Math.sin(t * 1.6 + f.phase) * 6, f.size, f.dir, f.sp, t + f.phase, 0.92);

  // the fish that is eyeing / hooked on the bait
  if (st.targetFish) {
    const f = st.targetFish;
    drawFish(ctx, f.x, f.y, f.size, f.dir, f.sp, t * (st.phase === "fight" ? 2.2 : 1), 1);
  }

  drawPierAndAngler(ctx, st, t);
  drawLineAndBobber(ctx, st, t);

  // splash particles
  for (const p of st.particles) {
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // depth ruler on the right edge
  ctx.fillStyle = "rgba(6,24,44,0.55)"; ctx.fillRect(W - 74, SURFACE + 14, 66, 430);
  ctx.fillStyle = "#cfeaff"; ctx.font = "bold 15px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(st.spot.depth, W - 41, SURFACE + 40);
  ctx.font = "13px system-ui, sans-serif"; ctx.fillStyle = "#8fc3e8";
  for (let d = 0; d <= 4; d++) ctx.fillText(`${d * 4}m`, W - 41, SURFACE + 84 + d * 92);
}

function drawSeabed(ctx, st, t) {
  // sandy floor
  ctx.fillStyle = "#8a6f4d";
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, H - 34 - Math.sin(x * 0.008) * 16);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,230,180,0.25)";
  for (let i = 0; i < 40; i++) ctx.fillRect((i * 211) % W, H - 18 - ((i * 37) % 26), 5, 3);

  if (st.spot.id === "kelp") {
    for (let i = 0; i < 14; i++) {
      const x = 420 + i * 62, sway = Math.sin(t * 1.3 + i * 1.4) * 16;
      ctx.strokeStyle = i % 2 ? "#1d7a52" : "#27a06a"; ctx.lineWidth = 6; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x, H - 30);
      ctx.quadraticCurveTo(x + sway, H - 190, x + sway * 1.7, H - 300 - (i % 4) * 34); ctx.stroke();
      ctx.fillStyle = "#35c483";
      ctx.beginPath(); ctx.ellipse(x + sway * 1.7, H - 306 - (i % 4) * 34, 7, 16, sway * 0.03, 0, 7); ctx.fill();
    }
  } else if (st.spot.id === "reef") {
    for (let i = 0; i < 9; i++) {
      const x = 460 + i * 96;
      ctx.fillStyle = "#3b4a6b";
      ctx.beginPath(); ctx.ellipse(x, H - 44, 66, 40, 0, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = i % 2 ? "#e86a92" : "#f2a03d"; ctx.lineWidth = 7; ctx.lineCap = "round";
      for (let b = -1; b <= 1; b++) {
        ctx.beginPath(); ctx.moveTo(x + b * 22, H - 66);
        ctx.quadraticCurveTo(x + b * 34, H - 110, x + b * 46, H - 128 - Math.abs(b) * -14); ctx.stroke();
      }
    }
  } else {
    // pier spot: rocks and shells
    for (let i = 0; i < 8; i++) {
      const x = 480 + i * 104;
      ctx.fillStyle = "#46586e";
      ctx.beginPath(); ctx.ellipse(x, H - 40, 48, 26, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#f2d7c9";
      ctx.beginPath(); ctx.arc(x + 58, H - 30, 9, Math.PI, 0); ctx.fill();
    }
  }
  // rising bubbles
  ctx.strokeStyle = "rgba(210,240,255,0.6)"; ctx.lineWidth = 1.6;
  for (let i = 0; i < 22; i++) {
    const x = 380 + ((i * 149) % 860);
    const y = H - 60 - ((t * 26 + i * 83) % 400);
    ctx.beginPath(); ctx.arc(x + Math.sin(t * 2 + i) * 5, y, 3 + (i % 3) * 1.6, 0, 7); ctx.stroke();
  }
}

function drawPierAndAngler(ctx, st, t) {
  // pier deck + posts
  ctx.fillStyle = "#6b4a2f"; ctx.fillRect(0, 292, 372, 20);
  ctx.fillStyle = "#7d5836";
  for (let x = 4; x < 372; x += 46) ctx.fillRect(x, 292, 40, 20);
  ctx.fillStyle = "#4e3520";
  [26, 150, 300, 352].forEach((x) => ctx.fillRect(x, 312, 18, 330));
  ctx.fillStyle = "rgba(30,60,80,0.35)";
  [26, 150, 300, 352].forEach((x) => ctx.fillRect(x, SURFACE, 18, 330));

  // lantern posts with warm glow
  for (const lx of [52, 330]) {
    ctx.fillStyle = "#3c2a1a"; ctx.fillRect(lx - 4, 168, 8, 126);
    const flicker = 0.9 + Math.sin(t * 11 + lx) * 0.08;
    const glow = ctx.createRadialGradient(lx, 152, 4, lx, 152, 92 * flicker);
    glow.addColorStop(0, "rgba(255,196,96,0.75)"); glow.addColorStop(1, "rgba(255,196,96,0)");
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, 152, 92 * flicker, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffd98a"; ctx.fillRect(lx - 13, 134, 26, 36);
    ctx.strokeStyle = "#3c2a1a"; ctx.lineWidth = 3; ctx.strokeRect(lx - 13, 134, 26, 36);
    ctx.fillStyle = "#3c2a1a";
    ctx.beginPath(); ctx.moveTo(lx - 19, 134); ctx.lineTo(lx, 118); ctx.lineTo(lx + 19, 134); ctx.closePath(); ctx.fill();
  }

  // tackle box + bucket of caught fish on the deck
  ctx.fillStyle = "#b8433a"; ctx.fillRect(88, 258, 64, 34);
  ctx.fillStyle = "#8e2f28"; ctx.fillRect(88, 258, 64, 10);
  ctx.fillStyle = "#d9e6ee";
  ctx.beginPath(); ctx.moveTo(196, 258); ctx.lineTo(240, 258); ctx.lineTo(234, 292); ctx.lineTo(202, 292); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#7d97a8"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(218, 258, 20, Math.PI, 0); ctx.stroke();
  if (st.caught > 0) { // a tail sticking out of the bucket
    ctx.fillStyle = "#f2b84b";
    ctx.beginPath(); ctx.moveTo(218, 258); ctx.lineTo(204, 232); ctx.lineTo(232, 232); ctx.closePath(); ctx.fill();
  }

  // angler: hat, jacket, boots, arms to the rod
  const ax = 268, feet = 292;
  const lean = st.phase === "fight" ? -8 - st.tension * 10 : st.phase === "charging" ? -st.power * 8 : 0;
  ctx.strokeStyle = "#24344d"; ctx.lineWidth = 15; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(ax, feet - 58); ctx.lineTo(ax - 14, feet - 4); ctx.stroke();  // legs
  ctx.beginPath(); ctx.moveTo(ax, feet - 58); ctx.lineTo(ax + 20, feet - 4); ctx.stroke();
  ctx.fillStyle = "#173f35"; ctx.fillRect(ax - 26, feet - 10, 24, 10); ctx.fillRect(ax + 10, feet - 10, 24, 10); // boots
  ctx.fillStyle = "#1f7a6d";                                                              // jacket
  ctx.beginPath();
  ctx.moveTo(ax - 24, feet - 52); ctx.quadraticCurveTo(ax - 28 + lean, feet - 108, ax + lean, feet - 118);
  ctx.quadraticCurveTo(ax + 30 + lean, feet - 108, ax + 24, feet - 52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f2c79b";                                                              // head
  ctx.beginPath(); ctx.arc(ax + 4 + lean, feet - 136, 21, 0, 7); ctx.fill();
  ctx.fillStyle = "#e8a13a";                                                              // hat
  ctx.beginPath(); ctx.ellipse(ax + 4 + lean, feet - 150, 34, 9, -0.06, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + 4 + lean, feet - 152, 20, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#10233c"; ctx.beginPath(); ctx.arc(ax + 16 + lean, feet - 136, 3, 0, 7); ctx.fill();
  // arms reaching to the rod grip
  ctx.strokeStyle = "#1f7a6d"; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(ax + 14 + lean, feet - 104); ctx.lineTo(ax + 62, feet - 96); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 10 + lean, feet - 92); ctx.lineTo(ax + 48, feet - 78); ctx.stroke();
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath(); ctx.arc(ax + 62, feet - 96, 8, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + 48, feet - 78, 8, 0, 7); ctx.fill();

  // rod, bending with tension / charge
  const bend = st.phase === "fight" ? st.tension * 46 : st.phase === "charging" ? st.power * 30 : 6;
  const tip = { x: ROD_TIP.x, y: ROD_TIP.y + bend * 0.55 };
  st.rodTip = tip;
  ctx.strokeStyle = "#5a3d22"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(ax + 34, feet - 66);
  ctx.quadraticCurveTo(ax + 130, feet - 128 + bend * 0.3, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = "#c9a86a"; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(ax + 34, feet - 66);
  ctx.quadraticCurveTo(ax + 130, feet - 128 + bend * 0.3, tip.x, tip.y); ctx.stroke();
  // reel
  ctx.fillStyle = "#d9e6ee"; ctx.beginPath(); ctx.arc(ax + 52, feet - 62, 11, 0, 7); ctx.fill();
  ctx.strokeStyle = "#5a6b7a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(ax + 52, feet - 62, 11, 0, 7); ctx.stroke();
}

function drawLineAndBobber(ctx, st, t) {
  const tip = st.rodTip || ROD_TIP;
  let end = null;
  if (st.phase === "casting" && st.castAnim) end = st.castAnim;
  else if (st.phase === "fight" && st.targetFish) end = { x: st.targetFish.x + st.targetFish.size * 0.45 * st.targetFish.dir, y: st.targetFish.y };
  else if (st.bobber.visible) end = { x: st.bobber.x, y: st.bobber.y + st.bobber.dip };
  if (!end) return;

  const taut = st.phase === "fight" ? st.tension : 0.15;
  const sag = lerp(90, 4, taut);
  ctx.strokeStyle = st.phase === "fight" && st.tension > 0.85 ? "#ff8a7a" : "rgba(240,248,255,0.92)";
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag, end.x, end.y);
  ctx.stroke();

  if (st.bobber.visible && st.phase !== "fight") {
    const bx = st.bobber.x, by = st.bobber.y + st.bobber.dip + Math.sin(t * 2.4) * 2;
    // ripples, bigger when a fish nibbles
    const ripple = st.phase === "bite" ? 46 : st.phase === "nibble" ? 30 : 17;
    ctx.strokeStyle = "rgba(200,240,255,0.75)"; ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const r = ripple * (0.45 + i * 0.34) + Math.sin(t * 3 - i) * 3;
      ctx.beginPath(); ctx.ellipse(bx, SURFACE + 4, r, r * 0.26, 0, 0, 7); ctx.stroke();
    }
    ctx.fillStyle = "#e23b3b"; ctx.beginPath(); ctx.arc(bx, by, 11, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = "#7a2020"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bx, by, 11, 0, 7); ctx.stroke();
    ctx.fillStyle = "#ffd23f"; ctx.fillRect(bx - 2, by - 24, 4, 14);
    if (st.phase === "bite" || st.phase === "nibble") {
      ctx.font = "900 54px system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.lineWidth = 8; ctx.strokeStyle = "#7a1d12";
      const mark = st.phase === "bite" ? "!" : "?";
      ctx.strokeText(mark, bx, by - 44); ctx.fillStyle = "#ffd23f"; ctx.fillText(mark, bx, by - 44);
    }
  }
}
