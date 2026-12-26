// Cold Steel: map types, chosen apart from the biome. cfg.map is an id of MAPS; campaigns and Last Stand leave it out and get the open field.
// canyon and maze put wall blocks (props cliff and ruin, 64 x 64) on the field, cross a trench no legs can wade ('deep'). Everything is drawn from Math.random while the map is built, so both players of an online battle get the same.
const MAPS = {
  open: { name: 'Open Field', d: 'Nothing but the land itself.' },
  canyon: { name: 'Canyon', d: 'Three winding lanes between rock that nothing breaks, with a few ways across.' },
  cross: { name: 'Crossing', d: 'A trench splits the field. Legs need one of three bridges; hovercraft, wings and shells do not.' },
  maze: { name: 'Ruins Maze', d: 'Short streets and blind corners. Heavy fire opens walls.' },
};
// Look of the wall blocks by biome, in the order their variants are numbered: [rock, top, texture].
const ROCKS = { city: ['conc', 'slate', 'b'], forest: ['rock', 'moss', 0], arctic: ['rock', 'snow', 0], beach: ['sandrock', 'sandrock', 0], waste: ['redrock', 'redrock', 'b'], mire: ['rock', 'moss', 't'], necro: ['slate', 'stone', 'b'], caldera: ['basalt', 'char', 0], foundry: ['rust', 'metal', 'p'], hive: ['sinew', 'flesh', 0] };
const DEEP = { forest: 'water', beach: 'water', arctic: 'water', mire: 'bog', caldera: 'lava', foundry: 'lava', hive: 'bile' }; // the others have a dark pit
Object.assign(PROPS, {
  cliff: { w: 64, d: 64, h: 60, hp: 9999, hard: 5, solid: true, rub: 'rock', v: 30, draw(r, v) { const [m, t, x] = Object.values(ROCKS)[v / 3 | 0] || ROCKS.forest, k = v % 3, H = [46, 54, 40][k], ox = [-3, 3, 1][k], oy = [2, -2, 3][k]; G.box(0, 0, 0, 64, 64, 30, MAT[m], x); G.tube([ox, oy, 0], [ox, oy, H], 40, 31, MAT[m], 9, x); G.tube([ox, oy, H], [ox - 2, oy - 2, H + 4], 29, 22, MAT[t], 9); for (const [a, b, h, r] of [[[22, 25, 24, 13], [-23, 22, 30, 12]], [[-22, 24, 26, 14], [24, -20, 34, 12]], [[20, 26, 20, 12], [-26, -14, 32, 13]]][k]) { G.tube([a, b, 0], [a, b, h], r + 3, r, MAT[m], 7, x); G.tube([a, b, h], [a, b, h + 3], r - 1, r * .6, MAT[t], 7); } } },
  ruin: { w: 64, d: 64, h: 54, hp: 420, hard: 4, rub: 'stone', v: 30, draw(r, v) { const [m, t] = Object.values(ROCKS)[v / 3 | 0] || ROCKS.city, k = v % 3, q = MAT[m], x = { rock: 'b', sandrock: 'b', basalt: 'b', rust: 'p', sinew: 0 }[m] ?? 'w'; G.box(0, 0, 0, 64, 64, 24, q, x); G.box([-16, 14, 0][k], -10, 24, [32, 36, 64][k], 44, 14, q, x, 1, .96); G.box([-20, 20, -16][k], -18, 38, [22, 20, 28][k], 26, [14, 10, 8][k], q, 0, .8, .8); G.box([14, -14, 18][k], 14, 24, 22, 20, 5, MAT[t], 0, .6, .6); G.box([18, -18, -20][k], 22, 24, 7, 7, 15, q, 0, .7, .7); } },
});
Object.assign(Battle.prototype, {
  // Before the ground is painted: decides where walls and the trench are.
  layout() {
    const id = this.cfg.map; this.plan = null; this.vents = null; if (!MAPS[id] || id === 'open') return this.steamAt(); const L = this.plan = { id, walls: id !== 'cross', deep: id === 'cross', solid: [] };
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
    } else { const sea = this.cfg.biome === 'beach', h = sea ? 960 : MAPH; L.wob = Math.random() * TAU; L.bridge = [.17, .5, .83].map(f => h * f + $rand(-50, 50)); L.end = sea; }
    this.steamAt();
  },
  // The trench and its bridges: 'deep', 'bridge', 'head' for the ground in front of a bridge, or ''.
  trench(x, y) {
    const L = this.plan; if (!L?.deep || Math.abs(x - MAPW / 2) > 310) return ''; const d = Math.abs(x - MAPW / 2 - Math.sin(y / 170 + L.wob) * 85 - Math.sin(y / 53) * 9), on = L.bridge.some(b => Math.abs(y - b) < 64); if (d < 74) return on ? 'bridge' : L.end && y > MAPH - 372 + Math.sin(x / 170 + this.seed) * 60 ? '' : 'deep'; return d < 240 && L.bridge.some(b => ((d - 60) / 150) ** 2 + ((y - b) / 86) ** 2 < .75 + vnoise(x / 26, y / 22, this.seed + 6) * .5) ? 'head' : '';
  },
  isDeep(x, y) { return this.trench(x, y) === 'deep'; },
  // Steam vents of the Foundry.
  steamAt() { if (this.cfg.biome !== 'foundry') return; this.vents = []; for (let i = 0; i < 200 && this.vents.length < 9; i++) { const x = $rand(270, MAPW - 270) | 0, y = $rand(90, MAPH - 70) | 0; if (['lava', 'crust', 'deep'].includes(this.terr(x, y)) || this.trench(x, y) || this.vents.some(v => Math.hypot(v.x - x, v.y - y) < 210) || this.plan?.solid.some(q => Math.abs(q[0] - x) < 60 && Math.abs(q[1] - y) < 60)) continue; this.vents.push({ x, y, r: 54 }); } },
  steam(x, y) { if (this.vents) for (const v of this.vents) if ((x - v.x) ** 2 + (y - v.y) ** 2 < v.r * v.r) return v; return null; },
  // Paint of the trench, bridges and vents, or null for the biome's own ground.
  layPaint(x, y, n) {
    if (this.vents) for (const v of this.vents) { const d = Math.hypot(x - v.x, (y - v.y) * 1.3); if (d < 17) return ['road', d > 14 ? 2.6 : y % 5 < 2 ? -3 : 1.4]; }
    const q = this.trench(x, y); if (!q || q === 'head') return null; if (q === 'bridge') { const e = this.plan.bridge.some(b => Math.abs(y - b) > 58 && Math.abs(y - b) < 64); return ['plank', e ? 3 : x % 16 < 2 ? -2.4 : 0]; }
    const k = DEEP[this.cfg.biome] || 'pit', up = this.trench(x, y - 5) !== 'deep', side = this.trench(x - 4, y) !== 'deep' || this.trench(x + 4, y) !== 'deep'; return [k, up ? k === 'pit' ? 4 : 2.6 : side ? 1.4 : k === 'lava' ? n > .6 ? 1 : 0 : -1.4];
  },
  // After painting, before the biome's own props.
  layWalls() { if (!this.plan) return; const k = this.plan.id === 'maze' ? 'ruin' : 'cliff', b = Object.keys(ROCKS).indexOf(this.cfg.biome) * 3; for (const [x, y] of this.plan.solid) { const p = PROPS[k], o = { k, p, x, y, w: p.w, d: p.d, hp: p.hp, v: b + (hash(x, y, 3) * 3 | 0), fire: 0, id: this.props.length }; this.props.push(o); this.idx(o, true); } },
  // Whether a biome prop may stand here. Lanes keep room for the heaviest mechs: big things go elsewhere, middling ones hug a wall.
  layFree(p, x, y) {
    if (this.vents && this.vents.some(v => Math.abs(x - v.x) < p.w / 2 + 24 && Math.abs(y - v.y) < p.d / 2 + 24)) return false; const L = this.plan; if (!L) return true;
    if (L.deep) { for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (this.trench(x + a * (p.w / 2 + 10), y + b * (p.d / 2 + 10))) return false; return true; }
    if (p.tree || x < 230 || x > MAPW - 230) return true; if (p.w > (L.id === 'maze' ? 36 : 50) || p.d > 30) return false; for (const o of this.near(x, y, 90)) if ((o.k === 'cliff' || o.k === 'ruin') && Math.abs(o.x - x) < (o.w + p.w) / 2 + 26 && Math.abs(o.y - y) < (o.d + p.d) / 2 + 26) return true; return false;
  },
  // Can every weight class walk from one end to the other?
  linked() {
    this.nav = {}; this.navDirty = true; for (let c = 0; c < 4; c++) { const g = this.grid(c), s = [], row = MAPH / 2 / CELL | 0; for (let j = 0; j < GH; j++) if (g[j * GW + 3]) { s.push(j * GW + 3); break; } const seen = new Uint8Array(GW * GH); let ok = false; while (s.length) { const k = s.pop(); if (seen[k] || !g[k]) continue; seen[k] = 1; const x = k % GW; if (x === GW - 4) { ok = true; break; } if (x) s.push(k - 1); if (x < GW - 1) s.push(k + 1); if (k >= GW) s.push(k - GW); if (k < GW * (GH - 1)) s.push(k + GW); } if (!ok) return false; }
    return true;
  },
  layCheck() { if (!this.plan) return; if (!this.linked()) { for (const o of this.props.filter(o => !o.p.tree && o.k !== 'cliff' && o.k !== 'ruin' && o.x > 200 && o.x < MAPW - 200)) { this.idx(o, false); this.props.splice(this.props.indexOf(o), 1); } this.props.forEach((o, i) => { o.id = i; }); } this.nav = {}; this.navDirty = true; },
  // Legs stop at the edge of the trench, sliding along it. Anything that got into it anyway climbs out on the nearest side.
  bank(m, px, py) {
    if (!this.isDeep(m.x, m.y)) return; if (!this.isDeep(m.x, py)) { m.y = py; m.v *= .93; } else if (!this.isDeep(px, m.y)) { m.x = px; m.v *= .93; } else if (!this.isDeep(px, py)) { m.x = px; m.y = py; m.v = m.vx = m.vy = 0; }
    else for (let r = 8; r < 240; r += 8) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; if (!this.isDeep(m.x + Math.cos(a) * r, m.y + Math.sin(a) * r)) { m.x += Math.cos(a) * Math.min(r, 4); m.y += Math.sin(a) * Math.min(r, 4); return; } }
  },
});
