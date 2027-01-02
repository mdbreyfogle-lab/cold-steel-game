// Cold Steel: battle simulation, AI, camera and HUD.
// The size of the field belongs to the battle: today's 1792 x 1344, or 2688 x 2016 with cfg.wide (wide.js). The constructor of Battle sets it through mapSize, show() in ui.js puts it back; nothing may keep these numbers from one battle to the next.
// GW, GH squares of 32 px for finding ways; EW, EH squares of 8 px (crust, flood); MAPK how much longer the sides are; MMK pixels of the field per pixel of the small map.
const CELL = 32, LIFT = 11; let MAPW, MAPH, GW, GH, EW, EH, MAPK, MMK;
function mapSize(wide) { MAPK = wide ? 1.5 : 1; MAPW = 1792 * MAPK; MAPH = 1344 * MAPK; GW = MAPW / CELL; GH = MAPH / CELL; EW = MAPW / 8; EH = MAPH / 8; MMK = 24.9 * MAPK; if (wide !== undefined) V3.sized(); /* not while the scripts load */ }
mapSize();
const $rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const puffs = {};
function puff(col, r) {
  r = clamp(r | 0, 1, 26); const k = col + r; if (puffs[k]) return puffs[k];
  const c = mkCanvas(r * 2 + 1, r * 2 + 1), x = c.getContext('2d'); x.fillStyle = col;
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j) / (r + .3); if (d < .72 || (d < 1 && (i + j & 1))) x.fillRect(i + r, j + r, 1, 1); }
  return puffs[k] = c;
}
const lights = {};
function light(col, r) { const k = col + r; if (lights[k]) return lights[k]; const c = mkCanvas(r * 2, r * 2), x = c.getContext('2d'); x.fillStyle = col; for (const [q, a] of [[1, .07], [.72, .1], [.42, .16]]) { x.globalAlpha = a; x.beginPath(); x.arc(r, r, r * q, 0, TAU); x.fill(); } return lights[k] = c; }

// Sensor circle with a dithered rim, punched out of the fog.
const holes = {};
function fogHole(r) { if (holes[r]) return holes[r]; const c = mkCanvas(r * 2, r * 2), x = c.getContext('2d'), im = x.createImageData(r * 2, r * 2); for (let j = 0; j < r * 2; j++) for (let i = 0; i < r * 2; i++) if ((r - Math.hypot(i - r, j - r)) / 22 > (BAY[(j & 3) * 4 + (i & 3)] + .5) / 16) im.data[(j * r * 2 + i) * 4 + 3] = 255; x.putImageData(im, 0, 0); return holes[r] = c; }

class Mech {
  constructor(ch, lo, side, x, y, pal, diff) {
    this.ch = ch; this.lo = lo; this.side = side; this.x = x; this.y = y; this.pal = pal; this.st = calc(ch, lo); this.cl = CLS[WC(ch)]; this.r = ch.look.r || this.cl.r;
    this.leg = this.torso = side ? Math.PI : 0; this.arm = 0; this.tv = 0; this.v = 0; this.vx = this.vy = 0; this.phase = 0; this.heat = 0; this.down = 0; this.dead = false; this.crouch = 0; this.stride = 0;
    this.aimA = this.torso; this.aimD = 150; this.kills = 0; this.dealt = 0; this.name = ch.name; this.flash = 0;
    this.healX = ch.tons * .22; const am = (1 + (ch.q.arm || 0)) * (diff ? diff.arm : 1); this.dm = diff ? diff.dmg : 1; this.trk = diff ? diff.torso : 1;
    this.arn = {}; this.arx = {}; this.str = {}; this.stx = {};
    for (const c of COMPS) { this.arx[c] = this.arn[c] = lo.arm[c] * am; this.stx[c] = this.str[c] = (ch.arm ? (ch.arm[c] || 0) * .5 : structOf(ch, c)) * am; }
    this.mts = mounts(ch, lo); this.w = this.mts.map((m, i) => ({ m, i, d: loaded(m.d, this.st['load' + m.d.type]), comp: m.comp, g: m.it.g || 1, cd: .5, beam: 0, kick: 0, on: true }));
    this.ammo = { B: ch.unit ? 1e5 : this.st.ammoB, M: ch.unit ? 1e5 : this.st.ammoM }; this.ammoX = { ...this.ammo }; this.hgt = (ch.look.hip + ch.look.h) * .72;
    this.sk = spriteBox(ch, lo.tk); if (ch.brood) { this.alloy = ALLOY.start; this.bcd = {}; this.hatch = null; } if (ch.hack) this.trace = 0;
    this.sh = null; for (const c of COMPS) for (const i of lo.items[c]) { const d = ITEMS[i.id]; if (d.gad) this.gad = { c, k: d.gad, t: 0, n: GADS[d.gad].n0 ?? null }; if (d.shield) this.sh = { c, d, v: d.shield, t: 0, hit: -9 }; } // force shield: v left, t seconds until it recharges
  }
  // Men left standing in a squad.
  get n() { return Math.min(this.size, Math.ceil((this.arn.CT + this.str.CT) / (this.arx.CT + this.stx.CT || 1) * this.size - .01)); /* online the numbers come rounded */ }
  get size() { return this.ch.size || 6; }
  part(c) { return this.ch.unit ? UNITS[this.ch.unit][c] || 'Hull' : COMP[c].name; }
  legs() { if (this.ch.unit === 'tank' && (this.str.LL <= 0 || this.str.RL <= 0)) return 0; return (this.str.LL <= 0 || this.str.RL <= 0) && this.ch.unit !== 'men' ? .5 : 1; }
  dmgState() { const o = {}; for (const c of COMPS) o[c] = this.str[c] <= 0 ? 2 : Math.round((1 - this.arn[c] / (this.arx[c] || 1)) * 2 + (1 - this.str[c] / this.stx[c]) * 3) / 5 * .8; return o; }
}

