// Procedural fish art: each species is drawn from its shape, pattern and
// colours, so a Moonbelly never looks like a Kelp Snapper.
export function drawFish(ctx, x, y, size, dir, sp, t = 0, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const wag = Math.sin(t * 9 + x * 0.02) * size * 0.10;
  const L = size;                       // body length
  const H = sp.shape === "flat" ? size * 0.62 : sp.shape === "eel" ? size * 0.20
          : sp.shape === "long" ? size * 0.34 : size * 0.48;

  if (sp.pattern === "glow") {          // lantern glow halo
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, L * 0.85);
    g.addColorStop(0, "rgba(255,214,120,0.55)"); g.addColorStop(1, "rgba(255,214,120,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, L * 0.85, 0, 7); ctx.fill();
  }

  // tail fin
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.72, -H * 0.85 + wag, -L * 0.78, -H * 0.95 + wag);
  ctx.quadraticCurveTo(-L * 0.62, 0, -L * 0.78, H * 0.95 + wag);
  ctx.quadraticCurveTo(-L * 0.72, H * 0.85 + wag, -L * 0.42, 0);
  ctx.fill();
  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -H * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -H * (sp.id === "sail" ? 1.35 : 0.95), L * 0.24, -H * 0.40);
  ctx.quadraticCurveTo(0, -H * 0.30, -L * 0.18, -H * 0.42);
  ctx.fill();

  // body
  const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  grad.addColorStop(0, sp.body); grad.addColorStop(0.65, sp.body); grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  if (sp.shape === "eel") {
    ctx.moveTo(-L * 0.5, wag * 0.4);
    ctx.quadraticCurveTo(0, -H * 0.9 + wag * 0.2, L * 0.5, 0);
    ctx.quadraticCurveTo(0, H * 0.9 + wag * 0.2, -L * 0.5, wag * 0.4);
  } else {
    ctx.moveTo(-L * 0.48, 0);
    ctx.quadraticCurveTo(-L * 0.1, -H * 0.62, L * 0.30, -H * 0.34);
    ctx.quadraticCurveTo(L * 0.52, -H * 0.08, L * 0.52, 0);
    ctx.quadraticCurveTo(L * 0.52, H * 0.10, L * 0.30, H * 0.36);
    ctx.quadraticCurveTo(-L * 0.1, H * 0.62, -L * 0.48, 0);
  }
  ctx.fill();

  // patterns, clipped to the body
  ctx.save(); ctx.clip();
  if (sp.pattern === "stripes" || sp.pattern === "bands") {
    ctx.fillStyle = "rgba(20,30,60,0.35)";
    const n = sp.pattern === "stripes" ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const bx = -L * 0.34 + i * (L * 0.17);
      ctx.beginPath(); ctx.ellipse(bx, 0, L * 0.035, H * 0.62, 0.25, 0, 7); ctx.fill();
    }
  } else if (sp.pattern === "spots") {
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    for (let i = 0; i < 9; i++) {
      const px = -L * 0.36 + ((i * 37) % 70) / 100 * L;
      const py = -H * 0.30 + ((i * 53) % 55) / 100 * H;
      ctx.beginPath(); ctx.arc(px, py, L * 0.035, 0, 7); ctx.fill();
    }
  } else if (sp.pattern === "glow") {
    ctx.fillStyle = "rgba(255,240,180,0.95)";
    for (let i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.arc(-L * 0.34 + i * L * 0.15, H * 0.16, L * 0.028, 0, 7); ctx.fill();
    }
  }
  ctx.restore();

  // pectoral fin + gill + eye + mouth
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(L * 0.10, H * 0.10);
  ctx.quadraticCurveTo(-L * 0.08, H * 0.55, L * 0.16, H * 0.42);
  ctx.fill();
  ctx.strokeStyle = "rgba(10,25,45,0.45)"; ctx.lineWidth = Math.max(1.5, L * 0.018);
  ctx.beginPath(); ctx.arc(L * 0.26, 0, H * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(L * 0.38, -H * 0.14, Math.max(2.5, L * 0.045), 0, 7); ctx.fill();
  ctx.fillStyle = "#10233c";
  ctx.beginPath(); ctx.arc(L * 0.40, -H * 0.14, Math.max(1.4, L * 0.026), 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(10,25,45,0.6)";
  ctx.beginPath(); ctx.arc(L * 0.50, H * 0.06, L * 0.045, 0.4, 2.2); ctx.stroke();
  ctx.restore();
}

export function rarityStars(rarity) { return "★".repeat(rarity) + "☆".repeat(5 - rarity); }
