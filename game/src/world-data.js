// POS LANGIT world data: the whole archipelago on one chart.
// 12 named volcanic islands, 36 delivery rings (3 approaches per island),
// 5 wind fronts, 18 refits earned on runways, 24 feats for the logbook.
// Everything is hand-placed data — no network, no assets, fully offline.

export const HEADLINE = "12 islands · 36 delivery rings · 5 wind fronts · 18 refits · 24 feats";

// The mail route snakes north-east across the chart. Each island is a
// volcano cone with a beach, a lighthouse and a white runway strip.
// peak = cone height in metres; radius = island footprint in metres.
export const ISLANDS = [
  { name: "KARANG POS",   x: 0,     z: 0,     radius: 620, peak: 300, hue: 96,  note: "home post office" },
  { name: "TELUK SURAT",  x: 1500,  z: 2600,  radius: 540, peak: 260, hue: 84,  note: "letter bay" },
  { name: "GUNUNG AMPLOP",x: -900,  z: 5200,  radius: 700, peak: 430, hue: 70,  note: "envelope peak" },
  { name: "PULAU PRANGKO",x: 1700,  z: 7600,  radius: 500, peak: 230, hue: 110, note: "stamp isle" },
  { name: "KALDERA KIRI", x: -1600, z: 10200, radius: 760, peak: 480, hue: 58,  note: "the left caldera" },
  { name: "MENARA SUAR",  x: 900,   z: 12800, radius: 460, peak: 210, hue: 122, note: "lighthouse rock" },
  { name: "SUNGAI LAVA",  x: -2100, z: 15400, radius: 720, peak: 460, hue: 44,  note: "lava river" },
  { name: "TANJUNG KIRIM",x: 1400,  z: 18000, radius: 560, peak: 280, hue: 92,  note: "dispatch cape" },
  { name: "BUKIT PAKET",  x: -700,  z: 20600, radius: 640, peak: 380, hue: 78,  note: "parcel hill" },
  { name: "LAGUNA KURIR", x: 2200,  z: 23200, radius: 520, peak: 240, hue: 116, note: "courier lagoon" },
  { name: "PUNCAK ABU",   x: -1400, z: 25800, radius: 800, peak: 520, hue: 36,  note: "ash summit" },
  { name: "UJUNG LANGIT", x: 600,   z: 28600, radius: 680, peak: 400, hue: 64,  note: "end of the sky" },
];

// Runway strip sits on the south beach of every island, offset from the cone
// so a careful pilot can land without kissing the volcano.
export function runwayPoint(island) {
  return { x: island.x + island.radius * 0.52, z: island.z - island.radius * 0.72, alt: 14 };
}

// 36 delivery rings: three approach gates per island, strung along the leg
// from the previous island (or from the start point south of KARANG POS).
// Lateral offsets swing the line left and right so the route is flown, not
// just pointed at; altitudes step down toward the island's beach.
export function buildDeliveryRings() {
  const rings = [];
  let from = { x: 0, z: -3400 };
  ISLANDS.forEach((island, islandIndex) => {
    const dx = island.x - from.x;
    const dz = island.z - from.z;
    const leg = Math.hypot(dx, dz);
    const px = -dz / leg; // perpendicular, for the swing offsets
    const pz = dx / leg;
    const gates = [
      { t: 0.34, swing: 340, alt: 430 },
      { t: 0.63, swing: -380, alt: 360 },
      { t: 0.9, swing: 150, alt: 300 },
    ];
    gates.forEach((gate, gateIndex) => {
      rings.push({
        id: rings.length + 1,
        islandIndex,
        islandName: island.name,
        gate: gateIndex + 1,
        x: from.x + dx * gate.t + px * gate.swing,
        z: from.z + dz * gate.t + pz * gate.swing,
        alt: gate.alt + (islandIndex % 3) * 35,
        radius: 150,
        delivered: false,
      });
    });
    from = { x: island.x, z: island.z };
  });
  return rings;
}

// 5 wind fronts: broad curtains of moving air between island groups.
// Inside one, the plane is pushed sideways and the airframe shakes;
// the HUD wind arrow shows direction and strength.
export const WIND_FRONTS = [
  { name: "FRONT SELATAN", x: 300,   z: 3900,  radius: 1500, pushX: 46,  pushZ: 6,   strength: 3 },
  { name: "FRONT AMPLOP",  x: 400,   z: 9000,  radius: 1600, pushX: -58, pushZ: 10,  strength: 4 },
  { name: "FRONT SUAR",    x: -600,  z: 14100, radius: 1500, pushX: 64,  pushZ: -8,  strength: 4 },
  { name: "FRONT LAVA",    x: -300,  z: 19300, radius: 1700, pushX: -72, pushZ: 12,  strength: 5 },
  { name: "FRONT ABU",     x: 400,   z: 24500, radius: 1600, pushX: 80,  pushZ: -10, strength: 5 },
];