const LUCK = { hit: 1, glance: .5, crit: 1.75 };
class Battle {
  constructor(cfg, ui) {
    mapSize(!!cfg.wide); // An online battle builds the same map on both devices from one seed.
    const luck = Math.random; if (cfg.seed) { let s = cfg.seed >>> 0; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    Object.assign(this, { cfg, ui, t: 0, shots: [], parts: [], beams: [], floats: [], nums: [], toasts: [], loot: [], wrecks: [], burning: [], cam: { x: 0, y: 0 }, shake: 0, over: '', paused: false, seed: Math.random() * 1e6 | 0, diff: DIFF[cfg.diff], wx: WEATHER[cfg.weather] || WEATHER.clear, bio: { ...BIOMES[cfg.biome] }, wa: Math.random() * TAU, sky: [], skyT: 4, eatT: 1, bolt: 0, endT: 0, keys: {}, mouse: { x: 0, y: 0 }, btn: 0, touch: null, pad: null, sal: 0, stat: { dealt: 0, kills: 0, razed: 0, taken: 0, big: 0, xk: 0, hd: 0, men: 0 }, navDirty: true, lockT: 0, comms: [], cue: {}, zoom: 1, spot: null, pools: [] });
    for (const k of ['cool', 'sens']) this.bio[k] = (this.bio[k] || 1) * (this.wx[k] || 1);
    this.live = !!cfg.live && !cfg.mission && !cfg.box; this.dark = this.live ? { dusk: .5, night: 1 }[cfg.time] || 0 : 0; if (this.dark) this.bio.sens *= TIMES[cfg.time].sens;
    try { this.build(); } finally { Math.random = luck; } this.spawn(); this.nav = {}; this.mini(); this.fogM = mkCanvas(72, 54); const f = this.fogM.getContext('2d'); f.fillStyle = '#0d0708'; f.fillRect(0, 0, 72, 54); this.sense();
  }
  // ----- world -----
  terr(x, y) {
    if (this.gWet && this.gWet[clamp(y >> 3, 0, EH - 1) * EW + clamp(x >> 3, 0, EW - 1)]) return 'water'; if (this.plan?.map) return this.ownTerr(x, y); const b = this.cfg.biome; if (this.holes && this.hole(x, y)) return 'deep'; if (this.plan?.dry && this.wade(x, y)) return 'water'; if (this.plan?.deep) { const q = this.trench(x, y); if (q && !(q === 'head' && b === 'glass')) return q === 'deep' ? q : q === 'bridge' ? 'road' : b === 'necro' ? 'soil' : b; }
    if (b === 'city') return (x + 90) % 256 < 78 || (y + 60) % 224 < 70 ? 'road' : 'city';
    if (b === 'forest') { if (this.plan?.deep || this.plan?.dry) return b; const d = Math.abs(x - MAPW / 2 - Math.sin(y / 150 + this.seed) * 130 - Math.sin(y / 57) * 22); return d < 44 ? 'water' : d < 56 ? 'mud' : 'forest'; }
    if (b === 'arctic') { const n = vnoise(x / 190, y / 150, this.seed) * .75 + vnoise(x / 40, y / 36, this.seed + 9) * .25; return n > .63 ? 'ice' : 'arctic'; }
    if (b === 'waste') return 'waste';
    if (b === 'mire') return vnoise(x / 150, y / 110, this.seed) * .78 + vnoise(x / 34, y / 28, this.seed + 9) * .22 > .59 ? 'water' : 'mire';
    if (b === 'necro') return (x + 120) % 448 < 64 || (y + 160) % 384 < 60 ? 'road' : 'soil';
    if (b === 'caldera') { const n = vnoise(x / 165, y / 125, this.seed) * .82 + vnoise(x / 32, y / 26, this.seed + 9) * .18 - Math.max(0, 300 - Math.min(x, MAPW - x)) / 700; const k = this.plan?.walls ? .06 : 0; return n > .655 + k ? 'lava' : n > .625 + k ? 'crust' : 'caldera'; }
    if (b === 'foundry') { if (this.plan?.walls) return b; const d = Math.abs(y - (y < MAPH / 2 ? 350 : 1000) * MAPK), k = (x + (y < MAPH / 2 ? 0 : 170) + this.seed) % 340; return d < 31 && x > 330 && x < MAPW - 330 && k > 112 && k < 340 ? d < 23 && k > 120 && k < 332 ? 'lava' : 'crust' : b; }
    if (b === 'hive') return vnoise(x / 130, y / 100, this.seed) * .8 + vnoise(x / 30, y / 26, this.seed + 9) * .2 > .6 ? 'slime' : b;
    if (b === 'salt') return vnoise(x / 120, y / 95, this.seed) * .8 + vnoise(x / 28, y / 24, this.seed + 9) * .2 > .575 ? this.broke[clamp(y >> 3, 0, EH - 1) * EW + clamp(x >> 3, 0, EW - 1)] ? 'brine' : 'thin' : b;
    if (b === 'yard') return vnoise(x / 105, y / 78, this.seed) * .8 + vnoise(x / 26, y / 22, this.seed + 9) * .2 > .665 ? 'oil' : b;
    if (b === 'glass') return vnoise(x / 170, y / 130, this.seed) * .8 + vnoise(x / 30, y / 24, this.seed + 9) * .2 > .6 ? 'grit' : b;
    if (b === 'orbit' || b === 'fungal') return b;
    const s = MAPH - 300 + Math.sin(x / 170 + this.seed) * 60 + Math.sin(x / 47) * 12; return y > s ? 'water' : y > s - 26 ? 'wet' : 'beach';
  }
  build() {
    const b = this.cfg.biome, base = b, shoal = this.cfg.mission?.shoal; this.layout(); const own = this.vents || this.holes || this.plan?.deep || this.plan?.dry;
    this.ground = paintGround(MAPW, MAPH, (x, y, n) => {
      if (shoal) return this.shoalAt(x, y, n);
      if (own) { const q = this.layPaint(x, y, n); if (q) return q; } const t = this.terr(x, y);
      if (b === 'waste') return ['waste', Math.sin(x / 23 + Math.sin(y / 61) * 2.4 + y / 9) * .55];
      if (b === 'mire') return t === 'water' ? ['bog', this.terr(x, y - 4) !== 'water' ? 2.2 : y % 9 < 1 && n > .55 ? 1.2 : 0] : vnoise(x / 70, y / 60, this.seed + 4) > .66 ? ['mud', .2] : ['mire', 0];
      if (b === 'necro') { if (t !== 'road') return ['necro', 0]; const j = y / 14 | 0; return ['pave', y % 14 < 1 || (x + j % 2 * 11) % 22 < 1 ? -2 : (hash((x + j % 2 * 11) / 22 | 0, j, 4) - .5) * 1.6]; }
      if (t === 'foundry') return [b, x % 48 < 1 || y % 40 < 1 ? -1.8 : (x % 48 === 5 || x % 48 === 43) && (y % 40 === 5 || y % 40 === 35) ? 2 : (hash(x / 48 | 0, y / 40 | 0, 6) - .5) * .9]; if (b === 'hive') return t === 'slime' ? ['slime', this.terr(x, y - 4) !== 'slime' ? 2 : n > .62 ? 1 : 0] : ['hive', Math.abs(vnoise(x / 38, y / 30, this.seed + 4) - .5) < .022 ? 1.9 : 0];
      if (b === 'salt') { const i = x / 40 | 0, j = y / 38 | 0; let f = 9e9, g = 9e9; for (let q = j; q < j + 3; q++) for (let p = i; p < i + 3; p++) { const [u, v] = this.pan[q * this.panW + p], e = (p - 1 + u) * 40 - x, h = (q - 1 + v) * 38 - y, d = e * e + h * h; if (d < f) { g = f; f = d; } else if (d < g) g = d; } return [t, Math.sqrt(g) - Math.sqrt(f) < 1.7 ? -2 : Math.sqrt(g) - Math.sqrt(f) < 3.4 ? 1.3 : 0]; }
      if (b === 'orbit') { const j = y / 44 | 0, X = x + j % 2 * 36, i = X / 72 | 0, h = hash(i, j, 6); return [b, X % 72 < 1 || y % 44 < 1 ? -2.4 : X % 72 < 2 || y % 44 < 2 ? 1.6 : h > .86 ? (X + y) % 6 < 2 ? -1.6 : -.6 : h < .1 && y % 44 > 18 && y % 44 < 26 ? 2.4 : (h - .5) * 1.4]; }
      if (b === 'yard') { if (t === 'oil') return [t, this.terr(x, y - 4) !== t ? -1 : vnoise(x / 26, y / 9, this.seed + 3) > .7 ? 1.5 : 0]; const h = hash(x / 64 | 0, y / 52 | 0, 6); return h > .72 && x % 64 > 3 && y % 52 > 3 ? [b, x % 64 < 5 || y % 52 < 5 ? 2.4 : (x + y) % 8 < 2 ? -1.4 : .9] : hash(x >> 1, y >> 1, 5) > .975 ? [b, hash(x, y, 7) > .5 ? 2.4 : -2.4] : [b, 0]; }
      if (b === 'glass') { if (t === 'grit') return [t, 0]; const e = Math.abs(vnoise(x / 34, y / 27, this.seed + 4) - .5), f = Math.abs(vnoise(x / 15, y / 12, this.seed + 6) - .5); return [b, e < .012 ? 3.4 : e < .024 ? -2 : f < .014 ? 1.5 : (x + y * 2) % 90 < 4 && n > .5 ? 1.6 : 0]; }
      if (b === 'fungal') return Math.abs(vnoise(x / 44, y / 36, this.seed + 4) - .5) < .012 ? ['glow', 0] : vnoise(x / 60, y / 50, this.seed + 8) > .66 && hash(x >> 1, y >> 1, 5) > .965 ? ['glow', 2] : [b, 0];
      if (t === 'lava') return ['lava', n > .6 ? 1 : 0];
      if (t === 'road') { const a = (x + 90) % 256, c = (y + 60) % 224, v = a < 78, h = c < 70; if ((v && !h && (a < 3 || a > 74)) || (h && !v && (c < 3 || c > 66))) return ['city', 2]; if ((v && !h && a > 37 && a < 41 && y % 28 < 14) || (h && !v && c > 33 && c < 36 && x % 28 < 14)) return ['road', 2.6]; return ['road', (hash(x / 7, y / 5, 3) > .97 ? -2 : 0)]; }
      if (t === 'city') return ['city', (x % 16 < 1 || y % 12 < 1) ? -1.3 : 0];
      if (t === 'water') return ['water', this.terr(x, y - 5) !== 'water' || this.terr(x - 4, y) !== 'water' || this.terr(x + 4, y) !== 'water' ? 2.4 : (y % 7 < 1 && n > .55 ? 1 : 0)];
      if (t === 'ice') return ['ice', (n * 40 | 0) % 13 === 0 ? 1.8 : 0];
      if (t === 'forest' && vnoise(x / 90, y / 70, this.seed + 4) > .7) return ['mud', .3];
      return [t, 0];
    }, this.seed % 999);
    this.gx = this.ground.getContext('2d'); this.mirror(); this.props = []; this.bk = new Map(); if (this.cfg.own) return this.ownProps(); this.layWalls();
    const P = (k, x, y, chance = 1) => { if (Math.random() < chance) this.place(k, x, y); };
    const SC = this.cfg.mission?.scenery; if (b === 'city' && !SC) {
      const nx = Math.ceil((MAPW + 90) / 256), ny = Math.ceil((MAPH + 60) / 224); for (let by = 0; by < ny; by++) for (let bx = 0; bx < nx; bx++) {
        const x = bx * 256 - 90 + 78, y = by * 224 - 60 + 70, w = 178, h = 154, r = Math.random();
        if (r < .16) P('chapel', x + w / 2, y + h / 2 + 10); else if (r < .32) { P('works', x + 52, y + 50); P('fuel', x + 125, y + 40); P('fuel', x + 152, y + 40); P('wall', x + 60, y + 128); } else if (r < .42) { P('statue', x + w / 2, y + h / 2); P('wall', x + 40, y + 30); P('wall', x + 140, y + 30); P('wall', x + 40, y + 130); }
        else for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) P(Math.random() < .85 ? 'hab' : 'fuel', x + 45 + i * 88, y + 44 + j * 78, .84);
      }
      for (let i = 0; i < 46 * MAPK * MAPK; i++) { const v = Math.random() < .5, x = v ? ((Math.random() * (nx - 1) | 0) * 256 - 90 + 256 + $rand(14, 64)) : $rand(60, MAPW - 60), y = v ? $rand(60, MAPH - 60) : ((Math.random() * (ny - 1) | 0) * 224 - 60 + 224 + $rand(14, 56)); P(Math.random() < .82 ? 'car' : 'wall', x, y); }
    } else if (b === 'necro' && !SC) {
      for (let by = 0; by < (this.cfg.wide ? 6 : 5); by++) for (let bx = 0; bx < (this.cfg.wide ? 7 : 5); bx++) {
        const x = bx * 448 - 56, y = by * 384 - 100, r = Math.random(), X = x + 192, Y = y + 162; let top = 34;
        if (r < .3) { P('crypt', X - 100, Y - 90); P('crypt', X + 100, Y - 90); P('statue', X, Y - 90); top = 130; } else if (r < .5) { P('chapel', X, Y - 70); top = 170; } else if (r < .7) { P('obelisk', X, Y - 100); P('shrine', X - 110, Y - 96); P('shrine', X + 110, Y - 96); top = 130; }
        for (let j = y + top; j < y + 310; j += 40) for (let i = x + 24; i < x + 366; i += 38) P(Math.random() < .06 ? 'dead' : 'tomb', i, j, .62);
        for (const i of [90, 294]) P('wall', x + i, y + 316, .7); P('dead', x + 12, y + 14, .7); P('dead', x + 372, y + 14, .7);
      }
    } else {
      const S = this.cfg.mission?.scenery || { salt: [['bow', 6], ['stack', 26], ['drift', 34], ['ribs', 6], ['anchor', 10], ['srk', 8], ['crate', 9], ['fuel', 8], ['derrick', 5]], orbit: [['module', 13], ['capsule', 11], ['truss', 20], ['panel', 16], ['oxy', 20], ['pipes', 14], ['crate', 12], ['dish', 5]], yard: [['heap', 20], ['cubes', 30], ['magnet', 7], ['car', 40], ['pipes', 12], ['crate', 12], ['fuel', 12], ['gantry', 5], ['truss', 8]], glass: [['prism', 46], ['splinter', 90], ['bloom', 14], ['slump', 13], ['srk', 6], ['ribs', 5], ['crate', 7], ['bunker', 4]], fungal: [['glowcap', 150], ['puffball', 34], ['toad', 40], ['shelf', 13], ['rock', 12], ['root', 8]], foundry: [['coil', 22], ['pipes', 30], ['crate', 12], ['fuel', 11], ['crucible', 15], ['gantry', 9], ['works', 4], ['furnace', 9]], hive: [['stalk', 130], ['blister', 48], ['ribs', 7], ['tusk', 22], ['root', 12], ['gullet', 9]], waste: [['thorn', 46], ['mesa', 15], ['srk', 14], ['ribs', 8], ['derrick', 8], ['fuel', 8], ['crate', 9], ['tower', 4], ['bunker', 4]], mire: [['gnarl', 170], ['spore', 34], ['dead', 36], ['rock', 14], ['cabin', 7], ['shrine', 6], ['logs', 12]], caldera: [['basalt', 44], ['vent', 18], ['cinder', 60], ['bunker', 6], ['fuel', 7], ['crate', 7], ['dish', 3]], forest: [['pine', 230], ['dead', 26], ['rock', 16], ['cabin', 9], ['shrine', 4], ['logs', 10], ['fuel', 4]], arctic: [['spine', 80], ['ice', 26], ['srock', 22], ['bunker', 11], ['dish', 7], ['fuel', 12], ['crate', 9]], beach: [['palm', 80], ['srk', 20], ['bunker', 11], ['trap', 30], ['crate', 20], ['tower', 7], ['hulk', 3], ['fuel', 10], ['wall', 10]] }[b];
      for (const [k, n] of [...S].reverse()) for (let i = 0; i < n * MAPK * MAPK; i++) for (let tr = 0; tr < 14; tr++) {
        const x = $rand(40, MAPW - 40), y = $rand(50, MAPH - 30), t = this.terr(x, y);
        if (PROPS[k].tree && b !== 'arctic' && b !== 'waste' && b !== 'caldera' && vnoise(x / 150, y / 130, this.seed + 7) < (tr < 9 ? .5 : .3)) continue;
        if (k === 'hulk' ? Math.abs(y - (MAPH - 290)) > 90 : (t === 'water' && k !== 'trap') || t === 'lava' || t === 'deep' || (t === 'crust' && k !== 'vent') || (t === 'ice' && k !== 'ice')) continue;
        if (this.place(k, x, y)) break;
      }
    } this.layCheck();
  }
  // What the flat view shows of the ground is a copy of the screen and 48 px around it: after every footprint the browser would copy the whole map again. Paint on gx (fillRect and drawImage only) goes to both; g.mark tells the 3D view.
  mirror() { const g = this.gx, C = CanvasRenderingContext2D.prototype, F = Object.getOwnPropertyDescriptor(C, 'fillStyle'); let raw = '#000'; Object.defineProperty(g, 'fillStyle', { get: () => raw, set(v) { raw = v; F.set.call(g, v); } }); /* read back, a colour with alpha comes rounded */ for (const f of ['fillRect', 'drawImage']) g[f] = (...a) => { C[f].apply(g, a); const V = this.turf, i = f === 'drawImage' ? a.length > 5 ? 5 : 1 : 0; g.mark?.(a[i], a[i + 1], a[i + 2] ?? a[0].width, a[i + 3] ?? a[0].height); if (!V) return; if (this.v3) { this.turf = null; return; } if (a.length > 4 && f === 'drawImage') { const [X, Y, w, h] = a.slice(i, i + 4).map(Math.floor); V.x.globalAlpha = 1; V.x.drawImage(this.ground, X - 1, Y - 1, w + 3, h + 3, X - 1 - V.X, Y - 1 - V.Y, w + 3, h + 3); return; } /* a stretched picture comes out a shade different on another canvas, so the result is copied */ V.x.fillStyle = g.fillStyle; V.x.globalAlpha = g.globalAlpha; a[i] -= V.X; a[i + 1] -= V.Y; V.x[f](...a); }; }
  drawGround(x, ox, oy) { const { lw, lh } = this, G = 48; let V = this.turf; if (!V || V.w !== lw || V.h !== lh || Math.abs(V.X + G - ox) > G || Math.abs(V.Y + G - oy) > G) { const c = V?.c || mkCanvas(1, 1); c.width = lw + G * 2; c.height = lh + G * 2; V = this.turf = { c, x: c.getContext('2d'), X: ox - G, Y: oy - G, w: lw, h: lh }; V.x.drawImage(this.ground, -V.X, -V.Y); } x.drawImage(V.c, V.X - ox, V.Y - oy); }
  place(k, x, y) {
    const p = PROPS[k]; x |= 0; y |= 0; if (x < p.w / 2 + 6 || y < p.d / 2 + 20 || x > MAPW - p.w / 2 - 6 || y > MAPH - p.d / 2 - 6) return false;
    if ((x < 215 || x > MAPW - 215) && !p.tree && p.hard > 0) return false; if ((x < 190 || x > MAPW - 190) && Math.random() < .6) return false; if (!this.layFree(p, x, y)) return false;
    const gap = p.tree ? 5 : 8; for (const o of this.props) if (Math.abs(o.x - x) < (o.w + p.w) / 2 + gap && Math.abs(o.y - y) < (o.d + p.d) / 2 + gap) return false;
    const o = { k, p, x, y, w: p.w, d: p.d, hp: p.hp, v: Math.random() * (p.v || 1) | 0, fire: 0, id: this.props.length }; this.props.push(o); this.idx(o, true); return true;
  }
  idx(o, add) { for (let j = (o.y - o.d / 2) >> 6; j <= (o.y + o.d / 2) >> 6; j++) for (let i = (o.x - o.w / 2) >> 6; i <= (o.x + o.w / 2) >> 6; i++) { const k = j * 64 + i; let a = this.bk.get(k); if (add) { if (!a) this.bk.set(k, a = []); a.push(o); } else if (a) { const n = a.indexOf(o); if (n >= 0) a.splice(n, 1); } } }
  near(x, y, r) { const s = new Set(); for (let j = (y - r) >> 6; j <= (y + r) >> 6; j++) for (let i = (x - r) >> 6; i <= (x + r) >> 6; i++) { const a = this.bk.get(j * 64 + i); if (a) for (const o of a) s.add(o); } return s; }
  propAt(x, y) { const a = this.bk.get((y >> 6) * 64 + (x >> 6)); if (a) for (const o of a) if (Math.abs(x - o.x) < o.w / 2 && Math.abs(y - o.y) < o.d / 2) return o; return null; }
  los(ax, ay, bx, by, big) { const d = Math.hypot(bx - ax, by - ay), n = d / 10 | 0; for (let i = 1; i < n; i++) { const o = this.propAt(ax + (bx - ax) * i / n, ay + (by - ay) * i / n); if (o && (!big || o.hp > 30)) return o; } return null; }
  spawn() {
    const { cfg } = this, foes = cfg.slots.filter(s => !s.ally), pals = cfg.slots.filter(s => s.ally); this.mechs = [];
    const add = (id, lo, side, i, n, pal, d) => { const m = new Mech(CHASSIS[id], lo, side, side ? MAPW - 110 - (i % 2) * 60 : 110 + (i % 2) * 60, MAPH / 2 + (i - (n - 1) / 2) * Math.min(130, 1000 / n), pal, d); if (cfg.biome === 'beach') m.y -= 110; this.mechs.push(m); return m; };
    const mid = pals.length >> 1; this.me = add(cfg.me, cfg.lo, 0, mid, pals.length + 1, paintPal(cfg.lo.paint || 0), null); this.me.player = true; if (cfg.name) this.me.name = cfg.name; const G = cfg.guest; if (G) { const g = this.guest = add(G.id, G.lo, cfg.duel ? 1 : 0, cfg.duel ? 0 : pals.length + 1, cfg.duel ? 1 : pals.length + 2, paintPal(G.lo.paint || 0), null); g.human = true; g.stat = { ...this.stat }; if (G.name) g.name = G.name; this.tune(g); }
    pals.forEach((s, i) => { const m = add(s.id, s.lo || stock(s.id), 0, i < mid ? i : i + 1, pals.length + 1, s.lo ? paintPal(s.lo.paint || 0) : s.pal || ALLY_PAL[i % 2], DIFF.medium); if (s.rv) { m.name = s.name; m.rival = s.rv; } this.brain(m, DIFF.medium); if (s.ten) m.ten = 1; });
    // Shields for some of them (enemyShield), at most half. By the seed online, so both sides see the same. Missions, the sandbox and Conquest decide for themselves.
    const n0 = pals.length + 1 + (G && !cfg.duel ? 1 : 0), even = clamp(n0 / (foes.length || 1), .5, 1.6), sd = cfg.seed ?? Math.random() * 1e6 | 0; let cover = cfg.mission || cfg.box || cfg.cq || cfg.duel ? 0 : Math.ceil(foes.length / 2);
    let toys = cover && cfg.live && !cfg.own ? { hard: 2, impossible: 2 }[cfg.diff] || 1 : 0, gift = PLANS[cfg.wit]?.gad; const arm = (s, i) => { if (s.ten) return stock(s.id); if (toys > 0 && !s.lo) { const c = CHASSIS[s.id], g = gift && enemyGad(c, 'hard', 9, 0, 0) ? gift : enemyGad(c, cfg.diff, even, hash(sd, i, 73), hash(sd, i, 74)), lo = g && withShield(c, stock(s.id), g); if (lo) { toys--; gift = ''; return lo; } } const id = cover > 0 && !s.lo && enemyShield(CHASSIS[s.id], cfg.diff, even, hash(sd, i, 71), hash(sd, i, 72)), lo = id && withShield(CHASSIS[s.id], stock(s.id), id); if (lo) cover--; return lo || s.lo || stock(s.id); };
    foes.forEach((s, i) => { const m = add(s.id, arm(s, i), 1, i, foes.length, s.pal || ENEMY_PAL[i % 3], this.diff); if (s.rv) { m.name = s.name; m.rival = s.rv; } if (s.me) { m.me_ = s.me; if (s.name) m.name = s.name; } this.brain(m, this.diff); if (s.ten) m.ten = 1; });
    if (cfg.own) this.ownSpots(); else this.mechs.forEach(m => { for (const o of this.near(m.x, m.y, 60)) if (Math.hypot(o.x - m.x, o.y - m.y) < 60) { this.idx(o, false); this.props.splice(this.props.indexOf(o), 1); } });
    this.cam.x = this.me.x; this.cam.y = this.me.y; this.tune(this.me); if (cfg.cq) Conq.crew(this); if (cfg.gone) dbSetup(this); if (cfg.echo) echoSetup(this); cfg.mission?.setup(this); if (cfg.worn) Ops.worn(this, cfg.worn); if (cfg.box) this.boxSetup(); if (cfg.hunt) this.warSetup(); if (cfg.mode) this.modeSetup(); if (cfg.wide) this.wdSetup(); if (this.live) { this.liveSetup(); this.groundSetup(); this.witsSetup(); } if (cfg.own) this.ownSetup(); if (cfg.live && !cfg.mode && !cfg.cq && !cfg.own) { if (cfg.ten) this.tenSeat(this.me); if (cfg.guest?.ten) this.tenSeat(this.guest); } if (!cfg.mission && !cfg.mode && !cfg.box && !cfg.hunt && this.mechs.some(isTen)) this.tenSetup(); else if (cfg.knock) this.tenKnock();
  }
  brain(m, d) { this.tune(m);
    let s = 0, r = 0; for (const w of m.w) { const a = w.d.dmg * w.d.n / w.d.cd; s += a; r += a * w.d.rng; }
    m.ai = { d, pref: clamp(r / (s || 1) * .72, 34, 260), think: Math.random(), strafe: Math.random() < .5 ? 1 : -1, tgt: null, path: [], err: 0, errT: 0, stuck: 0, mx: 0, my: 0 };
  }
  mini() { const c = this.mm = mkCanvas(72, 54), x = c.getContext('2d'); x.drawImage(this.ground, 0, 0, 72, 54); x.fillStyle = '#0d070899'; x.fillRect(0, 0, 72, 54); x.fillStyle = '#b8a98877'; for (const o of this.props) if (!o.p.tree) x.fillRect((o.x - o.w / 2) / MMK, (o.y - o.d / 2) / MMK, Math.max(1, o.w / 25 / MAPK), Math.max(1, o.d / 25 / MAPK)); }
  // Biomes can shorten or lengthen sight.
  tune(m) { if (!m.tuned) { m.tuned = true; m.st.sens *= (this.bio.sens || 1) * (this.wd?.dim || 1); if (this.bio.rng) m.st.rng *= this.bio.rng; } }
  // ----- fog of war -----
  // Each side shares its sensors. m.vis: the other side can see this mech. Firing gives a mech away briefly.
  eyes() { const e = this.mechs.filter(m => !m.side && (!m.dead || m.player)); if (this.spot) e.push(this.spot); if (this.dug || this.psg?.spark || this.cfg.mission?.eye) e.push(this.me); return e; }
  // Scope: with a rifle fitted, holding the reticle at the screen edge (or the stick at its rim) keeps zooming out.
  scope(dt) {
    if (this.spec) { this.spot = null; return; }
    const m = this.me, T = this.pad || this.touch, glass = m.dead ? 1 : Math.max(1, ...m.w.filter(w => m.str[w.comp] > 0 && w.d.scope && (!w.d.siege || m.dep === 1)).map(w => w.d.scope)), lens = glass; let go = -1;
    // First person: the picture keeps its size, the glass magnifies. The wheel sets it, sticks get it by themselves for a far target.
    if (this.fp) { const d = m.tgt ? Math.hypot(m.tgt.x - m.x, m.tgt.y - m.y) : 0; if (T) this.magT = lens > 1 && d > 190 ? lens : 1; this.magT = clamp(this.magT, 1, Math.max(2.5, lens)); this.mag += (this.magT - this.mag) * (1 - Math.exp(-dt * 8)); this.lo = this.zoom = 1; this.spot = lens > 1 && this.mag > 1.1 && this.aim ? { x: this.aim.x, y: this.aim.y, st: { sens: 130 } } : null; return; }
    if (lens > 1) {
      if (T) { const l = T.r ? Math.hypot(T.r.dx, T.r.dy) : 0; T.rim = l > .93 && !m.tgt ? (T.rim || 0) + dt : 0; go = T.rim > .35 ? 1 : l > .7 || (m.tgt && Math.hypot(m.tgt.x - m.x, m.tgt.y - m.y) > 190 && Math.hypot(m.tgt.x - m.x, m.tgt.y - m.y) < Math.max(...m.w.filter(w => w.d.scope).map(w => w.d.rng * m.st.rng)) * 1.1) || this.t < T.hold ? 0 : -1; }
      else { const e = Math.max(Math.abs(this.mouse.x / this.lw - .5), Math.abs(this.mouse.y / this.lh - .5)) * 2; go = this.hover ? -1 : e > .88 ? 1 : e > .55 ? 0 : -1; }
    }
    // The mouse wheel moves the resting zoom, the chasing 3D camera is closer. Only the scope's own zoom helps to spot.
    const lo = this.lo = clamp((this.v3 && this.tail && !m.dead ? .62 : 1) * (this.wheel || 1), .45, 2), max = Math.max(lo, lens);
    this.zoom = this.zoom < lo && go < 1 ? Math.min(lo, this.zoom + dt * 1.6) : this.zoom > max ? Math.max(max, this.zoom - dt * 2) : clamp(this.zoom + go * dt * (go > 0 ? .7 : 1.6), lo, max);
    this.spot = lens > 1 && this.zoom > Math.max(1, lo) + .06 && this.aim ? { x: this.aim.x, y: this.aim.y, st: { sens: 130 } } : null;
  }
  sense() {
    this.senT = .1; for (const m of this.mechs) { m.vis = !m.dead && !m.under && (this.t < m.ping && !(m.jamT > this.t) || this.mechs.some(e => e.side !== m.side && !e.dead && (this.dark ? this.glim(e, m) : (e.x - m.x) ** 2 + (e.y - m.y) ** 2 < ((this.vents && this.steam(m.x, m.y) ? Math.min(70, e.st.sens) : e.st.sens) * (m.jamT > this.t ? .5 : 1) * (m.ch.solo ? .5 : 1) + m.r) ** 2)) || (m.side && this.spot && Math.hypot(this.spot.x - m.x, this.spot.y - m.y) < 130 + m.r)); if (m.vis && m.side && !m.met) { m.met = true; if (!this.wd || !m.sentry) this.toast('Contact: ' + m.name, '#ff8a68'); Snd.play('lock'); } }
    if (this.cfg.mission?.eat) this.look(); if (this.psg) this.mask(); const f = this.fogM.getContext('2d'); this.fogV = (this.fogV || 0) + 1; f.globalCompositeOperation = 'destination-out'; for (const e of this.eyes()) { f.beginPath(); f.arc(e.x / MMK, e.y / MMK, e.st.sens / MMK, 0, TAU); f.fill(); } this.beams_(f, 1 / MMK); f.globalCompositeOperation = 'source-over';
  }
  // Computer pilots with no contact search around the nearest enemy, never exactly at it.
  hunt(m) { const A = m.ai; if (A.passive || (!m.side && this.cfg.mission)) return null; if (!A.hunt || this.t > A.huntT || Math.hypot(A.hunt[0] - m.x, A.hunt[1] - m.y) < 50) { let b = null, s = 1e9; for (const e of this.mechs) if (e.side !== m.side && !e.dead) { const d = Math.hypot(e.x - m.x, e.y - m.y); if (d < s) { s = d; b = e; } } if (!b) return null; const n = Math.min(240, s * .4); A.hunt = [clamp(b.x + $rand(-n, n), 40, MAPW - 40), clamp(b.y + $rand(-n, n), 60, MAPH - 40)]; A.huntT = this.t + 7; } return A.hunt; }
  drawFog(x, ox, oy) {
    const { lw, lh } = this; if (!this.fogC || this.fogC.width !== lw || this.fogC.height !== lh) this.fogC = mkCanvas(lw, lh); const f = this.fogC.getContext('2d');
    // The veil, stretched from the small map of what was seen, is kept for the screen and 48 px around it until that map changes or the view leaves it.
    const G = 48, V = this.veil ||= { c: mkCanvas(1, 1) }, c = V.c; if (V.v !== this.fogV || c.width !== lw + G * 2 || c.height !== lh + G * 2 || Math.abs(V.x - ox) > G || Math.abs(V.y - oy) > G) { V.v = this.fogV; V.x = ox; V.y = oy; c.width = lw + G * 2; c.height = lh + G * 2; const v = c.getContext('2d'); v.fillStyle = '#0d0708'; v.globalAlpha = .5; v.fillRect(0, 0, c.width, c.height); v.globalAlpha = .68; v.drawImage(this.fogM, G - ox, G - oy, 72 * MMK, 54 * MMK); }
    f.globalCompositeOperation = 'copy'; f.drawImage(c, V.x - G - ox, V.y - G - oy); f.globalCompositeOperation = 'destination-out';
    for (const e of this.eyes()) { const r = Math.round(e.st.sens); f.drawImage(fogHole(r), Math.round(e.x) - r - ox, Math.round(e.y) - r - oy); } this.beams_(f, 1, ox, oy); x.drawImage(this.fogC, 0, 0);
  }
  // ----- navigation -----
  grid(ci) {
    const n = this.nav[ci]; if (n && !this.navDirty) return n; if (this.navDirty) { this.nav = {}; this.navDirty = false; }
    const g = new Float32Array(GW * GH).fill(1), r = [11, 14, 18, 24][ci] * .8;
    for (const o of this.props) { const c = o.p.hard <= ci ? 1.6 : o.p.tree || o.p.hp < 70 || o.p.door ? 9 : 0; for (let j = Math.max(0, (o.y - o.d / 2 - r) / CELL | 0); j <= Math.min(GH - 1, (o.y + o.d / 2 + r) / CELL | 0); j++) for (let i = Math.max(0, (o.x - o.w / 2 - r) / CELL | 0); i <= Math.min(GW - 1, (o.x + o.w / 2 + r) / CELL | 0); i++) { const X = i * CELL + 16, Y = j * CELL + 16; if (Math.abs(X - o.x) < o.w / 2 + r && Math.abs(Y - o.y) < o.d / 2 + r) { const k = j * GW + i; g[k] = c && g[k] ? Math.max(g[k], c) : 0; } } }
    if (this.plan?.dry) for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (g[j * GW + i] && this.wade(i * CELL + 16, j * CELL + 16)) g[j * GW + i] = Math.max(2, g[j * GW + i]);
    if (this.bio.molten || this.plan?.deep || this.holes) for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (g[j * GW + i] && this.terr(i * CELL + 16, j * CELL + 16) === 'lava') g[j * GW + i] = Math.max(14, g[j * GW + i]); if (this.plan?.deep || this.holes) for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = i * CELL + 16, y = j * CELL + 16; if (this.isDeep(x, y) || this.isDeep(x - 13, y) || this.isDeep(x + 13, y) || this.isDeep(x, y - 13) || this.isDeep(x, y + 13)) g[j * GW + i] = 0; }
    if (this.cfg.wide && this.bio.molten) for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = j * GW + i, x = i * CELL + 16, y = j * CELL + 16; if (g[k] && g[k] < 5 && [[28, 0], [-28, 0], [0, 28], [0, -28]].some(d => this.terr(x + d[0], y + d[1]) === 'lava')) g[k] = 5; }
    if (this.cfg.wide) for (let i = 0; i < GW; i++) { if (!g[GW + i]) g[i] = 0; if (!g[GW * (GH - 2) + i]) g[GW * (GH - 1) + i] = 0; } // no squeezing past a wall along the edge
    if (this.gHot) for (const h of this.gHot) if (g[h.k]) g[h.k] = Math.max(6, g[h.k]);
    return this.nav[ci] = g;
  }
  path(m, tx, ty, g = this.grid(m.cl.i), again = false) {
    const s = (clamp(m.y / CELL | 0, 0, GH - 1)) * GW + clamp(m.x / CELL | 0, 0, GW - 1), e = (clamp(ty / CELL | 0, 0, GH - 1)) * GW + clamp(tx / CELL | 0, 0, GW - 1);
    const D = new Float32Array(GW * GH).fill(1e9), F = new Int32Array(GW * GH).fill(-1), H = [[0, s]]; D[s] = 0; const ex = e % GW, ey = e / GW | 0; let best = s, bh = 1e9;
    const push = v => { let i = H.push(v) - 1; while (i) { const p = i - 1 >> 1; if (H[p][0] <= v[0]) break; H[i] = H[p]; i = p; } H[i] = v; }, pop = () => { const t = H[0], v = H.pop(); if (H.length) { let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= v[0]) break; H[i] = H[c]; i = c; } H[i] = v; } return t; };
    for (let it = 0; H.length && it < GW * GH + 248; it++) {
      const [, k] = pop(), x = k % GW, y = k / GW | 0, h = Math.hypot(x - ex, y - ey); if (h < bh) { bh = h; best = k; } if (k === e) break;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { if (!i && !j) continue; const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= GW || Y >= GH) continue; const q = Y * GW + X; if (!g[q] || (i && j && (!g[y * GW + X] || !g[Y * GW + x]))) continue; const c = D[k] + g[q] * (i && j ? 1.41 : 1); if (c < D[q] - .001) { D[q] = c; F[q] = k; push([c + Math.hypot(X - ex, Y - ey), q]); } }
    }
    // Boxed in between a pit and a rock, so that no step leads nearer: whatever is no pit counts as open, only dear, and so do the squares beside it (bank keeps the legs out), or it would stand there for good. Not in missions.
    if (!again && this.live && best !== e && (this.plan?.deep || this.holes) && Math.hypot(best % GW - s % GW, (best / GW | 0) - (s / GW | 0)) < 2) { const G = g.slice(); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (!G[j * GW + i] && (Math.max(Math.abs(i - s % GW), Math.abs(j - (s / GW | 0))) < 3 || !this.isDeep(i * CELL + 16, j * CELL + 16))) G[j * GW + i] = 20; return this.path(m, tx, ty, G, true); }
    const o = []; for (let k = best; k !== s && k >= 0; k = F[k]) o.push([k % GW * CELL + 16, (k / GW | 0) * CELL + 16]); return o.reverse();
  }
  // ----- update -----
  step(dt) {
    Snd.at(null); this.t += dt; this.shake = Math.max(0, this.shake - dt * 14); if ((this.senT -= dt) <= 0) this.sense();
    for (const m of this.mechs) { if (m.dead) continue; if (m.ai) this.think(m, dt); else if (m.human) this.remote(m, dt); else if (m.tape) mime(this, m, dt); else if (m.hand) this.keep_(m); else if (m.bed) this.cfg.mission.mirror(this, m, dt); else if (m.empty) { m.ix = m.iy = 0; m.trig = 0; } else { if (m.ch.sail) this.sailSteer(m, dt); else this.control(m, dt); if (m.will) this.will(m, dt); } if (this.sub && m === this.me) this.subTick(m, dt); this.move(m, dt); this.guns(m, dt); }
    for (let i = 0; i < this.mechs.length; i++) for (let j = i + 1; j < this.mechs.length; j++) { const a = this.mechs[i], b = this.mechs[j]; if (a.dead || b.dead) continue; const am = a.ch.unit === 'men', bm = b.ch.unit === 'men'; if (a.ch.war || b.ch.war || a.jetT || b.jetT) continue; if (am !== bm) { this.crush(am ? b : a, am ? a : b, dt); continue; } const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = (a.r + b.r) * .9 - d; if (o > 0) { const k = b.ch.tons / (a.ch.tons + b.ch.tons); a.x -= dx / d * o * k; a.y -= dy / d * o * k; b.x += dx / d * o * (1 - k); b.y += dy / d * o * (1 - k); } }
    this.fly(dt); this.fires(dt); this.xeno(dt); this.broods(dt); this.hacks(dt); this.flesh(dt); this.mends(dt); this.shields(dt); this.storm(dt); if (this.live) { this.living(dt); this.groundTick(dt); this.wits(dt); } this.gadTick(dt); this.fx(dt);
    this.scope(dt); this.salvage(dt); if (this.guest?.human) this.salvage(dt, this.guest, this.guest); if (this.ten) this.tenTick(dt); this.judge(dt); this.camera(dt);
  }
  // Everything that only moves on the screen.
  fx(dt) {
    if (this.live) this.airwaves(dt); if (this.mem) Past.step(this, dt);
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.vz != null) { p.z += p.vz * dt; if (p.g) { p.vz -= p.g * dt; if (p.z < 0) { p.z = 0; p.vz *= -.35; p.vx *= .5; p.vy *= .5; } } } }
    this.parts = this.parts.filter(p => p.t < p.l); if (this.parts.length > 520) this.parts.splice(0, this.parts.length - 520);
    this.beams = this.beams.filter(b => (b.t -= dt) > 0); this.floats = this.floats.filter(f => (f.t += dt) < 1.1); this.nums = this.nums.filter(f => (f.t += dt) < .85); this.toasts = this.toasts.filter(f => (f.t += dt) < 4);
    if (this.vents) for (const v of this.vents) if (Math.abs(v.x - this.cam.x) < 560 && Math.abs(v.y - this.cam.y) < 420 && Math.random() < dt * 11) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * v.r * .8; this.part(v.x + Math.cos(a) * d, v.y + Math.sin(a) * d * .8, 2, $rand(1.1, 2), 'smoke', $rand(11, 19), '#a8aeb4', $rand(-8, 8), 0, $rand(16, 30)); }
    if (this.cfg.biome === 'fungal') this.spores(dt);
    for (const w of this.wrecks) if (!w.m.gaveUp && Math.random() < dt * 5) this.smoke(w.x + $rand(-8, 8), w.y + $rand(-6, 6), 14, w.done ? 4 : 6);
  }
  // The other player's mech, driven by what their device last sent.
  remote(m, dt) {
    const I = m.inp; if (!I || this.t - I.t > .8) { m.ix = m.iy = 0; m.trig = 0; return; } m.ix = I.ix; m.iy = I.iy; m.tgt = I.tgt && !I.tgt.dead && I.tgt.side !== m.side ? I.tgt : null; if (m.tgt) m.mk = { e: m.tgt, t: this.t };
    m.aimA = Math.atan2(I.ay - m.y, I.ax - m.x); m.aimD += (Math.hypot(I.ax - m.x, I.ay - m.y) - m.aimD) * Math.min(1, dt * 7); m.trig = I.tr; if (I.want && this.t - I.t < .15) m.w.forEach((w, i) => { if (I.want >> i & 1 && m.heat + w.d.heat < m.st.cap * .97) this.fire(m, w); });
  }
  judge(dt) {
    if (this.cfg.box) return this.boxTick(dt); if (this.beats) this.ownTick(dt);
    if (this.ord) ; else if (this.mode) this.modeTick(dt); else if (this.wd) this.wdTick(dt);
    else if (this.cfg.mission) { const r = this.mission(dt); if (!this.over && r) { this.over = r; Snd.play(r === 'win' ? 'win' : 'lose'); this.toast(r === 'win' ? this.cfg.mission.won || 'Mission complete' : 'Mission failed', '#e8c36a'); this.ui.phase(r); } }
    else if (!this.over) { const V = this.ten?.visit, foe = this.mechs.some(m => (m.ctrl ? m.ctrl.side : m.side) && !m.dead && !m.empty && !(V && m.ch.ten === 'caller')) /* uninvited Callers without a body do not hold up a win */, pal = this.mechs.some(m => !(m.ctrl ? m.ctrl.side : m.side) && !m.dead && !m.empty); if (!foe) { if (V) for (const m of this.mechs) if (m.ch.ten && m.side && !m.dead) this.tenGone(m); this.over = 'win'; Snd.play('win'); this.toast('Field secured', '#e8c36a'); if (this.wrecks.some(w => !w.done) && !this.me.dead) this.toast('Strip the wrecks, then extract'); this.ui.phase('win'); } else if (!pal) { this.over = 'loss'; Snd.play('lose'); this.toast('All forces lost', '#e8553a'); this.ui.phase('loss'); } }
    if (this.over) { this.overT ??= this.t; this.endT += dt; if (this.endT > 3.5 && (this.cfg.duel || this.over === 'loss' || (this.me.dead && !(this.guest?.human && !this.guest.dead)))) this.finish(); }
  }
  finish() { if (this.done) return; this.done = true; this.ui.end({ win: this.over === 'win', loot: this.loot, ...this.stat, time: this.overT ?? this.t, survived: !(this.ride0 || this.me).dead, got: this.me.stolen && !this.me.dead && !this.cfg.duel ? this.me : null }); }
  toast(s, c = '#d8ccb0') { this.toasts.push({ s, c, t: 0 }); if (this.toasts.length > 5) this.toasts.shift(); }
  control(m, dt) {
    if (this.paused) { m.ix = m.iy = 0; m.trig = 0; this.aim ||= { x: m.x + 100, y: m.y }; return; }
    const k = this.keys, D_ = this.pad, T = D_ || this.touch; let ix = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), iy = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0);
    if (T?.l) { ix = T.l.dx; iy = T.l.dy; if (Math.hypot(ix, iy) < .2) ix = iy = 0; }
    [ix, iy] = this.face(ix, iy); m.ix = ix; m.iy = iy; const foes = this.mechs.filter(e => e.side && !e.ugly && !e.dead && e.vis); let tgt = null; // ugly: one of yours that only your tenant shoots at (sublet.js)
    this.slip = Math.max(0, (this.slip || 0) - dt * 60); if (this.pickT && !T && (this.pickT.dead || this.pickT.side === m.side || !this.mechs.includes(this.pickT) && !this.pickT.buried)) this.pickT = null;
    if (this.fp) tgt = this.look1(foes); else if (this.held()) { const P = tgt = this.pickT, ld = Math.min(.6, Math.hypot(P.x - m.x, P.y - m.y) / 420) * .7; this.aim = { x: P.x + P.vx * ld, y: P.y + P.vy * ld }; } else if (T) {
      // Only a tapped enemy (pickT) is tracked. Pushing the right stick clearly away from it aims freely while held.
      if (this.pickT && (this.pickT.dead || this.pickT.side === m.side || !this.mechs.includes(this.pickT) && !this.pickT.buried)) this.pickT = null;
      const push = T.r && Math.hypot(T.r.dx, T.r.dy) > .22; if (push) { const [u, v] = this.face(T.r.dx, T.r.dy); T.ang = Math.atan2(v, u); T.hold = D_ ? 1e9 : this.t + 1.5; } else if (T.f && this.t < T.hold) T.hold = this.t + 1.5; // keep the bearing while the thumb moves from stick to mech
      const P = this.pickT, base = push || (!P && this.t < T.hold) ? T.ang : P?.vis ? Math.atan2(P.y - m.y, P.x - m.x) : !P && (ix || iy) ? Math.atan2(iy, ix) : m.aimA; if (P?.vis && (!push || Math.abs(angDiff(T.ang, Math.atan2(P.y - m.y, P.x - m.x))) < .35)) tgt = P;
      // A stick is less exact than a mouse: aiming nearly at a visible enemy counts as aiming at it.
      if (D_ && !tgt) { let s = 1; for (const e of foes) { const d = Math.hypot(e.x - m.x, e.y - m.y), q = Math.abs(angDiff(base, Math.atan2(e.y - m.y, e.x - m.x))) / (Math.atan2(e.r, d) + .07); if (q < s && d < 520) { s = q; tgt = e; } } }
      if (tgt) { const d = Math.hypot(tgt.x - m.x, tgt.y - m.y), ld = Math.min(.6, d / 420) * .7; this.aim = { x: tgt.x + tgt.vx * ld, y: tgt.y + tgt.vy * ld }; } else { const D = 150 + Math.max(0, this.zoom - Math.max(1, this.lo || 1)) * 400; this.aim = { x: m.x + Math.cos(base) * D, y: m.y + Math.sin(base) * D }; }
    } else if (this.v3) tgt = this.mouse3(foes); else {
      const as = this.aid?.aim ? 22 : 0, ax = this.mouse.x + this.vx, ay = this.mouse.y + this.vy; this.aim = { x: ax, y: ay + LIFT };
      for (const e of foes) if (Math.abs(ax - e.x) < e.r + 5 + as && ay > e.y - e.hgt - 6 - as && ay < e.y + e.r * .6 + as) { tgt = e; this.aim = { x: ax, y: e.y + (ay - e.y + e.hgt * .5) * .3 }; }
    }
    if (tgt) this.mark = { e: tgt, t: this.t }; m.tgt = tgt; m.aimA = Math.atan2(this.aim.y - m.y, this.aim.x - m.x); m.aimD += (Math.hypot(this.aim.x - m.x, this.aim.y - m.y) - m.aimD) * Math.min(1, dt * 7);
    // Lock: both the torso and arm guns have come onto the target.
    const on = tgt && (m.dep === 1 || !this.los(m.x, m.y, tgt.x, tgt.y, true)) && Math.abs(angDiff(m.torso + m.arm, Math.atan2(tgt.y - m.y, tgt.x - m.x))) < Math.atan2(tgt.r * .9, Math.hypot(tgt.x - m.x, tgt.y - m.y)) + .03;
    const was = this.lockT; this.lockT = on ? Math.min(1, this.lockT + dt * 5) : Math.max(0, this.lockT - dt * 6); if (was < 1 && this.lockT >= 1) Snd.play('lock');
    m.trig = this.btn | (k.Fire1 ? 1 : 0) | (k.Fire2 ? 2 : 0) | (k.Space ? 4 : 0) | (D_ ? D_.trig : 0); if ((this.touch && !D_ || this.ui.auto() || this.aid?.aim) && this.lockT >= 1 && !this.cfg.mission?.calm?.(this)) this.auto(m, tgt, .82, 1);
    // Touch: tapping or holding your own mech fires everything ready, stopping short of a shutdown.
    if (k.FireAll || T && (T.f && !(m.ch.menu && this.t - T.fT < .3) || T.tap)) { if (T) T.tap = false; for (const w of m.w) if (m.heat + w.d.heat < m.st.cap * .97) this.fire(m, w); }
  }
  // Mouse and keyboard: Tab picks a target and the guns stay on it while it is in sight; a clear push of the mouse (slide, in pixels) takes the aim back.
  held() { const P = this.pickT; return !this.pad && !this.touch && !!P && P.vis && !P.dead; }
  slide(d) { if ((this.slip = (this.slip || 0) + d) > 90) { const e = this.pickT; this.pickT = null; this.slip = 0; if (e.vis) this.float(e.x, e.y - e.hgt - 6, 'Released', '#a09888'); } }
  // Controller and Tab: the next visible enemy, starting with the one nearest the aim.
  nextTgt() {
    const m = this.me, L = this.mechs.filter(e => e.side !== m.side && !e.ugly && !e.dead && e.vis && !e.sealed), q = e => Math.abs(angDiff(m.aimA, Math.atan2(e.y - m.y, e.x - m.x))); if (!L.length) return this.toast('No target in sight');
    L.sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y)); const i = L.indexOf(this.pickT), e = this.pickT = i < 0 ? L.reduce((a, b) => q(b) < q(a) ? b : a) : L[(i + 1) % L.length]; this.slip = 0; if (this.pad) this.pad.hold = 0; Snd.play('ok'); this.float(e.x, e.y - e.hgt - 6, 'Target', '#ff8a68');
  }
  auto(m, tgt, lim, chance) {
    const d = Math.hypot(tgt.x - m.x, tgt.y - m.y); let room = m.st.cap * lim - m.heat;
    for (const w of m.w) {
      if (!w.on || w.cd > 0 || w.beam > 0 || m.str[w.comp] <= 0 || (w.d.siege && m.dep !== 1)) continue; const D = w.d; if (D.kind === 'pulse') { if (d < D.rng * .9 && D.heat <= room + m.st.cap * .15 && this.fire(m, w)) room -= D.heat; continue; } if (D.min && d < D.min) continue; const reach = D.kind === 'melee' ? D.rng + m.r + tgt.r - 4 : D.rng * m.st.rng * .95 + tgt.r * .5; if (d > reach || D.heat > room || Math.random() > chance) continue;
      const a = Math.abs(angDiff(m.torso + (w.comp[1] === 'A' ? m.arm : 0), Math.atan2(tgt.y - m.y, tgt.x - m.x))); if (a > Math.atan2(tgt.r, d) + (D.turn ? .3 : .06) + D.spread * .5) continue;
      if (D.blast > 30 && d < D.blast + m.r + 10) continue; if (this.fire(m, w)) room -= D.heat;
    }
  }
  // Anything heavy walks straight through infantry; hostile squads caught underfoot are crushed.
  crush(m, sq, dt) { if (sq.ch.fly || sq.clings === m || m.side === sq.side || m.v < 12 || Math.hypot(m.x - sq.x, m.y - sq.y) > m.r + 7) return; const n = sq.n; this.wound(sq, dt * 80, 0, 0, sq.x, sq.y, m, true, 'CT'); if (sq.n < n) { Snd.play('step', this.vol(sq), 1.5); if (m.player && sq.n < 1) this.float(sq.x, sq.y - 14, 'Crushed', '#f0c060'); } }
  // ----- Matriarch squads -----
  brood(m) { return this.mechs.filter(e => e.owner === m && !e.dead); }
  // Why a squad cannot be ordered now, or '' if it can.
  noBrood(m, id) { const b = KIT(m.ch)[id]; return m.dead ? 'Lost' : m.down ? 'Shutdown' : m.hatch ? 'Building' : m.bcd[id] > 0 ? Math.ceil(m.bcd[id]) + 's' : m.alloy < b.cost ? m.ch.drones ? 'Need power' : 'Need alloy' : b.one && this.brood(m).some(e => e.ch.id === id) ? 'Already out' : this.brood(m).length >= ALLOY.squads ? ALLOY.squads + (m.ch.drones ? ' drones max' : ' squads max') : ''; }
  nearest(m) { let b = null, s = 1e9; for (const e of this.mechs) if (e.side !== m.side && !e.dead && e.vis) { const d = Math.hypot(e.x - m.x, e.y - m.y); if (d < s) { s = d; b = e; } } return b; }
  order(m, id) {
    if (this.noBrood(m, id)) { if (m.player) Snd.play('no'); return false; } const b = KIT(m.ch)[id], t = m.tgt || m.ai?.tgt; m.alloy -= b.cost; m.bcd[id] = b.cd + b.build; m.hatch = { id, t: b.build, tgt: t && !t.dead ? t : this.nearest(m) }; if (m.player) Snd.play('ok'); return true;
  }
  broods(dt) {
    for (const m of this.mechs) {
      if (!m.ch.brood || m.dead) continue; if (!m.down) m.alloy = Math.min(ALLOY.max, m.alloy + (m.gain ?? (m.ch.drones ? 2.3 : ALLOY.gain)) * dt); for (const k in m.bcd) m.bcd[k] = Math.max(0, m.bcd[k] - dt);
      const h = m.hatch; if (h) { if (Math.random() < dt * 14) this.burst(m.x - Math.cos(m.torso) * m.r, m.y - Math.sin(m.torso) * m.r, 1, '#f0a030', 40, 50, 16); if ((h.t -= dt) <= 0) this.birth(m, h); }
      else if (m.ai?.tgt) { m.plan ||= pick(Object.keys(KIT(m.ch)).filter(k => !(KIT(m.ch)[k].one && this.brood(m).some(e => e.ch.id === k)) && (k !== 'menders' && k !== 'dweld') || COMPS.some(c => m.arn[c] < m.arx[c] * .5))); if (!this.noBrood(m, m.plan)) { this.order(m, m.plan); m.plan = null; } }
    }
    for (const m of this.mechs) if (m.owner && !m.dead) {
      // A squad hunts the enemy it was given, then anything in sight, then returns to its Matriarch.
      const A = m.ai, o = A.order; if (o && !o.dead && o.vis) A.seen = [o.x, o.y]; if (o && (o.dead || (A.seen && !o.vis && Math.hypot(A.seen[0] - m.x, A.seen[1] - m.y) < 50))) A.order = A.seen = null;
      A.goal = A.order && A.seen ? A.seen : Math.hypot(m.owner.x - m.x, m.owner.y - m.y) > (m.ch.id === 'menders' ? 45 : 80) ? [m.owner.x, m.owner.y] : null;
      if (m.ch.id === 'burrs') { A.pref = 6; const e = this.mechs.find(e => e.side !== m.side && !e.dead && Math.hypot(e.x - m.x, e.y - m.y) < m.r + e.r + 5); if (e) { const n = m.n; this.boom(m.x, m.y, 30); this.splash(m.x, m.y, 32, n * 15 * m.dm, m.side, m); this.kill(m, null); } }
      else if (m.ch.id === 'menders') { // Weld the worst surviving section of the owner until the drones run dry.
        const o = m.owner; A.passive = true; m.fuel ??= 130; if (Math.hypot(o.x - m.x, o.y - m.y) < 85) m.fuel -= this.weld(o, 2.2 * m.n * dt);
        if (m.fuel <= 0) { if (o.player) this.float(m.x, m.y - 12, 'Menders spent', '#a09888'); this.kill(m, null); }
      }
    }
    for (const m of this.mechs) if (m.ch.drone && m.owner && !m.dead) this.drone(m, dt);
    if (this.mechs.some(m => m.owner && m.dead)) this.mechs = this.mechs.filter(m => !(m.owner && m.dead));
  }
  birth(m, h) {
    const d = m.ai ? m.ai.d : { ...DIFF.medium, dmg: 1, arm: 1 }, a = m.torso + Math.PI, e = new Mech(CHASSIS[h.id], stock(h.id), m.side, clamp(m.x + Math.cos(a) * m.r, 20, MAPW - 20), clamp(m.y + Math.sin(a) * m.r, 34, MAPH - 20), m.pal, d); e.owner = m; e.met = true; e.leg = e.torso = m.torso; this.brain(e, d); e.ai.order = h.tgt && !h.tgt.dead ? h.tgt : this.nearest(m); if (e.ai.order) e.ai.seen = [e.ai.order.x, e.ai.order.y];
    this.mechs.push(e); m.hatch = null; this.burst(e.x, e.y, 14, '#f0a030', 70, 60, 8); Snd.play('loot', this.vol(m) * .6); if (m.player) this.float(m.x, m.y - m.hgt - 8, KIT(m.ch)[h.id].name + (e.ai.order ? ' hunting ' + e.ai.order.name : ' ready'), '#f0c876');
  }
  think(m, dt) {
    if (this.ten && m.ch.ten && this.tenThink(m, dt)) return;
    if (m.ch.war) return this.warMind(m, dt); if (m.ch.sail) return this.sailMind(m, dt); if (m.ai.flee) return this.bolt_(m, dt);
    const A = m.ai, d = A.d; A.think -= dt; A.errT -= dt;
    if (A.errT < 0) { A.errT = $rand(.4, 1.1); A.err = (Math.random() + Math.random() - 1) * d.err * 1.5; }
    if (A.think < 0) {
      A.think = d.think * $rand(.7, 1.3); let bs = 1e9; A.tgt = null;
      if (!A.passive) for (const e of this.mechs) if (e.side !== m.side && !e.dead && e.vis && !e.asleep && !e.sealed && e.clings !== m) { const D = Math.hypot(e.x - m.x, e.y - m.y), hp = (e.arn.CT + e.str.CT) / (e.arx.CT + e.stx.CT), s = D + hp * 90 * (d.lead) + (e === A.last ? -60 : 0) - (e === A.order ? 9999 : 0) - (e.fake ? 200 : 0) + (e.ch.solo || e.empty ? 260 : 0); if (s < bs) { bs = s; A.tgt = e; } }
      A.last = A.tgt; if (!A.tgt) { A.mx = A.my = 0; const g = A.goal || (m.owner ? null : this.hunt(m)); A.path = g ? this.path(m, ...g) : []; this.follow(m); } else {
        const e = A.tgt, D = Math.hypot(e.x - m.x, e.y - m.y); A.block = this.los(m.x, m.y, e.x, e.y); const hot = m.heat > m.st.cap * .75; let pref = A.pref * (hot ? 1.35 : 1);
        if (Math.random() < .12) A.strafe *= -1;
        if (!A.block && D < pref * 1.35) { const a = Math.atan2(e.y - m.y, e.x - m.x), rad = clamp((D - pref) / (pref * .4), -1, 1), ta = a + A.strafe * Math.PI / 2; A.mx = Math.cos(a) * rad + Math.cos(ta) * (pref < 50 ? .25 : .9); A.my = Math.sin(a) * rad + Math.sin(ta) * (pref < 50 ? .25 : .9); A.path = []; }
        else { A.path = this.path(m, e.x, e.y); this.follow(m); if (this.cfg.own) { const q = A.path.at(-1) || [m.x, m.y]; A.brk = Math.hypot(q[0] - e.x, q[1] - e.y) > 60; } }
        if (this.mode || this.wd) this.modeSteer(m, A);
      }
    }
    if (A.path.length) this.follow(m);
    if (m.v < 5 && (A.mx || A.my) && !m.down) { A.stuck += dt; if (A.stuck > 1.6) { A.stuck = 0; A.strafe *= -1; const a = Math.random() * TAU; A.mx = Math.cos(a); A.my = Math.sin(a); A.path = []; A.think = .7; } } else A.stuck = 0;
    m.ix = A.mx; m.iy = A.my; const e = A.tgt; if (m.ch.siege) { this.siegeAI(m, e && !e.dead ? e : null, e ? Math.hypot(e.x - m.x, e.y - m.y) : 1e9, dt); if (m.dep) A.stuck = 0; } if (!e || e.dead) { m.aimA = m.leg; if (A.prey) this.ownPrey(m); return; }
    const D = Math.hypot(e.x - m.x, e.y - m.y); let sp = 700, wt = 0; for (const w of m.w) if (w.d.v && w.d.dmg * w.d.n > wt) { wt = w.d.dmg * w.d.n; sp = w.d.v; }
    const ld = D / sp * d.lead; m.aimA = Math.atan2(e.y + e.vy * ld - m.y, e.x + e.vx * ld - m.x) + A.err; m.aimD = D;
    if (!A.block || (A.block.hp < 60 && D < 220) || (A.brk && this.cfg.own && !A.block.dead && A.block.hp < 5000)) this.auto(m, e, d.heat, d.trig * dt * 9);
    else for (const w of m.w) if (w.d.loft && w.cd <= 0 && D < w.d.rng && (w.d.kind !== 'shell' || ((!w.d.siege || m.dep === 1) && D > w.d.min && Math.abs(angDiff(m.torso, m.aimA)) < .1)) && Math.random() < dt * d.trig) this.fire(m, w);
  }
  follow(m) { const A = m.ai; while (A.path.length > 1 && Math.hypot(A.path[0][0] - m.x, A.path[0][1] - m.y) < 26) A.path.shift(); if (A.path.length) { const p = A.path[0]; A.mx = p[0] - m.x; A.my = p[1] - m.y; } }
  move(m, dt) {
    if ((m.ai || m.lv) && m.ch.ten === 'caller') return this.tenFly(m, dt);
    if (m.ch.sail) return this.sailMove(m, dt);
    if (m.jetT) return this.gadFly(m, dt); if (m.ch.war) { m.flash = Math.max(0, m.flash - dt * 8); return; }
    const cl = m.cl, st = m.st, hov = m.ch.look.legs === 'hover', t = m.tr = hov ? 'air' : this.terr(m.x, m.y), q = m.legs();
    m.flash = Math.max(0, m.flash - dt * 8); m.heat = Math.max(0, m.heat - st.diss * this.bio.cool * (t === 'lava' ? 0 : t === 'water' || t === 'brine' ? 1.6 : 1) * dt * (m.down ? 2 : 1));
    if (m.down) { m.crouch = Math.min(5, m.crouch + dt * 10); if (m.heat < st.cap * .4) { m.down = 0; if (m.player) this.toast(m.ch.flesh ? 'Second wind' : 'Reactor restarted'); } } else m.crouch = Math.max(0, m.crouch - dt * 10);
    let ix = m.ix || 0, iy = m.iy || 0; const px = m.x, py = m.y; if (this.vents && this.steam(px, py)) { m.heat += 4 * dt; if (m.player && this.t > (m.steamT || 0)) { m.steamT = this.t + 12; this.toast('Steam: hidden until you fire, but it heats you', '#9ab8d8'); } }
    if (t === 'thin' && (cl.i > 1 || m.ch.unit === 'tank') && !m.ch.fly) { this.crack(m.x, m.y, m.r + 9); if (this.t > (m.crackT || 0)) { m.v *= .4; if (m.player) this.toast('The crust breaks under you', '#a8d4d0'); } m.crackT = this.t + 4; }
    if (m.kx || m.ky) { m.x += m.kx * dt; m.y += m.ky * dt; const q = Math.exp(-dt * 3.2); m.kx *= q; m.ky *= q; if (Math.abs(m.kx) + Math.abs(m.ky) < 3) m.kx = m.ky = 0; }
    if (t === 'lava') {
      m.heat += 5 * dt; if ((m.burn = (m.burn || 0) - dt) < 0 && !m.dead) { m.burn = .5; this.wound(m, 1.6, 0, 0, m.x, m.y, null, true, m.ch.unit === 'men' ? 'CT' : Math.random() < .5 && m.str.LL > 0 || m.str.RL <= 0 ? 'LL' : 'RL'); this.burst(m.x, m.y, 5, '#ff9a30', 50, 70, 3); if (m.player && this.t > (m.burnT || 0)) { m.burnT = this.t + 6; this.toast('Lava! Get your feet out', '#e8553a'); } if (m.dead) return; }
    } else if (m.ai && this.bio.molten && !hov && (ix || iy) && !(m.wadeT > this.t)) { // Computer pilots steer around lava.
      const a = Math.atan2(iy, ix), d = m.r + 16; for (const k of [0, .6, -.6, 1.2, -1.2, 1.9, -1.9, 2.6]) if (this.terr(m.x + Math.cos(a + k) * d, m.y + Math.sin(a + k) * d) !== 'lava') { ix = Math.cos(a + k); iy = Math.sin(a + k); break; }
    } const l = Math.hypot(ix, iy); let want = 0;
    if (m.ch.siege) this.outrig(m, dt);
    if (l > .01 && !m.down && !m.stun && !(m.curl > 0) && !m.dep && !m.depWant) { const df = angDiff(Math.atan2(iy, ix), m.leg), tr = cl.turn * st.legs * dt * (q < 1 ? .7 : 1); m.leg += clamp(df, -tr, tr); want = Math.max(0, Math.cos(df)) ** 1.5 * Math.min(1, m.player || m.bed ? l : 1); }
    const vm = st.speed * q * (this.wx.speed || 1) * (m.link ? .55 : 1) * (t === 'water' || t === 'brine' ? .62 : t === 'lava' ? .7 : t === 'soil' ? .9 : t === 'slime' ? m.ch.flesh ? 1 : .6 : t === 'road' ? 1.06 : 1), ac = cl.acc * st.legs * dt * (t === 'ice' || t === 'oil' ? .45 : 1), dv = want * vm - m.v; m.v += clamp(dv, -ac * 1.7, ac); if (m.stun > 0 || m.dep) m.v = m.vx = m.vy = 0;
    const gx = Math.cos(m.leg) * m.v, gy = Math.sin(m.leg) * m.v, gr = t === 'ice' ? Math.min(1, dt * 1.6) : m.ch.unit === 'skim' ? Math.min(1, dt * 2.6) : 1; m.vx += (gx - m.vx) * gr; m.vy += (gy - m.vy) * gr;
    const gu = (hov || m.ch.unit === 'skim') && !m.dep ? this.gust() * .16 : 0; m.x = clamp(m.x + (m.vx + Math.cos(this.wa) * gu) * dt, m.r, MAPW - m.r); m.y = clamp(m.y + (m.vy + Math.sin(this.wa) * gu) * dt, m.r + 14, MAPH - m.r);
    for (const o of this.near(m.x, m.y, m.r + 4)) {
      if (m.ch.unit === 'men' && (o.p.tree || o.p.hard < 1)) continue; if ((m.ch.fly || m.ch.tall) && o.p.h < 48) continue;
      const cx = clamp(m.x, o.x - o.w / 2, o.x + o.w / 2), cy = clamp(m.y, o.y - o.d / 2, o.y + o.d / 2), dx = m.x - cx, dy = m.y - cy, D = Math.hypot(dx, dy), rr = m.r * .85; if (D >= rr) continue;
      if (o.p.hard <= cl.i && m.v > 6) { m.v *= .8; this.hurt(o, 999, m); continue; }
      if (D > .01) { m.x += dx / D * (rr - D); m.y += dy / D * (rr - D); } else { const px = o.w / 2 - Math.abs(m.x - o.x), py = o.d / 2 - Math.abs(m.y - o.y); if (px < py) m.x += (m.x > o.x ? 1 : -1) * (px + rr); else m.y += (m.y > o.y ? 1 : -1) * (py + rr); }
      m.v *= 1 - dt * 3; if (m.ai || o.p.hard <= cl.i + 1) this.hurt(o, dt * Math.max(m.ch.tons, m.ch.unit ? 40 : 0) * .3, m);
    }
    if ((this.plan?.deep || this.holes) && !hov && !m.ch.fly && m.ch.unit !== 'skim') this.bank(m, px, py);
    m.stride += (Math.min(1, m.v / (st.speed * .6)) - m.stride) * Math.min(1, dt * 8); const op = m.phase; m.phase += m.v * dt / (m.ch.look.hip * .72);
    if (Math.floor(op / Math.PI) !== Math.floor(m.phase / Math.PI) && m.v > 4 && !hov && !m.ch.unit) {
      const sd = Math.floor(m.phase / Math.PI) % 2 ? 1 : -1, fx = m.x - Math.sin(m.leg) * sd * m.r * .6, fy = m.y + Math.cos(m.leg) * sd * m.r * .6, v = this.vol(m) * (.25 + cl.i * .25); Snd.play('step', v, .7 + cl.i * .35);
      if (m.player) this.shake = Math.max(this.shake, cl.i * .55); if (t === 'water' || t === 'brine') this.burst(fx, fy, 5, this.cfg.biome === 'mire' ? '#7f9a5a' : '#7fa7b0', 30, 40); else if (t === 'slime' || t === 'oil') this.burst(fx, fy, 4, t === 'oil' ? '#232338' : '#8aa040', 26, 34); else if (t === 'lava') this.burst(fx, fy, 6, '#ffb040', 40, 60); else { this.gx.fillStyle = t === 'road' || t === 'city' ? '#0d070822' : '#0d070840'; this.gx.fillRect(fx - cl.i - 2 | 0, fy - cl.i / 2 - 1 | 0, 4 + cl.i * 2, 3 + cl.i); if (cl.i) for (let i = 0; i < cl.i; i++) this.dust(fx, fy); }
    }
    if (m.ch.unit && m.v > 8 && m.ch.unit !== 'men') { if (Math.random() < dt * 14) this.dust(m.x - Math.cos(m.leg) * m.r, m.y - Math.sin(m.leg) * m.r); if (m.ch.unit === 'tank') { this.gx.fillStyle = '#0d07080c'; for (const s of [-1, 1]) this.gx.fillRect(m.x - Math.sin(m.leg) * s * m.r * .75 - 2 | 0, m.y + Math.cos(m.leg) * s * m.r * .75 - 1 | 0, 4, 3); } }
    // Torso chases the aim bearing with inertia; the arms lead it slightly, so guns always trail the reticle.
    if (!m.down) {
      const R = st.torso * m.trk, da = angDiff(m.aimA, m.torso), des = clamp(da * 5, -R, R); m.tv += clamp(des - m.tv, -R * 5 * dt, R * 5 * dt); m.torso += m.tv * dt;
      const ta = clamp(angDiff(m.aimA, m.torso), -.42, .42), ar = R * .55 * dt; m.arm += clamp(ta - m.arm, -ar, ar);
    }
    if (m.heat > st.cap * .8 && Math.random() < dt * 12) this.smoke(m.x, m.y, m.hgt, 3, '#8a8480'); if (m.str.CT < m.stx.CT * .5 && Math.random() < dt * 8) this.smoke(m.x, m.y, m.hgt, 5);
  }
  muzzle(m, w) {
    const M = w.m, k = m.cl.guns, c = Math.cos(m.torso), s = Math.sin(m.torso), armed = M.comp[1] === 'A', a0 = w.own ?? m.torso + (armed ? m.arm : 0); let x = m.x, y = m.y;
    if (m.ch.unit === 'men') { const r = Math.random() * TAU; x += Math.cos(r) * 7; y += Math.sin(r) * 6; } if (armed) { const p = armPivot(m.ch).y * (M.comp === 'LA' ? -1 : 1); x -= s * p; y += c * p; } const ca = Math.cos(a0), sa = Math.sin(a0), X = M.x + M.len + 1; x += X * ca - M.y * sa; y += X * sa + M.y * ca;
    const D = Math.max(46, m.aimD), px = m.x + Math.cos(a0) * D, py = m.y + Math.sin(a0) * D; let a = Math.atan2(py - y, px - x); if (w.own != null || Math.abs(angDiff(a, a0)) > .55) a = a0; return { x, y, z: m.ch.look.hip + 2 * k + M.z, a, a0 };
  }
  dm(m, d) { return d.dmg * (d.type === 'E' ? (this.wx.beam || 1) * (this.bio.lens || 1) : 1) * (m.st.dmg + (m.ch.q['d' + d.type] || 0)) * m.dm * (m.ch.unit === 'men' ? m.n / m.size : 1); }
  fire(m, w) {
    const D = w.d; if (m.link || m.jam > 0 || m.curl > 0 || this.sub && m.player && !w.by && this.subHolds(w.comp)) return false; if (w.cd > 0 || w.beam > 0 || m.down || m.str[w.comp] <= 0) return false; if (D.siege && m.dep !== 1) { if (m.player && !m.depWant && this.t > (this.sgT || 0)) { this.sgT = this.t + 5; this.toast('Deploy outriggers to fire ' + D.name, '#f0c876'); } return false; } if (D.au) { if (m.ammo[D.type] < D.au) return false; if (!(this.aid?.ammo && m.player)) m.ammo[D.type] -= D.au; }
    const p = this.muzzle(m, w), v = this.vol(m), rng = D.rng * m.st.rng; w.cd = D.cd; m.ping = this.t + 1.2; if (this.rec && m === this.me) Tape.shot(this.rec, this.t - (this.rec.t0 || 0), m.w.indexOf(w)); m.heat += D.heat * (this.aid?.cool && m.player ? .5 : 1); w.kick = Math.min(5, D.g + 1); this.cfg.mission?.fired?.(this, m, D); Snd.at(m);
    if (m.ch.flesh && this.t > (m.roarT || 0)) { m.roarT = this.t + $rand(4, 9); Snd.play('roar', v, clamp(m.ch.tons / 45, .5, 3)); }
    if (m.heat >= m.st.cap && !m.down) { m.down = 1; Snd.play('down', v); if (m.player) this.toast(m.ch.flesh ? 'Exhausted' : 'Overheat - shutdown', '#e8553a'); }
    if (D.kind === 'shell') return this.shell(m, w, p); if (D.kind === 'pulse') return this.pulse(m, w);
    if (D.kind === 'beam') { w.beam = D.dur; w.luck = null; Snd.play('beam', v, D.g * .4 + .3); return true; }
    if (D.kind === 'melee') {
      Snd.play('melee', v); const R = D.rng + m.r; this.beams.push({ arc: true, m, a: p.a0, r: R + 6, t: .18, T: .18 }); if (m.player) this.shake = Math.max(this.shake, 3);
      for (const e of this.mechs) if (e.side !== m.side && !e.dead) { const d = Math.hypot(e.x - m.x, e.y - m.y); if (d < R + e.r && Math.abs(angDiff(Math.atan2(e.y - m.y, e.x - m.x), p.a0)) < .85) { const q = this.strike(e, this.dm(m, D), Math.cos(p.a0), Math.sin(p.a0), p.x, p.y, m, false, this.roll(e, 0, R)); if (!q) continue; if (D.leech) this.heal(m, this.dm(m, D) * D.leech * q); this.burst(e.x, e.y, 10, '#f0c060', 90, 60, 16); } }
      for (const o of this.near(m.x, m.y, R + 40)) { const cx = clamp(m.x, o.x - o.w / 2, o.x + o.w / 2), cy = clamp(m.y, o.y - o.d / 2, o.y + o.d / 2); if (Math.hypot(cx - m.x, cy - m.y) < R && Math.abs(angDiff(Math.atan2(cy - m.y, cx - m.x), p.a0)) < .9) this.hurt(o, this.dm(m, D) * 2.5, m); } return true;
    }
    if (D.kind === 'arc') {
      const h = this.ray(m, p.x, p.y, p.a, rng); this.beams.push({ zap: true, x: p.x, y: p.y, z: p.z, X: h.x, Y: h.y, t: .22, T: .22 }); Snd.play('arc', v); this.flash(h.x, h.y, 26, '#58b6e8');
      if (h.m) { if (this.strike(h.m, this.dm(m, D), Math.cos(p.a), Math.sin(p.a), h.x, h.y, m, false, this.roll(h.m, Math.hypot(h.x - p.x, h.y - p.y), rng))) this.cook(h.m, D.ion); } else if (h.o) this.hurt(h.o, this.dm(m, D) * 1.3, m); this.burst(h.x, h.y, 8, '#a8dcf4', 80, 50, 14); return true;
    }
    const homing = D.turn ? this.seek(m, p.a0, rng, w.by) : null;
    for (let i = 0; i < D.n; i++) {
      const sp = D.kind === 'missile' ? (D.n > 1 ? (i / (D.n - 1) - .5) * 2 * D.spread : 0) : (Math.random() + Math.random() - 1) * D.spread, vv = D.v * (D.n > 1 ? $rand(.9, 1.1) : 1);
      this.shots.push({ m, side: m.side, D, x: p.x, y: p.y, z: p.z, a: p.a + sp, v: vv, d: 0, rng: rng * (D.kind === 'flame' ? $rand(.7, 1) : 1), dmg: this.dm(m, D), tgt: homing, wait: D.kind === 'missile' ? i * .045 : 0, tx: homing ? 0 : 0 });
    }
    if (D.kind === 'flame') Snd.play('flame', v); else if (D.kind === 'missile') { Snd.play('miss', v); this.smoke(p.x, p.y, p.z, 7, '#8a8480'); } else {
      if (D.scope) Snd.play('rail', v * .6); Snd.play(D.stun ? 'arc' : D.plasma || D.orb ? 'plas' : D.rail ? 'rail' : D.id === 'stub' ? 'stub' : 'gun', v, D.g * .45); this.part(p.x + Math.cos(p.a) * 3, p.y + Math.sin(p.a) * 3, p.z, .06, 'flash', D.g * 1.6 + 1, D.plasma ? '#a8f088' : D.orb || '#ffe9b8');
      if (D.g > 2) { this.flash(p.x, p.y, 18 + D.g * 5, D.plasma ? '#74d85a' : D.orb || '#f0a030'); if (m.player) this.shake = Math.max(this.shake, D.g * .9); }
      if (!D.plasma && !D.rail && !D.orb) this.parts.push({ x: p.x - Math.cos(p.a) * 8, y: p.y - Math.sin(p.a) * 8, z: p.z, vx: Math.sin(p.a) * $rand(20, 40), vy: -Math.cos(p.a) * $rand(20, 40), vz: 40, g: 180, t: 0, l: .7, k: 'px', s: D.g > 2 ? 2 : 1, c: '#c89a44' });
    } return true;
  }
  seek(m, a, rng, by) { let b = null, s = .55; for (const e of this.mechs) if (e.side !== m.side && !(e.ugly && !by) && !e.dead && e.vis) { const d = Math.hypot(e.x - m.x, e.y - m.y), q = Math.abs(angDiff(Math.atan2(e.y - m.y, e.x - m.x), a)); if (d < rng * 1.15 && q < s) { s = q; b = e; } } return b; }
  cook(m, h) { m.heat += h; if (m.heat >= m.st.cap && !m.down) { m.down = 1; Snd.play('down', this.vol(m)); this.float(m.x, m.y - m.hgt, 'Shutdown', '#f0a030'); } }
  ray(m, x, y, a, rng, skip) { const c = Math.cos(a) * 4, s = Math.sin(a) * 4; for (let d = 0; d < rng; d += 4) { x += c; y += s; const o = this.propAt(x, y); if (o) return { x, y, o }; for (const e of this.mechs) if (e.side !== m.side && !e.dead && !e.under && e !== skip && (e.x - x) ** 2 + (e.y - y) ** 2 < e.r * e.r) return { x, y, m: e }; } return { x, y }; }
  guns(m, dt) {
    for (const w of m.w) {
      w.cd = Math.max(0, w.cd - (w.beam > 0 ? 0 : dt)); w.kick = Math.max(0, w.kick - dt * 18); if (m.str[w.comp] <= 0) { w.beam = 0; continue; }
      if (w.beam > 0) {
        w.beam -= dt; if (m.down || m.jam > 0) w.beam = 0; const p = this.muzzle(m, w), R = w.d.rng * m.st.rng, off = w.luck?.k === 'miss' ? w.luck.e : null; let h = this.ray(m, p.x, p.y, p.a, R, off); if (h.m && w.luck?.e !== h.m && !off) { w.luck = { e: h.m, k: this.roll(h.m, Math.hypot(h.x - p.x, h.y - p.y), R) }; if (w.luck.k === 'miss') { this.num(h.m, 0, 'miss', m); h = this.ray(m, p.x, p.y, p.a, R, h.m); } } const q = this.dm(m, w.d) * dt / w.d.dur; w.vis = { x: p.x, y: p.y, z: p.z, X: h.x, Y: h.y };
        if (h.m) { w.acc = (w.acc || 0) + q; if (w.acc > 1.5 || w.beam <= 0) { this.strike(h.m, w.acc, Math.cos(p.a), Math.sin(p.a), h.x, h.y, m, true, w.luck.e === h.m ? w.luck.k : 'hit'); w.acc = 0; } } else if (h.o) { this.hurt(h.o, q * 1.2, m); if (h.o.p.fl && Math.random() < dt * 3) this.ignite(h.o); }
        if ((h.m || h.o) && Math.random() < .5) this.burst(h.x, h.y, 1, w.d.c, 60, 60, LIFT / .72);
      } else if ((m.player || m.human) && m.trig & 1 << (w.g - 1)) this.fire(m, w);
    }
  }
  fly(dt) {
    const keep = [];
    for (const s of this.shots) {
      if (s.wait > 0) { s.wait -= dt; keep.push(s); continue; } const D = s.D; let live = true; if (this.wx.wind) { const g = this.gust() * dt * (D.kind === 'missile' ? 1.5 : D.kind === 'flame' ? .5 : s.lob ? .35 : 1); s.x += Math.cos(this.wa) * g; s.y += Math.sin(this.wa) * g; if (s.lob) { s.tx += Math.cos(this.wa) * g; s.ty += Math.sin(this.wa) * g; } }
      if (s.lob) { s.d += s.v * dt; const f = Math.min(1, s.d / s.lob); s.x += Math.cos(s.a) * s.v * dt; s.y += Math.sin(s.a) * s.v * dt; s.up = Math.sin(f * Math.PI) * Math.min(190, 40 + s.lob * .4); s.z = lerp(LIFT, 0, f); if (Math.random() < .5) this.smoke(s.x, s.y, s.z + s.up / .72, 3, D.orb ? '#5a3a78' : '#6a6462'); if (f < 1) keep.push(s); else { s.x = s.tx; s.y = s.ty; this.impact(s); } continue; }
      if (D.turn && s.tgt && !s.tgt.dead && !(s.tgt.jamT > this.t) && s.d > 14) { const want = Math.atan2(s.tgt.y - s.y, s.tgt.x - s.x), k = D.turn * dt * (D.loft && s.d > 60 ? 1.6 : 1) * (this.bio.pull || 1); s.a += clamp(angDiff(want, s.a), -k, k); }
      if (D.kind === 'flame') s.v *= 1 - dt * 1.2; const n = Math.ceil(s.v * dt / 5), st = s.v * dt / n; s.z += (LIFT / .72 - s.z) * Math.min(1, dt * 6);
      const td = D.loft && s.tgt ? Math.hypot(s.tgt.x - s.x, s.tgt.y - s.y) : 0, high = D.loft && s.d > 20 && td > 46; s.up = (s.up || 0) + ((high ? 34 : 0) - (s.up || 0)) * Math.min(1, dt * 5);
      for (let i = 0; i < n && live; i++) {
        s.x += Math.cos(s.a) * st; s.y += Math.sin(s.a) * st; s.d += st;
        for (const e of this.mechs) if (e.side !== s.side && !e.dead && !e.under && e !== s.past && (e.x - s.x) ** 2 + (e.y - s.y) ** 2 < (e.r + 1) ** 2) { const k = D.kind === 'flame' ? 'hit' : this.roll(e, s.d, s.rng, D); if (k === 'miss') { s.past = e; s.tgt = null; this.num(e, 0, k, s.m); continue; } this.strike(e, s.dmg * (e.ch.flesh && (D.kind === 'flame' || D.plasma) ? 1.5 : 1) * (D.kind === 'flame' && this.bio.pull && this.terr(e.x, e.y) === 'oil' ? 1.5 : 1), Math.cos(s.a), Math.sin(s.a), s.x, s.y, s.m, D.g < 2 || D.kind === 'flame', k, D); if (D.ion) this.cook(e, D.ion); this.impact(s, e); live = false; break; }
        if (!live) break; if (!high) { const o = this.propAt(s.x, s.y); if (o && D.am) { this.hurt(o, s.dmg * D.am * (D.raze || 1), s.m); s.dmg *= .8; this.burst(s.x, s.y, 6, '#d8ccb0', 80, 60, LIFT / .72); if (o.hp > 0) { this.impact(s); live = false; } } else if (o) { this.hurt(o, s.dmg * (D.kind === 'flame' ? .8 : D.raze || 1), s.m); if (o.p.fl && (D.kind === 'flame' ? Math.random() < .4 : D.plasma || (D.burn && Math.random() < .3) || D.blast > 20)) this.ignite(o); this.impact(s); live = false; } }
        if (s.d > s.rng) { if (D.blast && D.kind === 'missile') this.impact(s); live = false; }
      }
      if (live) { keep.push(s); if (D.kind === 'missile' && Math.random() < .6) this.smoke(s.x, s.y, s.z + s.up, D.g > 3 ? 5 : 2, '#6a6462'); }
    }
    this.shots = keep;
  }
  impact(s, hit) { const D = s.D; if (D.kind === 'flame') { if (this.ash && Math.random() < .2) this.spark(s.x, s.y); return; } if (hit && !hit.dead) { if (D.stun) this.lockLegs(hit, D.stun); if (D.acid) hit.acid = { t: 4, n: .5, d: D.acid * s.m.st.dmg * s.m.dm, c: hit.hitAt, src: s.m }; } if (D.acid) { this.pools.push({ x: s.x, y: s.y + 4, r: 19, t: 5, n: 0, d: D.acid * s.m.dm, side: s.side, src: s.m }); if (this.pools.length > 24) this.pools.shift(); } if (D.blast) { this.boom(s.x, s.y, D.blast, D.plasma ? '#74d85a' : D.orb || null); this.splash(s.x, s.y, D.blast, s.dmg * (s.lob ? 1 : .45), s.side, s.m, hit); if (D.burn && s.lob) for (const e of this.mechs) if (!e.dead && e.side !== s.side && Math.hypot(e.x - s.x, e.y - s.y) < D.blast + e.r) this.torch(e, s.dmg * D.burn * .5, s.m); } else { this.burst(s.x, s.y, D.g > 1 ? 5 : 2, '#f0c060', 70, 50, LIFT / .72); Snd.play('hit', this.vol(s) * .8); } }
  splash(x, y, r, dmg, side, src, skip) { if (this.spans) this.spanHit(x, y, r, dmg); if (this.folk?.length) this.folkHit(x, y, r, dmg); if (this.ten) this.tenBlast(x, y, r, dmg); this.area = true; for (const e of this.mechs) if (!e.dead && e !== skip && e.side !== side) { const d = Math.hypot(e.x - x, e.y - y) - e.r; if (d < r) { this.wound(e, dmg * (1 - Math.max(0, d) / r), (e.x - x) / (d + e.r || 1), (e.y - y) / (d + e.r || 1), x, y, src); if (this.bio.push && !e.fix && !e.dead) { const a = Math.atan2(e.y - y, e.x - x), v = Math.min(280, 42 * dmg * (1 - Math.max(0, d) / r) / Math.sqrt(e.ch.tons || 5)); e.kx = (e.kx || 0) + Math.cos(a) * v; e.ky = (e.ky || 0) + Math.sin(a) * v; } } } this.area = false; for (const o of this.near(x, y, r)) { const cx = clamp(x, o.x - o.w / 2, o.x + o.w / 2), cy = clamp(y, o.y - o.d / 2, o.y + o.d / 2); if (Math.hypot(cx - x, cy - y) < r) this.hurt(o, dmg * 1.6, src); } }
  // The score of a human's mech, or nothing.
  tally(m) { return m?.player ? this.stat : m?.human ? m.stat : null; }
  // A force shield takes the hit first; what is left over goes on to the plate. Collapse and shatter are finished in shields(), outside the blow.
  absorb(e, dmg, src, px, py, quiet) {
    const S = e.sh, q = Math.min(S.v, dmg), who = src?.owner || src; S.v -= q; S.t = S.d.wait || 0; S.hit = this.t; if (who && who !== e) { who.dealt += q; const y = this.tally(who); if (y) y.dealt += q; if (e.ai && Math.random() < .3) e.ai.last = src; }
    if (!quiet || Math.random() < .2) { this.burst(px, py, 3, S.d.burst ? '#f0dc9a' : '#8fd8f0', 70, 60, 14); if (!quiet) Snd.play('hit', this.vol(e) * .8, 1.9); } if (S.v < .01) { S.v = 0; S.t = 12; S.end = true; } return dmg - q;
  }
  shields(dt) {
    for (const m of this.mechs) {
      const S = m.sh; if (!S) continue; const top = m.hgt * .5 + 6;
      if (S.end) {
        S.end = false; const c = S.d.burst ? '#f0dc9a' : '#8fd8f0'; this.burst(m.x, m.y, S.d.burst ? 34 : 16, c, S.d.burst ? 190 : 90, 110, top); Snd.play('arc', this.vol(m), S.d.burst ? .5 : .8);
        if (S.d.burst) { this.boom(m.x, m.y, S.d.br * .55, c); this.splash(m.x, m.y, S.d.br, S.d.burst, m.side, m, m); } if (m.player || m.human) this.float(m.x, m.y - m.hgt - 8, S.d.burst ? 'Shield shattered' : 'Shield down', '#e8553a');
      }
      if (m.dead) { S.v = 0; continue; } if (m.str[S.c] <= 0) { S.v = 0; S.off = true; continue; } if (S.d.burst || S.v >= S.d.shield || m.down) continue;
      if (S.t > 0) S.t -= dt; else { if (!S.v && m.player) Snd.play('loot', .5, 1.4); S.v = Math.min(S.d.shield, S.v + S.d.rate * dt); }
    }
  }
  // The shield itself, over both views: a dotted shell that lights up when it is hit and has fewer dots the less is left of it.
  bubbles(x) {
    for (const m of this.mechs) {
      const S = m.sh; if (!S || S.v <= 0 || m.dead || !(m.vis || this.spec || !m.side) || this.fp && !this.pic && m.player) continue; const z = m.hgt / .72, a = this.scr(m.x, m.y, 0), b = this.scr(m.x, m.y, z), p = this.scr(m.x, m.y, z * .66), o = [this.scr(m.x + 10, m.y, z * .66), this.scr(m.x, m.y + 10, z * .66)]; if (p[0] < -200 || p[0] > this.lw + 200 || p[1] < -200) continue;
      const k = Math.max(...o.map(q => Math.hypot(q[0] - p[0], q[1] - p[1]))) / 10, W = m.r * 1.55 * k, H = Math.max(Math.abs(a[1] - b[1]) * .56 + 8 * k, W * .85), f = S.v / S.d.shield, hot = clamp(1 - (this.t - S.hit) / .35, 0, 1), n = Math.min(90, (W + H) * 1.1 | 0), s = k > 1.6 ? 2 : 1, col = S.d.burst ? '#ffd86a' : '#6fe0ff'; x.fillStyle = col;
      x.globalAlpha = .13 + hot * .2; x.beginPath(); x.ellipse(p[0], p[1], W, H, 0, 0, TAU); x.fill(); x.globalAlpha = .75 + hot * .25;
      for (let i = 0; i < n; i++) { if (hash(i, S.d.shield) > .25 + f * .75) continue; const q = i / n * TAU, X = p[0] + Math.cos(q) * W | 0, Y = p[1] + Math.sin(q) * H | 0; x.fillStyle = '#0d0708'; x.fillRect(X, Y + s, s + 1, s); x.fillStyle = col; x.fillRect(X, Y, s + 1, s); }
      x.globalAlpha = .3 + hot * .5; for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) { const u = (i + (j & 1) * .5) / 3.4, v = j / 2.7; if (u * u + v * v < .86 && hash(i * 7 + j, 5) < .2 + f * .8) x.fillRect(p[0] + u * W | 0, p[1] + v * H | 0, s * 2, s); } x.globalAlpha = 1;
    }
  }
  // Hit location follows the shot line through the target, so aiming at an arm hits that arm.
  wound(e, dmg, ux, uy, px, py, src, quiet, at) {
    if (e.safe > this.t) return; if (e.nest) dmg *= .35; if (e.sealed && !e.dead) return this.warPass(e, dmg, ux, uy, px, py, src, quiet);
    const luck = this.luck || 'hit', carry = this.carry, ap = this.ap || 0; this.luck = ''; this.ap = 0; this.carry = false; if (e.dead || dmg <= 0 || (e.player && this.cfg.box?.tough)) return; if (e.player && this.aid) dmg *= this.aid.hurt; if (e.paint > this.t && src) dmg *= 1.2; if (e.curl > 0) dmg *= .15;
    if (e.ch.drones && src) { const g = this.mechs.find(q => q.owner === e && !q.dead && q.ch.id === 'dshield' && Math.hypot(q.x - e.x, q.y - e.y) < 95); if (g) { dmg *= .5; g.flash = 1; g.guard = this.t + .25; this.wound(g, dmg, ux, uy, g.x, g.y, src, true, 'CT'); } }
    if (e.ch.flesh) { e.cutT = this.t; if (e.ch.amorph) at = pick(COMPS.filter(c => e.str[c] > 0)); if (!quiet || Math.random() < .25) { this.burst(px, py, 4, '#9a1f1c', 70, 60, 12); this.gore(px, py + 4, 3); } } const w = e.ch.look.w, c = Math.cos(e.torso), s = Math.sin(e.torso), L = { HD: [2, 0, 9], CT: [0, 0, 0], LT: [0, -.33, 0], RT: [0, .33, 0], LA: [0, -.62, 1], RA: [0, .62, 1] }; let bc = 'CT', bs = 1e9; const U = e.ch.unit, men0 = U === 'men' ? e.n : 0;
    // One slug drops one man, so shells waste themselves on squads; blasts do not. Tanks are thick in front and thin behind.
    if (U === 'men') dmg = this.area ? dmg * 1.6 : Math.min(dmg, (e.arx.CT + e.stx.CT) / e.size);
    else if (U === 'tank' && (ux || uy)) { const f = ux * Math.cos(e.leg) + uy * Math.sin(e.leg); if (f > .45) { dmg *= 1.8; if (src?.player && this.t > (e.rearT || 0)) { e.rearT = this.t + 1.5; this.float(e.x, e.y - e.hgt - 6, 'Rear hit', '#f0c060'); } } else if (f < -.6 && !ap) dmg *= .65; }
    dmg *= LUCK[luck]; if (!carry) this.num(e, dmg, luck, src);
    if (e.sh?.v > 0 && !carry) { dmg = this.absorb(e, dmg, src, px, py, quiet); if (dmg <= 0) return; }
    if (U && !at) { const r = Math.random(), lp = (px - e.x) * -Math.sin(e.leg) + (py - e.y) * Math.cos(e.leg); at = U === 'men' ? 'CT' : U === 'sail' ? this.sailRoom(e, px, py) : r < .27 ? (lp < 0 ? 'LL' : 'RL') : r < .5 ? 'RT' : 'CT'; }
    if (at) bc = e.str[at] > 0 ? at : 'CT'; else if (Math.random() < .2) { const lp = (px - e.x) * -Math.sin(e.leg) + (py - e.y) * Math.cos(e.leg); bc = lp < 0 ? 'LL' : 'RL'; if (e.str[bc] <= 0) bc = bc === 'LL' ? 'RL' : 'LL'; }
    else for (const k in L) { if (e.str[k] <= 0) continue; const [a, b, pen] = L[k], X = a * c - b * w * s, Y = a * s + b * w * c, rx = X - (px - e.x), ry = Y - (py - e.y), perp = Math.abs(rx * uy - ry * ux), along = rx * ux + ry * uy, q = perp + along * .3 + pen + Math.random() * e.r * .5; if (q < bs) { bs = q; bc = k; } }
    const by = src; if (src?.owner) src = src.owner; // squads fight in their Matriarch's name
    if (src && src !== e) { src.dealt += dmg; const q = this.tally(src); if (q) q.dealt += dmg; } e.flash = 1; if (e.human) e.stat.taken += Math.min(dmg, e.arn[bc] + e.str[bc]); if (e.player) { this.stat.taken += Math.min(dmg, e.arn[bc] + e.str[bc]); this.shake = Math.max(this.shake, Math.min(6, dmg * .3)); this.hurtT = this.t; } if (!quiet) Snd.play('hit', this.vol(e), luck === 'crit' ? .6 : luck === 'glance' ? 1.7 : 1);
    e.hitAt = bc; if (e.ai && by && Math.random() < .3) e.ai.last = by;
    e.arn[bc] -= dmg * (1 - ap); if (e.arn[bc] < 0 || ap) { let over = Math.max(0, -e.arn[bc]) + dmg * ap; e.arn[bc] = Math.max(0, e.arn[bc]); e.str[bc] -= over; this.burst(px, py, 2, '#f08030', 80, 70, 16); if (e.str[bc] <= 0) { over = -e.str[bc]; e.str[bc] = 0; this.lose(e, bc, src); if (!e.dead && over > 1 && bc !== 'CT' && bc !== 'HD') { this.carry = true; this.wound(e, over * .5, ux, uy, px, py, src, true); } } }
    if (men0 && !e.dead) for (let i = e.n; i < men0; i++) this.burst(e.x + $rand(-8, 8), e.y + $rand(-6, 6), 5, U === 'men' && e.ch.look.bot ? '#f0a030' : '#7a1f1c', 40, 50, 6);
  }
  lose(e, c, src) {
    if (e.ch.sail) return this.sailLose(e, c, src);
    if (e.ch.unit === 'men') return this.kill(e, src);
    if (e.ch.flesh) { Snd.play('cry', this.vol(e) * .8, .8); this.burst(e.x, e.y, 16, '#9a1f1c', 90, 90, 18); this.gore(e.x, e.y, 12); } else this.boom(e.x, e.y - 4, 16); if (e.player) { this.toast(COMP[c].name + ' destroyed', '#e8553a'); Snd.play('warn'); } else if (src?.player) this.float(e.x, e.y - e.hgt - 4, e.part(c) + ' destroyed', '#f0c060');
    for (let i = 0; i < 7; i++) this.chunk(e.x, e.y, 20, e.ch.flesh ? '#7a1f1c' : '#5a5d66'); const its = e.lo.items[c], am = its.filter(i => ITEMS[i.id].ammo); for (const i of am) { const t = ITEMS[i.id].ammo; e.ammo[t] = Math.max(0, e.ammo[t] - e.ammoX[t] / Math.max(1, e.st['ammo' + t] / CRATE)); }
    if (c === 'CT' || c === 'HD' || (e.str.LL <= 0 && e.str.RL <= 0)) return this.kill(e, src);
    if (am.length && !its.some(i => ITEMS[i.id].cell)) { this.boom(e.x, e.y, 30); e.str.CT -= am.length * 7 + e.ch.tons * .06; if (e.player) this.toast('Ammunition explosion', '#e8553a'); if (e.str.CT <= 0) { e.str.CT = 0; return this.kill(e, src); } }
    if ((c === 'LT' || c === 'RT')) { const a = c[0] + 'A'; if (e.str[a] > 0) { e.str[a] = 0; e.arn[a] = 0; this.lose(e, a, src); } }
  }
  kill(e, src) {
    if (e.dead) return; if (e.ch.sail) return this.sailKill(e, src); if (e.fake) return this.gadFizz(e); if (e.hull) return this.warLost(e, src); if (e.ctrl) this.release(e); if (e.ch.unit === 'men') { e.dead = true; e.v = e.vx = e.vy = 0; this.burst(e.x, e.y, 12, e.ch.look.bot ? '#f0a030' : '#7a1f1c', 50, 60, 6); this.scorch(e.x, e.y, 7); if (e.owner) return; if (e.player) return this.toast('You are dead', '#e8553a'), this.ui.phase('dead'); if (src?.human && e.side !== src.side) src.stat.men++; if (src?.player && e.side) { this.stat.men = (this.stat.men || 0) + 1; this.toast(e.name + ' wiped out', '#e8c36a'); } else this.toast((e.side ? '' : 'Ally ') + e.name + ' wiped out'); return; }
    e.dead = true; e.v = e.vx = e.vy = 0; this.shake = Math.max(this.shake, 7); const fl = e.ch.flesh; if (fl) { Snd.play('melee', this.vol(e)); Snd.play('cry', this.vol(e), 2); this.burst(e.x, e.y, 40, '#9a1f1c', 130, 120, 16); for (let i = 0; i < 7; i++) this.gore(e.x + $rand(-e.r, e.r) * 1.4, e.y + $rand(-e.r, e.r), $rand(5, e.r)); } else this.boom(e.x, e.y, 40 + e.r); for (let i = 0; i < 5 && !fl; i++) this.boom(e.x + $rand(-e.r, e.r), e.y + $rand(-e.r, e.r), $rand(12, 26), null, i * .13);
    for (let i = 0; i < 16; i++) this.chunk(e.x, e.y, 24, pick(fl ? ['#7a1f1c', '#5a1a1c', '#b9ab8a'] : ['#5a5d66', '#33333c', '#7c4a2c'])); if (!fl) this.splash(e.x, e.y, 40, 10, -1, null); const q = e.side !== src?.side && !e.ugly && this.tally(src); if (q) { q.kills++; if (e.ch.tons > src.ch.tons) q.big++; if (e.ch.flesh) q.xk++; if (e.str.HD <= 0) q.hd++; } if (e.ugly) ; /* its mission says so */ else if (src?.player && e.side) { this.toast(e.name + ' destroyed', '#e8c36a'); } else if (!e.player && !(this.horde && e.side)) this.toast((e.side ? '' : 'Ally ') + e.name + ' destroyed'); const hop = e.lv && (e.player || e.human) && this.over !== 'loss', out = !hop && (e === this.me || e === this.guest && e.human) && e.str.HD > 0 && this.footCan(), crew = this.live && !e.player && !out && e.str.HD > 0 && !fl && !e.ch.unit && !e.ctrl && !e.ten && !e.ch.ten && Math.random() < .45; if (crew) this.folk.push({ x: e.x + 14, y: e.y + 12, n: 1, n0: 1, a: 0, run: this.t, s: 9, cr: 0, crew: true }); if (e.player && !out && !hop) { this.toast(this.psg ? 'That body is gone' : this.cfg.mission?.eat ? 'You are dead' : 'Your mech is lost', '#e8553a'); this.ui.phase('dead'); }
    for (const s of this.brood(e)) this.kill(s, null); if (this.war?.hull === e) for (const p of this.war.parts) if (!p.dead) this.kill(p, null); this.leaveWreck(e); if (hop) this.tenOut(e); if (out) this.footBail(false, e);
  }
  leaveWreck(e) {
    const st = e.dmgState(), up = e.gaveUp; if (!up) { for (const c of COMPS) if (st[c] < 1.5) st[c] = .85; st.HD = 2; } const pal = up ? e.pal : e.ch.flesh ? palOf('#4a2826', '#5e3a34', 'gAmber') : palOf('#3a3230', '#4a3a2c', 'gAmber'), look = { tk: e.lo.tk, leg: e.leg, torso: e.torso + (up ? 0 : .35), armL: .3, armR: -.3, phase: 0, stride: .2, crouch: e.ch.look.hip * (up ? .5 : .72), dmg: st }, cv = mechSprite(null, e.ch, e.mts, pal, look);
    const w = { x: e.x, y: e.y, r: e.r, cv, pal, st: look, sk: e.sk, m: e, done: true }; if (e.side && !this.cfg.box && !this.cfg.duel) { const more = this.cfg.own || this.mode && e.left > 0; w.loot = more || e.fix || e.kept || e.ch.war ? [] : this.strip(e); /* a mech that comes back leaves ammunition, no parts */ w.done = !w.loot.length && !more; } this.wrecks.push(w); if (this.ten) this.tenWreck(e, w); if (!up) this.scorch(e.x, e.y, e.r * 1.7); return w;
  }
  strip(e) { const o = [], all = []; for (const c of COMPS) if (c !== 'HD' || e.str.HD > 0) for (const i of e.lo.items[c]) if (e.str[c] > 0 || Math.random() < .25) { const d = ITEMS[i.id]; if (d.ammo) continue; (d.weapon ? o : all).push(i.id); } const w = o.filter(id => Math.random() < (ITEMS[id].type === 'Z' ? .2 : .55)); if (!w.length && o.length && ITEMS[o[0]].type !== 'Z') w.push(pick(o)); if (all.length) w.push(pick(all)); if (Math.random() < .3) w.push(e.lo.eng); const rare = Math.random(); if (rare < .1 * this.diff.pay) w.push(pick([{ L: 'amr', M: 'amr2', H: 'amr2', S: 'amr3' }[WC(e.ch)], 'dhs', 'scry', 'actu', 'relic', 'case', 'eng' + WC(e.ch) + 2])); return w; }
  salvage(dt, m = this.me, K = this) {
    if (this.psg || this.cfg.mission?.record) return; if (this.cfg.mission?.eat) return this.feed(dt);
    if (m.dead) { K.sal = 0; return; } const say = m.human ? (s, c) => this.tell?.(s, c) : (s, c) => this.toast(s, c); K.sal ||= 0; let b = null; for (const w of this.wrecks) if (!w.done && Math.hypot(w.x - m.x, w.y - m.y) < w.r + m.r + 24) b = w; K.near_ = b;
    if (b && (m.human ? m.inp?.sv : this.keys.KeyF || this.keys.KeyE || this.touch || this.pad)) { K.sal += dt / 1.3; if (Math.random() < dt * 16) this.burst(b.x + $rand(-10, 10), b.y, 2, '#f0c060', 60, 60, 12); } else K.sal = Math.max(0, K.sal - dt * 2);
    if (b && K.sal >= 1) { K.sal = 0; b.done = true; this.onStrip?.(b); this.loot.push(...b.loot); b.loot.forEach(id => say('Salvaged ' + ITEMS[id].name, fitsCls(ITEMS[id], m.ch) ? '#e8c36a' : '#a09888')); for (const t of ['B', 'M']) if (m.ammoX[t]) m.ammo[t] = Math.min(m.ammoX[t], m.ammo[t] + m.ammoX[t] * .3); for (const c of COMPS) if (m.str[c] > 0) m.arn[c] = Math.min(m.arx[c], m.arn[c] + m.arx[c] * .15); if (m.ch.brood) { m.alloy = Math.min(ALLOY.max, m.alloy + ALLOY.wreck); say((m.ch.drones ? 'Power +' : 'Alloy +') + ALLOY.wreck, '#f0c876'); } say('Ammo and plate restocked', '#8fb86a'); if (!m.human) Snd.play('loot'); }
  }
  // ----- structures -----
  hurt(o, d, src) { if (o.hp <= 0 || o.p.solid || o.goal && !this.wdHurt(o, src)) return; o.hp -= d; if (o.hp <= 0) this.raze(o, src); }
  raze(o, src) {
    const at = this.props.indexOf(o); if (at < 0) return; this.props.splice(at, 1); this.idx(o, false); this.navDirty = true; o.hp = Math.min(o.hp, 0); this.cfg.mission?.razed?.(this, o, src); if (o.goal) this.wdRazed(o); if (o.k === 'truck' && this.toll) { this.toll.burnt++; this.chat('truck', null, 1); this.boom(o.x, o.y, 22); } const s = rubbleSprite(o.k); this.gx.drawImage(s.cv, o.x - s.ox | 0, o.y - s.oy | 0); const q = this.tally(src); if (q && !o.p.tree && o.p.hp > 20) q.razed++;
    const big = o.w * o.d / 500, v = this.near_v(o); if (o.p.ex) { if (this.ash) this.spark(o.x, o.y); this.boom(o.x, o.y, o.p.ex, o.p.tint); this.splash(o.x, o.y, o.p.ex, o.k === 'fuel' ? 34 : 12, -1, src); for (const q of this.near(o.x, o.y, o.p.ex + 20)) if (q.p.fl) this.ignite(q); } else if (o.p.jam) { Snd.play('acid', this.vol(o) * .7); this.burst(o.x, o.y, 12, '#b89ac8', 60, 50, 8); this.haze.push({ x: o.x, y: o.y, r: 72, t: 13 }); if (this.haze.length > 12) this.haze.shift(); } else if (o.p.acid) { Snd.play('acid', this.vol(o)); this.burst(o.x, o.y, 12, '#9ad83a', 80, 60, 8); this.pools.push({ x: o.x, y: o.y + 3, r: 27, t: 6, n: 0, d: o.p.acid, side: -1, src }); if (this.pools.length > 24) this.pools.shift(); } else if (!o.p.tree) Snd.play('crash', this.vol(o));
    const col = { stone: '#75706b', rust: '#7c4a2c', wood: '#5e442f', conc: '#87817a', ice: '#9fcfe0', rock: '#66625f', bone: '#b9ab8a', redrock: '#8f4e35', basalt: '#474047', flesh: '#96423c', salt: '#c4bfae', hull: '#7d8794', cap: '#6a7f8c', glass: '#8ae0cc' }[o.p.rub] || ({ palm: '#5b7a35', stalk: '#96423c', blister: '#9ad83a', glowcap: '#58d8b8', splinter: '#8ae0cc' }[o.k] || '#33513a');
    for (let i = 0; i < Math.min(26, 5 + big * 2); i++) this.chunk(o.x + $rand(-o.w, o.w) / 2, o.y + $rand(-o.d, o.d) / 2, $rand(4, o.p.h * .7), col); if (o.p.hp > 60) { for (let i = 0; i < Math.min(22, big * 3); i++) this.part(o.x + $rand(-o.w, o.w) * .6, o.y + $rand(-o.d, o.d) * .6, $rand(0, o.p.h * .5), $rand(.7, 1.7), 'smoke', $rand(6, 14), '#6a625c', $rand(-14, 14), $rand(-8, 8), 10); this.shake = Math.max(this.shake, 3 * v); }
    if (o.p.hp > 100) { this.parts.push({ x: o.x, y: o.y, z: 0, vx: 0, vy: 0, t: 0, l: .45, k: 'fall', o }); }
    if (this.live) this.topple(o, src);
  }
  // Acid keeps eating the section it hit; pools burn whatever stands in them. Stunned legs get a grace period afterwards.
  // Repairs the worst surviving section by q points; returns how much was used.
  worst(o) { let c = null, b = .98; for (const k of COMPS) if (o.str[k] > 0) { const f = (o.arn[k] + o.str[k]) / (o.arx[k] + o.stx[k]); if (f < b) { b = f; c = k; } } return [c, b]; }
  patch(o, c, q) { const a = Math.min(q, o.stx[c] - o.str[c]), b = Math.min(q - a, o.arx[c] - o.arn[c]); o.str[c] += a; o.arn[c] += b; return a + b; }
  weld(o, q) { const [c] = this.worst(o); if (!c) return 0; if (Math.random() < .27) this.burst(o.x + $rand(-o.r, o.r), o.y + $rand(-8, 8), 2, '#a8f0c8', 40, 50, $rand(6, 24)); return this.patch(o, c, q); }
  // Field repair rigs: every few seconds, a share of the worst section comes back.
  mends(dt) {
    for (const m of this.mechs) {
      if (m.dead || m.ch.unit) continue; if (m.rig === undefined) { m.rig = null; for (const c of COMPS) for (const i of m.lo.items[c]) if (ITEMS[i.id].mend) m.rig = { c, d: ITEMS[i.id], t: 8 }; } const R = m.rig; if (!R || m.str[R.c] <= 0) continue;
      if ((R.t = Math.max(0, R.t - dt)) > 0 || m.down) continue; const [c, f] = this.worst(m); if (!c || f > .8) continue;
      this.patch(m, c, (m.arx[c] + m.stx[c]) * R.d.mend); R.t = R.d.every; this.burst(m.x, m.y, 22, '#a8f0c8', 60, 80, 20); if (m.player) { this.float(m.x, m.y - m.hgt - 8, m.part(c) + ' repaired', '#a8f0c8'); Snd.play('loot'); }
    }
  }
  // Drones fly close escort: weapons and spotters go for the owner's target, the rest stay by its side.
  drone(m, dt) {
    const A = m.ai, o = m.owner, id = m.ch.id, D = Math.hypot(o.x - m.x, o.y - m.y), aide = id === 'dweld' || id === 'dshield', t = this.hackTgt(o); A.pref = id === 'dspot' ? 110 : A.pref; A.order = t && !t.dead && t.side !== m.side && Math.hypot(t.x - o.x, t.y - o.y) < 300 ? t : null; if (A.order) A.seen = [t.x, t.y];
    A.passive = aide || !A.order || D > 300; A.goal = D > (aide ? 34 : 60) ? [o.x, o.y] : null; if (A.passive && A.tgt) { A.tgt = null; A.think = 0; }
    if (id === 'dweld') { m.fuel ??= 150; let b = null, w = .98; for (const e of this.mechs) if (e.side === m.side && !e.dead && !e.ch.unit && Math.hypot(e.x - m.x, e.y - m.y) < 90) { const f = this.worst(e)[1] - (e === o ? .1 : 0); if (f < w) { w = f; b = e; } } if (b) { m.weldT = { e: b, t: this.t }; m.fuel -= this.weld(b, 3.5 * dt); } if (m.fuel <= 0) { if (o.player) this.float(m.x, m.y - 26, 'Engineer spent', '#a09888'); this.kill(m, null); } }
    if (id === 'dspot') { m.st.sens = 330 * (this.bio.sens || 1); for (const e of this.mechs) if (e.side !== m.side && !e.dead && Math.hypot(e.x - m.x, e.y - m.y) < 190) e.paint = this.t + .4; }
  }
  // ----- Cantor: hacking -----
  hackTgt(m) { if (m.ai) return m.ai.tgt; const k = m.human ? m.mk : this.mark; return m.tgt || (k && this.t - k.t < 5 && !k.e.dead && k.e.vis && k.e.side !== m.side ? k.e : this.nearest(m)); }
  // Why a program cannot run now, or '' if it can.
  noHack(m, id, t = this.hackTgt(m)) { return m.dead ? 'Lost' : m.down ? 'Shutdown' : m.link ? 'Uploading' : !t || t.dead ? 'No target' : t.ch.war ? 'Nobody inside' : t.side === m.side ? 'Ours' : Math.hypot(t.x - m.x, t.y - m.y) > HACK.rng ? 'Out of range' : t.ice > 0 ? 'Hardened ' + Math.ceil(t.ice) + 's' : id === 'puppet' && (t.player || t.human || t.ch.tons > HACK.lesser) ? 'Over ' + HACK.lesser + 't' : id === 'puppet' && !this.mechs.some(e => e !== t && !e.dead && e.side !== m.side) ? 'Last enemy' : ''; }
  hack(m, id) {
    const t = this.hackTgt(m); if (this.noHack(m, id, t)) { if (m.player) Snd.play('no'); return false; }
    m.link = { id, e: t, t: HACKS[id].t, bad: 0 }; for (const w of m.w) w.beam = 0; if (m.player) Snd.play('ok'); if (t.player) this.toast('Something is singing in your systems', '#8fd05a'); return true;
  }
  release(e) { const c = e.ctrl; if (!c) return; e.ctrl = null; e.side = c.side; if (e.ai) { e.ai.tgt = e.ai.last = null; e.ai.path = []; e.ai.think = 0; } e.ice = HACK.ice; if (!e.dead) this.float(e.x, e.y - e.hgt - 6, 'Control lost', '#a09888'); }
  hacks(dt) {
    for (const e of this.mechs) { if (e.jam > 0) { e.jam -= dt; if (Math.random() < dt * 9) this.burst(e.x + $rand(-e.r, e.r), e.y, 1, '#8fd05a', 40, 60, $rand(8, 26)); } if (e.ice > 0) e.ice -= dt; if (e.ctrl && ((e.ctrl.t -= dt) <= 0 || e.ctrl.by.dead)) this.release(e); }
    for (const m of this.mechs) {
      if (!m.ch.hack || m.dead) continue; const L = m.link;
      if (!L) { m.trace = Math.max(0, m.trace - HACK.decay * dt); if (m.ai?.tgt && !m.ai.passive && (m.hackT = (m.hackT ?? 2) - dt) < 0) { m.hackT = $rand(1.5, 3); const id = this.noHack(m, 'puppet') ? pick(['jam', 'jam', 'seize', 'flood']) : 'puppet'; if (m.trace + HACKS[id].cost < 96) this.hack(m, id); } continue; }
      const e = L.e, H = HACKS[L.id], stop = s => { m.link = null; m.trace = Math.min(99, m.trace + H.cost * .5); if (m.player) { this.toast(s, '#e8553a'); Snd.play('no'); } };
      if (e.dead || m.down) { stop('Upload lost'); continue; } L.bad = Math.hypot(e.x - m.x, e.y - m.y) > HACK.rng * 1.15 || this.los(m.x, m.y, e.x, e.y, true) ? L.bad + dt : Math.max(0, L.bad - dt); if (L.bad > .9) { stop('Signal broken'); continue; }
      m.ping = this.t + 1; if ((L.t -= dt) > 0) continue; m.link = null; m.trace += H.cost; e.ice = H.hold + HACK.ice; Snd.play('arc', this.vol(e));
      const say = s => this.float(e.x, e.y - e.hgt - 6, s, '#8fd05a');
      if (L.id === 'jam') { e.jam = H.hold; for (const w of e.w) w.beam = 0; say('Guns jammed'); if (e.player) this.toast('Weapons offline', '#e8553a'); }
      else if (L.id === 'seize') { e.stun = H.hold; e.grace = H.hold + 2.5; say('Legs seized'); if (e.player) this.toast('Legs locked', '#e8553a'); }
      else if (L.id === 'flood') { e.heat += e.st.cap * .85; if (e.heat >= e.st.cap && !e.down) { e.down = 1; Snd.play('down', this.vol(e)); } say(e.down ? 'Shut down' : 'Overheating'); if (e.player) this.toast('Reactor flooded', '#e8553a'); }
      else { e.ctrl = { t: H.hold, by: m, side: e.side }; e.side = m.side; if (e.ai) { e.ai.tgt = e.ai.last = e.ai.order = null; e.ai.path = []; e.ai.think = 0; } if (e.link) e.link = null; say('Under control'); }
      if (m.trace >= HACK.max) { // Traced: every program drops and the signal comes home.
        m.trace = 35; for (const q of this.mechs) if (q.ctrl?.by === m) this.release(q); m.down = 1; m.heat = m.st.cap * .98; this.burst(m.x, m.y, 26, '#8fd05a', 90, 90, 18); Snd.play('down', this.vol(m)); this.wound(m, (m.arx.CT + m.stx.CT) * .3, 0, 0, m.x, m.y, null, false, 'CT'); if (m.player) this.toast('Traced! Feedback', '#e8553a');
      }
    }
  }
  // ----- weather -----
  gust() { return (this.wx.wind || 0) * (.6 + .4 * Math.sin(this.t * .7) * Math.sin(this.t * .23 + 1)); }
  storm(dt) {
    const W = this.wx; this.bolt = Math.max(0, this.bolt - dt * 4); if (W.eat && (this.eatT -= dt) <= 0) { this.eatT = 1; for (const m of this.mechs) if (!m.dead && !m.ch.flesh) for (const c of COMPS) if (m.arn[c] > m.arx[c] * .5) m.arn[c] = Math.max(m.arx[c] * .5, m.arn[c] - W.eat); }
    if (W.strike && !this.over && (this.skyT -= dt) <= 0) { // Half of them fall near someone. Lightning prefers whoever stands tallest.
      this.skyT = $rand(1.6, 3.6) * (W.strike === 'rock' ? 1.2 : 1); const L = this.mechs.filter(m => !m.dead && !m.ch.unit); let x = $rand(40, MAPW - 40), y = $rand(60, MAPH - 40); if (L.length && Math.random() < .55) { let m = pick(L); if (W.strike === 'bolt') { const o = pick(L); if (o.hgt > m.hgt) m = o; } const s = W.strike === 'bolt' ? 45 : 95; x = m.x + $rand(-s, s); y = m.y + $rand(-s, s); } this.sky.push({ x, y, t: 1.3, k: W.strike }); }
    for (const s of this.sky) { const was = s.t; s.t -= dt; if (was <= 0 || s.t > 0) continue; const v = this.near_v(s);
      if (s.k === 'bolt') { this.bolt = Math.max(this.bolt, v); this.splash(s.x, s.y, 30, 13, -1, null); for (const m of this.mechs) if (!m.dead && Math.hypot(m.x - s.x, m.y - s.y) < 30 + m.r) m.heat += 9; this.burst(s.x, s.y, 18, '#c8e0ff', 120, 80, 6); this.scorch(s.x, s.y, 9); Snd.play('thunder', this.vol(s)); }
      else if (s.k === 'fire') { this.boom(s.x, s.y, 20); if (this.ash) this.spark(s.x, s.y); this.splash(s.x, s.y, 26, 9, -1, null); for (const m of this.mechs) if (!m.dead && Math.hypot(m.x - s.x, m.y - s.y) < 30 + m.r) m.heat += 7; for (const o of this.near(s.x, s.y, 34)) if (o.p.fl) this.ignite(o); }
      else if (s.k === 'maw') { this.splash(s.x, s.y, 44, 20, 1, null); this.burst(s.x, s.y, 40, '#c08a58', 150, 130, 6); for (let i = 0; i < 9; i++) this.chunk(s.x, s.y, 8, '#8a5a3a'); this.shake = Math.max(this.shake, 8 * v); Snd.play('crash', this.vol(s)); }
      else { this.boom(s.x, s.y, 40); this.splash(s.x, s.y, 42, 26, -1, null); for (let i = 0; i < 6; i++) this.chunk(s.x, s.y, 8, '#5a4438'); if (v > .3) this.shake = Math.max(this.shake, 6 * v); }
    }
    this.sky = this.sky.filter(s => s.t > -.16);
  }
  // Warning rings on the ground, then the thing itself.
  drawSky(x, ox, oy) {
    for (const s of this.sky) { const X = s.x - ox | 0, Y = s.y - oy | 0, R = s.k === 'rock' ? 42 : 28, f = clamp(s.t / 1.3, 0, 1);
      if (s.t > 0) { x.fillStyle = s.k === 'bolt' ? '#c8e0ff' : '#ff9a40'; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + s.t; x.fillRect(X + Math.cos(a) * R * (1 + f * .5) | 0, Y + Math.sin(a) * R * .72 * (1 + f * .5) | 0, 2, 2); } if (s.k !== 'bolt' && s.k !== 'maw' && f < .45) { const h = f / .45 * 190, r = s.k === 'rock' ? 5 : 3; this.line(x, X + h * .5 + 16, Y - h - 34, X + h * .5, Y - h, '#ff7a28', r); x.fillStyle = s.k === 'rock' ? '#4a342c' : '#ffd890'; x.fillRect(X + h * .5 - r | 0, Y - h - r | 0, r * 2, r * 2); } }
      else if (s.k === 'bolt') { let a = X + 14, b = Y - 210; for (let i = 1; i < 9; i++) { const c = i === 8 ? X : X + (hash(i, s.x | 0) - .5) * 44, d = Y - 210 + i * 26.25; this.line(x, a, b, c, d, '#8ab8ff', 4); this.line(x, a, b, c, d, '#ffffff', 2); a = c; b = d; } } }
  }
  // ----- xenoids -----
  // A Tun that is badly hurt curls up, once: hard, helpless, and healing.
  tun(m, dt) { if (!m.curled && m.str.CT < m.stx.CT * .55) { m.curled = true; m.curl = 7; m.v = 0; this.float(m.x, m.y - m.hgt - 8, 'Curls up', '#e8c878'); if (m.player) this.toast('You curl up. Seven seconds', '#e8c878'); Snd.play('melee', this.vol(m), .5); for (let i = 0; i < 8; i++) this.dust(m.x + $rand(-m.r, m.r), m.y + $rand(-8, 8)); } if (m.curl > 0) { m.curl -= dt; this.heal(m, sum(COMPS.map(c => m.stx[c])) * .05 * dt); if (m.curl <= 0) { m.curl = 0; this.toast(m.name + ' uncurls', '#e8c878'); } } }
  // Four quiet seconds and flesh starts to close. Lost sections stay lost.
  flesh(dt) {
    for (const m of this.mechs) if (m.ch.flesh && !m.dead) { if (m.ch.curl) this.tun(m, dt); if (this.t - (m.cutT ?? -9) > 4) this.heal(m, m.healX * dt); if (m.str.CT < m.stx.CT * .6 && Math.random() < dt * 5) this.gore(m.x + $rand(-m.r, m.r) * .6, m.y + $rand(-4, 6), $rand(2, 4)); }
  }
  heal(m, q) { for (const c of COMPS) if (m.str[c] > 0) { const a = Math.min(q, m.stx[c] - m.str[c]); m.str[c] += a; q -= a; const b = Math.min(q, m.arx[c] - m.arn[c]); m.arn[c] += b; q -= b; if (q <= 0) return; } }
  gore(x, y, r) { this.gx.globalAlpha = .6; this.gx.drawImage(puff('#4a0f12', Math.max(2, r | 0)), x - r | 0, y - r * .6 | 0, r * 2 | 0, Math.max(2, r * 1.2 | 0)); this.gx.globalAlpha = 1; }
  // ----- artillery -----
  // Outriggers: m.depWant is the order, m.dep runs 0 (walking) to 1 (deployed). Siege weapons fire only at 1.
  outrig(m, dt) {
    const o = m.dep || 0; if (m.down || m.dead) return; if (!o && !m.depWant) return; m.dep = clamp(o + (m.depWant ? dt : -dt * 1.3) / (m.ch.siege * (m.legs() < 1 ? 1.5 : 1)), 0, 1);
    if (o < 1 && m.dep >= 1) { Snd.play('melee', this.vol(m)); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) for (let i = 0; i < 4; i++) this.dust(m.x + a * m.r * 1.5, m.y + b * m.r); if (m.player) { this.shake = Math.max(this.shake, 4); this.toast('Outriggers down. Siege guns ready', '#f0c876'); } } if (o > 0 && !m.dep) { Snd.play('step', this.vol(m), 1.4); if (m.player) this.toast('Outriggers up'); }
  }
  deploy(m) { if (m.ch.sail) return this.sailCrew(); if (this.cfg.mission?.eat) { this.gut = this.gut === 'heal' ? 'keep' : 'heal'; this.toast(this.gut === 'heal' ? 'Meat heals you' : 'Meat is kept for the next skin', '#f0c876'); return Snd.play('ui'); } if (!m.ch.siege || m.dead || m.down) return; m.depWant = !m.depWant; Snd.play('step', this.vol(m), 1.6); }
  // Computer artillery digs in when a siege weapon can reach, and packs up when none has for a few seconds.
  siegeAI(m, e, D, dt) {
    const A = m.ai, can = !!e && !A.passive && m.w.some(w => w.d.siege && m.str[w.comp] > 0 && !(w.d.au && m.ammo[w.d.type] < w.d.au) && w.cd < 4 && (w.d.kind === 'pulse' ? D < w.d.rng * .85 : D > w.d.min * 1.15 && D < w.d.rng * .95));
    A.idle = can ? 0 : (A.idle || 0) + dt; m.depWant = m.depWant ? A.idle < 3 : can;
  }
  shell(m, w, p) {
    const D = w.d, d = clamp(m.aimD, D.min, D.rng * m.st.rng), v = this.vol(m), X = m.x + Math.cos(p.a0) * d, Y = m.y + Math.sin(p.a0) * d;
    for (let i = 0; i < D.n; i++) { const r = Math.sqrt(Math.random()) * (D.scat || 6), q = Math.random() * TAU, tx = X + Math.cos(q) * r, ty = Y + Math.sin(q) * r, L = Math.hypot(tx - p.x, ty - p.y); this.shots.push({ m, side: m.side, D, x: p.x, y: p.y, z: p.z, a: Math.atan2(ty - p.y, tx - p.x), v: D.v * clamp(L / 260, .7, 1.7), d: 0, lob: L, tx, ty, rng: 1e9, dmg: this.dm(m, D), wait: i * .16 }); }
    Snd.play(D.orb ? 'plas' : D.type === 'M' ? 'miss' : 'gun', v, D.g * .55); this.flash(p.x, p.y, 44, D.orb || '#f0a030'); this.smoke(p.x, p.y, p.z + 8, 9, '#8a8480'); this.smoke(p.x, p.y, p.z, 7, '#8a8480'); if (m.player) this.shake = Math.max(this.shake, 5); return true;
  }
  pulse(m, w) {
    const D = w.d, R = D.rng, q = this.dm(m, D); this.beams.push({ ring: true, x: m.x, y: m.y, r: R, c: D.c, t: .45, T: .45 }); Snd.play('boom', this.vol(m), .5); Snd.play('arc', this.vol(m)); this.flash(m.x, m.y, R, D.c); this.shake = Math.max(this.shake, this.near_v(m) * 9); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; this.dust(m.x + Math.cos(a) * R * .6, m.y + Math.sin(a) * R * .5); }
    this.area = true; for (const e of [...this.mechs]) if (e.side !== m.side && !e.dead) { const X = e.x - m.x, Y = e.y - m.y, d = Math.hypot(X, Y) || 1; if (d < R + e.r * .5) { const f = q * (1 - .45 * Math.min(1, d / R)) / 3; for (let i = 0; i < 3 && !e.dead; i++) this.wound(e, f, X / d, Y / d, e.x + $rand(-9, 9), e.y + $rand(-9, 9), m, i > 0); if (D.stun && !e.dead) this.lockLegs(e, D.stun); } } this.area = false;
    for (const o of this.near(m.x, m.y, R)) { const cx = clamp(m.x, o.x - o.w / 2, o.x + o.w / 2), cy = clamp(m.y, o.y - o.d / 2, o.y + o.d / 2); if (Math.hypot(cx - m.x, cy - m.y) < R) this.hurt(o, q, m); } return true;
  }
  xeno(dt) {
    for (const m of this.mechs) { if (m.dead) continue; m.stun = Math.max(0, (m.stun || 0) - dt); m.grace = Math.max(0, (m.grace || 0) - dt); if (m.stun > 0 && Math.random() < dt * 22) this.burst(m.x + $rand(-m.r, m.r), m.y, 1, '#a8dcf4', 40, 70, $rand(2, 20)); const f = m.fire; if (f) { f.n -= dt; if (Math.random() < dt * 16) this.part(m.x + $rand(-9, 9), m.y, $rand(6, 26), .45, 'fire', $rand(3, 5), '', 0, 0, 26); if (f.n < 0) { f.n = .4; const q = Math.max(1, f.q * .3); f.q -= q; if (f.q <= 0) m.fire = null; this.wound(m, q, 1, 0, m.x, m.y, f.src, true, f.c); if (m.dead) continue; } } const a = m.acid; if (!a) continue; a.t -= dt; a.n -= dt; if (Math.random() < dt * 10) this.part(m.x + $rand(-8, 8), m.y, $rand(8, 24), .5, 'smoke', 2, '#9ad83a', 0, 0, 12); if (a.n < 0) { a.n = .5; this.wound(m, a.d * .5, 1, 0, m.x, m.y, a.src, true, a.c); } if (a.t <= 0) m.acid = null; }
    for (const p of this.pools) { p.t -= dt; p.n -= dt; if (p.n < 0) { p.n = .25; for (const e of this.mechs) if (!e.dead && e.side !== p.side && Math.hypot(e.x - p.x, e.y - p.y) < p.r + e.r * .6) this.wound(e, p.d * .25, 1, 0, e.x, e.y, p.src, true, Math.random() < .5 ? 'LL' : 'RL'); for (const o of this.near(p.x, p.y, p.r)) this.hurt(o, p.d * .6, p.src); } } this.pools = this.pools.filter(p => p.t > 0);
  }
  lockLegs(e, t) { if (e.grace > 0 || e.fix) return; e.stun = t; e.grace = t + 2.5; Snd.play('arc', this.vol(e)); this.float(e.x, e.y - e.hgt - 6, 'Immobilised', '#58b6e8'); if (e.player) this.toast('Legs locked', '#58b6e8'); }
  ignite(o) { if (!o.fire && this.burning.length < 40) { o.fire = 1; this.burning.push(o); if (this.ash) this.spark(o.x, o.y); } }
  fires(dt) { const L = this.burning, n = L.length, left = L.filter(o => { if (o.hp <= 0) return false; this.hurt(o, dt * (o.p.tree ? 3 : 11), null); if (Math.random() < dt * 14) this.part(o.x + $rand(-o.w, o.w) * .4, o.y + 3, $rand(4, o.p.h * .7), .5, 'fire', $rand(3, 6), '', 0, 0, 34); if (Math.random() < dt * 3) this.smoke(o.x, o.y, o.p.h * .8, 7, '#38332f'); if (Math.random() < dt * .22) for (const q of this.near(o.x, o.y, 40)) if (q.p.fl && !q.fire && Math.random() < .4) this.ignite(q); return o.hp > 0; }); this.burning = left.concat(L.slice(n)); } // what caught fire meanwhile stands at the end of L
  // ----- effects -----
  // vol also tells Snd where the sound comes from (captions); near_v only asks how loud it is there.
  vol(p) { Snd.at(p); return this.near_v(p); }
  near_v(p) { return clamp(1 - Math.hypot(p.x - this.cam.x, p.y - this.cam.y) / 620, 0, 1); }
  part(x, y, z, l, k, s, c, vx = 0, vy = 0, vz = 0) { this.parts.push({ x, y, z, vx, vy, vz, t: 0, l, k, s, c }); }
  burst(x, y, n, c, v, vz, z = 8) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = $rand(.3, 1) * v; this.parts.push({ x, y, z, vx: Math.cos(a) * q, vy: Math.sin(a) * q * .7, vz: $rand(.2, 1) * vz, g: 190, t: 0, l: $rand(.25, .55), k: 'px', s: 1, c }); } }
  chunk(x, y, z, c) { const a = Math.random() * TAU, q = $rand(20, 95); this.parts.push({ x, y, z, vx: Math.cos(a) * q, vy: Math.sin(a) * q * .7, vz: $rand(30, 120), g: 230, t: 0, l: $rand(.7, 1.6), k: 'px', s: Math.random() < .4 ? 3 : 2, c }); }
  smoke(x, y, z, s, c = '#3a3432') { this.part(x, y, z, $rand(.6, 1.3), 'smoke', s, c, $rand(-6, 6), 0, $rand(14, 26)); }
  dust(x, y) { this.part(x + $rand(-4, 4), y, 1, .5, 'smoke', 3, { city: '#4c474b', forest: '#4c5534', arctic: '#dbe5e9', beach: '#bfa376', waste: '#a15e3e', mire: '#404630', necro: '#5e5862', caldera: '#483c39', foundry: '#54555c', hive: '#6e3a38', salt: '#d2cebf', orbit: '#69727f', fungal: '#3a5458', yard: '#5f5144', glass: '#6a8a82' }[this.cfg.biome], $rand(-14, 14), $rand(-6, 6), 6); }
  flash(x, y, r, c) { this.parts.push({ x, y, z: 0, vx: 0, vy: 0, t: 0, l: .1, k: 'light', s: r | 0, c }); }
  boom(x, y, r, tint, wait = 0) { this.parts.push({ x, y, z: LIFT, vx: 0, vy: 0, t: -wait, l: .42, k: 'boom', s: r, c: tint }); if (r > 11) { this.burst(x, y, Math.min(14, r / 3 | 0), '#f0a030', r * 3.4, 80); for (let i = 0; i < r / 9; i++) this.part(x + $rand(-r, r) * .5, y + $rand(-r, r) * .4, 8, $rand(.7, 1.6), 'smoke', r * $rand(.2, .4), '#3a3432', $rand(-10, 10), 0, 18); this.scorch(x, y, r * .6); } const v = this.vol({ x, y }); Snd.play('boom', v * clamp(r / 34, .25, 1), clamp(r / 30, .4, 1.8)); this.shake = Math.max(this.shake, v * r * .1); }
  scorch(x, y, r) { this.dent(x, y, r); this.gx.globalAlpha = .45; this.gx.drawImage(puff('#0d0708', r), x - r | 0, y - r * .7 | 0, r * 2 | 0, r * 1.4 | 0); this.gx.globalAlpha = 1; }
  // Direct hits are rolled: miss (more often at range, never against something that cannot move), glance, crit or solid. LUCK keeps the average near 1.
  // Blasts, pools, fire and pulses are not rolled. Returns the damage multiplier, 0 for a miss.
  roll(e, d, rng, D) { if (e.ch.ten === 'caller' && !e.nest && D && 'BM'.includes(D.type) && Math.random() < .5) return 'miss'; const r = Math.random(), miss = e.sure || e.down || e.stun > 0 || e.dep === 1 ? 0 : (.02 + .08 * clamp(d / rng, 0, 1)) * (D?.far ? .5 : 1); return r < miss ? 'miss' : r < miss + .12 && !D?.ap ? 'glance' : r > .88 ? 'crit' : 'hit'; }
  strike(e, dmg, ux, uy, px, py, src, quiet, k, D) {
    if (k === 'miss') { this.num(e, 0, k, src); return 0; } this.luck = k; this.ap = D?.ap || 0; this.wound(e, dmg, ux, uy, px, py, src, quiet); this.luck = ''; this.ap = 0; if (D?.burn && !e.dead) this.torch(e, dmg * D.burn * LUCK[k], src);
    if (k === 'crit' && dmg > 3) this.burst(px, py, 7, '#ffe08a', 110, 80, 16); return LUCK[k];
  }
  // Incendiary rounds: heat now, the rest burns off over about three seconds.
  torch(e, q, src) { const f = e.fire ||= { q: 0, n: .4 }; f.q += q * (e.ch.flesh ? 1.5 : 1); f.src = src; f.c = e.hitAt; this.cook(e, q * .4); }
  // Numbers that jump off a target. Yours are all shown; against you, only the words and crits. Quick hits run together into one number.
  num(e, v, k, src) {
    const own = src && (src.player || src.owner?.player), at = e.player; if (!this.ui.nums?.() || !(own && e !== src || at && src && k !== 'hit') || !(e.vis || at)) return;
    const o = this.nums.findLast(n => n.e === e && n.k === k); if (o && o.t < (k === 'miss' ? .5 : .16)) { o.v += v; return; } if (this.nums.length > 40) this.nums.shift();
    this.side_ = -(this.side_ || 1); this.nums.push({ e, k, v, at, t: 0, x: this.side_ * $rand(4, 12), dx: this.side_ * $rand(14, 40), up: $rand(48, 62) });
  }
  drawNums(x, r) {
    for (const n of this.nums) {
      const c = n.k === 'crit', s = n.k === 'miss' ? 'Miss' : (n.k === 'glance' ? 'Glance ' : '') + Math.max(1, Math.round(n.v)) + (c ? '!' : ''), q = c ? 2 : 1, P = this.scr(n.e.x, n.e.y, n.e.hgt * .7 / .72), X = P[0] * r + n.x + n.dx * n.t, Y = P[1] * r - n.up * n.t + 52 * n.t * n.t;
      x.globalAlpha = Math.min(1, (.85 - n.t) * 4); x.save(); x.translate(Math.round(X), Math.round(Y)); x.scale(q, q); x.imageSmoothingEnabled = false; text(x, s, 0, 0, c ? n.at ? '#ff5a3c' : '#f0c040' : n.k === 'hit' ? '#f6f2ea' : '#bcd0dc', .5); x.restore();
    } x.globalAlpha = 1;
  }
  float(x, y, s, c) { if (this.fp && Math.hypot(x - this.me.x, y - this.me.y) < this.me.hgt + 20) return this.toast(s, c); this.floats.push({ x, y, s, c, t: 0 }); }
  // Lost your mech while an ally fights on: a free camera. f is the ally it follows, null once you scroll.
  pals() { return this.mechs.filter(m => !m.side && !m.dead && !m.owner && !m.ctrl && !(this.net && m.empty)); }
  watch(dt) {
    const S = this.spec, k = this.keys, v = 260 * Math.max(1, this.zoom * .8) * dt, J = this.pad, dx = (J ? (J.l.dx + J.r.dx) * v : 0) + (k.KeyD || k.ArrowRight ? v : 0) - (k.KeyA || k.ArrowLeft ? v : 0), dy = (J ? (J.l.dy + J.r.dy) * v : 0) + (k.KeyS || k.ArrowDown ? v : 0) - (k.KeyW || k.ArrowUp ? v : 0); if (dx || dy) { const [u, w] = this.face(dx, dy); S.f = null; S.x += u; S.y += w; }
    if (S.f?.dead) S.f = this.pals()[0] || null; if (S.f) { const q = 1 - Math.exp(-dt * 5); S.x += (S.f.x - S.x) * q; S.y += (S.f.y - 12 - S.y) * q; }
    const [hx, hy] = this.rim(); S.x = this.cam.x = hx * 2 >= MAPW ? MAPW / 2 : clamp(S.x, hx, MAPW - hx); S.y = this.cam.y = hy * 2 >= MAPH ? MAPH / 2 : clamp(S.y, hy, MAPH - hy); this.vx = Math.round(this.cam.x - this.lw / 2); this.vy = Math.round(this.cam.y - this.lh / 2);
  }
  // How near the middle of the view may come to the map's edges. The 3D camera gets closer, more so when turned, so that your mech stays in view.
  rim() { if (this.v3 && this.tail) return [20, 20]; const b = Math.abs(this.eye()[1]), q = Math.min(this.lw, this.lh) * .22; const w = this.v3 ? .4 : .5; return [lerp(this.lw * w, q, b), lerp(this.lh * w, q, b)]; }
  camera(dt) {
    if (this.first(dt)) return; this.orbit(dt);
    if (!this.spec && this.me.dead && !this.cfg.mission && !this.cfg.box && !this.over && !(this.mode && this.me.left > 0) && this.pals().length) { this.spec = { x: this.cam.x, y: this.cam.y, f: this.pals()[0] }; this.zoom = 1; this.toast('Ally still fighting. Drag to look', '#58b6e8'); }
    if (this.spec) return this.watch(dt);
    let f = this.me; if (f.dead && !(f.left > 0)) f = this.mechs.find(m => !m.dead && !m.side) || f; const [ux, uy] = this.face(0, -12); let tx = f.x + ux, ty = f.y + uy; if (this.v3 && this.tail) { const [a, b] = this.face(0, -this.lh * .2); tx = f.x + a; ty = f.y + b; } else if (!this.me.dead && this.aim) { const k = this.touch || this.pad ? .28 : .34; const [c, s] = this.eye(), X = this.aim.x - f.x, Y = this.aim.y - f.y, [p, w] = this.face(clamp((X * c + Y * s) * k, -this.lw * .24, this.lw * .24), clamp((Y * c - X * s) * k, -this.lh * .24, this.lh * .24)); tx += p; ty += w; }
    const q = 1 - Math.exp(-dt * (this.tail ? 9 : 5)); this.cam.x += (tx - this.cam.x) * q; this.cam.y += (ty - this.cam.y) * q; const [hx, hy] = this.rim();
    this.cam.x = hx * 2 > MAPW ? MAPW / 2 : clamp(this.cam.x, hx, MAPW - hx); this.cam.y = hy * 2 > MAPH ? MAPH / 2 : clamp(this.cam.y, hy, MAPH - hy);
    // The aim point is a screen position, so it must be re-read against the same camera the frame is drawn with.
    this.vx = Math.round(this.cam.x - this.lw / 2); this.vy = Math.round(this.cam.y - this.lh / 2);
  }
  // The visible enemy under a fingertip, or null. closer: how near it must be.
  foeAt(x, y, scale) { let b = null, s = 1e9; for (const e of this.mechs) if (e.side !== this.me.side && !e.ugly && !e.dead && e.vis) { const p = this.scr(e.x, e.y, e.hgt * .4 / .72), d = Math.hypot(x / scale - p[0], y / scale - p[1]) * scale; if (d < Math.max(38, (e.r + 6) * scale) && d < s) { s = d; b = e; } } return b && [b, s]; }
  tapAt(x, y, scale) { const h = this.foeAt(x, y, scale); if (!h) return; if (this.pickT === h[0]) { this.pickT = null; this.float(h[0].x, h[0].y - h[0].hgt - 6, 'Released', '#a09888'); } else { this.pickT = h[0]; if (this.touch) this.touch.hold = 0; Snd.play('ok'); this.float(h[0].x, h[0].y - h[0].hgt - 6, 'Target', '#ff8a68'); } }
  ownD(x, y, scale) { const m = this.me, p = this.fp ? [this.lw / 2, this.lh * .8] : this.scr(m.x, m.y, m.hgt * .5 / .72); return Math.hypot(x / scale - p[0], y / scale - p[1]) * scale; }
  onBody(x, y, scale) { const m = this.me; return !m.dead && this.ownD(x, y, scale) < (this.fp ? 38 : Math.max(38, m.hgt * .6 * scale + 10)); }
  size(w, h) { this.lw = w; this.lh = h; this.vx = Math.round(this.cam.x - w / 2); this.vy = Math.round(this.cam.y - h / 2); }
  // ----- drawing -----
  sprite(m) {
    const Qz = 64, q = a => Math.round(a / TAU * Qz) & Qz - 1, f = m.stride < .08 ? 0 : (Math.floor(m.phase / TAU * 8) & 7) + 1, dk = COMPS.map(c => m.str[c] <= 0 ? 'x' : Math.round((1 - m.arn[c] / (m.arx[c] || 1)) * 2 + (1 - m.str[c] / m.stx[c]) * 3)).join(''), kk = m.w.map(w => Math.round(w.kick / 2)).join('');
    const wind = m.ch.flesh || m.ch.fly || m.ch.drones ? Math.floor(this.t * (m.ch.drones ? 4 : 7)) % 6 + (m.hatch ? 6 : 0) : m.lo.tk && Object.keys(m.lo.tk).some(k => k !== 'mk' && k !== 'em') ? Math.floor(this.t * 5) % 6 : 0, key = [q(m.leg), q(m.torso), Math.round(m.arm * 8), f, dk, kk, m.crouch + (m.dep || 0) * 4 | 0, Math.round((m.dep || 0) * 8), wind, m.curl > 0 ? 'c' : m.ch.unit === 'men' ? m.n : '', this.fine ? 'r' : '', m.ten ? 't' : ''].join(); if (key !== m.key) { m.key = key; const a = Math.round(m.arm * 8) / 8; m.cv = mechSprite(m.cv, m.ch, m.mts, m.pal, { n: m.n, tk: m.lo.tk, wind: wind / 6 * TAU, open: wind > 5, leg: q(m.leg) / Qz * TAU, torso: q(m.torso) / Qz * TAU, armL: a, armR: a, phase: f ? (f - 1) / 8 * TAU : 0, stride: f ? 1 : 0, dep: Math.round((m.dep || 0) * 8) / 8, crouch: m.crouch + (m.dep || 0) * 4 | 0, dmg: m.dmgState(), curl: m.curl > 0, ten: m.ten ? 9 : 0, kick: m.w.map(w => Math.round(w.kick / 2) * 2), lit: this.fine }); } return m.cv;
  }
  draw(x) {
    if (this.sl && !this.sl.on) return this.asSeen(() => this.draw(x)); // Old Light: ships are drawn where they were seen
    if (this.v3) return this.draw3(x);
    const { lw, lh } = this, sh = this.ui.shake() ? this.shake : 0, ox = this.vx + Math.round($rand(-sh, sh)), oy = this.vy + Math.round($rand(-sh, sh)); this.ox = ox; this.oy = oy;
    x.fillStyle = '#0d0708'; x.fillRect(0, 0, lw, lh); this.drawGround(x, ox, oy);
    const wet = { forest: '#7fa7b0', beach: '#7fa7b0', mire: '#7f9a5a', caldera: '#ffe08a', foundry: '#ffe08a', hive: '#b8d060', salt: '#cfe8e4', fungal: this.plan && '#8ae8c8', yard: '#7a74a8', arctic: this.plan?.deep && '#7fa7b0' }[this.cfg.biome] || this.plan?.dry && '#7fa7b0', liq = this.plan?.dry ? 'water' : this.cfg.biome === 'salt' ? 'brine' : this.bio.molten ? 'lava' : this.cfg.biome === 'hive' ? 'slime' : this.cfg.biome === 'yard' ? 'oil' : 'water', L_ = this.plan?.deep, is = (X, Y) => { const q = this.terr(X, Y); return q === liq || L_ && q === 'deep'; }; if (wet) { x.fillStyle = wet; for (let j = oy >> 4; j < (oy + lh >> 4) + 1; j++) for (let i = ox >> 5; i < (ox + lw >> 5) + 1; i++) { const h = hash(i, j, 5), p = (this.t * .5 + h * 7) % 3; if (p < 1) { const X = i * 32 + h * 24, Y = j * 16 + p * 5; if (is(X, Y) && is(X + 9, Y)) x.fillRect(X - ox | 0, Y - oy | 0, 9 - Math.abs(p - .5) * 12 | 0, 1); } } }
    // Where shells will land, and how far a ready pulse reaches.
    if (!this.pic) for (const s of this.shots) if (s.lob && s.wait <= 0) { const f = s.d / s.lob, r = s.D.blast * (1.5 - f * .6); x.fillStyle = s.side ? '#ff5a3c' : '#f0c876'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + f * 2; x.fillRect(s.tx + Math.cos(a) * r - ox | 0, s.ty + Math.sin(a) * r * .72 - oy | 0, 2, 2); } }
    if (!this.me.dead && !this.pic) for (const w of this.me.w) if (w.d.kind === 'pulse' && (!w.d.siege || this.me.dep === 1) && w.cd <= 0 && this.me.str[w.comp] > 0) { x.fillStyle = w.d.c; x.globalAlpha = .55; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; x.fillRect(this.me.x + Math.cos(a) * w.d.rng - ox | 0, this.me.y + Math.sin(a) * w.d.rng - oy | 0, 2, 1); } x.globalAlpha = 1; }
    for (const p of this.pools) { const r = p.r * Math.min(1, p.t) | 0; if (r > 1) { x.drawImage(puff('#4f7a1c', r), p.x - r - ox | 0, p.y - r * .65 - oy | 0, r * 2, r * 1.3 | 0); const i = r * .7 | 0; if (i > 1) x.drawImage(puff('#9ad83a', i), p.x - i - ox | 0, p.y - i * .6 - oy + Math.sin(this.t * 6 + p.x) | 0, i * 2, i * 1.2 | 0); } }
    const L = [], see = (X, Y, r) => X > ox - r && X < ox + lw + r && Y > oy - r * .6 && Y < oy + lh + r * 1.2;
    for (const w of this.wrecks) if (see(w.x, w.y, 90)) x.drawImage(w.cv, w.x - w.sk / 2 - ox | 0, w.y - w.sk * .62 - oy | 0);
    for (const o of this.props) if (see(o.x, o.y, 120 + (o.p.far || 0))) L.push([o.y + o.d / 2, 0, o]); for (const m of this.mechs) if (!m.dead && (m.vis || this.spec || !m.side) && see(m.x, m.y, m.ch.war ? 150 : 90)) L.push([m.deck ? m.hull.y + m.hull.r * .5 + (m.y - m.hull.y) * .01 + (m.ch.look.hip > m.hull.ch.look.hip && m.ch.war !== 'bay' ? 1 : m.ch.war === 'bay' ? -1 : 0) : m.y + m.r * .5, 1, m]); L.sort((a, b) => a[0] - b[0]);
    x.fillStyle = '#0d070855'; for (const [, k, o] of L) if (k && this.fine && !o.ch.war && !o.hop && !o.ch.fly) { this.sprite(o); Decks.shadow(x, o, o.x - ox, o.y - oy); } else if (k) x.drawImage(puff('#0d070866', o.r), o.x - o.r - ox + 3 | 0, o.y - o.r * .6 - oy + 3 | 0, o.r * 2 + 6, o.r * 1.3 | 0); else if (o.up) continue; else if (o.p.tree) x.fillRect(o.x - 9 - ox | 0, o.y - 3 - oy | 0, 26, 8); else x.fillRect(o.x - o.w / 2 - ox + 5 | 0, o.y - o.d / 2 - oy + 4 | 0, o.w, o.d);
    const me = this.me;
    for (const [, k, o] of L) {
      if (k) { const hz = (o.hop || 0) * .72; x.drawImage(this.sprite(o), o.x - o.sk / 2 - ox | 0, o.y - hz - o.sk * .62 - oy | 0); if (o.fake && !this.pic && (!o.side || this.spec)) text(x, 'Double', o.x - ox | 0, o.y - o.hgt - 22 - oy | 0, '#8fd8f0', .5); if (o.flash > .5) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = .35; x.drawImage(o.cv, o.x - o.sk / 2 - ox | 0, o.y - hz - o.sk * .62 - oy | 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; } if (o.tr === 'water') { x.fillStyle = this.cfg.biome === 'mire' ? '#3f5533' : '#38606c'; x.fillRect(o.x - o.r - ox | 0, o.y + 2 - oy | 0, o.r * 2, 1); } }
      else { const s = propSprite(o.k, o.v, this.ruin(o)), X = o.x - s.ox - ox | 0, Y = o.y - s.oy - oy - (o.up || 0) * .72 | 0, hide = o.p.h > 30 && this.mechs.some(m => !m.dead && (m.vis || this.spec || !m.side) && m.y < o.y && m.y > o.y - o.p.h * .72 - o.d / 2 - 6 && Math.abs(m.x - o.x) < o.w / 2 + m.r); x.globalAlpha = hide ? .42 : 1; x.drawImage(s.cv, X, Y); x.globalAlpha = 1; }
    }
    if (!this.spec) this.drawFog(x, ox, oy);
    for (const m of this.mechs) if (m.ch.drone && !m.dead && (m.vis || !m.side || this.spec)) {
      const o = m.owner; if (m.weldT && this.t - m.weldT.t < .1) this.line(x, m.x - ox, m.y - 14 - oy, m.weldT.e.x + Math.sin(this.t * 9) * 7 - ox, m.weldT.e.y - m.weldT.e.hgt * .4 - oy, '#a8f0c8', 1);
      if (m.guard > this.t) { x.fillStyle = '#8fd8f0'; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU + this.t; x.fillRect(o.x + Math.cos(a) * o.r * 1.9 - ox | 0, o.y - o.hgt * .4 + Math.sin(a) * o.r * 1.5 - oy | 0, 2, 2); } }
    }
    if (!this.pic) for (const e of this.mechs) if (e.paint > this.t && !e.dead && (e.vis || !e.side || this.spec)) { const X = e.x - ox | 0, Y = e.y - e.hgt - 17 - oy | 0; x.fillStyle = '#ffd060'; x.fillRect(X - 1, Y - 3, 2, 6); x.fillRect(X - 3, Y - 1, 6, 2); }
    for (const m of this.mechs) { // upload links, and marks over jammed or controlled machines
      if (m.link && !m.dead && (!m.side || m.vis || this.spec || m.link.e.player)) { const e = m.link.e, n = Math.hypot(e.x - m.x, e.y - m.y) / 7 | 0; x.fillStyle = m.side ? '#ff5a3c' : '#8fd05a'; for (let i = 0; i < n; i++) { const f = (i + this.t * 6 % 1) / n, w = Math.sin(i * .9 + this.t * 14) * 3; x.fillRect(lerp(m.x, e.x, f) - ox | 0, lerp(m.y - m.hgt * .8, e.y - e.hgt * .5, f) + w - oy | 0, 2, 2); } }
      if (!m.dead && !this.pic && (m.jam > 0 || m.ctrl) && (m.vis || this.spec || !m.side || m.player)) text(x, m.ctrl ? 'Puppet ' + Math.ceil(m.ctrl.t) : 'Jammed ' + Math.ceil(m.jam), m.x - ox | 0, m.y - m.hgt - 21 - oy | 0, '#8fd05a', .5);
    }
    this.gadPaint(x, (X, Y, c, on) => { x.fillStyle = '#0d0708'; x.fillRect(X - 4 - ox | 0, Y - 3 - oy | 0, 9, 6); x.fillStyle = '#5a5d66'; x.fillRect(X - 3 - ox | 0, Y - 2 - oy | 0, 7, 4); if (on) { x.fillStyle = c; x.fillRect(X - 1 - ox | 0, Y - 1 - oy | 0, 3, 2); } });
    for (const s of this.shots) if (s.wait <= 0) this.drawShot(x, s, ox, oy);
    for (const m of this.mechs) if (!m.dead) for (const w of m.w) if (w.beam > 0 && w.vis) { const v = w.vis, a = w.d.g; this.line(x, v.x - ox, v.y - v.z * .72 - oy, v.X - ox, v.Y - LIFT - oy, w.d.c, Math.min(5, a + (this.t * 30 & 1))); this.line(x, v.x - ox, v.y - v.z * .72 - oy, v.X - ox, v.Y - LIFT - oy, '#fff4d8', Math.max(1, a - 1.5 | 0)); }
    for (const b of this.beams) {
      if (b.ring) { const f = 1 - b.t / b.T; for (const [k, c, s] of [[f, b.c, 3], [f * .86, '#ffffff', 2]]) { x.fillStyle = c; x.globalAlpha = 1 - f * .7; const n = b.r * k * 1.6 | 0; for (let i = 0; i < n; i++) { const a = i / n * TAU; x.fillRect(b.x + Math.cos(a) * b.r * k - ox | 0, b.y + Math.sin(a) * b.r * k * .8 - oy | 0, s, s); } } x.globalAlpha = 1; continue; }
      if (b.zap) { let X = b.x - ox, Y = b.y - b.z * .72 - oy; const n = 7; for (let i = 1; i <= n; i++) { const f = i / n, q = i < n ? 7 : 0, U = lerp(b.x, b.X, f) - ox + $rand(-q, q), V = lerp(b.y - b.z * .72, b.Y - LIFT, f) - oy + $rand(-q, q); this.line(x, X, Y, U, V, '#58b6e8', 3); this.line(x, X, Y, U, V, '#e4f6ff', 1); X = U; Y = V; } }
      else { const f = 1 - b.t / b.T; x.fillStyle = '#ffe9b8'; for (let i = 0; i < 26; i++) { const a = b.a - .85 + 1.7 * i / 25; if (i / 25 > f + .1) break; const R = b.r - (i & 1) * 3; x.fillRect(b.m.x + Math.cos(a) * R - ox | 0, b.m.y - 14 + Math.sin(a) * R * .9 - oy | 0, 3, 3); } }
    }
    for (const p of this.parts) this.drawPart(x, p, ox, oy); this.drawSky(x, ox, oy); this.weather(x, ox, oy); this.bubbles(x); this.lamps(x); if (this.fine) Decks.air(x, lw, lh, this.bio.cool > 1.1 ? .1 : .2, true); if (this.pic) return;
    for (const w of this.wrecks) if (!w.done && see(w.x, w.y, 60)) { const X = w.x - ox | 0, Y = w.y - 34 - oy + Math.sin(this.t * 4) * 2 | 0; x.fillStyle = '#0d0708'; x.fillRect(X - 5, Y - 1, 11, 9); x.fillStyle = '#e8c36a'; x.fillRect(X - 4, Y, 9, 7); x.fillStyle = '#5e3a18'; x.fillRect(X - 4, Y + 3, 9, 1); x.fillRect(X - 1, Y + 2, 3, 3); }
    for (const m of this.mechs) if (!m.dead && !m.player && !m.later && (m.vis || this.spec || !m.side) && see(m.x, m.y, 40)) { const X = m.x - ox | 0, Y = m.y - m.hgt - 12 - oy | 0, c = m.side ? '#e8391f' : '#58b6e8'; x.fillStyle = '#0d0708'; x.fillRect(X - 9, Y - 1, 19, 4); let a = 0, b = 0; for (const c of COMPS) { a += m.arn[c] + m.str[c]; b += m.arx[c] + m.stx[c]; } x.fillStyle = c; x.fillRect(X - 8, Y, Math.ceil(17 * a / b), 2); if (EYE && m.side) this.wedge(x, X, Y - (m.tag ? 7 : 0) - (m.down ? 6 : 0)); if (m.down) { x.fillStyle = '#f0a030'; x.fillRect(X - 1, Y - 6, 3, 3); } if (m.tag) text(x, m.tag, X, Y - (m.down ? 14 : 8), c, .5); }
  }
  line(x, a, b, c, d, col, w) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(c - a), Math.abs(d - b)))), o = w >> 1; x.fillStyle = col; const hz = Math.abs(c - a) > Math.abs(d - b); for (let i = 0; i <= n; i++) { const X = a + (c - a) * i / n | 0, Y = b + (d - b) * i / n | 0; hz ? x.fillRect(X, Y - o, 1, w) : x.fillRect(X - o, Y, w, 1); } }
  drawShot(x, s, ox, oy) {
    const D = s.D, X = s.x - ox, Y = s.y - s.z * .72 - (s.up || 0) - oy, c = Math.cos(s.a), q = Math.sin(s.a);
    if (s.lob) { if (D.orb) { x.drawImage(puff(D.orb, 9), X - 9 | 0, Y - 9 | 0); x.drawImage(puff('#ffffff', 4), X - 4 | 0, Y - 4 | 0); } else { const r = D.type === 'M' ? 3 : 5; x.fillStyle = '#0d0708'; x.fillRect(X - r / 2 - 1 | 0, Y - r / 2 - 1 | 0, r + 2, r + 2); x.fillStyle = '#f0a030'; x.fillRect(X - r / 2 | 0, Y - r / 2 | 0, r, r); } return; }
    if (D.kind === 'flame') { const f = s.d / s.rng; x.drawImage(puff(f < .3 ? '#ffe9b8' : f < .65 ? '#f0a030' : '#b0381c', 2 + f * 6), X - 2 - f * 6 | 0, Y - 2 - f * 6 | 0); }
    else if (D.bone) { this.line(x, X - c * 8, Y - q * 8, X, Y, '#5e2630', 2); this.line(x, X - c * 6, Y - q * 6, X, Y, '#e8dcc0', 1); }
    else if (D.kind === 'missile') { this.line(x, X - c * (3 + D.g * 2), Y - q * (3 + D.g * 2), X, Y, D.c || '#c8bfa8', D.g > 3 ? 4 : 2); x.fillStyle = '#f0a030'; x.fillRect(X - c * (5 + D.g * 2) - 1 | 0, Y - q * (5 + D.g * 2) - 1 | 0, 3, 3); }
    else if (D.orb) { const r = 5 + (Math.sin(this.t * 20 + s.d) * 1.5 | 0); x.drawImage(puff(D.orb, r), X - r | 0, Y - r | 0); x.drawImage(puff('#f4ffe8', 2), X - 3 | 0, Y - 3 | 0); if (D.acid) x.drawImage(puff(D.orb, 2), X - c * 10 - 2 | 0, Y - q * 10 - 2 | 0); }
    else if (D.plasma) { x.drawImage(puff('#74d85a', 6), X - 6 | 0, Y - 6 | 0); x.drawImage(puff('#e4ffd0', 3), X - 3 | 0, Y - 3 | 0); }
    else if (D.scope) { this.line(x, X - c * 30, Y - q * 30, X, Y, '#8a7a5c', 1); this.line(x, X - c * 14, Y - q * 14, X, Y, '#fff4d8', D.g > 3 ? 3 : 2); }
    else if (D.rail) { this.line(x, X - c * 34, Y - q * 34, X, Y, '#58b6e8', 3); this.line(x, X - c * 26, Y - q * 26, X, Y, '#ffffff', 1); }
    else { const l = 2 + D.g * 1.8; this.line(x, X - c * l * 2, Y - q * l * 2, X, Y, '#d0701c', Math.max(1, D.g - 1)); this.line(x, X - c * l, Y - q * l, X, Y, '#fff0b8', Math.max(1, D.g - 1)); }
  }
  drawPart(x, p, ox, oy) {
    if (p.t < 0) return; const f = p.t / p.l, X = p.x - ox, Y = p.y - p.z * .72 - oy; if (X < -60 || Y < -90 || X > this.lw + 60 || Y > this.lh + 60) return; if (this.fine && Decks.part(x, p, f, X, Y)) return;
    switch (p.k) {
      case 'px': x.fillStyle = p.c; x.fillRect(X | 0, Y | 0, p.s, p.s); break;
      case 'smoke': { const r = p.s * (.6 + f * .8) | 0; x.globalAlpha = .75 * (1 - f); x.drawImage(puff(p.c, r), X - r | 0, Y - r | 0); x.globalAlpha = 1; break; }
      case 'fire': { const r = p.s * (1 - f * .7) | 0; x.drawImage(puff(f < .3 ? '#ffe9b8' : f < .6 ? '#f0a030' : '#b0381c', r), X - r | 0, Y - r | 0); break; }
      case 'flash': x.drawImage(puff(p.c, p.s), X - p.s | 0, Y - p.s | 0); break;
      case 'light': x.globalCompositeOperation = 'lighter'; x.drawImage(light(p.c, p.s), X - p.s | 0, Y - p.s | 0); x.globalCompositeOperation = 'source-over'; break;
      case 'boom': { const C = p.c ? ['#ffffff', '#c8ffb0', p.c, '#2f6a2a'] : ['#ffffff', '#ffe9b8', '#f0a030', '#a8321a'], q = Math.min(26, p.s * .8); if (f < .5) { x.globalCompositeOperation = 'lighter'; const r = Math.min(110, p.s * 1.9) | 0; x.drawImage(light(p.c || '#f0a030', r), X - r | 0, Y - r | 0); x.globalCompositeOperation = 'source-over'; } for (let i = 0; i < (p.s > 14 ? 5 : 1); i++) { const a = i * 2.4 + p.x, d = i ? p.s * .45 : 0, ff = clamp(f * 1.25 - i * .06, 0, .99), r = q * (.45 + ff * .6) * (i ? .7 : 1) * (ff > .7 ? (1 - ff) * 3.3 : 1); if (r >= 1) x.drawImage(puff(C[ff * 4 | 0], r), X + Math.cos(a) * d - r | 0, Y + Math.sin(a) * d * .8 - r | 0); } break; }
      case 'fall': { const s = propSprite(p.o.k, p.o.v, true), h = s.cv.height * (1 - f) | 0; if (h > 0) x.drawImage(s.cv, 0, 0, s.cv.width, h, p.x - s.ox - ox + (hash(p.t * 60) * 3 | 0) | 0, p.y - s.oy - oy + s.cv.height * f | 0, s.cv.width, h); }
    }
  }
  weather(x, ox, oy) {
    const b = this.cfg.biome, { lw, lh, t } = this, F = this.wx.fx, n = lw * lh / 2600 * (F ? F[5] : 1) | 0; if (F) { x.fillStyle = F[6]; x.fillRect(0, 0, lw, lh); if (this.wx === WEATHER.fog) for (let i = 0; i < 16; i++) { const r = 70 + hash(i, 4) * 50 | 0, W = lw + r * 2, H = lh + r * 2, X = ((hash(i, 1) * 3000 + t * (6 + i % 5 * 3) - ox) % W + W) % W - r, Y = ((hash(i, 2) * 3000 - oy) % H + H) % H - r; x.globalAlpha = .1; x.drawImage(puff('#b8bac8', r), X - r | 0, Y - r | 0, r * 2, r * 2); } x.globalAlpha = 1; } if (!this.ui.shake()) return; if (this.bolt > .05) { x.globalAlpha = this.bolt * .28; x.fillStyle = '#dce8ff'; x.fillRect(0, 0, lw, lh); x.globalAlpha = 1; } const C = { city: ['#8a7a70', 5, 9], forest: ['#8fa8a8', 14, 150], arctic: ['#ffffff', -26, 34], beach: ['#e8dcc0', 44, 3], waste: ['#e8a878', 120, 5], mire: ['#a8c080', 7, -5], necro: ['#b8b4c4', -9, 15], caldera: ['#ff9a40', 12, -26], foundry: ['#ff9a40', 8, -20], hive: ['#c8d070', 6, -7], salt: ['#f4f0e4', 60, 4], orbit: ['#c8d4e8', -5, -3], fungal: ['#7ae0c0', 5, -9], yard: ['#8a7a68', 14, 6], glass: ['#a8f0e0', 30, 3] }[b], sx = Math.cos(this.wa) < 0 ? -1 : 1; if (F) { C[0] = F[0]; C[1] = F[1] * sx; C[2] = F[2]; } x.fillStyle = C[0]; x.globalAlpha = F ? .6 : b === 'arctic' ? .9 : .45;
    for (let i = 0; i < n; i++) { const h = hash(i, 1), g = hash(i, 2), s = .6 + g * .8, X = ((h * 2000 + t * C[1] * s - ox * s + Math.sin(t + i) * 5) % (lw + 20) + lw + 20) % (lw + 20) - 10, Y = ((g * 3000 + t * C[2] * s - oy * s) % (lh + 20) + lh + 20) % (lh + 20) - 10; if (F) x.fillRect(X | 0, Y | 0, F[3], F[4]); else if (b === 'forest') x.fillRect(X | 0, Y | 0, 1, 5); else if (b === 'beach' || b === 'waste') x.fillRect(X | 0, Y | 0, b === 'waste' ? 6 : 3, 1); else x.fillRect(X | 0, Y | 0, g > .8 ? 2 : 1, g > .8 ? 2 : 1); } x.globalAlpha = 1;
  }
  doll(x, X, Y, m, s = 1) {
    if (m.ch.sail) return this.sailDoll(x, X, Y, m);
    const R = { HD: [9, 0, 6, 5], CT: [8, 6, 8, 13], LT: [2, 6, 5, 11], RT: [17, 6, 5, 11], LA: [-3, 7, 4, 14], RA: [23, 7, 4, 14], LL: [4, 20, 6, 13], RL: [14, 20, 6, 13] };
    for (const c in R) { const [a, b, w, h] = R[c], ar = m.arn[c] / (m.arx[c] || 1), st = m.str[c] / m.stx[c]; x.fillStyle = '#0d0708'; x.fillRect(X + a - 1, Y + b - 1, w + 2, h + 2); x.fillStyle = m.str[c] <= 0 ? '#241c1c' : st < .5 ? '#c02a1c' : ar < .05 ? '#d8641e' : ar < .4 ? '#d8a030' : ar < .75 ? '#a8a060' : '#7f9a78'; x.fillRect(X + a, Y + b, w, h); if (m.str[c] > 0) { x.fillStyle = '#ffffff33'; x.fillRect(X + a, Y + b, w, 1); x.fillRect(X + a, Y + b, 1, h); } }
  }
  wedge(x, X, Y) { for (const [c, w, d] of [['#0d0708', 9, 0], [x.fillStyle, 7, 1]]) { x.fillStyle = c; for (let i = 0; i < 4; i++) x.fillRect(X - (w >> 1) + i, Y - 9 + d + i, Math.max(1, w - i * 2), d ? 1 : 2); } }
  panel(x, X, Y, w, h) { const R = (a, b, c, d, q) => { x.fillStyle = q; x.fillRect(X + a, Y + b, c, d); }; R(0, 0, w, h, '#0d0708'); R(1, 1, w - 2, h - 2, '#5a5046'); R(1, 1, w - 2, 1, '#8a7c6c'); R(1, h - 2, w - 2, 1, '#38302c'); R(2, 2, w - 4, h - 4, '#1c1416'); if (h > 14) { R(2, 2, w - 4, 1, '#0d0708'); R(2, 3, w - 4, 3, '#231a1c'); R(2, h - 5, w - 4, 3, '#171012'); } for (const [a, b] of [[1, 1], [w - 4, 1], [1, h - 4], [w - 4, h - 4]]) { R(a, b, 3, 3, '#a57c3a'); R(a, b, 2, 1, '#e8c07a'); R(a + 1, b + 1, 1, 1, '#5a3c18'); } }
  hud(x, W, H, r) {
    if (this.sl && !this.sl.on) return this.asSeen(() => this.hud(x, W, H, r));
    // r = game pixels to HUD pixels
    x.clearRect(0, 0, W, H); const m = this.me, T = this.touch, small = W < 250, z = this.wz || 1; this.hudW = W; this.hudH = H; this.hudLay(W, H); const wisp = this.psg?.spark; if (this.fp && !m.dead && !wisp && !m.ch.solo) this.cockpit(x, W, H); if (!m.dead && !wisp) {
      const by = H - 50; this.panel(x, 4, by, 66, 46); if (this.gone?.doll) text(x, 'Sold', 25, by + 20, '#6e625c', .5); else this.doll(x, 12, by + 6, m); const hf = this.gone?.heat ? 0 : clamp(m.heat / m.st.cap, 0, 1), hh = 34; x.fillStyle = '#0d0708'; x.fillRect(47, by + 5, 9, hh + 2); for (let i = 0; i < hh; i += 2) if (i / hh < hf) { x.fillStyle = i / hh > .8 ? '#ffe9b8' : i / hh > .5 ? '#f0a030' : '#b0381c'; x.fillRect(48, by + 5 + hh - i - 1, 7, 1); } if (hf > .8 && this.t * 4 & 1) text(x, 'Heat', 4, by - 8, '#f0a030'); text(x, Math.round(m.v), 59, by + 34, '#a09888'); x.fillStyle = '#a57c3a'; const vh = Math.round(clamp(m.v / m.st.speed, 0, 1) * 26); x.fillRect(60, by + 31 - vh, 5, vh);
      if (!small && !this.gone?.ammo) {
        const n = m.w.length, ph = n * 8 + 6 + (m.ammoX.B ? 8 : 0) + (m.ammoX.M ? 8 : 0), pw = 118, X = W - pw - 4, Y = H - ph - 50 - (this.lift || 0); if (!T) { this.panel(x, X, Y, pw, ph); let y = Y + 4; for (const w of m.w) { const dead = m.str[w.comp] <= 0, dry = w.d.au && m.ammo[w.d.type] < w.d.au, c = !dead && w.d.siege && m.dep !== 1 ? '#7a6a5e' : dead ? '#54403c' : dry ? '#c02a1c' : w.cd > 0 || w.beam > 0 ? '#a09888' : '#e8dcc0'; text(x, w.g, X + 5, y, dead ? c : ['#e8c36a', '#d8641e', '#8fb86a'][w.g - 1]); text(x, w.d.name, X + 12, y, this.sub && !dead && this.subHolds(w.comp) ? '#ffce6a' : c); if (!dead) { x.fillStyle = '#0d0708'; x.fillRect(X + pw - 23, y, 18, 5); x.fillStyle = w.cd > 0 ? '#7a5a34' : '#8fb86a'; x.fillRect(X + pw - 22, y + 1, Math.round(16 * (1 - w.cd / Math.max(w.d.cd, .5))), 3); } else text(x, 'Lost', X + pw - 23, y, c); y += 8; } for (const t of ['B', 'M']) if (m.ammoX[t]) { text(x, (t === 'B' ? 'Shells' : 'Missiles') + (m.st['load' + t] ? ' ' + LOADS[m.st['load' + t]] : ''), X + 5, y, '#a09888'); text(x, Math.round(m.ammo[t] / m.ammoX[t] * 100) + '%', X + pw - 5, y, m.ammo[t] < m.ammoX[t] * .2 ? '#e8553a' : '#e8dcc0', 1); y += 8; } }
      }
      if (m.rig) { const R = m.rig, off = m.str[R.c] <= 0, y = m.ch.menu ? by - 42 : by - 16; text(x, off ? 'Repair lost' : R.t > 0 ? 'Repair ' + Math.ceil(R.t) + 's' : 'Repair ready', 5, y, off ? '#54403c' : R.t > 0 ? '#a09888' : '#a8f0c8'); }
      if (m.sh) { const S = m.sh, y = (m.ch.menu ? by - 42 : by - 16) - (m.rig ? 8 : 0); text(x, S.off ? 'Shield lost' : S.v > 0 ? 'Shield ' + Math.ceil(S.v / S.d.shield * 100) + '%' : S.d.burst ? 'Shield gone' : 'Shield in ' + Math.max(1, Math.ceil(S.t)) + 's', 5, y, S.off || !S.v && S.d.burst ? '#54403c' : S.v > S.d.shield * .3 ? S.d.burst ? '#f0dc9a' : '#8fd8f0' : '#e8553a'); }
      if (m.ch.hack) {
        const y = by - 26, q = m.trace / HACK.max, L = m.link; this.panel(x, 4, y, 66, 16); text(x, 'Trace', 9, y + 3, '#a09888'); text(x, Math.floor(m.trace) + '%', 65, y + 3, q > .7 ? '#e8553a' : '#8fd05a', 1); x.fillStyle = '#0d0708'; x.fillRect(8, y + 10, 58, 3); x.fillStyle = q > .7 ? '#e8553a' : '#8fd05a'; x.fillRect(8, y + 10, 58 * Math.min(1, q) | 0, 3);
        if (L) text(x, HACKS[L.id].name + ' ' + Math.round((1 - L.t / HACKS[L.id].t) * 100) + '%', 5, y - 8, L.bad ? '#e8553a' : '#f0c876');
      }
      if (m.ch.brood) {
        const y = by - 26; this.panel(x, 4, y, 66, 16); text(x, m.ch.drones ? 'Power' : 'Alloy', 9, y + 3, '#a09888'); text(x, Math.floor(m.alloy), 65, y + 3, '#f0c876', 1); x.fillStyle = '#0d0708'; x.fillRect(8, y + 10, 58, 3); x.fillStyle = '#f0a030'; x.fillRect(8, y + 10, 58 * m.alloy / ALLOY.max | 0, 3);
        const n = this.brood(m).length, h = m.hatch; text(x, h ? KIT(m.ch)[h.id].name + ' ' + Math.round((1 - h.t / KIT(m.ch)[h.id].build) * 100) + '%' : (m.ch.drones ? 'Drones ' : 'Squads ') + n + '/' + ALLOY.squads, 5, y - 8, h ? '#f0c876' : '#a09888');
      }
      if (T && !this.gone?.ammo) { let y = by - 8 - (hf > .8 ? 8 : 0) - (m.ch.menu ? 26 : 0) - (m.rig ? 8 : 0) - (m.sh ? 8 : 0); for (const t of ['B', 'M']) if (m.ammoX[t]) { text(x, (LOADS[m.st['load' + t]] ? LOADS[m.st['load' + t]] + ' ' : '') + (t === 'B' ? 'Shell ' : 'Miss ') + Math.round(m.ammo[t] / m.ammoX[t] * 100) + '%', 5, y, m.ammo[t] < m.ammoX[t] * .2 ? '#e8553a' : '#a09888'); y -= 8; } }
      // reticle and trailing gun pips
      if (!this.gone?.aim && (this.aim && !this.over || this.aim && this.over === 'win')) {
        const s = (X, Y) => { const p = this.scr(X, Y, LIFT / .72); return [p[0] * r, p[1] * r]; }, lock = this.lockT; let [ax, ay] = this.fp ? this.cross().map(v => v * r) : T || this.pad || this.held() ? s(this.aim.x, this.aim.y) : [this.mouse.x * r, this.mouse.y * r]; ax |= 0; ay |= 0; const col = m.tgt ? '#ff5a3c' : '#e8dcc0', q = 7 - Math.round(lock * 2);
        for (const [c, o] of [['#0d0708', 1], [col, 0]]) { x.fillStyle = c; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { x.fillRect(ax + i * q - (i > 0 ? 3 : 0) + o, ay + j * q + o, 4, 1); x.fillRect(ax + i * q + o, ay + j * q - (j > 0 ? 3 : 0) + o, 1, 4); } if (!T) x.fillRect(ax + o, ay + o, 1, 1); }
        for (const [a, k] of [[m.torso, 0], [m.torso + m.arm, 1]]) { if (!m.w.some(w => (w.comp[1] === 'A') == k && m.str[w.comp] > 0)) continue; const [px, py] = s(m.x + Math.cos(a) * m.aimD, m.y + Math.sin(a) * m.aimD), X = px | 0, Y = py | 0, c = m.down ? '#54403c' : lock >= 1 ? '#ffe9b8' : '#e8a040'; for (const [cc, o] of [['#0d0708', 1], [c, 0]]) { x.fillStyle = cc; if (k) { x.fillRect(X - 3 + o, Y + o, 7, 1); x.fillRect(X + o, Y - 3 + o, 1, 7); } else for (const [i, j] of [[-1, -3], [0, -3], [1, -3], [-1, 3], [0, 3], [1, 3], [-3, -1], [-3, 0], [-3, 1], [3, -1], [3, 0], [3, 1], [2, 2], [-2, -2], [2, -2], [-2, 2]]) x.fillRect(X + i + o, Y + j + o, 1, 1); } }
        const zm = this.fp ? this.mag : this.zoom; if (zm > Math.max(1, this.lo || 1) + .03) { x.fillStyle = '#e8dcc0'; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { x.fillRect(ax + i * 12 - (i < 0 ? 12 : 0), ay + j * 12 - (j < 0 ? 12 : 0), i ? 12 : 1, j ? 12 : 1); x.fillRect(ax + i * 18 - (j ? 2 : 0), ay + j * 18 - (i ? 2 : 0), j ? 5 : 1, i ? 5 : 1); } text(x, 'x' + zm.toFixed(1) + ' ' + Math.round(Math.hypot(this.aim.x - m.x, this.aim.y - m.y)) + ' m', ax, ay + (ay < 116 ? 30 : -34), '#8fb86a', .5); }
        if (lock >= 1) text(x, 'Lock', ax, ay + 11, '#ff5a3c', .5);
      }
      if (this.near_ || this.sal > 0) { const s = this.cfg.mission?.eat ? (T || this.pad ? 'Stand still to eat' : 'Hold F to eat') : T || this.pad ? 'Salvaging' : 'Hold F to salvage', [X, y, z] = this.seat(s, H * .7 | 0, 7); this.hudWord(x, s, X, y, '#e8c36a', .5, z); x.fillStyle = '#0d0708'; x.fillRect(X - 26, y + 8 * z, 52, 5); x.fillStyle = '#e8c36a'; x.fillRect(X - 25, y + 8 * z + 1, 50 * this.sal, 3); }
      // Target box: lower right corner. The weapon list always leaves room for it.
      const e = this.gone?.names ? null : m.tgt, tw = T ? 92 : 118, X = W - tw - 4, Y = H - 46 - (this.lift || 0); if (!e && !T && !small) { this.panel(x, X, Y, tw, 42); text(x, this.gone?.names ? 'Sold' : 'No target', X + tw / 2, Y + 18, '#6e625c', .5); }
      if (e) { this.panel(x, X, Y, tw, 42); if (e.sh?.v > 0) { x.fillStyle = e.sh.d.burst ? '#f0dc9a' : '#8fd8f0'; x.fillRect(X + 2, Y + 38, (tw - 4) * e.sh.v / e.sh.d.shield | 0, 2); } if (e.ch.unit) { if (e.cv) x.drawImage(e.cv, 0, 0, e.sk, e.sk, X - 1, Y + 1, 38, 38); } else this.doll(x, X + 8, Y + 2, e); text(x, e.name, X + 38, Y + 5); text(x, e.ch.unit === 'men' ? e.ch.look.bot ? 'Drones ' + e.n + '/' + e.size : e.n + (e.n > 1 ? ' men' : ' man') : e.ch.unit === 'tank' ? (e.legs() ? 'Tank' : 'Track broken') : e.ch.war ? 'War machine' : e.ch.unit ? 'Hovercraft' : e.ch.npc ? 'Vagrant' : e.ch.flesh ? 'Flesh ' + e.ch.tons + 't' : e.ch.wc ? 'Xeno ' + e.ch.tons + 't' : e.ch.tons + ' tons', X + 38, Y + 13, '#a09888'); text(x, Math.round(Math.hypot(e.x - m.x, e.y - m.y)) + ' m', X + 38, Y + 21, '#a09888'); if (e.stun > 0) text(x, 'Immobile', X + 38, Y + 29, '#58b6e8'); else if (e.down) text(x, 'Shutdown', X + 38, Y + 29, '#f0a030'); }
      if (this.t - (this.hurtT ?? -9) < .18) { x.fillStyle = '#c02a1c55'; x.fillRect(0, 0, W, 2); x.fillRect(0, H - 2, W, 2); x.fillRect(0, 0, 2, H); x.fillRect(W - 2, 0, 2, H); }
      const big = (s, y, c) => { const [X, Y, z] = this.seat(s, y | 0); this.hudWord(x, s, X, Y, c, .5, z); }; if (m.jam > 0) big('Weapons jammed', H * .52, '#8fd05a'); if (m.stun > 0) big('Legs locked', H * .56, '#58b6e8'); if (m.down) big(m.ch.flesh ? 'Exhausted' : 'Reactor shutdown', H * .6, this.t * 4 & 1 ? '#f0a030' : '#b0381c');
    }
    // minimap
    const mw = 76, X = W - mw - 4, Y = 4; this.panel(x, X, Y, mw, 58); if (this.gone?.map || m.ch.sail && m.str.HD <= 0) text(x, this.cfg.mission?.dark || 'Sold', X + mw / 2, Y + 26, '#6e625c', .5); else { x.drawImage(this.mm, X + 2, Y + 2); x.globalAlpha = this.spec ? 0 : .8; x.drawImage(this.fogM, X + 2, Y + 2); x.globalAlpha = 1; for (const w of this.wrecks) if (!w.done) { x.fillStyle = '#e8c36a'; x.fillRect(X + 1 + w.x / MMK | 0, Y + 1 + w.y / MMK | 0, 2, 2); } for (const e of this.mechs) if (!e.dead && (e.vis || this.spec || !e.side)) { x.fillStyle = e.player ? '#ffffff' : e.later ? '#a09888' : e.side ? '#ff4a2c' : '#58b6e8'; const u = X + 1 + e.x / MMK | 0, v = Y + 1 + e.y / MMK | 0; if (EYE && e.side) { x.fillRect(u + 1, v - 1, 1, 5); x.fillRect(u - 1, v + 1, 5, 1); } else x.fillRect(u, v, 3, 3); } }
    if (this.gone?.heat && !m.dead) text(x, '?', 49, H - 32, '#6e625c'); if (this.v3 && this.yaw && !this.gone?.map) { const c = this.spec ? this.cam : m, [u, v] = this.face(0, -1); x.fillStyle = '#ffffff'; for (let i = 4; i < 12; i += 2) x.fillRect(clamp(X + 2 + c.x / MMK + u * i, X + 2, X + mw - 3) | 0, clamp(Y + 2 + c.y / MMK + v * i, Y + 2, Y + 55) | 0, 1, 1); } // where the turned camera looks
    const A = this.mechs.filter(e => (!e.side || e.ugly) && !e.later && !e.dead && !e.owner && !(this.mode && e.fix)).length, B = this.mechs.filter(e => e.side && !e.ugly && !e.dead && !e.owner && !(this.mode && e.fix) && !(this.wd && e.sentry)).length; text(x, 'Allied ' + A, X + 2, Y + 61, '#58b6e8'); text(x, 'Foe ' + B, X + mw - 2, Y + 61, '#ff6a4a', 1);
    if (m.ch.sail) this.sailHud(x, W, H); this.goalHud(x, W); if (this.cfg.mission) this.missionHud(x, W, H, r); if (this.mode) this.modeHud(x, W, H, r); if (this.wd) this.wdHud(x, W, H, r); if (this.live) this.liveHud(x, W, H); if (this.ord) this.ordHud(x, W, H, r); if (this.war) this.huntHud(x, W, H); this.gadHud(x, W, H); if (this.net) this.footHud(x, W, H);
    this.toastHud(x, W); if (this.caps) this.capHud(x);
    this.drawNums(x, r); for (const f of this.floats) { const [X, Y] = this.scr(f.x, f.y); z > 1 ? this.floatAt(x, f, X * r, Y * r - f.t * 14, W) : text(x, f.s, X * r, Y * r - f.t * 14, f.c, .5); }
    if (T) for (const s of [T.l, T.r]) if (s) { const c = (X, Y, R, a) => { x.globalAlpha = a; x.drawImage(puff('#d8ccb0', R), X - R | 0, Y - R | 0); x.globalAlpha = 1; }; c(s.x0, s.y0, 24, .16); c(s.x0 + s.dx * 20, s.y0 + s.dy * 20, 10, .5); }
  }
}
