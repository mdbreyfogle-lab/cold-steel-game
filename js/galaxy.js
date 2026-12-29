// Cold Steel: the Campaign page as a galaxy. Every campaign is a place in it: a group of worlds, one per kind of ground its missions visit, or a single planet (ONE) with all of them on it.
// ui.js (cards) hands the campaigns to Gal.html; the buttons are ordinary page buttons, Gal.fit puts them in place, Gal.tick draws the canvas behind them: stars, planets, the road travelled, your ship.
const Gal = (() => {
  // c ground from low to high, sea [level, colour], cap ice at the poles, glow [colour, share, by night only], air the rim, belt wreckage round it.
  const LOOK = {
    city: { c: '#2a2830 #45424c #6a6468 #8c8078', sea: [.36, '#1d2430'], glow: ['#ffc060', .2, 1], air: '#c89868' }, forest: { c: '#1c3a24 #2f5a30 #56783a #8a9a58', sea: [.42, '#173a48'], cap: 1, air: '#80c0a0' },
    arctic: { c: '#5c7a9c #8fb0cc #c4dcec #f4faff', sea: [.3, '#2c4a70'], cap: 2, air: '#b0d8ff' }, beach: { c: '#a07c4c #c8a468 #7c9450 #4c7440', sea: [.6, '#1f6478'], cap: 1, air: '#90e0e0' },
    waste: { c: '#5c2418 #8c3c22 #b85e34 #dc9058', cap: 1, air: '#f0905c' }, mire: { c: '#2c3018 #4a4e24 #6c6c34 #8c8a50', sea: [.44, '#20281c'], air: '#a8b868' },
    necro: { c: '#2a2a38 #44445a #66667c #9494a4', glow: ['#8ca0ff', .05, 1], air: '#8088c0' }, caldera: { c: '#1c1212 #38221e #543630 #70503e', glow: ['#ff7a20', .24], air: '#ff7038' },
    orbit: { c: '#3a3e4c #565c6e #7a8296 #a4acbc', belt: 1, air: '#7888b0' }, foundry: { c: '#241612 #40261c #60402c #80583a', glow: ['#ff9a40', .34, 1], air: '#c86030' },
    hive: { c: '#30121e #562038 #84344c #b45a68', glow: ['#e08cff', .1], air: '#d05878' }, salt: { c: '#a89c88 #c8bca4 #e4dac4 #fff8e8', air: '#f0e0c0' },
    fungal: { c: '#1a2c38 #28505a #4c7c74 #a86c9c', glow: ['#70ffd8', .12], air: '#60d8c0' }, glass: { c: '#20303c #3a6470 #70b0b0 #d0fff4', air: '#a0fff0' }, coral: { c: '#c06858 #e09878 #f0c890 #a0d0b0', sea: [.62, '#1c5878'], air: '#80d8f0' }
  }, ONE = { echo: 'Halm', vesper: 'The Vesper\'s Road', supper: 'The Ninth Foundry' }, NEAR = 716;
  const SPOT = { camp: [.1, .2], twenty: [.3, .16], debt: [.5, .2], echo: [.7, .16], passenger: [.9, .2], vesper: [.2, .7], inquest: [.4, .66], supper: [.6, .7], light: [.8, .66] }, HUE = { camp: '#e8b050', twenty: '#90d060', debt: '#e6c25c', echo: '#a9d4ee', passenger: '#a6dc8c', vesper: '#f0a070', inquest: '#d9d2c0', supper: '#ff8a68', light: '#c8b8f0' };
  const n3 = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = v => v * v * (3 - 2 * v), u = f(x - X), v = f(y - Y), w = f(z - Z), h = (a, b, c) => hash((X + a) * 7 + (Z + c) * 131, (Y + b) * 13 + (Z + c) * 57); return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w); };
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], TW = 256, TH = 128, tex = {}, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The surface of a world, wrapped round the ball: colour and what glows.
  function skin(b) {
    if (tex[b]) return tex[b]; const L = LOOK[b] || LOOK.waste, road = b === 'road', R = road ? LOOK.waste : L, C = R.c.split(' ').map(rgb), sea = road ? rgb('#1f6478') : L.sea && rgb(L.sea[1]), col = new Uint8Array(TW * TH * 3), gl = new Uint8Array(TW * TH), s = b.length * 9 + b.charCodeAt(0);
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const la = (y / TH - .5) * Math.PI, lo = x / TW * TAU, r = Math.cos(la), X = Math.cos(lo) * r * 2.2 + s, Y = Math.sin(la) * 2.2 + 9, Z = Math.sin(lo) * r * 2.2 + 9, a = n3(X, Y, Z), h = a * .55 + n3(X * 2.3, Y * 2.3, Z * 2.3) * .3 + n3(X * 5, Y * 5, Z * 5) * .15, d = n3(X * 9, Y * 9, Z * 9), i = y * TW + x;
      const lv = road ? clamp((x / TW - .425) * 3.4, -1, 1) : L.sea ? L.sea[0] : 0, wet = h < lv, ice = R.cap && Math.abs(la) > (R.cap > 1 ? 1 : 1.28) + (h - .5) * .7;
      const v = clamp((h - Math.max(lv, .22)) / .5 * 4 + (d - .5) * .9, 0, 3.99) | 0, q = ice ? [232, 240, 248] : wet ? sea.map(k => k * (.75 + h * .6)) : C[v]; col.set(q, i * 3);
      if (R.glow && !ice && !wet) { const g = R.glow[2] ? d > .58 && h > .5 - R.glow[1] && hash(x, y) > .45 : Math.abs(a - .5) < R.glow[1] * .16 + (d - .5) * .03; gl[i] = g ? 1 : 0; }
    }
    return tex[b] = { col, gl, g: R.glow && rgb(R.glow[0]), night: R.glow?.[2], air: rgb(R.air), belt: R.belt };
  }
  // One ball of radius r on its own canvas; dark: not reached yet. wide: only the upper part of a huge one, w by h.
  function ball(x, b, r, spin, dark, cx, cy, W, H) {
    const T = skin(b), im = x.createImageData(W, H), D = im.data, e = r + Math.max(1.5, Math.min(5, r * .05));
    for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) {
      const u = (X + .5 - cx) / r, v = (y + .5 - cy) / r, q = u * u + v * v, o = (y * W + X) * 4, by = BAY[(y & 3) * 4 + (X & 3)] / 16; if (q >= 1) { const g = Math.sqrt(q) * r; if (g < e && !dark && -u * .6 - v * .7 + .15 > by * (g - r) / (e - r)) { D.set(T.air, o); D[o + 3] = 120; } continue; }
      const z = Math.sqrt(1 - q), li = -u * .55 - v * .5 + z * .62, tx = ((Math.atan2(u, z) / TAU + spin) % 1 + 1) % 1 * TW | 0, ty = Math.min(TH - 1, (Math.asin(v) / Math.PI + .5) * TH | 0), i = ty * TW + tx, s = [.16, .42, .72, 1, 1.16][clamp(li * 4.2 + by * .9, 0, 4) | 0] * (dark ? .28 : 1), rim = z < .3 && li > .1 && !dark ? .3 : 0, on = T.gl[i] && !dark && (!T.night || li < .42);
      for (let k = 0; k < 3; k++) D[o + k] = on ? T.g[k] : Math.min(255, lerp(T.col[i * 3 + k] * s, T.air[k], rim)); D[o + 3] = 255;
    }
    x.putImageData(im, 0, 0);
  }
  const kept = {}; function globe(b, r, spin, dark) { const st = calm ? 0 : Math.round(spin * TW / 2), k = b + r + dark, c = kept[k] ||= { c: mkCanvas(r * 2 + 6, r * 2 + 6), s: null }; if (c.s !== st) { c.s = st; ball(c.c.getContext('2d'), b, r, st * 2 / TW, dark, r + 3, r + 3, r * 2 + 6, r * 2 + 6); } return c.c; }
  // The galaxy itself, painted once per size.
  function spiral(W, H) {
    const c = mkCanvas(W, H), x = c.getContext('2d'), im = x.createImageData(W, H), D = im.data, R = Math.max(W * .52, H * .5), sq = W > H ? .46 : .95, add = (X, Y, q, a) => { X |= 0; Y |= 0; if (X < 0 || Y < 0 || X >= W || Y >= H) return; const o = (Y * W + X) * 4; for (let k = 0; k < 3; k++) D[o + k] = Math.min(255, D[o + k] + q[k] * a); };
    for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) { const o = (y * W + X) * 4, d = Math.hypot(X - W / 2, (y - H / 2) / sq) / R, g = Math.max(0, 1 - d) ** 2 * 60 + BAY[(y & 3) * 4 + (X & 3)] * .5; D[o] = 8 + g * .8; D[o + 1] = 7 + g * .42; D[o + 2] = 15 + g * .5; D[o + 3] = 255; }
    const N = W * H * .28 | 0, A = [255, 206, 140], B = [150, 120, 190], C = [96, 130, 190];
    for (let i = 0; i < N; i++) { const h = hash(i, 1), r = h ** .8, arm = i % 2 * Math.PI, sp = (hash(i, 2) + hash(i, 3) + hash(i, 4) - 1.5) * (.9 - r * .35), a = arm + r * 5.4 + sp + .4, X = W / 2 + Math.cos(a) * r * R, Y = H / 2 + Math.sin(a) * r * R * sq, q = r < .35 ? A.map((v, k) => lerp(v, B[k], r / .35)) : B.map((v, k) => lerp(v, C[k], (r - .35) / .65)); add(X, Y, q, hash(i, 5) ** 3 * .6 * (1.15 - r) + .05); }
    for (let i = 0; i < N / 5; i++) { const r = hash(i, 11) * hash(i, 12) * .24, a = hash(i, 13) * TAU; add(W / 2 + Math.cos(a) * r * R, H / 2 + Math.sin(a) * r * R * sq * 1.25, A, .16); }
    for (let i = 0; i < W * H / 420; i++) add(hash(i, 21) * W, hash(i, 22) * H, [220, 225, 255], .25 + hash(i, 23) * .6);
    x.putImageData(im, 0, 0); return c;
  }
  // Open space inside a system, with a breath of its colour.
  function space(W, H, hue, s) { const c = mkCanvas(W, H), x = c.getContext('2d'), im = x.createImageData(W, H), D = im.data, q = rgb(hue); for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) { const o = (y * W + X) * 4, g = Math.max(0, n3(X / 70 + s, y / 50, s) - .42) * .5 + BAY[(y & 3) * 4 + (X & 3)] * .0016, st = hash(X + s, y) > .9965 ? 90 + hash(y, X) * 150 : 0; for (let k = 0; k < 3; k++) D[o + k] = Math.min(255, [7, 7, 14][k] + q[k] * g * .6 + st); D[o + 3] = 255; } x.putImageData(im, 0, 0); return c; }

  let L = [], open = '', z = 0, T = 0, bg = {}, geo = null, ship = null, seen = {}, last = 0, wide = null; const Q = s => document.querySelector(s), cam = () => L.find(c => c.v === open);
  // Worlds of a campaign in the order of the first visit, and where everything goes, in page pixels.
  const worlds = c => { if (ONE[c.v]) return [{ b: c.v, name: ONE[c.v], m: c.M.map((_, i) => i) }]; const W = []; c.M.forEach((m, i) => { let w = W.find(q => q.b === m.biome); if (!w) W.push(w = { b: m.biome, name: c.v === 'light' ? 'The Shoal' : BIOMES[m.biome].name, m: [] }); w.m.push(i); }); return W; };
  function layout(W) {
    const near = W < NEAR; if (!open) { const rows = L.length + 1 >> 1, H = near ? rows * 184 : clamp(innerHeight - 130, 480, 640); return { W, H, near, spots: L.map((c, i) => near ? [c.v, i === L.length - 1 && !(i % 2) ? W / 2 : (i % 2 + .5) / 2 * W, 58 + (i >> 1) * (H - 8) / rows] : [c.v, SPOT[c.v][0] * W, SPOT[c.v][1] * H - 22]) }; }
    const c = cam(), ws = worlds(c), pins = [], n = c.M.length;
    if (ONE[open]) { const H = 340, R = W * (near ? 1 : .8), cy = H * .13 + R, at = near ? [3, 4, 3] : [n]; let i = 0; at.forEach((k, r) => { for (let j = 0; j < k; j++, i++) { const X = W * (k === n ? .06 + .88 * (j + .5) / k : (r % 2 ? k - 1 - j : j) * .235 + .5 - (k - 1) * .1175), dx = (X - W / 2); pins.push([X, k === n ? Math.min(H - 58, cy - Math.sqrt(R * R - dx * dx) + 56 + j % 2 * 66) : H * .34 + r * 66 + dx * dx / W * .3]); } }); return { W, H, near, ws, pins, one: [W / 2, cy, R] }; }
    const k = near ? 3 : Math.min(5, Math.ceil(ws.length / 2)), rows = Math.ceil(ws.length / k), ch = near ? 126 : 172, cw = W / k, r = near ? 25 : 40;
    ws.forEach((w, i) => { const row = i / k | 0, j = i % k, N = Math.min(k, ws.length - row * k); w.x = (row % 2 ? N - 1 - j : j) * cw + cw / 2 + (k - N) * cw / 2; w.y = (near ? 58 : 66) + row * ch + r + (near ? 0 : (j + row) % 2 * 18); w.r = r - (hash(i, 3) * r * .2 | 0) + (w.b === 'orbit' ? -4 : 0); w.m.forEach((m, q) => { pins[m] = [w.x + (q - (w.m.length - 1) / 2) * (near ? 37 : 48), w.y + r + 6]; }); });
    return { W, H: rows * ch + (near ? 62 : 88), near, ws, pins };
  }
  let flown = [];
  function html(list, v, flags = []) { flown = flags;
    L = list; const was = open; open = v; geo = null; if (was !== v) { wide = null; if (calm) z = v ? 1 : 0; else { z = v ? 0 : 1; if (!v) html.from = was; } } const c = cam();
    if (!c) return `<div class="sky" id="sky"><canvas></canvas>${L.map(c => `<button class="plac" data-a="go" data-v="${c.v}" aria-expanded="false"><b>${c.n}</b><small class="d">${c.d}</small><small style="color:${HUE[c.v]}">${c.st ? c.st < c.M.length ? `${c.st} of ${c.M.length}<span class="d"> missions done</span>` : 'Finished' : 'Not started'}</small></button>`).join('')}</div>`;
    return `<div class="sky in" id="sky"><canvas></canvas><button class="plac on" data-a="go" data-v="campaign" aria-expanded="true">Back to the galaxy</button><h2>${c.n}</h2>${ONE[v] ? '' : worlds(c).map((w, i) => `<span class="world" data-w="${i}">${w.m[0] <= c.st ? w.name : 'Unknown'}</span>`).join('')}${c.M.map((m, i) => `<button class="pin${i === c.sel ? ' on' : (c.won ? c.won(i) : i < c.st) ? ' won' : ''}" data-a="${c.a}" data-v="${i}" ${(c.can ? !c.can(i) : i > c.st) ? 'disabled' : ''} title="${!c.can && i > c.st ? 'Locked' : m.title}" aria-label="${i + 1}, ${!c.can && i > c.st ? 'locked' : m.title + ((c.won ? c.won(i) : i < c.st) ? ', done' : '')}">${i + 1}</button>`).join('')}</div>`;
  }
  function fit() {
    const el = Q('#sky'); if (!el) return geo = null; const W = el.clientWidth; if (geo && geo.W === W && geo.el === el) return geo; geo = layout(W); geo.el = el; el.style.height = geo.H + 'px'; const put = (e, X, Y) => { e.style.left = X + 'px'; e.style.top = Y + 'px'; };
    if (open) { el.querySelectorAll('.pin').forEach((e, i) => put(e, ...geo.pins[i])); el.querySelectorAll('.world').forEach((e, i) => { const w = geo.ws[i]; put(e, w.x, w.y + (geo.near ? 25 + 49 : 40 + 53)); }); } else el.querySelectorAll('.plac').forEach((e, i) => put(e, geo.spots[i][1], geo.spots[i][2] + 34));
    const c = el.querySelector('canvas'); c.width = Math.ceil(W / 2); c.height = Math.ceil(geo.H / 2); last = -1; return geo;
  }
  const few = c => ONE[c.v] ? [[{ echo: 'forest', supper: 'foundry' }[c.v] || 'road', 0, 0, 15]] : worlds(c).slice(0, 4).map((w, i) => [w.b, [0, -19, 17, 5][i], [0, 5, -7, 14][i], [9, 5, 6, 4][i]]);
  function galaxy(x, W, H) {
    const k = W + 'g' + H; if (bg.k !== k) bg = { k, c: spiral(W, H) }; x.drawImage(bg.c, 0, 0); if (!calm) for (let i = 0; i < 40; i++) if (Math.sin(T * 1.3 + i * 2.1) > .7) { x.fillStyle = i % 3 ? '#fff0d0' : '#c0d8ff'; x.fillRect(hash(i, 31) * W | 0, hash(i, 32) * H | 0, 1, 1); }
  }
  function draw(c) {
    const g = geo, x = c.getContext('2d'), W = c.width, H = c.height, u = clamp(z, 0, 1), e = u * u * (3 - 2 * u); x.imageSmoothingEnabled = false; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = '#07070e'; x.fillRect(0, 0, W, H);
    const to = open || html.from, si = L.findIndex(q => q.v === to), sp = SPOT[to] || [.5, .5], fx = !g.near ? sp[0] : si === L.length - 1 && !(si % 2) ? .5 : (si % 2 + .5) / 2, fy = g.near ? ((si >> 1) + .35) / (L.length + 1 >> 1) : sp[1];
    if (e < 1) { const s = Math.exp(e * 2.3); x.setTransform(s, 0, 0, s, W * lerp(fx, .5, e) - fx * W * s, H * lerp(fy, .5, e) - fy * H * s); x.globalAlpha = Math.max(0, 1 - e * 1.3); galaxy(x, W, H); if (!open) g.spots.forEach(([v, X, Y]) => { const q = L.find(o => o.v === v); X = X / 2 | 0; Y = Y / 2 | 0; x.fillStyle = '#07070ea0'; x.beginPath(); x.ellipse(X, Y, 34, 20, 0, 0, TAU); x.fill(); x.strokeStyle = HUE[v]; x.globalAlpha *= .55; x.beginPath(); x.ellipse(X, Y, 34, 20, 0, 0, TAU); x.stroke(); x.globalAlpha /= .55; for (const [b, dx, dy, r] of few(q)) { const o = globe(b, r, T * .02, false); x.drawImage(o, X + dx - r - 3 | 0, Y + dy - r - 3 | 0); } }); x.setTransform(1, 0, 0, 1, 0, 0); }
    if (open && e > 0) { const s = .25 + .75 * e; x.setTransform(s, 0, 0, s, W * (1 - s) / 2, H * (1 - s) / 2); x.globalAlpha = e; system(x, W, H, g); x.setTransform(1, 0, 0, 1, 0, 0); } x.globalAlpha = 1;
  }
  const line = (x, a, b, bend, f) => { const [X, Y] = a, [X2, Y2] = b, d = Math.hypot(X2 - X, Y2 - Y), mx = (X + X2) / 2 - (Y2 - Y) * bend, my = (Y + Y2) / 2 + (X2 - X) * bend, n = Math.max(2, d / 5 | 0); for (let i = 0; i <= n; i++) { const t = i / n; f((1 - t) ** 2 * X + 2 * t * (1 - t) * mx + t * t * X2, (1 - t) ** 2 * Y + 2 * t * (1 - t) * my + t * t * Y2, i); } };
  function system(x, W, H, g) {
    const c = cam(), P = g.pins.map(p => [p[0] / 2, p[1] / 2 + 11]), k = open + W + 'x' + H, bend = i => (hash(i, 8) - .5) * .5; if (system.k !== k) { system.k = k; system.c = space(W, H, HUE[open], open.length * 7); } x.drawImage(system.c, 0, 0);
    if (g.one) { const b = open === 'echo' ? c.M[c.sel].biome : open === 'supper' ? 'foundry' : 'road', w = b + k; if (wide?.k !== w) { wide = { k: w, c: mkCanvas(W, H) }; ball(wide.c.getContext('2d'), b, g.one[2] / 2 | 0, open === 'echo' ? .3 : .5, false, g.one[0] / 2 | 0, g.one[1] / 2 | 0, W, H); } x.drawImage(wide.c, 0, 0); if (c.lit && P.length) { const q = P[P.length - 1], X = q[0] - 16 | 0, Y = q[1] + 16 | 0; x.fillStyle = '#ffb04050'; x.fillRect(X - 1, Y - 1, 5, 5); x.fillStyle = '#ffe9a8'; x.fillRect(X, Y, 3, 3); } }
    else for (const w of g.ws) { const X = w.x / 2 | 0, Y = w.y / 2 | 0, r = w.r / 2 | 0, dark = w.m[0] > c.st, o = globe(w.b, r, T * .012, dark), belt = LOOK[w.b]?.belt; const ring = f => { for (let i = 0; i < 60; i++) { const a = i / 60 * TAU + T * .05, s = Math.sin(a); if (s > 0 !== f || hash(i, 6) < .3) continue; x.fillStyle = dark ? '#262a36' : i % 3 ? '#8890a4' : '#c8ccd8'; x.fillRect(X + Math.cos(a) * r * 1.75 | 0, Y + s * r * .5 + hash(i, 7) * 2 | 0, 1 + i % 2, 1); } }; if (belt) ring(false); x.drawImage(o, X - r - 3, Y - r - 3); if (belt) ring(true); if (flown.includes(w.b)) { const a = X + r * .3 | 0, b = Y - r * .72 | 0; x.fillStyle = '#e8d8a8'; x.fillRect(a, b - 13, 1, 15); for (let i = 0; i < 9; i++) { x.fillStyle = i > 6 ? '#8a5a1c' : '#e8a030'; x.fillRect(a + 1 + i, b - 13 + (calm ? 0 : Math.round(Math.sin(T * 4 - i * .7))), 1, 6); } } }
    for (let i = 0; i < Math.min(c.st, P.length - 1); i++) { const now = i === c.st - 1; line(x, P[i], P[i + 1], g.one ? 0 : bend(i), (X, Y, j) => { x.fillStyle = now ? (j + (T * 6 | 0)) % 4 ? '#e8b050' : '#fff4c8' : g.one ? '#e8d8a8' : '#8a7448'; x.fillRect(X | 0, Y | 0, now || g.one ? 2 : 1, now || g.one ? 2 : 1); }); }
    // The ship flies from where it was seen last to the chosen mission.
    const to = c.sel; if (seen[open] == null) seen[open] = Math.max(0, c.sel - (c.sel === c.st && c.st < c.M.length ? 1 : 0)); if (!ship || ship.v !== open || ship.b !== to) ship = { v: open, a: ship?.v === open ? ship.b : seen[open], b: to, t: calm ? 1 : 0 }; seen[open] = to;
    const a = P[ship.a] || P[to], b = P[to], u = clamp(ship.t, 0, 1), h = u * u * (3 - 2 * u), bn = g.one ? 0 : ship.b > ship.a ? bend(ship.a) : -bend(ship.b), mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * bn, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * bn, X = (1 - h) ** 2 * a[0] + 2 * h * (1 - h) * mx + h * h * b[0], Y = (1 - h) ** 2 * a[1] + 2 * h * (1 - h) * my + h * h * b[1] - 18 + (calm ? 0 : Math.sin(T * 3)), px = (dx, dy, w, hh, q) => { x.fillStyle = q; x.fillRect((X | 0) + dx, (Y | 0) + dy, w, hh); };
    if (open === 'camp') Ship.mini(x, X, Y, T); else { px(-4, -4, 9, 5, '#07070e'); px(-3, -5, 7, 7, '#07070e'); px(-3, -3, 7, 3, '#c8ccd8'); px(-2, -4, 5, 1, '#eef2ff'); px(-1, -3, 3, 1, '#ffb040'); px(-3, 0, 2, 1, '#7c8494'); px(2, 0, 2, 1, '#7c8494'); px(-1, 1, 3, 1 + (T * 12 & 1), '#ff8030'); }
  }
  function tick(dt) { const g = fit(); if (!g) return; T += dt; const goal = open ? 1 : 0; if (z !== goal) z = goal ? Math.min(1, z + dt / 1.1) : Math.max(0, z - dt / .8); if (ship && ship.t < 1 && z === 1) ship.t += dt / 1.2; const f = z !== goal || ship?.t < 1 && open ? 0 : 1 / 15; if (last >= 0 && T - last < f || calm && last === 0) return; last = calm ? 0 : T; draw(g.el.querySelector('canvas')); }
  return { globe, html, fit, tick, worlds, get open() { return open; }, get z() { return z; }, get geo() { return geo; } };
})();
