// Cold Steel: map types, chosen apart from the biome (by chance in a skirmish, anyMap in ui.js). cfg.map is an id of MAPS; campaigns and Last Stand leave it out and get the open field.
// canyon, maze and fort put wall blocks (props cliff, ruin and rampart, 64 x 64) on the field, cross a trench no legs can wade ('deep'), isle shallow water, pit a hole in the middle with one bridge, ring a round ruin with four gaps. Everything is drawn from Math.random while the map is built, so both players of an online battle get the same.
const MAPS = {
  open: { name: 'Open Field', d: 'Nothing but the land itself.' },
  canyon: { name: 'Canyon', d: 'Three winding lanes between rock that nothing breaks, with a few ways across.' },
  cross: { name: 'Crossing', d: 'A trench splits the field. Legs need one of three bridges; hovercraft, wings and shells do not.' },
  maze: { name: 'Ruins Maze', d: 'Short streets and blind corners. Heavy fire opens walls.' },
  fort: { name: 'Fortress', d: 'The enemy starts behind ramparts with three gates. In a duel, a coin decides who holds them.' },
  isle: { name: 'Islands', d: 'Patches of dry ground. The shallows between slow and cool everyone on legs.' },
  pit: { name: 'Sinkhole', d: 'A great pit in the middle. Go round it, or risk the one bridge.' },
  ring: { name: 'Ringwork', d: 'A round ruin holds the middle, with four ways in. Heavy fire makes more.' },
};
// Look of the wall blocks by biome, in the order their variants are numbered: [rock, top, texture].
const ROCKS = { city: ['conc', 'slate', 'b'], forest: ['rock', 'moss', 0], arctic: ['rock', 'snow', 0], beach: ['sandrock', 'sandrock', 0], waste: ['redrock', 'redrock', 'b'], mire: ['rock', 'moss', 't'], necro: ['slate', 'stone', 'b'], caldera: ['basalt', 'char', 0], foundry: ['rust', 'metal', 'p'], hive: ['sinew', 'flesh', 0], salt: ['salt', 'salt', 0], orbit: ['hull', 'slate', 'p'], fungal: ['slate', 'cap', 0], yard: ['rust', 'metal', 'p'], glass: ['slate', 'ice', 0] };
const DEEP = { forest: 'water', beach: 'water', arctic: 'water', mire: 'bog', caldera: 'lava', foundry: 'lava', hive: 'bile', salt: 'brine', orbit: 'void', fungal: 'glow', yard: 'oil' }; // the others have a dark pit
const WADE = { mire: 'bog', caldera: 'coolant', foundry: 'coolant', hive: 'bile', salt: 'brine', orbit: 'coolant', fungal: 'glow', yard: 'coolant' }; // shallows; the others have water
Object.assign(PROPS, {
  cliff: { w: 64, d: 64, h: 60, hp: 9999, hard: 5, solid: true, rub: 'rock', lay: true, v: 45, draw(r, v) { const [m, t, x] = Object.values(ROCKS)[v / 3 | 0] || ROCKS.forest, k = v % 3, H = [46, 54, 40][k], ox = [-3, 3, 1][k], oy = [2, -2, 3][k]; G.box(0, 0, 0, 64, 64, 30, MAT[m], x); G.tube([ox, oy, 0], [ox, oy, H], 40, 31, MAT[m], 9, x); G.tube([ox, oy, H], [ox - 2, oy - 2, H + 4], 29, 22, MAT[t], 9); for (const [a, b, h, r] of [[[22, 25, 24, 13], [-23, 22, 30, 12]], [[-22, 24, 26, 14], [24, -20, 34, 12]], [[20, 26, 20, 12], [-26, -14, 32, 13]]][k]) { G.tube([a, b, 0], [a, b, h], r + 3, r, MAT[m], 7, x); G.tube([a, b, h], [a, b, h + 3], r - 1, r * .6, MAT[t], 7); } } },
  ruin: { w: 64, d: 64, h: 54, hp: 420, hard: 4, rub: 'stone', lay: true, v: 45, draw(r, v) { const [m, t] = Object.values(ROCKS)[v / 3 | 0] || ROCKS.city, k = v % 3, q = MAT[m], x = { rock: 'b', sandrock: 'b', basalt: 'b', rust: 'p', sinew: 0, salt: 'b', hull: 'p' }[m] ?? 'w'; G.box(0, 0, 0, 64, 64, 24, q, x); G.box([-16, 14, 0][k], -10, 24, [32, 36, 64][k], 44, 14, q, x, 1, .96); G.box([-20, 20, -16][k], -18, 38, [22, 20, 28][k], 26, [14, 10, 8][k], q, 0, .8, .8); G.box([14, -14, 18][k], 14, 24, 22, 20, 5, MAT[t], 0, .6, .6); G.box([18, -18, -20][k], 22, 24, 7, 7, 15, q, 0, .7, .7); } },
  rampart: { w: 64, d: 64, h: 64, hp: 900, hard: 5, rub: 'stone', lay: true, v: 45, draw(r, v) { const [m, t, x] = Object.values(ROCKS)[v / 3 | 0] || ROCKS.city, k = v % 3, q = MAT[m]; G.box(0, 0, 0, 64, 64, 40, q, x || 'b', 1, 1); G.box(0, 0, 40, 64, 64, 3, MAT.dark); for (const y of [-26, 26]) for (const i of [-22, 0, 22]) G.box(i, y, 43, 14, 11, 11, q); for (const i of [-26, 26]) G.box(i, 0, 43, 11, 14, 11, q); G.box(0, 33, 0, 14, 4, 34, q, 0, .9, .8); if (k === 1) G.box(0, 0, 43, 24, 24, 16, MAT[t], 'w', .9, .9); else if (k === 2) { G.box(0, 0, 43, 16, 12, 6, MAT.dark); G.box(0, 7, 45, 8, 2, 3, MAT.gAmber); } } },
  // Breakers' Yard and Glasslands.
  heap: { w: 58, d: 44, h: 38, hp: 240, hard: 4, rub: 'rust', v: 3, draw(r, v) { const s = v % 2 ? 1 : -1; G.tube([0, 0, 0], [2 * s, 0, 16], 28, 19, MAT.rust, 9, 'p'); G.tube([2 * s, 0, 16], [5 * s, 0, 30], 18, 7, MAT.dark, 7, 'p'); for (const [x, y, z, a, b, c, m] of [[-17, 14, 6, 14, 9, 8, 'blue'], [14, 16, 9, 16, 8, 6, 'red'], [-4, 17, 17, 11, 10, 7, 'haz'], [18, -4, 14, 10, 14, 7, 'metal'], [-15, -6, 17, 12, 10, 8, 'slate'], [4, 6, 28, 10, 9, 7, 'metal']]) G.box(x * s, y, z, a, b, c, MAT[m], 0, .85, .8); G.limb([-8 * s, 10, 18], [-22 * s, 18, 34], 2, 1.5, MAT.metal); G.limb([10 * s, 8, 22], [20 * s, 12, 38], 1.8, 1.8, MAT.rust); } },
  cubes: { w: 30, d: 24, h: 34, hp: 110, hard: 3, rub: 'rust', v: 3, draw(r, v) { const c = [MAT.blue, MAT.red, MAT.rust, MAT.haz, MAT.slate]; for (let i = 0; i < 3 - (v === 2); i++) { G.box([0, 2, -2][i], [0, -1, 1][i], i * 11, 28, 22, 10, c[(i * 2 + v) % 5], 'p', .96, .96); G.box([0, 2, -2][i], 11, i * 11 + 3, 24, 1.5, 2, MAT.dark); } } },
  magnet: { w: 44, d: 38, h: 88, hp: 260, hard: 4, rub: 'rust', v: 2, draw(r, v) { const s = v ? 1 : -1; G.box(0, 0, 0, 42, 36, 8, MAT.dark, 'p'); G.box(0, 0, 8, 26, 24, 16, MAT.haz, 'h'); G.box(7 * s, 12, 12, 9, 2, 8, MAT.gAmber); for (const y of [-6, 6]) { G.limb([-4 * s, y, 24], [18 * s, y * .4, 82], 2.6, 2, MAT.rust); G.limb([-10 * s, y, 24], [18 * s, y * .4, 82], 1.6, 1.4, MAT.metal); } G.limb([18 * s, 0, 82], [18 * s, 0, 58], 1, 1, MAT.dark); G.tube([18 * s, 0, 50], [18 * s, 0, 57], 12, 11, MAT.metal, 12); G.tube([18 * s, 0, 47], [18 * s, 0, 50], 10, 12, MAT.gBlue, 12); } },
  prism: { w: 24, d: 20, h: 40, hp: 24, hard: 1, rub: 'glass', ex: 46, tint: '#8ae0cc', v: 3, draw(r, v) { for (const [x, y, X, Y, h, w] of [[[0, 0, 3, 0, 38, 6], [-7, 4, -14, 6, 22, 4.5], [7, 4, 13, 7, 18, 4]], [[2, 0, -3, 0, 32, 7], [8, 3, 16, 3, 26, 4.5], [-7, 5, -12, 8, 15, 4]], [[-4, 0, -8, 0, 34, 5.5], [5, 1, 8, 2, 40, 5], [0, 6, 1, 10, 16, 4.5]]][v]) { G.limb([x, y, 0], [X * .8, Y * .8, h * .78], w, w * .8, MAT.ice); G.limb([X * .8, Y * .8, h * .78], [X, Y, h], w * .8, .6, MAT.gTeal); } } },
  splinter: { w: 13, d: 10, h: 17, hp: 6, hard: 0, tree: 1, rub: 'glass', v: 3, draw(r, v) { for (const [x, X, h] of [[[0, 2, 16], [-4, -8, 9]], [[1, -3, 13], [4, 9, 11]], [[-2, -4, 11], [3, 4, 17]]][v]) { G.limb([x, 0, 0], [X * .8, 1, h * .75], 2.6, 1.8, MAT.ice); G.limb([X * .8, 1, h * .75], [X, 1, h], 1.8, .4, MAT.gTeal); } } },
  bloom: { w: 44, d: 36, h: 30, hp: 90, hard: 3, rub: 'glass', v: 2, draw(r, v) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + v * .3, c = Math.cos(a), s = Math.sin(a), h = 16 + hash(i, v, 3) * 14; G.limb([c * 6, s * 5, 0], [c * 20, s * 15, h], 5, .8, i % 3 ? MAT.ice : MAT.slate); } G.tube([0, 0, 0], [0, 0, 15], 11, 5, MAT.slate, 7); G.tube([0, 0, 15], [0, 0, 19], 5, 1, MAT.gTeal, 7); } },
  slump: { w: 50, d: 38, h: 56, hp: 220, hard: 4, rub: 'stone', v: 2, draw(r, v) { const s = v ? 1 : -1; G.box(0, 0, 0, 48, 36, 20, MAT.slate, 'w', .92, .92); G.box(5 * s, 0, 20, 38, 28, 16, MAT.slate, 'w', .75, .8); G.box(12 * s, 0, 36, 22, 18, 18, MAT.dark, 0, .4, .5); for (const [x, y, z, h] of [[-16, 17, 20, 18], [2, 17, 36, 28], [17, 15, 34, 24], [-22, 6, 18, 14]]) G.limb([x * s, y, z], [x * s * 1.05, y + 2, z - h], 3.6, 2, MAT.ice); G.box(-8 * s, 18, 7, 7, 1.5, 7, MAT.gTeal); } },
  gate: { w: 24, d: 64, h: 46, hp: 150, hard: 3, door: true, rub: 'rust', lay: true, draw() { G.box(0, 0, 0, 16, 62, 40, MAT.rust, 'p'); for (const y of [-22, 0, 22]) G.box(0, y, 0, 21, 6, 43, MAT.dark); for (const z of [10, 28]) G.box(0, 0, z, 19, 62, 4, MAT.haz, 'h'); G.box(0, 0, 40, 22, 64, 5, MAT.metal); } },
});
Object.assign(Battle.prototype, {
  // Before the ground is painted: decides where walls and the trench are.
  layout() {
    const id = this.cfg.map; this.plan = null; this.vents = null; this.holes = null; this.haze = []; if (this.cfg.biome === 'salt') { this.broke = new Uint8Array(224 * 168); this.pan = Array.from({ length: 48 * 38 }, () => [Math.random(), Math.random()]); } else this.broke = null; if (this.cfg.own) return this.ownLay(); if (!MAPS[id] || id === 'open') { this.breachAt(); return this.steamAt(); } const L = this.plan = { id, walls: !['cross', 'isle', 'pit'].includes(id), deep: id === 'cross' || id === 'pit', solid: [] };
    if (id === 'canyon') {
      const p = [0, 1, 2].map(() => Math.random() * TAU), c = (n, i) => 3 + n * 7 + Math.sin(i * .42 + p[n]) * 1.4, X = [7, 12, 18].map(i => i + (Math.random() * 3 | 0));
      for (let j = 0; j < 21; j++) for (let i = 4; i < 24; i++) if (![0, 1, 2].some(n => Math.abs(j - c(n, i)) < 1.7) && !X.some((a, n) => (i === a || i === a + 1) && j > c(0, i) && j < c(2, i))) L.solid.push([32 + i * 64, 32 + j * 64]);
    } else if (id === 'maze') {
      // Six by seven rooms, two blocks wide with a block of wall between: a maze with a third of its walls knocked through again.
      const W = 6, H = 7, seen = new Set([0]), S = [0], open = new Set(), key = (a, b) => a < b ? a + ',' + b : b + ',' + a, N = k => { const x = k % W, y = k / W | 0; return [x && k - 1, x < W - 1 && k + 1, y && k - W, y < H - 1 && k + W].filter((v, i) => i === 0 ? x : i === 1 ? x < W - 1 : i === 2 ? y : y < H - 1); };
      while (S.length) { const k = S[S.length - 1], f = N(k).filter(q => !seen.has(q)); if (!f.length) { S.pop(); continue; } const q = pick(f); seen.add(q); open.add(key(k, q)); S.push(q); }
      for (let k = 0; k < W * H; k++) for (const q of N(k)) if (q > k && Math.random() < .3) open.add(key(k, q));
      const gate = [0, 1].map(() => { const a = [0, 1, 2, 3, 4, 5, 6]; for (let i = 0; i < 3; i++) a.splice(Math.random() * a.length | 0, 1); return a; }), sq = [[1 + (Math.random() * 2 | 0), 1 + (Math.random() * 5 | 0)], [4 + (Math.random() * 2 | 0), 1 + (Math.random() * 5 | 0)]], hit = (x, y) => sq.some(([a, b]) => Math.abs(x - (320 + a * 192)) < 100 && Math.abs(y - b * 192) < 100);
      const put = (x, y) => { if (!hit(x, y)) L.solid.push([x, y]); };
      for (let x = 0; x <= W; x++) for (let y = 0; y < H; y++) { const X = 320 + x * 192, Y = y * 192, k = y * W + x; if (y) put(X, Y); if (x && x < W ? !open.has(key(k - 1, k)) : !gate[x ? 1 : 0].includes(y)) { put(X, Y + 64); put(X, Y + 128); } if (x < W && y && !open.has(key(k - W, k))) { put(X + 64, Y); put(X + 128, Y); } }
    } else if (id === 'fort') {
      // A rampart from edge to edge, two blocks deep beside its three gates, with a few blocks for cover on both sides.
      const own = this.cfg.duel ? Math.random() < .5 ? 1 : 0 : 1, X = i => 32 + (own ? i : 27 - i) * 64, g = [2, 9, 16].map(j => j + (Math.random() * 3 | 0)); L.own = own; L.gate = g.map(j => (j + 1) * 64); L.wx = X(19);
      for (let j = 0; j < 21; j++) if (g.some(q => j === q || j === q + 1)) L.solid.push([X(19), 32 + j * 64, 'gate']); else { L.solid.push([X(19), 32 + j * 64, 'rampart']); if (g.some(q => j === q - 1 || j === q + 2)) L.solid.push([X(18), 32 + j * 64, 'rampart']); }
      for (const [i, n] of [[22, 4], [14, 4], [10, 3]]) for (let k = 0; k < n; k++) { const j = Math.min(20, (k + .2 + Math.random() * .6) * 21 / n | 0); L.solid.push([X(i + (Math.random() * 2 | 0)), 32 + j * 64, 'ruin']); }
    } else if (id === 'pit') {
      const sea = this.cfg.biome === 'beach'; L.pit = { x: MAPW / 2, y: sea ? 520 : MAPH / 2, a: $rand(320, 370), b: sea ? 250 : $rand(330, 375) }; L.bridge = [L.pit.y + $rand(-90, 90)];
    } else if (id === 'ring') {
      // Blocks on a circle round the middle, less four gaps; a second, broken ring outside and a few blocks inside.
      const cx = MAPW / 2, cy = this.cfg.biome === 'beach' ? 510 : MAPH / 2, tw = Math.random() * TAU, seen = new Set(), put = (x, y) => { const X = 32 + (x >> 6) * 64, Y = 32 + (y >> 6) * 64, k = X + ',' + Y; if (!seen.has(k) && X > 256 && X < MAPW - 256 && Y > 0 && Y < MAPH) { seen.add(k); L.solid.push([X, Y, 'ruin']); } }; L.ring = [cx, cy];
      for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, g = Math.abs(angDiff(a, Math.round((a - tw) / (TAU / 4)) * TAU / 4 + tw)); if (g > .3) put(cx + Math.cos(a) * 345, cy + Math.sin(a) * 345); }
      for (let i = 0; i < 4; i++) { const a = tw + i * TAU / 4, b = a + TAU / 8 + $rand(-.2, .2); put(cx + Math.cos(a) * 130, cy + Math.sin(a) * 130); put(cx + Math.cos(a + .08) * 560, cy + Math.sin(a + .08) * 560); put(cx + Math.cos(b) * 580, cy + Math.sin(b) * 580); }
    } else if (id === 'isle') {
      const C = [[90, 672 - (this.cfg.biome === 'beach' ? 110 : 0), 235], [MAPW - 90, 672 - (this.cfg.biome === 'beach' ? 110 : 0), 235]]; for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) C.push([(i + .5) * 299 + $rand(-55, 55), (j + .5) * 336 + $rand(-60, 60) + (i % 2 ? 60 : -60), $rand(105, 158)]);
      const D = L.dry = new Uint8Array(896 * 672), sd = Math.random() * 999; for (let j = 0; j < 672; j++) for (let i = 0; i < 896; i++) { const x = i * 2, y = j * 2, n = (vnoise(x / 46, y / 40, sd) * .75 + vnoise(x / 15, y / 13, sd + 3) * .25 - .5) * 90; for (const [a, b, q] of C) if ((x - a) ** 2 + ((y - b) * 1.12) ** 2 < (q + n) ** 2) { D[j * 896 + i] = 1; break; } }
    } else { const sea = this.cfg.biome === 'beach', h = sea ? 960 : MAPH; L.wob = Math.random() * TAU; L.bridge = [.17, .5, .83].map(f => h * f + $rand(-50, 50)); L.end = sea; if (this.cfg.echo && this.cfg.biome === 'salt') { L.wob = .6853; L.bridge = [261, 641, 1077]; } if (this.cfg.mission?.spans) L.bridge = [L.bridge[1]]; }
    this.breachAt(); this.steamAt();
  },
  // The trench and its bridges: 'deep', 'bridge', 'head' for the ground in front of a bridge, or ''.
  trench(x, y) {
    const L = this.plan; if (!L?.deep) return ''; if (L.map) { const v = this.ownAt(x, y); return v === 3 ? 'deep' : v === 4 ? 'bridge' : ''; } if (L.pit) { const p = L.pit, X = Math.abs(x - p.x), Y = Math.abs(y - L.bridge[0]); if (X > p.a + 170 || Math.abs(y - p.y) > p.b + 60) return ''; const q = (X / p.a) ** 2 + ((y - p.y) / p.b) ** 2 + (vnoise(x / 60, y / 52, this.seed + 2) - .5) * .45; return q < 1 ? Y < 64 && !L.out?.[0] ? 'bridge' : 'deep' : Y < 84 && X < p.a + 150 ? 'head' : ''; } if (Math.abs(x - MAPW / 2) > 310) return ''; const d = Math.abs(x - MAPW / 2 - Math.sin(y / 170 + L.wob) * 85 - Math.sin(y / 53) * 9), on = L.bridge.some((b, i) => Math.abs(y - b) < 64 && !L.out?.[i]); if (d < 74) return on ? 'bridge' : L.end && y > MAPH - 372 + Math.sin(x / 170 + this.seed) * 60 ? '' : 'deep'; return d < 240 && L.bridge.some(b => ((d - 60) / 150) ** 2 + ((y - b) / 86) ** 2 < .75 + vnoise(x / 26, y / 22, this.seed + 6) * .5) ? 'head' : '';
  },
  isDeep(x, y) { return this.trench(x, y) === 'deep' || !!this.holes && this.hole(x, y); },
  // Shallows of the Islands.
  wade(x, y) { const D = this.plan?.dry; return !!D && !D[(clamp(y, 0, MAPH - 1) >> 1) * 896 + (clamp(x, 0, MAPW - 1) >> 1)]; },
  // Breaches in the hull of the Orbital Wreck: legs stop there as at a trench. Not in the lanes of canyon and maze.
  breachAt() {
    if (this.cfg.mission?.rim) return this.holes = [];
    if (this.cfg.biome !== 'orbit' || ['canyon', 'maze'].includes(this.plan?.id)) return; const H = this.holes = []; for (let i = 0; i < 300 && H.length < 8; i++) { const h = { x: $rand(320, MAPW - 320) | 0, y: $rand(110, MAPH - 90) | 0, a: $rand(36, 72), b: $rand(28, 50) }, m = h.a + 60;
      if (H.some(q => Math.hypot(q.x - h.x, q.y - h.y) < 250) || this.plan?.solid.some(q => Math.abs(q[0] - h.x) < m + 50 && Math.abs(q[1] - h.y) < m + 50) || (this.plan?.deep && Math.abs(h.x - MAPW / 2) < (this.plan.pit ? 480 : 320)) || this.plan?.gate?.some(y => Math.abs(y - h.y) < 120 && Math.abs(h.x - this.plan.wx) < 260)) continue; H.push(h); }
  },
  hole(x, y, g = 0) { if (this.cfg.mission?.rim) return this.cfg.mission.rim(x, y, g); for (const h of this.holes) { const dx = x - h.x, dy = y - h.y; if (Math.abs(dx) > 96 || Math.abs(dy) > 72) continue; if ((dx / (h.a + g)) ** 2 + (dy / (h.b + g)) ** 2 < .8 + vnoise(x / 13, y / 11, h.a) * .4) return true; } return false; },
  // Thin crust of the Salt Flats: whatever weighs as much as a heavy mech opens it to the brine below. Runs on both devices of an online battle.
  crack(x, y, r) {
    if (!this.broke) return; let n = 0; const c = GROUND.brine; for (let j = Math.max(0, (y - r) >> 3); j <= Math.min(167, (y + r) >> 3); j++) for (let i = Math.max(0, (x - r) >> 3); i <= Math.min(223, (x + r) >> 3); i++) { const X = i * 8 + 4, Y = j * 8 + 4; if (this.broke[j * 224 + i] || Math.hypot(X - x, Y - y) > r + hash(i, j, 2) * 6 - 3 || this.terr(X, Y) !== 'thin') continue; this.broke[j * 224 + i] = 1; n++; for (let q = 0; q < 4; q++) { this.gx.fillStyle = c[1 + (hash(i * 2 + q % 2, j * 2 + (q >> 1), 6) * 2.3 | 0)]; this.gx.fillRect(i * 8 + q % 2 * 4, j * 8 + (q >> 1) * 4, 4, 4); } if (j && !this.broke[(j - 1) * 224 + i]) { this.gx.fillStyle = c[4]; this.gx.fillRect(i * 8, j * 8, 8, 2); } }
    if (n > 3) { this.burst(x, y, 8, '#d2ddd8', 60, 60); Snd.play('crash', this.vol({ x, y }) * .5, 1.5); }
  },
  // Spore clouds of the Fungal Deep: whoever stands in one sees next to nothing. Runs on both devices.
  spores(dt) {
    for (const h of this.haze) { h.t -= dt; if (Math.random() < dt * 16) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * h.r; this.part(h.x + Math.cos(a) * d, h.y + Math.sin(a) * d * .8, $rand(2, 16), $rand(1.2, 2.2), 'smoke', $rand(10, 17), hash(a, d) > .5 ? '#8a6f96' : '#a98fae', $rand(-6, 6), 0, $rand(4, 12)); } } this.haze = this.haze.filter(h => h.t > 0);
    for (const m of this.mechs) { if (m.owner || m.dead) continue; const on = this.haze.some(h => (m.x - h.x) ** 2 + (m.y - h.y) ** 2 < h.r * h.r); if (on !== !!m.hazy) { m.hazy = on; m.st.sens *= on ? .35 : 1 / .35; if (on && m.player) this.toast('Spores: your sensors are nearly blind', '#b89ac8'); } }
  },
  // Steam vents of the Foundry.
  steamAt() { if (this.cfg.biome !== 'foundry') return; this.vents = []; for (let i = 0; i < 200 && this.vents.length < 9; i++) { const x = $rand(270, MAPW - 270) | 0, y = $rand(90, MAPH - 70) | 0; if (['lava', 'crust', 'deep'].includes(this.terr(x, y)) || this.trench(x, y) || this.vents.some(v => Math.hypot(v.x - x, v.y - y) < 210) || this.plan?.solid.some(q => Math.abs(q[0] - x) < 60 && Math.abs(q[1] - y) < 60)) continue; this.vents.push({ x, y, r: 54 }); } },
  steam(x, y) { if (this.vents) for (const v of this.vents) if ((x - v.x) ** 2 + (y - v.y) ** 2 < v.r * v.r) return v; return null; },
  // Paint of the trench, bridges and vents, or null for the biome's own ground.
  layPaint(x, y, n) {
    if (this.plan?.map) return this.ownPaint(x, y, n);
    if (this.holes) { if (this.hole(x, y)) return this.starry(x, y, !this.hole(x, y - 7)); if (this.hole(x, y, 6)) return ['orbit', n > .5 ? 3 : 1.6]; }
    if (this.wade(x, y)) { const e = !this.wade(x, y - 5) || !this.wade(x - 4, y) || !this.wade(x + 4, y); return [WADE[this.cfg.biome] || 'water', e ? 2 : y % 8 < 1 && n > .6 ? .5 : -.5]; }
    if (this.vents) for (const v of this.vents) { const d = Math.hypot(x - v.x, (y - v.y) * 1.3); if (d < 17) return ['road', d > 14 ? 2.6 : y % 5 < 2 ? -3 : 1.4]; }
    const q = this.trench(x, y); if (!q || q === 'head') return null; if (q === 'bridge') { const e = this.plan.bridge.some(b => Math.abs(y - b) > 58 && Math.abs(y - b) < 64); return ['plank', e ? 3 : x % 16 < 2 ? -2.4 : 0]; }
    const k = DEEP[this.cfg.biome] || 'pit', up = this.trench(x, y - 5) !== 'deep'; if (k === 'void') return this.starry(x, y, this.trench(x, y - 7) !== 'deep'); const side = this.trench(x - 4, y) !== 'deep' || this.trench(x + 4, y) !== 'deep'; return [k, up ? k === 'pit' ? 4 : 2.6 : side ? 1.4 : k === 'lava' ? n > .6 ? 1 : 0 : -1.4];
  },
  starry(x, y, rim) { const u = this.cfg.mission?.below; if (u) return rim ? ['orbit', -2.4] : [u, -3.4 + (vnoise(x / 90, y / 70, 5) - .5) * 1.6 + (vnoise(x / 14, y / 12, 6) > .74 ? .7 : 0)]; if (rim) return ['orbit', -1.6]; const h = hash(x, y, 8); return ['void', h > .9985 ? 4 : h > .994 ? 2 : -1]; },
  // After painting, before the biome's own props.
  layWalls() { if (!this.plan) return; const b = Object.keys(ROCKS).indexOf(this.cfg.biome) * 3; for (const [x, y, k = this.plan.id === 'maze' ? 'ruin' : 'cliff'] of this.plan.solid) { const p = PROPS[k], o = { k, p, x, y, w: p.w, d: p.d, hp: p.hp, v: b + (hash(x, y, 3) * 3 | 0), fire: 0, id: this.props.length }; this.props.push(o); this.idx(o, true); } },
  // Whether a biome prop may stand here. Lanes keep room for the heaviest mechs: big things go elsewhere, middling ones hug a wall.
  layFree(p, x, y) {
    if (this.vents && this.vents.some(v => Math.abs(x - v.x) < p.w / 2 + 24 && Math.abs(y - v.y) < p.d / 2 + 24)) return false; if (this.holes) for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (this.hole(x + a * (p.w / 2 + 8), y + b * (p.d / 2 + 8))) return false; const L = this.plan; if (!L) return true;
    if (L.dry) { if (p.tree || p.w < 30) return !this.wade(x, y); for (const a of [-.4, .4]) for (const b of [-.4, .4]) if (this.wade(x + a * p.w, y + b * p.d)) return false; return true; }
    if (L.gate) { if (p.tree) return true; const w = Math.abs(x - L.wx) - p.w / 2; if (w < 100 || w < 230 && L.gate.some(g => Math.abs(y - g) < 90 + p.d / 2)) return false; return !L.solid.some(q => Math.abs(q[0] - x) < p.w / 2 + 84 && Math.abs(q[1] - y) < p.d / 2 + 84); }
    if (L.deep) { for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (this.trench(x + a * (p.w / 2 + 10), y + b * (p.d / 2 + 10))) return false; return true; }
    if (L.ring) return p.tree || !L.solid.some(q => Math.abs(q[0] - x) < p.w / 2 + 84 && Math.abs(q[1] - y) < p.d / 2 + 84);
    if (p.tree || x < 230 || x > MAPW - 230) return true; if (p.w > (L.id === 'maze' ? 36 : 50) || p.d > 30) return false; for (const o of this.near(x, y, 90)) if ((o.k === 'cliff' || o.k === 'ruin') && Math.abs(o.x - x) < (o.w + p.w) / 2 + 26 && Math.abs(o.y - y) < (o.d + p.d) / 2 + 26) return true; return false;
  },
  // Can every weight class walk from one end to the other?
  linked() {
    this.nav = {}; this.navDirty = true; for (let c = 0; c < 4; c++) { const g = this.grid(c), s = [], row = MAPH / 2 / CELL | 0; for (let j = 0; j < GH; j++) if (g[j * GW + 3]) { s.push(j * GW + 3); break; } const seen = new Uint8Array(GW * GH); let ok = false; while (s.length) { const k = s.pop(); if (seen[k] || !g[k]) continue; seen[k] = 1; const x = k % GW; if (x === GW - 4) { ok = true; break; } if (x) s.push(k - 1); if (x < GW - 1) s.push(k + 1); if (k >= GW) s.push(k - GW); if (k < GW * (GH - 1)) s.push(k + GW); } if (!ok) return false; }
    return true;
  },
  layCheck() { if (!this.plan && !this.holes) return; if (!this.linked()) { for (const o of this.props.filter(o => !o.p.tree && !o.p.lay && o.x > 200 && o.x < MAPW - 200)) { this.idx(o, false); this.props.splice(this.props.indexOf(o), 1); } this.props.forEach((o, i) => { o.id = i; }); } this.nav = {}; this.navDirty = true; },
  // Legs stop at the edge of the trench, sliding along it. Anything that got into it anyway climbs out on the nearest side.
  // Solid ground: no speck of rock left standing in the pit.
  footing(x, y) { if (this.isDeep(x, y)) return false; let n = 0; for (let i = 0; i < 8; i++) n += !this.isDeep(x + Math.cos(i * TAU / 8) * 34, y + Math.sin(i * TAU / 8) * 34); return n > 2; },
  bank(m, px, py) {
    // With a bridge down, whoever stands on such a speck or in the pit is brought to the nearest solid ground.
    if (this.live && this.plan?.out?.some(Boolean) && !this.footing(px, py)) for (let r = 4; r < 480; r += 8) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; if (this.footing(px + Math.cos(a) * r, py + Math.sin(a) * r)) { m.x = px + Math.cos(a) * Math.min(r, 4); m.y = py + Math.sin(a) * Math.min(r, 4); return; } }
    if (!this.isDeep(m.x, m.y)) return; if (!this.isDeep(m.x, py)) { m.y = py; m.v *= .93; } else if (!this.isDeep(px, m.y)) { m.x = px; m.v *= .93; } else if (!this.isDeep(px, py)) { m.x = px; m.y = py; m.v = m.vx = m.vy = 0; }
    else for (let r = 8; r < (this.plan?.out ? 480 : 240); r += 8) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; if (!this.isDeep(m.x + Math.cos(a) * r, m.y + Math.sin(a) * r)) { m.x += Math.cos(a) * Math.min(r, 4); m.y += Math.sin(a) * Math.min(r, 4); return; } }
  },
});