// 18 refits: one fitted free at every runway landing, in order. Each one
// changes a real number in the flight model — bigger tank, cleaner wing,
// steadier radio needle, stronger ring magnet and so on.
export const REFITS = [
  { name: "Long-range tank",    detail: "+35 fuel capacity",        apply: (s) => { s.fuelCap += 35; } },
  { name: "Polished prop",      detail: "+12 top speed",            apply: (s) => { s.topSpeed += 12; } },
  { name: "Radio needle",       detail: "target arrow steadied",    apply: (s) => { s.needleSteady = true; } },
  { name: "Ring magnet",        detail: "rings pull parcels wider", apply: (s) => { s.ringRadius += 45; } },
  { name: "Feathered ailerons", detail: "faster roll into turns",   apply: (s) => { s.turnRate += 0.16; } },
  { name: "Lean mixture",       detail: "fuel burn -18%",           apply: (s) => { s.burnRate *= 0.82; } },
  { name: "Volcano chart",      detail: "cone warning earlier",     apply: (s) => { s.coneWarn += 160; } },
  { name: "Tailwind trim",      detail: "wind push -30%",           apply: (s) => { s.windResist += 0.3; } },
  { name: "Canvas wing patch",  detail: "+25 hull",                 apply: (s) => { s.hullCap += 25; s.hull += 25; } },
  { name: "Second tank",        detail: "+35 fuel capacity",        apply: (s) => { s.fuelCap += 35; } },
  { name: "Turbo letterbox",    detail: "boost lasts longer",       apply: (s) => { s.boostPower += 26; } },
  { name: "Gyro compass",       detail: "heading readout exact",    apply: (s) => { s.gyro = true; } },
  { name: "Wide mail door",     detail: "rings pull parcels wider", apply: (s) => { s.ringRadius += 45; } },
  { name: "High-lift flaps",    detail: "climb +20%",               apply: (s) => { s.climbRate *= 1.2; } },
  { name: "Storm shutters",     detail: "wind push -30%",           apply: (s) => { s.windResist += 0.3; } },
  { name: "Economy carburettor",detail: "fuel burn -18%",           apply: (s) => { s.burnRate *= 0.82; } },
  { name: "Golden prop tips",   detail: "+12 top speed",            apply: (s) => { s.topSpeed += 12; } },
  { name: "Postmaster's seal",  detail: "score x2 from now on",     apply: (s) => { s.scoreMul = 2; } },
];

// 24 feats for the pilot logbook. Each test reads the flight state and
// fires once; the HUD counter and the win screen report how many were earned.
export const FEATS = [
  { name: "First parcel away",  test: (s) => s.delivered >= 1 },
  { name: "Three for one isle",  test: (s) => s.delivered >= 3 },
  { name: "Quarter of the mail", test: (s) => s.delivered >= 9 },
  { name: "Half the archipelago",test: (s) => s.delivered >= 18 },
  { name: "Thirty parcels flown",test: (s) => s.delivered >= 30 },
  { name: "Every ring threaded", test: (s) => s.delivered >= 36 },
  { name: "Touchdown artist",    test: (s) => s.landings >= 1 },
  { name: "Runway regular",      test: (s) => s.landings >= 3 },
  { name: "Island hopper",       test: (s) => s.landings >= 6 },
  { name: "Refit collector",     test: (s) => s.refitsFitted >= 4 },
  { name: "Half the catalogue",  test: (s) => s.refitsFitted >= 9 },
  { name: "Front runner",        test: (s) => s.frontsCrossed >= 1 },
  { name: "Storm postman",       test: (s) => s.frontsCrossed >= 3 },
  { name: "All five fronts",     test: (s) => s.frontsCrossed >= 5 },
  { name: "High road",           test: (s) => s.alt >= 700 },
  { name: "Skimming the surf",   test: (s) => s.alt <= 60 && s.speed > 90 },
  { name: "Full throttle",       test: (s) => s.speed >= 215 },
  { name: "Slow and careful",    test: (s) => s.speed <= 78 && s.airborneTime > 20 },
  { name: "Cone dodger",         test: (s) => s.coneWarnings >= 1 },
  { name: "On fumes",            test: (s) => s.fuel <= 12 && s.delivered >= 6 },
  { name: "Early bird",          test: (s) => s.delivered >= 12 && s.elapsed < 150 },
  { name: "No scratch yet",      test: (s) => s.delivered >= 15 && s.hull >= s.hullCap },
  { name: "Banked like a gull",  test: (s) => Math.abs(s.bank) > 0.85 },
  { name: "Post office saved",   test: (s) => s.phase === "won" },
];

// Deterministic scatter for clouds, wave sparkle and palm clumps, so every
// screenshot and every run shows the same archipelago.
export function seededScatter(count, seed, spreadX, spreadZ) {
  let a = seed >>> 0;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const points = [];
  for (let i = 0; i < count; i++) {
    points.push({ x: (next() - 0.5) * spreadX, z: next() * spreadZ - 3000, s: 0.5 + next(), r: next() });
  }
  return points;
}
