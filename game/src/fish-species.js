// Species table: every fish has its own shape, colours, home spot, best hour,
// favourite bait, fight strength and coin value per kilo. Spots and times matter.
export const SPOTS = [
  { id: "pier", name: "Lantern Pier", depth: "2-5 m", tint: "#0d4d66", note: "calm, small fish, fast bites" },
  { id: "kelp", name: "Kelp Shallows", depth: "4-9 m", tint: "#0a5c50", note: "snappers hide in the weed" },
  { id: "reef", name: "Moon Reef", depth: "9-18 m", tint: "#123a6e", note: "deep, slow, heavy fish" },
];

export const BAITS = [
  { id: "worm", name: "Dock Worm", price: 2, note: "everything nibbles it" },
  { id: "shrimp", name: "Glow Shrimp", price: 6, note: "night fish love the glow" },
  { id: "lure", name: "Silver Lure", price: 12, note: "big hunters strike it hard" },
];

// shape: round | long | flat | eel ; pattern: stripes | spots | bands | plain | glow
export const SPECIES = [
  { id: "minnow", name: "Lantern Minnow", spot: "pier", hour: [18, 24], bait: "worm", shape: "round", pattern: "glow",
    body: "#f2b84b", belly: "#ffe3a3", fin: "#e07b39", kg: [0.2, 0.9], valuePerKg: 14, fight: 0.35, rarity: 1 },
  { id: "perch", name: "Amber Perch", spot: "pier", hour: [18, 22], bait: "worm", shape: "round", pattern: "bands",
    body: "#d97b2f", belly: "#f7cf8f", fin: "#8a4a1d", kg: [0.6, 2.4], valuePerKg: 18, fight: 0.55, rarity: 1 },
  { id: "moonbelly", name: "Moonbelly", spot: "pier", hour: [21, 27], bait: "shrimp", shape: "flat", pattern: "spots",
    body: "#9fd8e8", belly: "#ffffff", fin: "#4d8fb8", kg: [0.8, 3.2], valuePerKg: 30, fight: 0.7, rarity: 2 },
  { id: "snapper", name: "Kelp Snapper", spot: "kelp", hour: [18, 26], bait: "shrimp", shape: "round", pattern: "stripes",
    body: "#c94f4f", belly: "#f2a18a", fin: "#7e2a33", kg: [1.2, 5.5], valuePerKg: 26, fight: 0.95, rarity: 2 },
  { id: "ribbon", name: "Ribbon Eel", spot: "kelp", hour: [20, 27], bait: "worm", shape: "eel", pattern: "bands",
    body: "#3fae8a", belly: "#b8ecd2", fin: "#1d6b52", kg: [0.9, 4.0], valuePerKg: 34, fight: 1.05, rarity: 3 },
  { id: "glass", name: "Glass Koi", spot: "kelp", hour: [22, 27], bait: "shrimp", shape: "long", pattern: "spots",
    body: "#e8f4ff", belly: "#ffffff", fin: "#e86a92", kg: [1.0, 4.6], valuePerKg: 55, fight: 0.9, rarity: 4 },
  { id: "grouper", name: "Coral Grouper", spot: "reef", hour: [18, 24], bait: "lure", shape: "round", pattern: "spots",
    body: "#7a5aa8", belly: "#c9b3e8", fin: "#4a3570", kg: [3.0, 11.0], valuePerKg: 32, fight: 1.45, rarity: 3 },
  { id: "sail", name: "Night Sailfish", spot: "reef", hour: [19, 26], bait: "lure", shape: "long", pattern: "stripes",
    body: "#2f6fd0", belly: "#cfe6ff", fin: "#173f7d", kg: [4.0, 15.0], valuePerKg: 42, fight: 1.8, rarity: 4 },
  { id: "golden", name: "Golden Tidefish", spot: "reef", hour: [23, 27], bait: "shrimp", shape: "long", pattern: "glow",
    body: "#ffd23f", belly: "#fff3b0", fin: "#e08a00", kg: [2.5, 9.0], valuePerKg: 90, fight: 1.6, rarity: 5 },
  { id: "oldone", name: "The Old Lantern", spot: "reef", hour: [24, 27], bait: "lure", shape: "flat", pattern: "glow",
    body: "#274b73", belly: "#ffd98a", fin: "#12283f", kg: [8.0, 22.0], valuePerKg: 120, fight: 2.3, rarity: 5 },
];

// Weighted pick: right spot is required, favourite bait and favourite hour
// multiply the odds, rarity divides them. A far cast reaches deeper fish.
export function pickSpecies(rng, spotId, baitId, hour, castPower) {
  const pool = SPECIES.filter((s) => s.spot === spotId);
  let total = 0;
  const weights = pool.map((s) => {
    let w = 10 / (s.rarity * s.rarity);
    if (s.bait === baitId) w *= 3.2;
    if (hour >= s.hour[0] && hour <= s.hour[1]) w *= 2.4; else w *= 0.35;
    if (castPower > 0.72 && s.kg[1] > 4) w *= 1.9;       // far cast = deep water
    if (castPower < 0.35 && s.kg[1] > 4) w *= 0.4;        // short cast stays shallow
    total += w; return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i++) { roll -= weights[i]; if (roll <= 0) return pool[i]; }
  return pool[0];
}

export function rollCatch(rng, species) {
  const t = Math.pow(rng(), 1.6); // big ones are rare
  const kg = species.kg[0] + t * (species.kg[1] - species.kg[0]);
  const value = Math.max(1, Math.round(kg * species.valuePerKg * (0.9 + rng() * 0.35)));
  return { species, kg: Math.round(kg * 10) / 10, value };
}
