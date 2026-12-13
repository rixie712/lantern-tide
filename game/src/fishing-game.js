// Game state machine: title -> charge -> cast -> wait for the bite -> hook ->
// tension fight -> catch card -> log/shop, across one night (18:00-03:00).
import { SPOTS, BAITS, SPECIES, pickSpecies, rollCatch } from "./fish-species.js";
import { makeRng, clamp, randRange } from "./rng.js";
import { SURFACE } from "./scene-renderer.js";
import { sfx } from "./audio-synth.js";

export class FishingGame {
  constructor(seed = 7) {
    this.rng = makeRng(seed);
    this.phase = "title";
    this.panel = null;
    this.spotIndex = 0; this.baitIndex = 0;
    this.coins = 60; this.caught = 0; this.log = [];
    this.baitCounts = [14, 5, 2];
    this.rodLevel = 0; this.reelLevel = 0;
    this.hour = 18; this.power = 0; this.tension = 0;
    this.bobber = { x: 900, y: SURFACE, visible: false, dip: 0 };
    this.castAnim = null; this.targetFish = null; this.pendingCatch = null;
    this.particles = []; this.ambient = [];
    this.message = ""; this.messageT = 0; this.lastCatch = null;
    this.rodTip = null; this.phaseT = 0; this.held = false;
    this.safeLo = 0.30; this.safeHi = 0.78;
    this.fishStamina = 1; this.fishDistance = 1; this.surgeT = 0; this.strainT = 0;
    this.refreshShop(); this.spawnAmbient();
  }
  get spot() { return SPOTS[this.spotIndex]; }
  say(text, secs = 3.2) { this.message = text; this.messageT = secs; }

  refreshShop() {
    this.shopItems = [
      { id: "bait0", icon: "🪱", name: "Dock Worm ×10", note: BAITS[0].note, price: 15, owned: false },
      { id: "bait1", icon: "🦐", name: "Glow Shrimp ×5", note: BAITS[1].note, price: 26, owned: false },
      { id: "bait2", icon: "✨", name: "Silver Lure ×3", note: BAITS[2].note, price: 34, owned: false },
      { id: "rod", icon: "🎣", name: "Bamboo Pro Rod", note: "wider green tension zone", price: 120, owned: this.rodLevel > 0 },
      { id: "reel", icon: "🌀", name: "Swift Reel", note: "reels fish in 45% faster", price: 100, owned: this.reelLevel > 0 },
    ];
  }
  buy(item) {
    if (item.owned || this.coins < item.price) { sfx.error(); return false; }
    this.coins -= item.price; sfx.coin();
    if (item.id === "bait0") this.baitCounts[0] += 10;
    if (item.id === "bait1") this.baitCounts[1] += 5;
    if (item.id === "bait2") this.baitCounts[2] += 3;
    if (item.id === "rod") { this.rodLevel = 1; this.safeLo = 0.22; this.safeHi = 0.86; }
    if (item.id === "reel") this.reelLevel = 1;
    this.say(`Bought ${item.name}!`);
    this.refreshShop();
    return true;
  }

  spawnAmbient() {
    this.ambient = [];
    const pool = SPECIES.filter((s) => s.spot === this.spot.id);
    for (let i = 0; i < 7; i++) {
      const sp = pool[i % pool.length];
      this.ambient.push({
        sp, x: randRange(this.rng, 430, 1220), y: randRange(this.rng, 390, 680),
        dir: this.rng() > 0.5 ? 1 : -1, size: randRange(this.rng, 62, 128),
        speed: randRange(this.rng, 14, 34), phase: this.rng() * 9,
      });
    }
  }
  setSpot(i) {
    if (this.phase !== "idle" && this.phase !== "title") { this.say("Finish this cast first!"); return; }
    this.spotIndex = i; this.spawnAmbient();
    this.say(`${this.spot.name} — ${this.spot.note}`);
  }
  setBait(i) {
    this.baitIndex = i;
    this.say(`${BAITS[i].name} ×${this.baitCounts[i]} — ${BAITS[i].note}`);
  }

  press() {  // SPACE / mouse down
    if (this.panel) return;
    if (this.phase === "title") { this.phase = "idle"; this.say("Hold SPACE to charge your first cast!"); return; }
    if (this.phase === "summary") { this.resetNight(); return; }
    if (this.phase === "caught") { this.phase = "idle"; this.lastCatch = null; return; }
    if (this.phase === "idle") {
      if (this.baitCounts[this.baitIndex] <= 0) {
        this.say(`Out of ${BAITS[this.baitIndex].name}! Buy more in the Shop (S).`); sfx.error(); return;
      }
      this.phase = "charging"; this.power = 0; this.phaseT = 0;
    } else if (this.phase === "waiting" || this.phase === "nibble") {
      // Striking at a nibble scares the fish away: reading beats mashing.
      this.splash(this.bobber.x, SURFACE, 16);
      this.say("Too soon! That was only a nibble — the fish bolted.");
      this.endCast(); sfx.splash();
    } else if (this.phase === "bite") {
      this.hookFish(this.phaseT < 0.38);
    }
  }
  release() {  // SPACE / mouse up
    if (this.phase === "charging") this.cast();
  }
  cast() {
    this.baitCounts[this.baitIndex]--;
    const power = this.power;
    const targetX = 620 + power * 560;
    this.castAnim = { x: 452, y: 148, t: 0, fromX: 452, fromY: 148, toX: targetX, power };
    this.phase = "casting"; this.phaseT = 0; sfx.cast();
  }
  landBobber() {
    const power = this.castAnim.power;
    this.bobber = { x: this.castAnim.toX, y: SURFACE, visible: true, dip: 0 };
    this.castAnim = null;
    this.splash(this.bobber.x, SURFACE, 22); sfx.splash();
    const species = pickSpecies(this.rng, this.spot.id, BAITS[this.baitIndex].id, this.hour, power);
    this.pendingCatch = rollCatch(this.rng, species);
    const size = clamp(84 + this.pendingCatch.kg * 13, 92, 238);
    this.targetFish = {
      sp: species, size, dir: -1,
      x: clamp(this.bobber.x + randRange(this.rng, 260, 420), 500, 1240),
      y: randRange(this.rng, 430, 600),
    };
    this.phase = "waiting"; this.phaseT = 0;
    this.waitFor = randRange(this.rng, 2.2, 5.2) * (this.baitIndex === 1 ? 0.8 : 1);
    this.nibblesLeft = Math.floor(randRange(this.rng, 1, 3.4));
    this.say(power > 0.72 ? "Deep water… something heavy lives down there." : "Bobber down. Watch it closely…");
  }
  hookFish(perfect) {
    this.phase = "fight"; this.phaseT = 0;
    this.tension = 0.42; this.strainT = 0;
    this.fishStamina = perfect ? 0.72 : 1;
    this.fishDistance = clamp(0.45 + this.power * 0.5, 0.5, 0.95);
    this.surgeT = randRange(this.rng, 1.2, 2.4);
    if (perfect) { this.pendingCatch.value = Math.round(this.pendingCatch.value * 1.25); }
    this.pendingCatch.perfect = perfect;
    this.bobber.visible = false;
    this.splash(this.targetFish.x, SURFACE, 26);
    this.say(perfect ? "PERFECT HOOK! +25% value — now land it!" : "Hooked! Keep tension in the green!");
    sfx.hook();
  }
  landFish() {
    const c = this.pendingCatch;
    this.caught++; this.coins += c.value;
    this.log.push(c); this.lastCatch = c;
    this.phase = "caught"; this.phaseT = 0;
    this.splash(520, SURFACE, 34);
    this.say(`${c.species.name} sold to the pier buyer for ${c.value} coins!`, 4);
    sfx.catchFish(c.species.rarity >= 4);
    this.targetFish = null; this.pendingCatch = null;
  }
  loseFish(reason) {
    this.say(reason, 4); sfx.snap();
    if (this.targetFish) this.splash(this.targetFish.x, SURFACE, 20);
    this.endCast();
  }
  endCast() {
    this.phase = "idle"; this.phaseT = 0;
    this.bobber.visible = false; this.targetFish = null; this.pendingCatch = null;
    this.tension = 0;
  }
  resetNight() {
    this.hour = 18; this.caught = 0; this.log = []; this.lastCatch = null;
    this.phase = "idle"; this.panel = null; this.spawnAmbient();
    this.say("A new night on Lantern Pier. Hold SPACE to cast!");
  }
  splash(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: x + randRange(this.rng, -26, 26), y,
        vx: randRange(this.rng, -70, 70), vy: randRange(this.rng, -190, -60),
        r: randRange(this.rng, 2, 5.5), life: randRange(this.rng, 0.5, 1),
        color: "#cfeeff",
      });
    }
  }

  update(dt) {
    this.phaseT += dt;
    if (this.messageT > 0) this.messageT -= dt;
    // ambient fish drift and wrap
    for (const f of this.ambient) {
      f.x += f.dir * f.speed * dt;
      if (f.x > 1300) { f.x = 1300; f.dir = -1; }
      if (f.x < 400) { f.x = 400; f.dir = 1; }
    }
    // particles
    for (const p of this.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt; p.life -= dt * 1.4; }
    this.particles = this.particles.filter((p) => p.life > 0 && p.y < SURFACE + 26);

    if (this.panel || this.phase === "title" || this.phase === "summary") return;
    // the night passes: 18:00 -> 03:00 in four minutes
    this.hour += dt * (9 / 240);
    if (this.hour >= 27 && this.phase === "idle") { this.phase = "summary"; return; }

    if (this.phase === "charging") {
      this.power = clamp(this.power + dt * 0.85, 0, 1);
      if (this.power >= 1 && this.phaseT > 1.6) this.cast(); // held too long: it flies anyway
    } else if (this.phase === "casting") {
      const a = this.castAnim; a.t += dt * 1.5;
      const t = clamp(a.t, 0, 1);
      a.x = a.fromX + (a.toX - a.fromX) * t;
      a.y = a.fromY + (SURFACE - a.fromY) * t - Math.sin(t * Math.PI) * 190;
      if (t >= 1) this.landBobber();
    } else if (this.phase === "waiting" || this.phase === "nibble" || this.phase === "bite") {
      const f = this.targetFish;
      if (f) { // the fish circles in toward the bait, readable before it bites
        const tx = this.bobber.x + (this.phase === "bite" ? 0 : 90);
        f.x += clamp(tx - f.x, -1, 1) * 95 * dt;
        f.y += clamp(392 - f.y, -1, 1) * 70 * dt;
        f.dir = f.x > this.bobber.x ? -1 : 1;
      }
      this.bobber.dip = this.phase === "bite" ? 16 : this.phase === "nibble" ? Math.sin(this.phaseT * 16) * 5 : 0;
      if (this.phase === "waiting" && this.phaseT >= this.waitFor) {
        if (this.nibblesLeft > 0) {
          this.nibblesLeft--; this.phase = "nibble"; this.phaseT = 0; sfx.nibble();
        } else {
          this.phase = "bite"; this.phaseT = 0; sfx.bite();
          this.splash(this.bobber.x, SURFACE, 14);
        }
      } else if (this.phase === "nibble" && this.phaseT > 0.85) {
        this.phase = "waiting"; this.phaseT = 0;
        this.waitFor = randRange(this.rng, 0.9, 2.2);
      } else if (this.phase === "bite" && this.phaseT > 1.05) {
        this.say("It stole the bait and vanished… wait for the ! next time.");
        this.endCast();
      }
    } else if (this.phase === "fight") {
      this.updateFight(dt);
    } else if (this.phase === "caught" && this.phaseT > 6) {
      this.phase = "idle"; this.lastCatch = null;
    }
  }

  updateFight(dt) {
    const f = this.targetFish, sp = f.sp;
    this.surgeT -= dt;
    const surging = this.surgeT < 0.55 && this.surgeT > 0;
    if (this.surgeT <= 0) {
      this.surgeT = randRange(this.rng, 1.6, 3.0) / (0.6 + sp.fight * 0.4);
      this.splash(f.x, SURFACE, 18);
    }
    const surgePower = surging ? sp.fight * clamp(this.fishStamina + 0.25, 0.3, 1.1) : 0;
    if (this.held) {
      this.tension += dt * (0.42 + surgePower * 0.55);
      const inGreen = this.tension >= this.safeLo && this.tension <= this.safeHi;
      const reelRate = (inGreen ? 0.20 : 0.07) * (this.reelLevel ? 1.45 : 1);
      this.fishDistance -= dt * reelRate;
      this.fishStamina -= dt * (inGreen ? 0.16 : 0.05);
      if (Math.random() < 0.35) sfx.reel();
    } else {
      this.tension -= dt * 0.55;
      this.fishDistance += dt * (0.028 + surgePower * 0.075);
      this.fishStamina += dt * 0.02;
    }
    this.tension = clamp(this.tension + surgePower * dt * 0.30, 0, 1.18);
    this.fishStamina = clamp(this.fishStamina, 0, 1);
    // fish position: pulled toward the pier, leaping when it surges
    f.x = 540 + this.fishDistance * 560;
    const leap = surging ? Math.sin((0.55 - this.surgeT) / 0.55 * Math.PI) : 0;
    f.y = 452 + Math.sin(this.phaseT * 3.1) * 42 - leap * 238;
    f.dir = -1;
    if (leap > 0.75 && Math.random() < 0.5) this.splash(f.x, SURFACE, 5);

    if (this.tension >= 1) {
      this.strainT += dt;
      if (this.strainT > 0.38) return this.loseFish("SNAP! The line broke — ease off in the yellow!");
    } else this.strainT = Math.max(0, this.strainT - dt);
    if (this.fishDistance > 1.12) return this.loseFish("It ran too far and shook the hook free…");
    if (this.fishDistance <= 0.02 || (this.fishStamina <= 0 && this.fishDistance < 0.30)) this.landFish();
  }
}
