// Cold Steel: pixel renderer. Models are small sets of convex faces, rasterised with a z-buffer,
// shaded into short colour ramps with ordered dithering, then outlined, so they read as 16-bit sprites.
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const lerp = (a, b, t) => a + (b - a) * t;
const hash = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const u32 = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0;
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

// Seven steps: cold violet-black shadows up to warm bone highlights.
function ramp(hex) {
  const c = rgb(hex), dk = [14, 9, 18], lt = [255, 236, 200];
  const mix = (t, k) => u32(...c.map((v, i) => lerp(v, t[i], k) | 0));
  return Uint32Array.of(mix(dk, .86), mix(dk, .68), mix(dk, .46), mix(dk, .2), mix(lt, .04), mix(lt, .26), mix(lt, .52));
}
const glow = hex => { const c = ramp(hex); return Uint32Array.of(c[4], c[4], c[5], c[5], c[6], c[6], c[6]); };
const MAT = {
  metal: ramp('#5a5d66'), dark: ramp('#33333c'), brass: ramp('#a57c3a'), bone: ramp('#b9ab8a'), haz: ramp('#b88a1e'),
  stone: ramp('#75706b'), slate: ramp('#4d5059'), brick: ramp('#6e4a3f'), conc: ramp('#87817a'), rust: ramp('#7c4a2c'),
  wood: ramp('#5e442f'), pine: ramp('#33513a'), palm: ramp('#5b7a35'), snow: ramp('#c3d2dd'), ice: ramp('#7fb2cc'), rock: ramp('#66625f'),
  sandrock: ramp('#9a7f5c'), red: ramp('#8c2a24'), blue: ramp('#3c5877'), char: ramp('#2a2524'), cloth: ramp('#7a1f1c'),
  basalt: ramp('#474047'), redrock: ramp('#8f4e35'), moss: ramp('#4f6038'), flesh: ramp('#96423c'), sinew: ramp('#5e2630'), salt: ramp('#c4bfae'), hull: ramp('#7d8794'), cap: ramp('#3f6f7c'), gut: ramp('#a86a58'), fungus: ramp('#8a6f86'),
  gRed: glow('#e8391f'), gBlue: glow('#58b6e8'), gGreen: glow('#74d85a'), gAmber: glow('#f0a030'), gWhite: glow('#ffe9b8'), gVio: glow('#a070e0'), gTeal: glow('#58d8b8'),
};
const PAL = {};
const palOf = (a, b, g) => PAL[a + b + g] || (PAL[a + b + g] = { a: ramp(a), b: ramp(b), g: MAT[g] });
// A paint is a place in PAINTS or a scheme of the player's own, [main, trim, glow] (quarters.js).
const paintPal = i => Array.isArray(i) ? palOf(...i) : palOf(PAINTS[i][1], PAINTS[i][2], PAINTS[i][3] || 'gAmber');
const ENEMY_PAL = [['#54292b', '#8f8465', 'gRed'], ['#3b3540', '#9a3226', 'gRed'], ['#5e4432', '#77716a', 'gRed']].map(p => palOf(...p));
const ALLY_PAL = [['#46607a', '#b09a5c', 'gBlue'], ['#54707a', '#c4bca4', 'gBlue']].map(p => palOf(...p));

const G = (() => {
  const M = 420, zb = new Float32Array(M * M), cb = new Uint32Array(M * M);
  let REC = null, WW = 0, HH = 0, OX = 0, OY = 0, Q = 1, K = .72, S = 1, T = { c: 1, s: 0, x: 0, y: 0, z: 0 }, DMG = 0, SEED = 0, BX0 = 1e9, BX1 = -1, BY0 = 1e9, BY1 = -1;
  // Work arrays of face: corners on the picture and edge equations.
  const px = new Float64Array(64), py = new Float64Array(64), ea = new Float64Array(64), eb = new Float64Array(64), ec = new Float64Array(64), ef = new Float64Array(64), ims = {};
  const Lx = -.5, Ly = .18, Lz = .85;
  function begin(w, h, ox, oy, o = {}) {
    WW = Math.min(M, w | 0); HH = Math.min(M, h | 0); OX = ox; OY = oy; Q = o.q ?? 1; K = o.k ?? .72; S = o.s ?? 1; DMG = 0; SEED = 0; BX0 = BY0 = 1e9; BX1 = BY1 = -1;
    zb.fill(-1e9, 0, WW * HH); cb.fill(0, 0, WW * HH); at(0, 0, 0, 0);
  }
  function at(a, x, y, z) { T = { c: Math.cos(a), s: Math.sin(a), x, y, z }; }
  const tp = p => [p[0] * T.c - p[1] * T.s + T.x, p[0] * T.s + p[1] * T.c + T.y, p[2] + T.z];
  let CUT = 0; // above this height things are broken off, unevenly
  function face(vs, C, mat, tex) {
    if (CUT) vs = vs.map(p => { const z = CUT * (.8 + .4 * hash(p[0] / 9 | 0, p[1] / 9 | 0, 3)); return p[2] > z ? [p[0], p[1], z] : p; });
    if (REC) return REC(vs, C, mat, tex, DMG, SEED);
    const a = vs[0], b = vs[1], c = vs[2];
    let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, nl = Math.hypot(nx, ny, nz);
    if (nl < 1e-6) return;
    if (nx * (a[0] - C[0]) + ny * (a[1] - C[1]) + nz * (a[2] - C[2]) < 0) nl = -nl;
    nx /= nl; ny /= nl; nz /= nl;
    const den = ny * K / Q + nz; if (den < 1e-3) return;
    const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
    const n = vs.length; let q = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const p of vs) { const X = OX + p[0] * S, Y = OY + (p[1] * Q - p[2] * K) * S; px[q] = X; py[q++] = Y; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
    let ar = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; ar += px[i] * py[j] - px[j] * py[i]; }
    if (Math.abs(ar) < .05) return;
    const sg = ar > 0 ? 1 : -1;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = px[j] - px[i], dy = py[j] - py[i], l = Math.hypot(dx, dy) || 1; ea[i] = -dy / l * sg; eb[i] = dx / l * sg; ec[i] = (dy * px[i] - dx * py[i]) / l * sg; }
    x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(WW - 1, Math.ceil(x1)); y1 = Math.min(HH - 1, Math.ceil(y1)); if (x0 < BX0) BX0 = x0; if (x1 > BX1) BX1 = x1; if (y0 < BY0) BY0 = y0; if (y1 > BY1) BY1 = y1;
    const d = nx * a[0] + ny * a[1] + nz * a[2], l = nx * Lx + ny * Ly + nz * Lz, base = 1.6 + l * 3.7, top = nz > .5;
    for (let y = y0; y <= y1; y++) {
      // Only the part of the row between the edges, a pixel wider than needed; what is hidden goes before the exact test.
      const fy = y + .5, Y0 = (fy - OY) / S / Q, nY = ny * Y0; let lo = x0, hi = x1; for (let i = 0; i < n; i++) { ef[i] = eb[i] * fy; const k = -.12 - ef[i] - ec[i], a = ea[i]; if (a > 1e-9) { const v = Math.floor(k / a - .5) - 1; if (v > lo) lo = v; } else if (a < -1e-9) { const v = Math.ceil(k / a - .5) + 1; if (v < hi) hi = v; } else if (k > 1e-3) { hi = -1; break; } }
    for (let x = lo; x <= hi; x++) {
      const fx = x + .5, X = (fx - OX) / S, t = (d - nx * X - nY) / den, i = y * WW + x; if (t <= zb[i]) continue; let e = 1e9;
      for (let i = 0; i < n; i++) { const v = ea[i] * fx + ef[i] + ec[i]; if (v < e) { e = v; if (e < -.12) break; } }
      if (e < -.12) continue; zb[i] = t;
      const Y = Y0 + t * K / Q, rx = X - a[0], ry = Y - a[1], rz = t - a[2];
      const A = Math.abs(rx * ux + ry * uy + rz * uz), B = Math.abs(rx * vx + ry * vy + rz * vz);
      let s = base + ((x + y & 1) ? .22 : -.22) + (e < 1 ? (top ? 1 : -.7) : 0) - (t < 5 ? .5 : 0), m = mat;
      if (tex) switch (tex) {
        case 'p': if (A % 8 < 1 || B % 8 < 1) s -= 1.1; break;
        case 'r': if ((A % 5 < 1.1) && e > .8 && e < 2.2) s += 1.4; break;
        case 'g': if (B % 3 < 1.3) s -= 2; break;
        case 'h': if ((A + B) % 7 < 3.5) { m = MAT.dark; } else m = MAT.haz; break;
        case 'b': if (B % 4 < 1 || (A + (B / 4 & 1) * 4) % 8 < 1) s -= .9; break;
        case 'w': { const ca = A / 8 | 0, cc = B / 13 | 0, pa = A % 8, pb = B % 13; if (B % 26 < 1.2) s += .9;
          if (pa > 2 && pa < 6.2 && pb > 3 && pb < (pa > 3 && pa < 5.2 ? 11 : 10)) { const h = hash(ca, cc, SEED + (ux * 9 | 0)); if (h > .8 && DMG < .3) { m = MAT.gAmber; s = 1 + h * 4; } else { m = MAT.dark; s = h * 1.6 + (pa < 3 ? 1 : 0); } } break; }
        case 'o': { const pa = A % 5, pb = B % 5; if (pa > 1 && pa < 4 && pb > 1 && pb < 4) { m = MAT.dark; s = .4; } break; }
        case 't': if (A % 4 < 2) s -= 1.6; break;
      }
      if (DMG) { const h = hash(A / 3, B / 3, SEED + n * 7); if (h < DMG * .55) { s -= 2.6; if (h < DMG * .05) { m = MAT.gAmber; s = 3; } } }
      cb[i] = m[s < 0 ? 0 : s > 6 ? 6 : s + .5 | 0];
    } }
  }
  // Oriented box: centre c, half-axis vectors u, v, w; the +w end is scaled by tu, tv.
  function obox(c, u, v, w, tu, tv, mat, tex) {
    const P = (a, b, d) => { const su = d > 0 ? a * tu : a, sv = d > 0 ? b * tv : b; return tp([c[0] + u[0] * su + v[0] * sv + w[0] * d, c[1] + u[1] * su + v[1] * sv + w[1] * d, c[2] + u[2] * su + v[2] * sv + w[2] * d]); };
    const a = P(-1, -1, -1), b = P(1, -1, -1), d = P(1, 1, -1), e = P(-1, 1, -1), A = P(-1, -1, 1), B = P(1, -1, 1), D = P(1, 1, 1), E = P(-1, 1, 1), C = tp(c);
    face([a, b, B, A], C, mat, tex); face([b, d, D, B], C, mat, tex); face([d, e, E, D], C, mat, tex); face([e, a, A, E], C, mat, tex);
    face([A, B, D, E], C, mat, tex === 'w' || tex === 'b' ? 0 : tex); face([a, b, d, e], C, mat, 0);
  }
  // Upright box standing on z0.
  const box = (x, y, z0, sx, sy, sz, mat, tex = 0, tu = 1, tv = 1) => obox([x, y, z0 + sz / 2], [sx / 2, 0, 0], [0, sy / 2, 0], [0, 0, sz / 2], tu, tv, mat, tex);
  function basis(p, q) {
    let dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    let sx, sy; const h = Math.hypot(dx, dy); if (h < .05) { sx = 0; sy = 1; } else { sx = -dy / h; sy = dx / h; }
    return { l, s: [sx, sy, 0], f: [dy * 0 - dz * sy, dz * sx - 0, dx * sy - dy * sx] };
  }
  function limb(p, q, a, b, mat, tex = 0, ta = 1, tb = 1) {
    const B = basis(p, q);
    obox([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], B.s.map(v => v * a / 2), B.f.map(v => v * b / 2), [(q[0] - p[0]) / 2, (q[1] - p[1]) / 2, (q[2] - p[2]) / 2], ta, tb, mat, tex);
  }
  function tube(p, q, r0, r1, mat, n = 7, tex = 0, cap = null) {
    const B = basis(p, q), a = [], b = [], C = tp([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]);
    for (let i = 0; i < n; i++) { const t = i / n * TAU + (n === 4 ? .785 : .3), c = Math.cos(t), s = Math.sin(t), o = k => B.s[k] * c + B.f[k] * s; a.push(tp([0, 1, 2].map(k => p[k] + o(k) * r0))); b.push(tp([0, 1, 2].map(k => q[k] + o(k) * r1))); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; face(r1 > .05 ? [a[i], a[j], b[j], b[i]] : [a[i], a[j], b[i]], C, mat, tex); }
    if (r1 > .3) face(b, C, cap || mat, 0); if (r0 > .3) face(a, C, mat, 0);
  }
  function end(cv, outline = true, glaze = null) {
    const c = cv && cv.width === WW && cv.height === HH ? cv : mkCanvas(WW, HH), x = c.getContext('2d'), k = WW + ',' + HH; if (!ims[k]) { const m = x.createImageData(WW, HH); ims[k] = [m, new Uint32Array(m.data.buffer)]; } const [im, o] = ims[k], ink = 0xff0d0708; o.fill(0);
    for (let y = Math.max(0, BY0 - 1), y1 = Math.min(HH - 1, BY1 + 1), x0 = Math.max(0, BX0 - 1), x1 = Math.min(WW - 1, BX1 + 1); y <= y1; y++) for (let X = x0; X <= x1; X++) {
      const i = y * WW + X, v = cb[i];
      if (v) {
        const z = zb[i];
        if ((y && cb[i - WW] && zb[i - WW] - z > 4.5) || (X && cb[i - 1] && zb[i - 1] - z > 6) || (X < WW - 1 && cb[i + 1] && zb[i + 1] - z > 6)) o[i] = (0xff000000 | (v >> 1 & 0x7f7f7f)) >>> 0; else o[i] = v;
      } else if (outline && ((X && cb[i - 1]) || (X < WW - 1 && cb[i + 1]) || (y && cb[i - WW]) || (y < HH - 1 && cb[i + WW]))) o[i] = ink;
    }
    if (glaze) glaze(im.data, WW, HH); x.putImageData(im, 0, 0); return c;
  }
  return { cut: h => { CUT = h; }, begin, at, box, limb, tube, end, dmg: (d, s = 0) => { DMG = d; SEED = s; }, seed: s => SEED = s, rec: f => { REC = f; } };
})();

// ---------- mechs ----------
// Weapon mounts: where each fitted weapon sits, in torso space (or arm space for arm weapons).
function mounts(ch, lo) {
  const { w, l, h, unit } = ch.look, k = CLS[WC(ch)].guns, out = []; if (unit === 'sail') return sailMounts(ch, lo); if (unit === 'war') return lo.items.CT.filter(i => ITEMS[i.id].weapon).map((it, j, L) => { const d = ITEMS[it.id], g = d.g * (ch.war === 'engine' ? 1.4 : k); return { comp: 'CT', it, d, len: 6 + g * 2.6, g, x: l * (ch.war === 'engine' ? .5 : .32), y: (j - (L.length - 1) / 2) * (ch.war === 'engine' ? 18 : 6), z: h * .45 }; });
  for (const c of COMPS) {
    const ws = lo.items[c].filter(i => ITEMS[i.id].weapon); let mi = 0, oi = 0;
    const nO = ws.filter(i => ITEMS[i.id].type !== 'M').length;
    for (const it of ws) {
      const d = ITEMS[it.id], side = c[0] === 'L' ? -1 : 1, g = d.g * k, len = d.type === 'X' ? 8 + 3.4 * g : d.type === 'M' ? 5 + g * 1.3 : 5 + g * (d.scope ? 4 : 2.5); let x, y, z;
      if (unit) { const tur = c === 'RT'; out.push({ comp: c, it, d, len: unit === 'men' ? 4 : len, g, x: unit === 'men' ? 2 : tur ? w * .2 : l * .4, y: unit === 'men' || tur ? 0 : w * .16, z: unit === 'men' ? 1 : tur ? h * 1.15 : h * .5 }); continue; }
      if (c === 'LA' || c === 'RA') { const n = ws.length, j = oi++; x = l * .32; y = (j - (n - 1) / 2) * (3 + g); z = h * .18 + (j % 2) * 1.5; }
      else if (c === 'HD') { x = l * .3; y = 3 * k; z = h * 1.12; }
      else if (d.type === 'M') { x = -l * .05 - mi * 1; y = side * w * .33; z = h * 1.02 + mi * (3 + g); mi++; }
      else { const j = oi++; x = l * .42; y = (c === 'CT' ? 0 : side * w * .33) + (j - (nO - 1) / 2) * (2.5 + g); z = h * (c === 'CT' ? .22 : .5); }
      if (d.top) { x = -l * .1; y = 0; z = h * 1.18; } if (ch.look.body === 'bird' || ch.look.body === 'pede') y *= .35; // organs sit on a narrow spine
      out.push({ comp: c, it, d, x, y, z, len, g });
    }
  }
  return out;
}
const armPivot = ch => ({ y: ch.look.w * .5 + 1.5 * CLS[WC(ch)].guns, z: ch.look.h * .62 });
function drawGun(m, pal, kick, hot) {
  const { d, x, y, z, len, g } = m, X = x - kick;
  if (d.type === 'N') {
    if (d.id === 'claws') for (const i of [-1, 0, 1]) { const f = i * 1.6; G.limb([X, y + f, z], [X + len * .55, y + f * 1.7, z + 2], 1.5, 1.5, MAT.sinew); G.limb([X + len * .55, y + f * 1.7, z + 2], [X + len + 2 + kick * 2, y + f * 1.3, z - 4], 1.7, 1.7, MAT.bone, 0, .15, .15); }
    else if (d.id === 'lash') for (const i of [-1, 0, 1]) { let p = [X - 2, y + i * 2, z]; for (let j = 1; j < 6; j++) { const q = [X + j * (len * .32 + kick * 1.6), y + i * (2 + j * 1.5) + Math.sin(j * 1.3 + i) * 2.4, z + Math.sin(j * 1.1 + i * 2) * 3 - j]; G.limb(p, q, 3.4 - j * .5, 3.4 - j * .5, j % 2 ? MAT.flesh : MAT.gut); p = q; } }
    else if (d.id === 'quills') for (let i = 0; i < 7; i++) { const a = i * 2.4; G.limb([X - 3, y + Math.cos(a) * 1.5, z + 2 + Math.sin(a)], [X + len * .7, y + Math.cos(a) * 5, z + 7 + Math.sin(a) * 4], 1.3, 1.3, MAT.bone, 0, .1, .1); }
    else if (d.id === 'dorsal') { const r = g * .8, e = [X + len * .8, y, z + len * .3]; ball(X - len * .5, y, z - 2, r * 1.5, MAT.gut); for (const q of [-1, 1]) G.limb([X - len * .4, y + q * r * 1.5, z - r], [X, y + q * r * .9, z + 1], 4, 3, MAT.sinew); G.tube([X - len * .5, y, z - 1], e, r * 1.25, r * .85, MAT.bone, 9, 0, MAT.char); for (const f of [.25, .55]) G.tube([lerp(X - len * .5, e[0], f), y, lerp(z - 1, e[2], f)], [lerp(X - len * .5, e[0], f + .09), y, lerp(z - 1, e[2], f + .09)], r * 1.4, r * 1.4, MAT.flesh, 9); G.tube([e[0] - 3, y, e[2] - 1], e, r * 1.15, r * 1.2, MAT.sinew, 9, 0, kick > 1 ? MAT.gAmber : MAT.char); }
    else if (d.id === 'sting') for (let i = 0; i < 5; i++) { const a = i * 1.26; ball(X + Math.cos(a) * 3, y + Math.sin(a) * 4, z - 1, 1.5 + kick * .3, MAT.gTeal); }
    else if (d.id === 'pincer') { const o = 5 - Math.min(4, kick); G.limb([X - 6, y, z], [X + len * .3, y, z + 1], 8, 9, MAT.gut); ball(X + len * .4, y, z + 1, g * 1.25, MAT.flesh); for (const q of [-1, 1]) { G.limb([X + len * .5, y + q * 3, z + 1], [X + len * .95, y + q * (o + 3), z + 2], 7, 6, q < 0 ? MAT.gut : MAT.flesh); G.limb([X + len * .95, y + q * (o + 3), z + 2], [X + len * 1.5, y + q * o * .35, z], 5, 4, MAT.bone, 0, .2, .2); } }
    else if (d.id === 'relic') { G.box(X - 1, y, z - g * .7, g * 2.4, g * 1.5, g * 1.4, MAT.rust, 'p'); G.tube([X + g, y, z], [X + len, y, z], g * .5, g * .4, MAT.dark, 7, 't', MAT.char); G.limb([X - 4, y, z + 2], [X + 3, y + 2, z + 3], 2, 2, MAT.flesh); }
    else if (d.id === 'probe') { const L = len * 1.7 - kick * 2; G.tube([X - 4, y, z], [X + L * .4, y, z + 1], g * .7, g * .45, MAT.flesh, 8); G.tube([X + L * .4, y, z + 1], [X + L, y, z - 1], g * .42, .5, MAT.bone, 7); }
    else if (d.id === 'gland' || d.id === 'bile') { const r = g * (d.id === 'bile' ? 1.25 : .9), u = d.id === 'bile' ? len * .8 : 2; G.tube([X - r, y, z - 1], [X + r, y, z + u * .4], r * 1.1, r * 1.4, MAT.gGreen, 8); G.tube([X + r, y, z + u * .4], [X + r + len * .5, y, z + u], r * 1.2, r * .75, MAT.flesh, 8, 0, MAT.char); }
    return;
  }
  if (d.kind === 'shell') { // barrels point at the sky
    const c = d.type === 'Z' ? MAT.gVio : MAT.gAmber;
    if (d.type === 'M') for (const i of [-1, 0, 1]) for (const j of [0, 1]) G.tube([X - 4 - j * 5, y + i * g * 1.5, z + j * 3], [X + len * .55 - j * 5, y + i * g * 1.5, z + len * .6 + j * 3], g * .7, g * .7, pal.b, 7, 0, MAT.dark);
    else { const r = g * .75, e = [X + len * 1.05, y, z + len * .85]; G.box(X - 2, y, z - r, r * 4, r * 3.4, r * 2.6, pal.a, 'p', .8, .8); G.tube([X - 5, y, z - 1], e, r * 1.1, r * .85, d.type === 'Z' ? MAT.bone : MAT.dark, 9, 't', d.type === 'Z' ? c : MAT.char); G.tube([X + len * .85, y, z + len * .68], e, r * 1.25, r * 1.25, pal.b, 9, 0, d.type === 'Z' ? c : MAT.char); }
    return;
  }
  if (d.kind === 'pulse') { const c = d.type === 'Z' ? MAT.gVio : MAT.gAmber; G.tube([X - 2, y, z], [X + 3, y, z], g * 1.7, g * 1.5, MAT.metal, 10); G.tube([X + 3, y, z], [X + 4.5, y, z], g * 1.1, g * .8, c, 10, 0, c); return; }
  if (d.type === 'X') {
    if (d.id === 'saw') { G.box(X + 2, y, z - 1, 6, g * 1.8, g * 1.8, MAT.dark); G.box(X + 4 + len / 2, y, z, len, 2, g * 1.9, MAT.metal, 't'); G.box(X + 4 + len / 2, y, z + g * .3, len * .9, 3, g * 1.1, pal.b); }
    else { G.tube([X, y, z], [X + len * .7, y, z], 1.6, 1.6, MAT.dark, 6); G.box(X + len * .8, y, z - g * .9, g * 1.7, g * 2, g * 2, MAT.metal, 'r'); G.box(X + len * .8, y, z - g * .5, g * 2, g * 1.2, g * .8, MAT.gBlue); }
  } else if (d.type === 'M') {
    const wd = 4 + g * 1.7, hh = 3 + g * 1.2; G.box(X, y, z, len, wd, hh, pal.a, 'p'); G.box(X + len / 2 + .4, y, z + .6, 1.4, wd - 1.4, hh - 1.2, d.id === 'doom' ? MAT.haz : MAT.metal, 'o');
    if (d.id === 'doom') G.tube([X, y, z + hh * .5], [X + len * .9, y, z + hh * .5], hh * .4, .4, MAT.red, 6);
  } else if (d.type === 'Z') {
    const r = .9 + g * .4, c = d.orb === '#58b6e8' ? MAT.gBlue : d.orb ? MAT.gGreen : MAT.gVio; G.tube([X - 2, y, z], [X + len * .5, y, z], r * 1.5, r * 1.1, MAT.bone, 7); G.tube([X + len * .5, y, z], [X + len, y, z], r * 1.1, r * 1.7, pal.b, 7, 0, c);
  } else if (d.type === 'E') {
    const r = .8 + g * .42; G.box(X + len * .15, y, z - r, len * .5, r * 2.6, r * 2.4, pal.b); G.tube([X, y, z], [X + len, y, z], r, r * .8, MAT.dark, 6, 't');
    G.tube([X + len, y, z], [X + len + 1.6, y, z], r * .9, r * .7, d.plasma ? MAT.gGreen : d.kind === 'arc' ? MAT.gBlue : d.kind === 'flame' ? MAT.gAmber : MAT.gRed, 6);
  } else {
    const r = (.7 + g * .42) * (d.scope ? .72 : 1); if (d.scope) { G.tube([X + 1, y, z + r * 2.6], [X + len * .4, y, z + r * 2.6], r * .8, r * .9, pal.b, 6, 0, MAT.gGreen); } G.box(X + len * .1, y, z - r, len * .55, r * 2.8, r * 2.7, MAT.metal, 'r'); G.tube([X, y, z], [X + len, y, z], r, r * .85, MAT.dark, 7);
    G.tube([X + len * .82, y, z], [X + len + .8, y, z], r * 1.4, r * 1.4, d.rail ? MAT.gBlue : MAT.metal, 6, 0, MAT.dark);
  }
}
// Experimental hulls: grown rather than built. Lobes, spines and a lit eye, or a tapering slab.
function alienBody(ch, mts, pal, st, D, gone, H) {
  const L = ch.look, k = CLS[WC(ch)].guns, { w, l, h } = L; G.at(st.torso, 0, 0, H); D('CT');
  if (L.body === 'slab') {
    G.box(0, 0, 0, l * .8, w * .4, h, pal.a, 0, .6, .7); G.box(l * .34, 0, h * .12, 3, w * .05, h * .7, MAT.gVio, 0, .4, 1);
    for (const s of [-1, 1]) { const c = s < 0 ? 'LT' : 'RT'; if (gone(c)) continue; D(c); G.box(0, s * w * .33, h * .1, l * .62, w * .2, h * .78, pal.a, 0, .5, .6); G.box(l * .28, s * w * .33, h * .3, 2, w * .1, 2, pal.b); G.box(l * .25, s * w * .33, h * .55, 2, w * .08, 2, pal.b); }
    if (!gone('HD')) { D('HD'); G.tube([0, 0, h * 1.03], [0, 0, h * 1.12], .5, 4.5, MAT.gVio, 4); G.tube([0, 0, h * 1.12], [0, 0, h * 1.24], 4.5, .2, MAT.gVio, 4); }
  } else if (L.body === 'globe') { // a hovering sphere with drone bays round its belt; they glow, and open while one is building
    const R = w * .46, z = h * .5, B = Math.sin(st.wind || 0) * .8, P = f => [R * Math.cos(f), z + B + R * Math.sin(f)]; for (let i = 0; i < 8; i++) { const a = P(-1.35 + i * .3375), b = P(-1.35 + (i + 1) * .3375); G.tube([0, 0, a[1]], [0, 0, b[1]], a[0], b[0], i === 3 || i === 4 ? MAT.char : i % 3 === 2 ? pal.b : pal.a, 16); }
    for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU, c = Math.cos(a), s = Math.sin(a), side = s < 0 ? 'LT' : 'RT', lost = gone(side), op = st.open && !lost ? 4 : 0; D(side); G.limb([c * (R - 3), s * (R - 3), z + B], [c * (R + .8), s * (R + .8), z + B], w * .24, h * .22, lost ? MAT.char : pal.b); G.limb([c * R, s * R, z + B], [c * (R + 1.4), s * (R + 1.4), z + B], w * .17, h * .14, lost ? MAT.char : st.open ? MAT.gWhite : MAT.gVio); if (!lost) for (const q of [-1, 1]) G.limb([c * (R + 1), s * (R + 1), z + B + q * (h * .09 + op)], [c * (R + 2.4 + op), s * (R + 2.4 + op), z + B + q * (h * .1 + op)], w * .19, 2, pal.a); }
    D('CT'); G.tube([0, 0, z + B - R * 1.1], [0, 0, z + B - R * .9], w * .08, w * .2, MAT.gVio, 10); if (!gone('HD')) { D('HD'); G.limb([R * .6, 0, z + B + R * .62], [R * .86, 0, z + B + R * .76], w * .17, w * .17, MAT.brass); G.limb([R * .8, 0, z + B + R * .73], [R * .95, 0, z + B + R * .8], w * .1, w * .1, pal.g); }
    for (const q of [-1, 0, 1]) G.limb([-R * .3, q * 4, z + B + R * .85], [-R * .5, q * 7, z + B + R * 1.35], 1.3, 1.3, MAT.brass);
  } else {
    G.tube([0, 0, -h * .1], [0, 0, h * .4], w * .16, w * .31, pal.a, 9); G.tube([0, 0, h * .4], [-l * .06, 0, h], w * .31, w * .1, pal.a, 9);
    for (const s of [-1, 1]) { const c = s < 0 ? 'LT' : 'RT'; if (gone(c)) continue; D(c); G.tube([0, s * w * .3, h * .1], [0, s * w * .34, h * .5], w * .08, w * .17, pal.b, 8); G.tube([0, s * w * .34, h * .5], [-l * .1, s * w * .3, h * 1.05], w * .17, w * .02, pal.a, 8); }
    D('CT'); for (const a of [-.16, 0, .16]) G.tube([-l * .2, w * a, h * .6], [-l * .62, w * a * 2, h * (1.25 - Math.abs(a) * 2)], w * .045, .2, MAT.bone, 5);
    if (L.x.includes('rings')) for (const [r, tl, m] of [[.62, .5, MAT.brass], [.5, -.8, pal.b]]) {
      const P = i => { const a = i / 16 * TAU + (st.dep || 0) * 2, X = Math.cos(a) * w * r, Y = Math.sin(a) * w * r; return [X * Math.cos(tl), Y, h * .75 + X * Math.sin(tl)]; }; for (let i = 0; i < 16; i++) G.limb(P(i), P(i + 1), 1.9, 1.9, m); const b = P(3); G.tube([b[0], b[1], b[2] - 3], [b[0], b[1], b[2] + 3], 3.2, 3.2, MAT.gVio, 7);
    }
    if (L.x.includes('choir')) { // a crown of masts, each with its own note
      for (let i = 0; i < 5; i++) { const a = (i - 2) * .5, y = Math.sin(a) * w * .42, z = h * (1.9 - Math.abs(a) * .5); G.limb([-l * .1, y * .5, h * .8], [-l * .22, y, z], 1.4, 1.4, MAT.brass); G.tube([-l * .22, y, z], [-l * .22, y, z + 3], 1.7, 1, MAT.gGreen, 6); }
      G.tube([l * .06, 0, h * .95], [l * .2, 0, h * 1.12], w * .06, w * .24, MAT.bone, 10, 0, MAT.gGreen);
    }
    if (L.x.includes('sac')) { G.tube([-l * .2, 0, h * .3], [-l * .5, 0, h * .55], w * .18, w * .26, pal.a, 9); G.tube([-l * .5, 0, h * .55], [-l * .78, 0, h * .5], w * .26, w * .07, MAT.gGreen, 9); }
    if (L.x.includes('queen')) {
      // Brood chambers: a second abdomen, lit egg sacs down both flanks and a crown of spines.
      G.tube([-l * .72, 0, h * .5], [-l * 1.02, 0, h * .28], w * .13, w * .03, pal.a, 9);
      for (const s of [-1, 1]) for (const [a, r] of [[.02, .085], [-.24, .1], [-.5, .085]]) { const y = s * w * (a < -.4 ? .2 : .33); G.tube([l * a, y, h * .34], [l * a - 1, y * 1.12, h * .72], w * r, w * r * .75, MAT.bone, 8, 0, MAT.gAmber); }
      for (const a of [-.3, -.1, .1, .3]) G.tube([l * .08, w * a * .6, h * .85], [-l * .12, w * a * 1.5, h * (1.75 - Math.abs(a))], w * .035, .2, pal.b, 5);
    }
    if (!gone('HD')) { D('HD'); G.tube([l * .12, 0, h * .55], [l * .42, 0, h * .5], w * .19, w * .13, MAT.bone, 8); G.tube([l * .42, 0, h * .5], [l * .47, 0, h * .49], w * .1, w * .06, MAT.gVio, 8); }
  }
  mts.forEach((m, i) => { if (m.comp !== 'LA' && m.comp !== 'RA' && !gone(m.comp)) { D(m.comp); drawGun(m, pal, st.kick?.[i] || 0); } });
  const p = armPivot(ch), c = Math.cos(st.torso), s = Math.sin(st.torso);
  for (const sd of [-1, 1]) {
    const cp = sd < 0 ? 'LA' : 'RA'; if (gone(cp)) continue; G.at(st.torso + (sd < 0 ? st.armL || 0 : st.armR || 0), -s * sd * p.y, c * sd * p.y, H); D(cp);
    if (L.body !== 'slab' && L.body !== 'globe') G.limb([-l * .05, -sd * w * .2, h * .6], [0, 0, h * .24], w * .07, w * .07, pal.b); G.tube([-l * .2, 0, h * .2], [l * .3, 0, h * .18], w * .06, w * .1, pal.a, 7);
    mts.forEach((m, i) => { if (m.comp === cp) drawGun(m, pal, st.kick?.[i] || 0); });
  }
}
// Trinkets hang off the finished hull. Cloth sways with the stride (st.phase) and the breeze (st.wind).
// Cloth and medals are thin, so they are lit two steps brighter than hull plate.
const LIT = new Map(), lit = m => { if (!LIT.has(m)) LIT.set(m, Uint32Array.of(m[1], m[3], m[4], m[4], m[5], m[5], m[6])); return LIT.get(m); };
// Xenoids. Drawn whole: no plates, no joints that a mechanic would recognise. st.wind breathes, flaps and wobbles them.
const ball = (x, y, z, r, m) => { G.tube([x, y, z - r], [x, y, z - r * .5], r * .45, r * .92, m, 8); G.tube([x, y, z - r * .5], [x, y, z + r * .45], r * .92, r * .95, m, 8); G.tube([x, y, z + r * .45], [x, y, z + r], r * .95, r * .4, m, 8); };
function fleshBody(ch, mts, pal, st, D, gone) {
  const L = ch.look, { w, l, h } = L, B = L.body, ph = st.phase || 0, sd_ = st.stride ?? 0, wi = st.wind || 0, sin = Math.sin, cos = Math.cos, H = Math.max(2, L.hip - (st.crouch || 0)) + Math.abs(sin(ph)) * sd_ * 1.4, guts = MAT.flesh, SN = MAT.sinew, tk = i => st.kick?.[i] || 0;
  const guns = arms => mts.forEach((m, i) => { if (!gone(m.comp) && (m.comp[1] === 'A') === arms) { D(m.comp); drawGun(m, pal, tk(i)); } });
  // A chain of tapering limbs through points.
  const chain = (P, r0, r1, m, m2) => { for (let i = 1; i < P.length; i++) { const r = lerp(r0, r1, i / (P.length - 1)); G.limb(P[i - 1], P[i], r, r, m2 && i % 2 ? m2 : m); } };
  const armed = fn => { const p = armPivot(ch), c = cos(st.torso), s = sin(st.torso); for (const q of [-1, 1]) { const cp = q < 0 ? 'LA' : 'RA'; if (gone(cp)) continue; G.at(st.torso + (q < 0 ? st.armL || 0 : st.armR || 0), -s * q * p.y, c * q * p.y, H); D(cp); fn(q); mts.forEach((m, i) => { if (m.comp === cp) drawGun(m, pal, tk(i)); }); } };
  G.at(st.leg, 0, 0, 0);
  if (B === 'stalk') {
    for (const q of [-1, 1]) { const c = q < 0 ? 'LL' : 'RL', s = sin(ph + (q > 0 ? Math.PI : 0)), lf = Math.max(0, cos(ph + (q > 0 ? Math.PI : 0))) * sd_ * H * .3; D(c); const a = [-l * .1, q * w * .16, H], kn = [l * .32 + s * sd_ * l * .2, q * w * .34, H * .62 + lf]; G.limb(a, kn, w * .17, w * .14, pal.a, 0, .8, .8); if (gone(c)) continue; const hk = [-l * .3 + s * sd_ * l * .3, q * w * .36, H * .34 + lf], ft = [l * .12 + s * sd_ * l * .45, q * w * .38, lf]; G.limb(kn, hk, w * .11, w * .09, pal.a); G.limb(hk, ft, w * .08, w * .07, SN); for (const t of [-1, 0, 1]) G.limb(ft, [ft[0] + l * .24, ft[1] + t * w * .09, lf], 1.6, 1.6, MAT.bone, 0, .2, .2); }
    G.at(st.torso, 0, 0, H); D('CT'); const ti = mts.findIndex(m => m.d.id === 'tail'), k = ti >= 0 ? tk(ti) : 0, up = k > 1, T = []; for (let i = 0; i < 9; i++) { const f = i / 8; T.push(up ? [lerp(-l * .4, l * 1.05, f), 0, sin(f * Math.PI) * h * 1.5 + h * .6 * f] : [-l * .35 - f * l * 1.05, sin(f * 4 + wi + ph) * w * .16 * f, h * .15 + sin(f * 3) * h * .55 - f * h * .1]); } chain(T, w * .15, w * .045, pal.a, SN); const e = T[8], d = T[7]; G.limb(e, [e[0] + (e[0] - d[0]) * 1.4, e[1] + (e[1] - d[1]) * 1.4, e[2] + (e[2] - d[2]) * 1.4], w * .13, w * .07, MAT.bone, 0, .1, .1);
    G.tube([-l * .4, 0, h * .1], [-l * .05, 0, h * .3], w * .13, w * .11, pal.a, 8); G.tube([-l * .05, 0, h * .3], [l * .28, 0, h * .72], w * .13, w * .22, pal.a, 9);
    for (let i = 0; i < 4; i++) for (const q of [-1, 1]) G.limb([l * (.02 + i * .07), q * w * .05, h * (.5 + i * .13)], [l * (.1 + i * .07), q * w * .21, h * (.28 + i * .12)], 1.5, 1.5, i % 2 ? guts : MAT.bone);
    for (const q of [-1, 1]) { const c = q < 0 ? 'LT' : 'RT'; if (gone(c)) continue; D(c); ball(l * .16, q * w * .26, h * .74, w * .1, pal.a); for (let i = 0; i < 2; i++) G.limb([-l * .02 - i * l * .12, q * w * .1, h * (.75 - i * .2)], [-l * .42 - i * l * .1, q * w * .2, h * (1.25 - i * .28)], w * .07, w * .05, pal.b, 0, .15, .15); }
    if (!gone('HD')) { D('HD'); const z = h * 1.02, big = L.x.includes('crest'); G.limb([l * .24, 0, h * .7], [l * .4, 0, z], w * .12, w * .12, SN); G.tube([-l * (big ? .5 : .3), 0, h * (big ? 1.62 : 1.38)], [l * .3, 0, z + 2], w * (big ? .07 : .05), w * .12, pal.a, 9); G.tube([l * .3, 0, z + 2], [l * .78, 0, z - 1], w * .12, w * .06, pal.a, 9); if (big) for (const q of [-1, 1]) G.limb([l * .1, q * w * .08, z + 3], [-l * .4, q * w * .32, h * 1.6], w * .08, w * .06, pal.b, 0, .1, .1);
      for (const q of [-1, 1]) { G.limb([l * .4, q * w * .07, z - 3], [l * .82, q * w * .1, z - 6], 1.8, 1.6, guts); G.limb([l * .82, q * w * .1, z - 6], [l * .92, q * w * .02, z - 4], 1.4, 1.4, MAT.bone, 0, .2, .2); } G.box(l * .62, 0, z - 4.5, l * .26, w * .1, 2.4, guts); G.box(l * .74, 0, z - 3, 1.4, w * .11, 1.6, MAT.bone); }
    guns(false); armed(q => { G.limb([-l * .1, -q * w * .22, h * .72], [-l * .05, q * 1, h * .36], w * .09, w * .08, pal.a); G.limb([-l * .05, q * 1, h * .36], [l * .34, 0, h * .2], w * .075, w * .06, SN); });
  } else if (B === 'blob') {
    G.at(st.torso, 0, 0, 0); D('CT'); const p = i => sin(wi + i * 1.7) * 1.6, z = h * .42; G.tube([0, 0, 0], [0, 0, 3], w * .56 + p(0), w * .5, SN, 12); G.tube([0, 0, 3], [0, 0, z], w * .5, w * .43 + p(1) * .6, pal.a, 11); G.tube([0, 0, z], [0, 0, h * .8 + p(2)], w * .43 + p(1) * .6, w * .26, pal.a, 11); G.tube([0, 0, h * .8 + p(2)], [0, 0, h + p(2)], w * .26, w * .08, guts, 9);
    ['LT', 'RT', 'LA', 'RA', 'LL', 'RL', 'HD', 'LL', 'RT'].forEach((c, i) => { if (gone(c)) return; D(c); const a = i * 2.4 + .5, r = w * (.3 + (i % 3) * .07); ball(cos(a) * r, sin(a) * r, h * (.2 + (i % 4) * .17) + p(i), w * (.13 + (i % 3) * .025) + p(i + 3) * .5, [pal.a, MAT.gut, guts][i % 3]); });
    G.box(-w * .2, w * .17, h * .72 + p(4), 9, 8, 7, MAT.metal, 'r', .8, .8); G.box(-w * .2 + 5, w * .17, h * .74 + p(4), 1.4, 5, 2, MAT.gAmber); G.limb([w * .02, -w * .3, h * .62], [w * .1, -w * .5, h * 1.02 + p(5)], 3, 2.6, MAT.rust);
    for (let i = 0; i < 7; i++) { const a = i * 1.1 - 3, r = w * .37, x = cos(a) * r, y = sin(a) * r, q = 1.6 + i % 3 * .7, Z = h * (.42 + (i * 37 % 10) * .035); G.tube([x, y, Z], [x * 1.13, y * 1.13, Z + 1], q, q * .8, MAT.gWhite, 7, 0, MAT.char); }
    guns(false); armed(() => ball(-3, 0, h * .3, w * .1, guts));
  } else if (B === 'bird') {
    G.at(st.torso, 0, 0, H + sin(wi) * 1.6); const fl = sin(wi + 1.2); D('CT'); G.tube([-l * .42, 0, h * .3], [-l * .05, 0, h * .4], w * .05, w * .15, pal.a, 9); G.tube([-l * .05, 0, h * .4], [l * .3, 0, h * .62], w * .15, w * .08, pal.a, 9); for (let i = 0; i < 4; i++) G.limb([l * (.12 - i * .1), 0, h * .5], [l * (.1 - i * .1), 0, h * .02], w * .1, 1.5, i % 2 ? guts : MAT.bone, 0, .6, .5);
    for (const i of [-2, -1, 0, 1, 2]) G.limb([-l * .38, i * 1.2, h * .32], [-l * .95, i * w * .075, h * .3 + sin(wi) * -2], w * .075, 1.4, i % 2 ? pal.b : pal.a, 0, 1.2, 1);
    for (const q of [-1, 1]) { const c = q < 0 ? 'LT' : 'RT'; D(c); const cut = gone(c) ? .45 : 1, S = [l * .12, q * w * .1, h * .6], E = [l * .3, q * w * .42 * cut, h * (.8 + fl * .45)], W1 = [l * .08, q * w * .95 * cut, h * (.75 + fl * 1.05)]; G.limb(S, E, w * .075, w * .06, pal.a); if (cut === 1) G.limb(E, W1, w * .06, w * .04, SN);
      for (let i = 0; i < (cut === 1 ? 9 : 3); i++) { const f = i / 8, A = f < .45 ? [lerp(S[0], E[0], f / .45), lerp(S[1], E[1], f / .45), lerp(S[2], E[2], f / .45)] : [lerp(E[0], W1[0], (f - .45) / .55), lerp(E[1], W1[1], (f - .45) / .55), lerp(E[2], W1[2], (f - .45) / .55)]; G.limb(A, [A[0] - l * (.62 - f * .12), A[1] + q * w * .1 * f, A[2] - 3 - fl * 2], w * .1, 1.3, i % 3 === 1 ? pal.b : pal.a, 0, 1, .8); }
      D(q < 0 ? 'LL' : 'RL'); if (!gone(q < 0 ? 'LL' : 'RL')) { const f = [-l * .1, q * w * .1, -h * .75]; G.limb([-l * .1, q * w * .08, h * .2], f, 2.6, 2, SN); for (const t of [-1, 0, 1]) G.limb(f, [f[0] + 7, f[1] + t * 3, f[2] - 4], 1.8, 1.8, MAT.bone, 0, .2, .2); } }
    if (!gone('HD')) { D('HD'); chain([[l * .26, 0, h * .6], [l * .42, 0, h * .95], [l * .5, 0, h * 1.25]], w * .075, w * .055, guts, SN); G.box(l * .54, 0, h * 1.15, l * .2, w * .12, h * .42, MAT.bone, 0, .8, .7); G.limb([l * .6, 0, h * 1.36], [l * .98, 0, h * .95], w * .07, h * .24, MAT.bone, 0, .15, .15); for (const q of [-1, 1]) G.box(l * .58, q * w * .055, h * 1.36, 2.6, 1.4, 2.4, pal.g); }
    guns(false);
  } else if (B === 'pede') {
    const N = 9, Q = i => [l * (.5 - i * .165), sin(i * .75 - ph * .5 + wi * .3) * w * .13 * Math.min(1, i / 3), H * .8 + (i === 0 ? 3 : 0)]; for (let i = N - 1; i >= 0; i--) { const c = ['CT', 'RT', 'LT', 'RA', 'LA', 'RL', 'LL', 'RL', 'LL'][i], a = Q(i), r = w * (.2 - Math.abs(i - 2) * .013); D(c); const off = gone(c); ball(a[0], a[1], a[2], r, off ? MAT.char : i % 2 ? pal.a : pal.b); G.box(a[0], a[1], a[2] + r * .55, l * .13, r * 1.9, r * .5, off ? MAT.char : pal.a, 0, .8, .7); if (off) continue; G.limb([a[0], a[1], a[2] + r], [a[0] - 5, a[1], a[2] + r + 5], 1.8, 1.8, MAT.bone, 0, .15, .15);
      for (const q of [-1, 1]) { const s = sin(ph * 2 + i * 1.1 + (q > 0 ? 2 : 0)), kn = [a[0] + s * sd_ * 3, a[1] + q * r * 2, a[2] + 4]; G.limb([a[0], a[1] + q * r * .7, a[2]], kn, 2.4, 2, guts); G.limb(kn, [a[0] + s * sd_ * 6 - 1, a[1] + q * r * 2.9, Math.max(0, cos(ph * 2 + i * 1.1)) * sd_ * 3], 1.9, 1.7, MAT.bone, 0, .3, .3); } }
    G.at(st.torso, cos(st.leg) * l * .42, sin(st.leg) * l * .42, H * .8 + 2); if (!gone('HD')) { D('HD'); ball(l * .1, 0, 2, w * .2, pal.a); const k = tk(mts.findIndex(m => m.d.id === 'jaws')); for (const q of [-1, 1]) { G.limb([l * .16, q * w * .15, 1], [l * .34, q * w * (.26 - k * .03), 0], 4, 3.6, pal.b); G.limb([l * .34, q * w * (.26 - k * .03), 0], [l * .5, q * w * .04, -1], 3.4, 3, MAT.bone, 0, .15, .15); chain([[l * .2, q * 3, 6], [l * .42, q * 8, 13], [l * .6, q * 14 + sin(wi) * 2, 10]], 1.4, .8, SN); for (let i = 0; i < 3; i++) G.box(l * .2 - i * 3, q * (4 + i * 1.5), 6.5 - i, 2, 2, 2, pal.g); } }
    G.at(st.torso, 0, 0, H); guns(false);
  } else if (B === 'tun') {
    if (st.curl) { // a barrel: legs in, mouth shut
      D('CT'); G.tube([0, 0, 0], [0, 0, h * .3], w * .3, w * .42, pal.a, 12); for (let i = 0; i < 4; i++) { const z = h * (.3 + i * .22), r = w * [.43, .45, .42, .32][i]; G.tube([0, 0, z], [0, 0, z + h * .17], r, r * .97, i % 2 ? pal.a : pal.b, 12); G.tube([0, 0, z + h * .17], [0, 0, z + h * .22], r * .88, r * .88, SN, 12); } ball(0, 0, h * 1.16, w * .2, MAT.bone); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ball(cos(a) * w * .38, sin(a) * w * .38, h * .12, 3.4, MAT.gut); } G.dmg(0); if (st.tk) drawTrinkets(ch, st.tk, pal, st, gone, H); return;
    }
    const X = [.38, .2, .02, -.16, -.34, -.46], R = [.24, .31, .345, .335, .27, .13], bz = H + w * .2, wob = i => sin(ph * 2 - i * .9) * sd_ * 1.2 + sin(wi + i) * .4;
    for (let i = 0; i < 4; i++) for (const q of [-1, 1]) { const c = q < 0 ? 'LL' : 'RL', o = ph * 2 + i * 1.5 + (q > 0 ? Math.PI : 0), x = l * (.33 - i * .23), s = sin(o) * sd_ * 4, lf = Math.max(0, cos(o)) * sd_ * 3, back = i === 3 ? -4 : 0; D(c); const a = [x, q * w * .22, H + 6], k = [x + s * .5 + back, q * w * .47, H * .75 + lf]; G.limb(a, k, 9.5, 8.5, pal.a, 0, 1, 1); if (gone(c)) continue; const f = [x + s + back * 1.5, q * w * .56, lf + 1.5]; G.limb(k, f, 8, 6.5, MAT.gut, 0, 1, 1); for (const t of [-1, 0, 1]) G.limb(f, [f[0] + 3 + t, f[1] + q * 4.5, lf], 1.9, 1.5, MAT.bone, 0, .2, .2), G.limb(f, [f[0] + 4, f[1] + q * 2 + t * 2.4, lf], 1.7, 1.3, MAT.bone, 0, .2, .2); }
    ['LT', 'CT', 'CT', 'RT', 'RT'].forEach((c, i) => { D(c); const m = gone(c) ? MAT.char : pal.a, a = l * X[i], b = l * X[i + 1], mid = (a + b) / 2, r = w * R[i], u = w * R[i + 1], z = bz + wob(i); G.tube([a, 0, z], [mid, 0, z + .8], r * .93, Math.max(r, u) * 1.03, m, 14); G.tube([mid, 0, z + .8], [b + 1.6, 0, z], Math.max(r, u) * 1.03, u * .97, m, 14); G.tube([b + 1.6, 0, z], [b, 0, z], u * .9, u * .9, SN, 14); if (i < 4) G.tube([mid + 1, 0, z + .8], [mid - 1, 0, z + .8], Math.max(r, u) * 1.05, Math.max(r, u) * 1.05, pal.b, 14); });
    G.at(st.torso, cos(st.leg) * l * .37, sin(st.leg) * l * .37, bz - 1); if (!gone('HD')) { D('HD'); ball(l * .04, 0, 1, w * .23, pal.a); G.tube([l * .16, 0, 0], [l * .3, 0, -1], w * .12, w * .085, MAT.gut, 10); G.tube([l * .3, 0, -1], [l * .33, 0, -1], w * .1, w * .09, MAT.bone, 10, 0, MAT.char); for (const q of [-1, 1]) { ball(l * .16, q * w * .13, w * .12, 2.1, pal.g); G.limb([l * .1, q * w * .1, w * .15], [l * .24, q * w * .2, w * .22], 1.4, 1, SN); } }
    G.at(st.torso, 0, 0, H); guns(false); armed(() => ball(-2, 0, h * .12, 5, pal.a));
  } else if (B === 'bell') {
    const p = sin(wi) * 1.8, up = H + sin(wi + 1) * 2, sway = (i, f) => sin(wi + i * 1.3 + f * 3) * 4 * f; G.at(st.torso, 0, 0, up);
    // Tentacles trail back and spread, or the bell would hide them.
    for (let i = 0; i < 14; i++) { const c = i < 7 ? 'LL' : 'RL'; if (gone(c)) continue; D(c); const a = i / 14 * TAU + .2, big = i % 3 === 0, P = []; for (let j = 0; j < 7; j++) { const f = j / 6, r = w * (.3 + f * (big ? .34 : .2)); P.push([cos(a) * r - f * f * l * (.35 + sd_ * .3) + sway(i, f), sin(a) * r + sway(i + 4, f), 3 - f * H * (big ? .95 : .72)]); } chain(P, big ? 4 : 2, big ? 1.6 : 1, big ? guts : MAT.gut, big ? pal.b : SN); if (big) ball(...P[6], 1.8, MAT.gTeal); }
    D('CT'); G.tube([0, 0, 0], [0, 0, h * .16], w * .3 + p, w * .4 + p, SN, 14); G.tube([0, 0, h * .16], [0, 0, h * .5], w * .4 + p, w * .35, pal.a, 14); G.tube([0, 0, h * .5], [0, 0, h * .84], w * .35, w * .21, pal.a, 14); G.tube([0, 0, h * .84], [0, 0, h], w * .21, w * .06, pal.b, 12);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, c = sin(a) < 0 ? 'LT' : 'RT'; D(c); ball(cos(a) * (w * .4 + p), sin(a) * (w * .4 + p), h * .15, 2.3, gone(c) ? MAT.char : i % 2 ? pal.g : MAT.gTeal); if (i % 2) G.limb([cos(a) * w * .38, sin(a) * w * .38, h * .3], [cos(a) * w * .22, sin(a) * w * .22, h * .86], 2.2, 1.6, pal.b, 0, .6, .4); }
    if (!gone('HD')) { D('HD'); for (const q of [-1, 0, 1]) ball(l * .38, q * 5, h * (.42 - Math.abs(q) * .06), 2.8, MAT.gWhite); }
    guns(false); armed(q => ball(-2, -q * 3, 2, 3.4, guts));
  } else if (B === 'crab') {
    for (let i = 0; i < 3; i++) for (const q of [-1, 1]) { const c = q < 0 ? 'LL' : 'RL', o = ph * 2 + i * 2.1 + (q > 0 ? Math.PI : 0), x = l * (.22 - i * .24), s = sin(o) * sd_ * 5, lf = Math.max(0, cos(o)) * sd_ * 4; D(c); const k = [x * 1.35 + s * .4, q * w * .66, H + 9 + lf]; G.limb([x, q * w * .25, H], k, 7, 6, MAT.gut, 0, .9, .9); if (gone(c)) continue; G.limb(k, [x * 1.6 + s, q * w * .86, lf], 5.4, 3, MAT.flesh, 0, .9, .3); }
    G.at(st.torso, 0, 0, H); D('CT'); ball(l * .22, 0, h * .16, w * .22, MAT.gut); ball(-l * .1, 0, h * .1, w * .28, SN);
    G.box(-l * .1, 0, h * .24, l * .74, w * .62, h * .42, pal.a, 'p', .92, .94); G.box(-l * .14, 0, h * .66, l * .52, w * .44, h * .34, pal.a, 'p', .8, .8); G.box(l * .14, 0, h * .74, 3, w * .26, h * .13, MAT.char); G.box(-l * .14, w * .02, h * .99, l * .3, 4, 1, pal.b); G.box(-l * .47, 0, h * .36, 5, w * .34, h * .4, MAT.dark, 't'); for (const q of [-1, 1]) G.tube([-l * .42, q * w * .13, h * .7], [-l * .5, q * w * .13, h * 1.12], 3, 2.6, MAT.rust, 7, 0, MAT.char); G.limb([-l * .3, -w * .18, h], [-l * .42, -w * .22, h * 1.5], 1.2, .8, MAT.metal);
    for (const q of [-1, 1]) { const c = q < 0 ? 'LT' : 'RT'; if (gone(c)) continue; D(c); G.box(-l * .06, q * w * .4, h * .4, l * .42, w * .2, h * .36, q < 0 ? pal.b : MAT.rust, 'p', .9, .9); for (let i = 0; i < 3; i++) ball(-l * (.2 - i * .12), q * w * .5, h * (.42 + i % 2 * .16), 2.4, i % 2 ? MAT.bone : MAT.moss); }
    if (!gone('HD')) { D('HD'); for (const q of [-1, 1]) { const e = [l * .5, q * w * .11 + sin(wi + q) * 1.2, h * .66]; G.limb([l * .3, q * w * .08, h * .22], e, 2.6, 2, guts); ball(...e, 3.2, pal.g); G.limb([l * .36, q * w * .05, h * .1], [l * .52, q * w * .1, 0], 2.6, 1.6, MAT.bone, 0, .3, .3); } }
    guns(false); armed(q => G.limb([-l * .12, -q * w * .2, h * .1], [l * .1, 0, h * .18], 8, 8, MAT.gut));
  } else if (B === 'stilt') {
    for (const [f, q, o] of [[1, -1, 0], [1, 1, Math.PI], [-1, -1, Math.PI * .9], [-1, 1, Math.PI * 1.9]]) { const c = q < 0 ? 'LL' : 'RL', s = sin(ph + o) * sd_ * l * .5, lf = Math.max(0, cos(ph + o)) * sd_ * 9; D(c); const k = [f * l * .62 + s * .5, q * w * .62, H + 12 + lf * .6]; G.limb([f * l * .12, q * w * .12, H + 2], k, 4.4, 3.2, pal.a); if (gone(c)) continue; const m = [f * l * .86 + s * .8, q * w * .84, H * .5 + lf]; ball(...k, 2.8, MAT.bone); G.limb(k, m, 3.2, 2.6, SN); G.limb(m, [f * l * .98 + s, q * w * .95, lf], 2.6, 1.4, MAT.bone, 0, .8, .3); }
    G.at(st.torso, 0, 0, H); D('CT'); G.tube([l * .22, 0, h * .3], [-l * .2, 0, h * .4], w * .13, w * .19, pal.a, 9); for (const [q, c] of [[-1, 'LT'], [1, 'RT']]) { D(c); ball(-l * .42, q * w * .09, h * .22 + sin(wi) * .6, w * .18, gone(c) ? MAT.char : pal.b); ball(-l * .62, q * w * .06, h * .06 + sin(wi) * .8, w * .13, gone(c) ? MAT.char : MAT.gut); }
    if (!gone('HD')) { D('HD'); ball(l * .3, 0, h * .44, w * .14, pal.a); for (let i = 0; i < 6; i++) { const q = i % 2 ? 1 : -1; ball(l * (.4 - (i >> 1) * .07), q * (2 + (i >> 1) * 1.3), h * (.6 + (i >> 1) * .1), 1.5, pal.g); } } guns(false);
  } else { // maw
    for (const [f, q, o] of [[1, -1, 0], [1, 1, Math.PI], [-1, -1, Math.PI], [-1, 1, 0]]) { const c = q < 0 ? 'LL' : 'RL', s = sin(ph + o), lf = Math.max(0, cos(ph + o)) * sd_ * 5; D(c); const kn = [f * l * .42, q * w * .44, H * .8 + lf]; G.limb([f * l * .22, q * w * .25, H + 5], kn, w * .17, w * .16, pal.a, 0, .9, .9); if (gone(c)) continue; G.limb(kn, [f * l * .46 + s * sd_ * 6, q * w * .5, lf], w * .15, w * .15, SN, 0, .9, .8); for (const t of [-1, 0, 1]) G.limb([f * l * .46 + s * sd_ * 6 + 3, q * w * .5 + t * 4, lf + 2], [f * l * .46 + s * sd_ * 6 + 11, q * w * .5 + t * 5, lf], 3, 2.4, MAT.bone, 0, .3, .3); }
    G.at(st.torso, 0, 0, H); D('CT'); const br = sin(wi) * .8, k = tk(mts.findIndex(m => m.d.id === 'jaws')); G.tube([-l * .5, 0, h * .4], [-l * .1, 0, h * .5], w * .2, w * .38 + br, pal.a, 11); G.tube([-l * .1, 0, h * .5], [l * .34, 0, h * .46], w * .38 + br, w * .32, pal.a, 11); G.tube([l * .34, 0, h * .46], [l * .46, 0, h * .45], w * .32, w * .24, guts, 11, 0, MAT.char);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + r * .26, R = w * (.3 - r * .07), y = cos(a), z = sin(a); G.limb([l * (.4 + r * .02), y * R, h * .45 + z * R], [l * (.58 - r * .02) + k, y * R * (.55 - k * .06), h * .45 + z * R * (.55 - k * .06)], 3.4 - r, 3 - r, MAT.bone, 0, .12, .12); } G.limb([l * .4, 0, h * .4], [l * .7, sin(wi) * 4, h * .2], 5, 3.4, MAT.gut, 0, .5, .5);
    for (const q of [-1, 1]) { const c = q < 0 ? 'LT' : 'RT'; if (gone(c)) continue; D(c); ball(-l * .08, q * w * .33, h * .72, w * .15, pal.a); for (let i = 0; i < 3; i++) G.limb([-l * (.1 + i * .13), q * w * .24, h * .85], [-l * (.3 + i * .14), q * w * (.38 + i * .02), h * (1.3 - i * .12)], 4, 3.4, pal.b, 0, .12, .12); }
    if (!gone('HD')) { D('HD'); for (let i = 0; i < 8; i++) { const y = (i - 3.5) * w * .075; ball(l * (.28 - Math.abs(i - 3.5) * .02), y, h * (.93 + (i % 2) * .08 - Math.abs(i - 3.5) * .03), 2.4 + i % 3 * .5, pal.g); } }
    guns(false); armed(q => { G.limb([-l * .1, -q * w * .16, h * .5], [l * .1, 0, h * .24], w * .11, w * .09, pal.a); });
  }
  G.dmg(0); if (st.tk) drawTrinkets(ch, st.tk, pal, st, gone, H);
}
function drawTrinkets(ch, tk, pal, st, gone, tz) {
  const L = ch.look, k = CLS[WC(ch)].guns, { w, l, h } = L, orb = L.body && L.body !== 'slab', slab = L.body === 'slab', X = L.x || [], ph = (st.phase || 0) + (st.wind || 0), sw = i => Math.sin(ph + i * 1.2) * k * .35 * i, HW = HULL_WEAR[L.hull];
  // Cloth streaming backward from a pole, or hanging down from a point; f tapers it.
  const fly = (x, y, z, len, ht, mat, n = 4, f = 0) => { const s = len / n; for (let i = 0; i < n; i++) { const H = ht * (1 - f * i / n); G.box(x - s * (i + .5), y + sw(i), z - H / 2 - i * k * .35, s + .4, 1.1, H, lit(mat(i))); } };
  const hang = (x, y, z, wx, wy, len, mat, n = 3) => { const s = len / n; for (let i = 0; i < n; i++) G.box(x - sw(i) * .5, y + sw(i) * .4, z - s * (i + 1), wx, wy, s + .3, lit(mat)); };
  const skull = (x, y, z, q) => { G.box(x, y, z, 2.6 * q, 2.6 * q, 2.4 * q, MAT.bone, 0, .8, .8); G.box(x + .4 * q, y, z - 1 * q, 1.6 * q, 1.6 * q, 1.1 * q, MAT.bone); G.box(x + 1.3 * q, y, z + .7 * q, .5, 1.7 * q, .7 * q, MAT.char); };
  G.dmg(0); G.at(st.torso, 0, 0, tz);
  if (tk.back) {
    const bx = orb ? -l * .2 : slab ? -l * .42 : -l * .54, z0 = h * .5, top = h + 22 * k, n = top - Math.max(h * .8, top - 17 * k), pole = (y, t) => { G.limb([bx, y, z0], [bx, y, t], 1.2 * k, 1.2 * k, MAT.brass); G.tube([bx, y, t], [bx, y, t + 2 * k], 1.1 * k, .1, MAT.brass, 4); };
    if (tk.back === 'flag') { pole(0, top - 2); fly(bx, 0, top - 2 - n * .3, 13 * k, n * .55, i => i === 1 ? pal.b : pal.a); }
    if (tk.back === 'colours') { pole(0, top - 2); for (const [j, len] of [[0, 12], [1, 7], [2, 10]]) fly(bx, 0, top - 3 - n * (.12 + j * .19), len * k, n * .17, () => j === 1 ? MAT.bone : MAT.slate, 4, .5); }
    if (tk.back === 'pennants') for (const s of [-1, 1]) { pole(s * w * .2, top - 2 - (s > 0 ? 2 * k : 0)); fly(bx, s * w * .2, top - 2 - n * .2 - (s > 0 ? 2 * k : 0), 14 * k, n * .32, () => s > 0 ? MAT.char : MAT.bone, 5, .85); }
    if (tk.back === 'banner') { const bw = Math.min(w * .42, 13 * k); pole(0, top - 1); G.limb([bx - 1, -bw / 2 - 1, top - 2], [bx - 1, bw / 2 + 1, top - 2], 1.2 * k, 1.2 * k, MAT.brass); hang(bx - 1, 0, top - 2, 1.2, bw, n * .85, MAT.red, 4); G.box(bx - 1, 0, top - 2 - n * .16, 1.8, bw, 1.2 * k, MAT.brass); for (const s of [1, -1]) { G.box(bx - 1 + s * .9, 0, top - 2 - n * .56, 1, 4.2 * k, 3.4 * k, MAT.bone, 0, 1, .8); G.box(bx - 1 + s * .9, 0, top - 2 - n * .68, 1, 2.4 * k, 2 * k, MAT.bone); for (const e of [-1, 1]) G.box(bx - 1 + s * 1.5, e * k, top - 2 - n * .5, .6, 1.1 * k, 1.1 * k, MAT.char); } }
    if (tk.back === 'black') { pole(0, top - 3); fly(bx, 0, top - 4, 11 * k, n * .62, i => i === 3 ? MAT.red : MAT.char, 4, .25); for (const s of [1, -1]) { G.box(bx - 4.5 * k, s * .9 + sw(1.5), top - 4 - n * .36, 3.6 * k, .8, 3 * k, MAT.bone, 0, .8, 1); G.box(bx - 4.5 * k, s * .9 + sw(1.5), top - 4 - n * .47, 2 * k, .8, 1.6 * k, MAT.bone); } }
    if (tk.back === 'wings') for (const s of [-1, 1]) { const z = h * .8, e = [bx - 3 * k, s * (w * .3 + 7 * k), z + 13 * k]; G.limb([bx, s * w * .15, z], e, 2 * k, 1.6 * k, MAT.bone); for (let i = 0; i < 5; i++) { const f = (i + 1) / 5, p = [bx - 3 * k * f, s * (w * .15 + (w * .15 + 7 * k) * f), z + 13 * k * f]; G.limb(p, [p[0] - 3.5 * k, p[1] + s * (2 + i) * k, p[2] - (5 + i * 1.9) * k + sw(i) * .3], 1.7 * k, .8 * k, MAT.bone, 0, .5, .5); } }
    if (tk.back === 'boiler') { const z = h * .62, r = Math.min(w * .17, 6 * k); G.tube([bx - r * .4, 0, z - r * 1.3], [bx - r * .4, 0, z + r * 1.3], r, r, lit(MAT.rust), 10); G.tube([bx - r * .4, 0, z + r * 1.3], [bx - r * .4, 0, z + r * 1.9], r, r * .3, lit(MAT.rust), 10); for (const f of [-.8, .8]) G.tube([bx - r * .4, 0, z + r * f - .8], [bx - r * .4, 0, z + r * f + .8], r * 1.1, r * 1.1, lit(MAT.brass), 10); G.tube([bx - r * 1.4, 0, z], [bx - r * 1.6, 0, z], r * .45, r * .45, MAT.snow, 9); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) G.box(bx, s * (r + (i + .5) * 2.2 * k), z + r * .5 + i * 1.2 * k, 1.8 * k, 2 * k, 1.6 * k, lit(i & 1 ? MAT.metal : MAT.slate)); }
    if (tk.back === 'ladder') { const z0 = h * .12, z1 = top - 3 * k, hw = Math.min(w * .17, 5.5 * k); for (const s of [-1, 1]) { G.limb([bx - 1, s * hw, z0], [bx - 2.5 * k, s * hw * .92, z1], 1.5 * k, 1.5 * k, lit(MAT.wood || MAT.brass)); G.limb([bx - 2.5 * k, s * hw * .92, z1], [bx + 1.5 * k, s * hw * .92, z1 + 2 * k], 1.3 * k, 1 * k, lit(MAT.metal)); } for (let i = 1; i < 7; i++) { const f = i / 7, X = bx - 1 - (2.5 * k - 1) * f, Z = z0 + (z1 - z0) * f; G.limb([X, -hw, Z], [X, hw, Z], 1.2 * k, 1.2 * k, lit(MAT.brass)); } }
    if (tk.back === 'spanner') { const a = [bx - 1, -w * .22, h * .35], b = [bx - 1, w * .16, top - 5 * k]; G.limb(a, b, 3 * k, 1.6 * k, lit(MAT.metal)); for (const s of [-1, 1]) G.limb([b[0], b[1] + s * 1.2 * k, b[2]], [b[0], b[1] + (s * 2.6 + 1.6) * k, b[2] + (s > 0 ? 4 : 6) * k], 2.2 * k, 1.8 * k, lit(MAT.metal)); G.box(bx - 1.2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 2.2 * k, 4 * k, 2.4 * k, lit(MAT.red)); G.tube([bx - 2, a[1], a[2] - 2 * k], [bx, a[1], a[2] - 2 * k], 2.6 * k, 2.6 * k, lit(MAT.metal), 8); }
    if (tk.back === 'pikes') for (const [y, t] of [[-.2, 4], [0, 0], [.2, 3]]) { pole(y * w, top - 2 - t * k); skull(bx, y * w, top - 6 * k - t * k, 1.25 * k); }
  }
  if (tk.head && !gone('HD')) {
    const q = k * 1.05, hx = HW ? l * HW[0] : slab ? 0 : l * .2, z = orb ? h * .53 + w * .16 : slab ? h * 1.1 : HW?.[1] ? h * HW[1] : h * (HW ? HW[2] : .84) + ({ skull: 4.6, helm: 6.4, cowl: 5 }[L.head] || 3.6) * q, R = slab ? 4.6 : 3.4 * q;
    if (tk.head === 'plume') { let p = [hx, 0, slab ? h * 1.2 : z - q]; for (const [a, b, r] of [[.4, 3.4, 1.5], [-2.2, 5, 1.8], [-5, 4, 1.6], [-7.4, .8, 1]]) { const v = [hx + a * q, sw(-a / 3), (slab ? h * 1.2 : z) + b * q]; G.tube(p, v, r * q, r * q * 1.25, lit(MAT.red), 6); p = v; } }
    if (tk.head === 'aerial') { let p = [hx - q, 0, z - q]; for (let i = 1; i < 6; i++) { const v = [hx - q - i * i * .28 * q + sw(i * .4) * .3, sw(i * .5) * .4, z + i * 3.6 * q]; G.limb(p, v, .9 * q, .8 * q, i % 2 ? MAT.metal : MAT.char); p = v; } G.box(p[0], p[1], p[2], 1.8 * q, 1.8 * q, 1.8 * q, MAT.gRed); G.box(hx - q, 0, z - 1.4 * q, 3 * q, 3 * q, 1.6 * q, lit(MAT.dark)); }
    if (tk.head === 'cans') { for (const s of [-1, 1]) { G.tube([hx, s * R * .9, z - 1.4 * q], [hx, s * R * 1.35, z - 1.4 * q], 2.6 * q, 2.6 * q, lit(MAT.dark), 9); G.tube([hx, s * R * 1.35, z - 1.4 * q], [hx, s * R * 1.45, z - 1.4 * q], 1.6 * q, 1.6 * q, MAT.gAmber, 8); G.limb([hx, s * R * 1.15, z - .4 * q], [hx, s * R * .6, z + 3 * q], 1.4 * q, 1.2 * q, lit(MAT.metal)); } G.limb([hx, -R * .62, z + 3 * q], [hx, R * .62, z + 3 * q], 1.4 * q, 1.4 * q, lit(MAT.metal)); G.limb([hx, -R * 1.2, z - 2 * q], [hx + 3.6 * q, -R * .5, z - 3 * q], .9 * q, .9 * q, MAT.char); G.box(hx + 3.8 * q, -R * .4, z - 3.4 * q, 1.4 * q, 1.4 * q, 1.4 * q, MAT.gRed); }
    if (tk.head === 'cat') { const F = MAT.haz, W_ = MAT.snow; G.box(hx - .6 * q, 0, z, 5.6 * q, 3.2 * q, 2.8 * q, lit(F), 0, .8, .8); G.box(hx + 2.6 * q, .4 * q, z + 1 * q, 2.8 * q, 2.8 * q, 2.6 * q, lit(F)); for (const s of [-1, 1]) G.box(hx + 2.4 * q, .4 * q + s * q, z + 3.6 * q, 1 * q, .9 * q, 1.3 * q, lit(F), 0, .3, .3); G.box(hx + 4.1 * q, .4 * q, z + 1.3 * q, .5 * q, 1.4 * q, 1 * q, W_); G.box(hx + 1.6 * q, 0, z + .1, 2 * q, 3.4 * q, 1 * q, W_); G.limb([hx - 3.2 * q, 0, z + .6 * q], [hx - 4.4 * q, sw(1) * .5, z + 3.4 * q], 1.1 * q, 1 * q, lit(F)); G.box(hx - 4.4 * q, sw(1) * .5, z + 3.2 * q, 1.2 * q, 1.2 * q, 1.4 * q, W_); }
    if (tk.head === 'laurel') for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = 2.75 - i * .5, x = hx + Math.cos(a) * R, y = s * Math.sin(a) * R; G.box(x, y, z - 1.2 * q, 1.9 * q, 1.9 * q, 2.4 * q, lit(i % 2 ? MAT.brass : MAT.haz), 0, .5, .5); }
    if (tk.head === 'crown') { const r = R * 1.25; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, x = hx + Math.cos(a) * r, y = Math.sin(a) * r; G.box(x, y, z - .8 * q, 2.1 * q, 2.1 * q, 1.6 * q, lit(MAT.metal)); G.limb([x, y, z + .6 * q], [x * 1.0 + Math.cos(a) * q * .5, y * 1.12, z + (i ? 5 : 7) * q], 1.7 * q, .4, lit(i ? MAT.metal : MAT.brass)); } }
    if (tk.head === 'halo') { const X0 = hx - R * .9, r = R * 1.9, zz = z + R * .5; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, b = (i + 1) / 12 * TAU; G.limb([X0, Math.cos(a) * r, zz + Math.sin(a) * r], [X0, Math.cos(b) * r, zz + Math.sin(b) * r], 1.4 * q, 1.4 * q, lit(MAT.brass)); if (i % 2) G.limb([X0, Math.cos(a) * r, zz + Math.sin(a) * r], [X0, Math.cos(a) * r * 1.4, zz + Math.sin(a) * r * 1.4], 1.1 * q, .4, lit(MAT.haz)); } }
    if (tk.head === 'horns') for (const s of [-1, 1]) { const u = slab ? q * .6 : q; let p = [hx, s * R * .6, z - q]; [[-.4, 6, 2, 2.1], [.8, 9.6, 5.5, 1.7], [3.4, 10, 10.5, 1.1], [6, 8, 14, .4]].forEach(([a, b, c, r]) => { const v = [hx + a * u, s * b * u, z + c * u]; G.tube(p, v, (r + .4) * u, r * u, MAT.bone, 6); p = v; }); }
    if (tk.head === 'candles') { if (!slab) G.box(hx, 0, z - .6 * q, 4.4 * q, 5 * q, .9 * q, MAT.brass); for (const [a, b, t] of [[-.6, -.6, 3], [-.6, .6, 4], [.3, 0, 2.4], [-.9, 0, 5]]) { const x = hx + a * R * .8, y = b * R * .9; G.box(x, y, z, 1.3 * q, 1.3 * q, t * q * .8, MAT.bone); G.tube([x, y, z + t * q * .8], [x, y, z + (t * .8 + 1.8) * q], .7 * q, .1, MAT.gAmber, 4); } }
  }
  if (tk.chest) {
    const k = CLS[WC(ch)].guns * 1.5, cw = orb ? w * .3 : slab ? w * .3 : w * .4, cx = orb ? w * .29 : slab ? l * .37 : l * (HW ? HW[3] : .5), cz = orb ? h * .4 : slab ? h * .36 : h * .44, disc = (y, z, r, m, x = cx) => G.tube([x, y, z], [x + 1.4, y, z], r, r, lit(m), 8);
    if (tk.chest === 'belt') { G.limb([cx + .4, -cw * .55, cz + 3 * k], [cx + .4, cw * .55, cz - 5 * k], 2.4 * k, 1.2, MAT.wood); for (let i = 0; i < 7; i++) { const f = (i + .5) / 7, y = cw * (f - .5) * 1.1, z = cz + 3 * k - 8 * k * f; G.limb([cx + 1.4, y, z - 1.6 * k], [cx + 1.4, y, z + 1.2 * k], 1.5 * k, 1.4, lit(MAT.brass)); G.box(cx + 1.4, y, z + 1.2 * k, 1.2, 1.1 * k, 1.2 * k, MAT.metal); } }
    if (tk.chest === 'molar') { const q = 1.5 * k; for (const s of [-1, 1]) G.limb([cx + .4, s * cw * .4, cz + 3.4 * k], [cx + .8, s * q, cz], .9 * k, .9, MAT.wood); G.box(cx + 1.2, 0, cz - 2 * q, 2, 3.6 * q, 2.4 * q, lit(MAT.bone)); for (const s of [-1, 1]) { G.box(cx + 1.2, s * 1.2 * q, cz + .3 * q, 2, 1.1 * q, .8 * q, lit(MAT.bone)); G.box(cx + 1.2, s * 1.15 * q, cz - 4 * q, 1.6, 1.1 * q, 2.1 * q, lit(MAT.bone), 0, .6, .6); } G.box(cx + 2.2, .6 * q, cz - .9 * q, .6, 1.1 * q, .9 * q, MAT.char); }
    if (tk.chest === 'star') { const z = cz - 4.4 * k; hang(cx, 0, cz + .6, 1, 2.2 * k, 3 * k, MAT.char, 1); G.box(cx + .6, 0, z - 2.6 * k, 1.2, 1.9 * k, 5.4 * k, MAT.snow); G.box(cx + .6, 0, z - .9 * k, 1.2, 5.6 * k, 1.9 * k, MAT.snow); G.box(cx + 1.4, 0, z - .5 * k, .8, 1.2 * k, 1.2 * k, lit(MAT.red)); }
    if (tk.chest === 'medals') { G.box(cx + .3, 0, cz, 1.4, cw * 1.06, 1.2 * k, lit(MAT.brass)); [-1, 0, 1].forEach((j, i) => { const y = j * cw * .35; hang(cx + .5, y, cz, 1, 2.1 * k, 3 * k, [MAT.red, MAT.blue, MAT.bone][i], 1); disc(y, cz - 4 * k, 1.5 * k, [MAT.brass, MAT.metal, MAT.haz][i]); }); }
    if (tk.chest === 'sunburst') { const z = cz - 1.5 * k; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = (i % 2 ? 4.2 : 5.8) * k; G.limb([cx + .3, 0, z], [cx + .3, Math.cos(a) * r, z + Math.sin(a) * r], 1.9 * k, 1.1, lit(MAT.brass), 0, 1, .15); } disc(0, z, 2.6 * k, MAT.haz, cx + .4); disc(0, z, 1.3 * k, MAT.gRed, cx + 1.2); }
    if (tk.chest === 'eye') { const z = cz - 1.5 * k; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; G.limb([cx, Math.cos(a) * 2.4 * k, z + Math.sin(a) * 2.4 * k], [cx, Math.cos(a) * 5 * k, z + Math.sin(a) * 5 * k], 1.5 * k, .6, MAT.gut || MAT.red); } disc(0, z, 3.7 * k, MAT.flesh || MAT.red, cx + .2); disc(0, z, 2.7 * k, MAT.gGreen, cx + 1); G.box(cx + 2.8, 0, z - 2 * k, .8, 1 * k, 4 * k, MAT.char); }
    if (tk.chest === 'heart') { const z = cz - 1.5 * k; for (const s of [-1, 1]) { disc(s * 1.6 * k, z + k, 2.1 * k, MAT.gRed, cx + .5); G.limb([cx + 1, s * 2.2 * k, z + .4 * k], [cx + 1, 0, z - 4 * k], 2.6 * k, 1, MAT.gRed); } for (const [y, t] of [[-1.5, 5], [0, 7], [1.5, 5]]) G.tube([cx + .6, y * k, z + 2 * k], [cx + .6, y * k + sw(y) * .2, z + t * k], 1.1 * k, .1, MAT.gAmber, 4); G.box(cx + 1.9, 0, z - .4 * k, .8, 5.6 * k, .8 * k, MAT.char); }
    if (tk.chest === 'sash') { const t = cz + (orb || slab ? 5 * k : h * .24), b = cz - (orb || slab ? 4 * k : h * .4); G.limb([cx - (orb || slab ? 1 : l * .07), -cw * .5, t], [cx + .5, cw * .5, b], 3 * k, 1.4, lit(MAT.blue)); G.limb([cx + .5, cw * .5, b], [cx + .5, cw * .5, b - 4 * k], 2.6 * k, 1.4, lit(MAT.blue), 0, 1.2, 1); disc(cw * .42, b + k, 1.5 * k, MAT.brass, cx + .6); }
  }
  // Kill marks in rows of five and welded plates, on the chest: [kills, times lost].
  if (tk.mk) {
    const k = CLS[WC(ch)].guns, fl = !!ch.flesh, cw = orb || slab ? w * .3 : w * .4, cx = (orb ? w * .29 : slab ? l * .37 : l * (HW ? HW[3] : .5)) + .3, z = (orb ? h * .4 : slab ? h * .36 : h * .44) + 5.6 * k;
    for (let i = 0; i < tk.mk[1]; i++) G.box(cx, (i % 2 ? 1 : -1) * cw * (.5 + (i > 1 ? .12 : 0)), z - (6 + i * 3.4) * k, .9, 3.4 * k, 2.6 * k, fl ? MAT.bone : i % 2 ? MAT.slate : MAT.metal, 0, .9, 1);
    for (let i = 0; i < tk.mk[0]; i++) { const r = i / 10 | 0, c = i % 10; G.box(cx + .5, (c - 4.5) * 1.35 * k + (c > 4 ? .5 : -.5) * k, z - r * 2.6 * k, .8, .8 * k, 1.9 * k, c % 5 === 4 ? MAT.red : MAT.snow); }
  }
  // The pilot's emblem (81 noughts and ones) on a small board above the back, or lower if something flies there already.
  if (tk.em) {
    const u = 1.25 * k, bx = (orb ? -l * .2 : slab ? -l * .42 : -l * .54) - (tk.back ? 2.5 * k : 0), z = tk.back ? h * .45 : h + 5 * k; if (!tk.back) G.limb([bx, 0, h * .5], [bx, 0, z], 1.2 * k, 1.2 * k, MAT.brass); G.box(bx, 0, z - .8 * u, 1.2, 10.8 * u, 10.6 * u, MAT.char);
    for (const f of tk.back ? [-1] : [-1, 1]) for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) if (tk.em[j * 9 + i] === '1') { let n = 1; while (i + n < 9 && tk.em[j * 9 + i + n] === '1') n++; G.box(bx + f * 1.5, f * (i + n / 2 - 4.5) * u, z + (8 - j) * u, 1.6, n * u, u * 1.05, MAT.snow); i += n; }
  }
  if (!tk.shoulder && !tk.arms) return;
  const ap = armPivot(ch), c = Math.cos(st.torso), s = Math.sin(st.torso), al = orb || slab;
  for (const sd of [-1, 1]) {
    if (gone(sd < 0 ? 'LA' : 'RA')) continue; G.at(st.torso + (sd < 0 ? st.armL || 0 : st.armR || 0), -s * sd * ap.y, c * sd * ap.y, tz);
    const oy = sd * (al ? w * .1 : w * .2), oz = al ? h * .24 : ap.z - h * .12, fx = al ? l * .12 : l * .4, len = Math.max(5 * k, h * .4);
    if (tk.shoulder === 'oaths') { for (const [x, y, m] of [[-l * .12, oy, 1], [l * .14, oy, .75]]) { hang(x, y, oz, 3 * k, 1, len * 1.25 * m, MAT.bone); G.tube([x, y - sd * .5, oz], [x, y + sd * 1.2, oz], 2 * k, 1.8 * k, lit(MAT.red), 7); } hang(fx, oy * .4, oz, 1, 3 * k, len, MAT.bone); G.tube([fx, oy * .4, oz], [fx + 1.4, oy * .4, oz], 2 * k, 1.8 * k, lit(MAT.red), 7); }
    if (tk.shoulder === 'lamp') { G.box(0, oy * .7, oz, 3.6 * k, 3.6 * k, 1.2 * k, lit(MAT.dark)); G.box(0, oy * .7, oz + 1.2 * k, 2.6 * k, 2.6 * k, 3.4 * k, sd < 0 ? MAT.gRed : MAT.gAmber); G.box(0, oy * .7, oz + 4.6 * k, 3.4 * k, 3.4 * k, 1 * k, lit(MAT.dark)); G.box(0, oy + sd * .8, oz - len * .7, 4.4 * k, .8, len * .6, MAT.snow); G.box(0, oy + sd * 1.4, oz - len * .52, 3.2 * k, .6, 1.1 * k, MAT.red); G.box(0, oy + sd * 1.4, oz - len * .62, 1.1 * k, .6, 3.2 * k, MAT.red); }
    if (tk.shoulder === 'rods') { const H = 13 * k; G.box(0, oy * .6, oz, 3.4 * k, 3.4 * k, 1.4 * k, lit(MAT.dark)); G.limb([0, oy * .6, oz + k], [0, oy * .6 + sd * 1.4 * k, oz + H], 1.2 * k, .9 * k, lit(MAT.brass)); for (const f of [.35, .6]) G.tube([0, oy * .6 + sd * 1.4 * k * f, oz + H * f], [0, oy * .6 + sd * 1.4 * k * f, oz + H * f + 1.4 * k], 2.2 * k, 2.2 * k, MAT.snow, 8); G.box(0, oy * .6 + sd * 1.4 * k, oz + H, 1.8 * k, 1.8 * k, 1.8 * k, sd < 0 ? MAT.gAmber : lit(MAT.metal)); }
    if (tk.shoulder === 'tassels') { G.box(0, oy, oz - .4 * k, l * (al ? .4 : .8), 1.6, 1.8 * k, lit(MAT.brass)); for (let i = -2; i <= 2; i++) hang(i * l * (al ? .09 : .17), oy + sd * .4, oz, 1.5 * k, 1.1, len * .8, i & 1 ? MAT.haz : MAT.brass, 2); for (const j of [0, .5, 1]) hang(fx, oy * j, oz, 1.1, 1.5 * k, len * .8, j === .5 ? MAT.haz : MAT.brass, 2); }
    if (tk.shoulder === 'skulls') { for (const [x, m] of [[-l * .14, 1], [l * .14, 1.3]]) { hang(x, oy, oz, 1 * k, 1, len * m * .8, MAT.metal); for (let i = 0; i < 2; i++) { G.box(x, oy + sd * .8, oz - (3.4 + i * 3.8) * k * m, 2.8 * k, 1.6, 2.6 * k, MAT.bone, 0, .8, 1); G.box(x, oy + sd * 1.7, oz - (2.8 + i * 3.8) * k * m, 1.8 * k, .5, .8 * k, MAT.char); } } }
    if (tk.shoulder === 'spikes') for (let i = -1; i <= 1; i++) { const x = i * l * (al ? .12 : .24); G.tube([x, oy * .6, oz], [x + i * 1.5 * k, oy * .6 + sd * (5 + (i ? 0 : 2)) * k, oz + (i ? 5 : 7) * k], 1.8 * k, .3, lit(MAT.metal), 5); }
    if (tk.shoulder === 'rings') for (let i = -1; i <= 1; i++) { const x = i * l * (al ? .12 : .24); hang(x, oy, oz, 2.6 * k, 1, len * (.9 + (i & 1) * .35), MAT.dark); G.box(x, oy + sd * .5, oz - .6 * k, 2.8 * k, 1, 1.8 * k, lit(MAT.red)); }
    if (tk.arms) {
      const ax = al ? l * .12 : l * .3, ay = al ? 0 : sd * w * .06, aw = al ? w * .2 : w * .25, az = al ? h * .08 : h * .01, ah = al ? w * .22 : h * .4, y = ay + sd * aw * .52;
      if (tk.arms === 'chains') { for (const x of [ax, ax - l * .2]) G.box(x, ay, az - .4, 1.8 * k, aw * 1.1, ah * 1.1, lit(MAT.metal), 't'); for (let i = 0; i < 4; i++) G.box(ax - i * l * .07, y, az - Math.sin((i + .5) / 4 * Math.PI) * 4 * k, 2.2 * k, 1.6, 2 * k, lit(i & 1 ? MAT.metal : MAT.slate)); hang(ax, y, az, 2 * k, 1.2, 8 * k, MAT.metal); }
      else if (tk.arms === 'gold') for (const x of [ax, ax - l * .18]) { G.box(x, ay, az - .4, 2.8 * k, aw * 1.14, ah * 1.12, lit(MAT.haz), 't'); G.box(x, y + sd * .5, az + ah * .4, 1.6 * k, 1.4, 1.8 * k, MAT.gRed); }
      else if (tk.arms === 'teeth') { G.box(ax, ay, az - .3, 1.6 * k, aw * 1.08, ah * 1.04, MAT.dark, 't'); for (let i = 0; i < 4; i++) G.limb([ax, y + sd * .6, az + ah * (.95 - i * .28)], [ax + 2.2 * k, y + sd * 3.4 * k, az + ah * (.95 - i * .28) - 1.6 * k], 1.8 * k, .5, MAT.bone); G.limb([ax, ay, az + ah], [ax + 2 * k, ay, az + ah + 4 * k], 1.8 * k, .5, MAT.bone); }
      else { const m = tk.arms === 'red' ? MAT.red : tk.arms === 'streamers' ? MAT.haz : MAT.snow; G.box(ax, ay, az - .3, 3 * k, aw * 1.08, ah, lit(m)); G.box(ax, y, az + ah * .4, 4.4 * k, 1.8, 3 * k, lit(m)); fly(ax, y + sd * .5, az + ah * .7, 12 * k, 3 * k, () => m, 4, .3); fly(ax, y + sd, az + ah * .35, 9 * k, 2.6 * k, () => m, 3, .3); }
    }
  }
}
// Squads, tanks and hovercraft. st.n: how many of a squad still stand.
const SQUAD = [[8, 0], [2, -9], [1, 8], [-7, -3], [-9, 7], [-6, -12]];
function meshUnit(ch, mts, pal, st, D, gone) {
  if (ch.war) return meshWar(ch, mts, pal, st, D); if (ch.unit === 'sail') return meshSail(ch, mts, pal, st, D);
  const L = ch.look, k = CLS[ch.cls].guns, { w, l, h, hip } = L, c = Math.cos(st.leg), s = Math.sin(st.leg), ph = st.phase || 0;
  if (L.bot) {
    const spot = L.bot[0] === 'd' && ch.drone || L.bot === 'caller' ? [[0, 0]] : L.bot === 'breaker' ? [[1, -8], [-1, 8]] : L.bot === 'mender' ? [[5, 0], [-4, -7], [-4, 7]] : L.bot === 'burr' ? SQUAD.slice(0, 5) : L.bot === 'lancer' ? [[6, -4], [2, 8], [-6, -9], [-8, 4]] : SQUAD;
    for (let i = 0; i < (st.n ?? spot.length); i++) { const [a, b] = spot[i], sw = Math.sin(ph + i * 1.7) * (st.stride || 0) * 1.6; G.at(st.torso, a * c - b * s, a * s + b * c, 0);
      if (L.bot === 'caller') { meshCaller(ph, st.wind || 0); continue; }
      if (ch.drone) { // each kind hovers on two rotor pods and carries its tool underneath
        const z = 16 + Math.sin(st.wind || 0), T = L.bot, m = T === 'dweld' ? MAT.bone : T === 'dflame' ? pal.b : pal.a, a = (st.wind || 0) * 3; G.tube([0, 0, z - 2], [0, 0, z + 2], 4.6, 3.4, lit(m), 9); G.limb([3.6, 0, z], [5.2, 0, z], 2.4, 2, T === 'dweld' ? MAT.gGreen : T === 'dshield' ? MAT.gWhite : MAT.gRed);
        for (const q of [-1, 1]) { G.limb([-1, q * 3, z], [-1.5, q * 7.5, z + 1], 1.6, 1.6, MAT.metal); G.tube([-1.5, q * 8.5, z], [-1.5, q * 8.5, z + 1.6], 3.4, 3.4, MAT.metal, 9); G.limb([-1.5 - Math.cos(a) * 3.8, q * 8.5 - Math.sin(a) * 3.8, z + 2.2], [-1.5 + Math.cos(a) * 3.8, q * 8.5 + Math.sin(a) * 3.8, z + 2.2], 1, .6, MAT.bone); }
        if (T === 'dgun') G.limb([1, 0, z - 3], [10, 0, z - 3], 2.2, 2.2, MAT.metal); else if (T === 'dflame') { G.tube([-3, 0, z - 5], [-3, 0, z - 1], 2.6, 2.6, MAT.rust, 8); G.limb([0, 0, z - 3], [8, 0, z - 3.5], 2.6, 2.6, MAT.metal); G.limb([8, 0, z - 3.5], [9.5, 0, z - 3.5], 2, 2, MAT.gAmber); } else if (T === 'dweld') for (const q of [-1, 1]) { G.limb([2, q * 2, z - 2], [6, q * 3.5, z - 5], 1.3, 1.3, MAT.brass); G.limb([6, q * 3.5, z - 5], [8.5, q * 1.5, z - 7], 1.1, 1.1, MAT.metal); }
        else if (T === 'dshield') G.tube([5.5, 0, z - 5], [6.5, 0, z + 5], 6, 6, MAT.brass, 6); else { G.limb([0, 0, z + 2], [0, 0, z + 7], 1, 1, MAT.metal); G.tube([-1, 0, z + 6], [2.5, 0, z + 7.5], 1, 3.6, MAT.bone, 9, 0, MAT.gAmber); }
      }
      else if (L.bot === 'burr') { const r = 2.8, z = 3.4 + Math.abs(sw) * .6; G.tube([0, 0, z - r], [0, 0, z + r], r * .8, r * .8, lit(pal.b), 7); for (let j = 0; j < 7; j++) { const t = j * .9 + ph; G.limb([0, 0, z], [Math.cos(t) * 5.4, Math.sin(j * 2) * 4.5, z + Math.sin(t) * 3.2], 1.1, 1.1, MAT.metal, 0, .3, .3); } G.box(1.4, 0, z + r - .4, 2, 2, 1.4, MAT.gRed); }
      else if (L.bot === 'mender') { const z = 9 + sw * .6; G.tube([0, 0, z], [0, 0, z + 3], 3.6, 2.6, lit(MAT.bone), 8); G.box(2.8, 0, z + .6, 1.4, 2.4, 1.6, MAT.gGreen); for (const q of [-1, 1]) { G.tube([-1, q * 4.6, z + 2], [-1, q * 4.6, z + 3], 2.4, 2.4, MAT.metal, 8); G.limb([1.4, q * 1.4, z], [4, q * 2, z - 5], .9, .9, lit(pal.a)); } }
      else if (L.bot === 'skitter') { for (const x of [-1, 1]) for (const y of [-1, 1]) G.limb([x * 1.2, y * 1.4, 3.4], [x * 3.4 + sw * x * y, y * 3.8, 0], 1, 1, MAT.metal); G.box(0, 0, 2.6, 5, 3.8, 2.8, lit(pal.a), 0, .6, .6); G.box(2.4, 0, 3, 1.2, 2, 1.2, MAT.gVio); }
      else if (L.bot === 'lancer') { G.box(sw, -1.2, 0, 1.6, 1.5, 6, MAT.metal); G.box(-sw, 1.2, 0, 1.6, 1.5, 6, MAT.metal); G.box(0, 0, 5.6, 3.2, 5, 5.4, lit(pal.a), 0, 1.1, 1.1); G.box(.6, 0, 11, 2.4, 2.2, 2.4, lit(MAT.bone), 0, .5, .6); G.box(1.9, 0, 11.6, .8, 1.6, .9, MAT.gVio); G.box(4, 2.2, 8, 11, 1.2, 1.4, lit(pal.b)); G.box(10, 2.2, 8, 1.6, 1.6, 1.6, MAT.gVio); }
      else { for (const y of [-1, 1]) { G.box(sw * y, y * 2.8, 0, 3.6, 3, 5.4, MAT.metal); G.tube([-1, y * 5, 9.4], [8, y * 5, 9], 1.9, 2.3, lit(pal.b), 7, 0, MAT.gAmber); } G.box(0, 0, 5, 7.6, 8.6, 7.2, lit(pal.a), 'r', .75, .8); G.box(3.4, 0, 8.4, 1.4, 4, 1.4, MAT.gAmber); }
      G.seed(i); }
    return;
  }
  if (L.unit === 'men') {
    for (let i = 0; i < (L.solo ? 1 : st.n ?? 6); i++) { const [a, b] = L.solo ? [0, 0] : SQUAD[i], sw = Math.sin(ph + i * 1.7) * (st.stride || 0) * 1.6; G.at(st.torso, a * c - b * s, a * s + b * c, 0);
      G.box(sw, -1.1, 0, 2, 1.8, 4, MAT.slate); G.box(-sw, 1.1, 0, 2, 1.8, 4, MAT.slate); G.box(0, 0, 3.6, 3.4, 4.8, 4.6, lit(pal.a), 0, .9, .85); G.box(-2.2, 0, 4.4, 1.6, 3.6, 3.2, pal.b); G.box(.1, 0, 8.2, 2.8, 2.8, 2, lit(MAT.bone)); G.box(0, 0, 9.8, 3.6, 3.6, 1.6, lit(pal.b), 0, .65, .65);
      if (L.tube && i % 2 === 0) G.tube([-4, 2, 8.6], [6, 2, 8.6], 1.4, 1.7, lit(MAT.metal), 6, 0, MAT.dark); else G.box(3, .8, 5.6, 6, 1.1, 1.3, MAT.metal); }
    return;
  }
  if (L.fort) {
    G.at(0, 0, 0, 0); D('CT'); G.tube([0, 0, 0], [0, 0, hip * .55], w * .5, w * .46, MAT.conc, 8, 'r');
    if (L.fort === 'core') { G.tube([0, 0, hip * .5], [0, 0, hip + 7], w * .36, w * .3, pal.a, 8, 'p'); G.tube([0, 0, hip + 7], [0, 0, hip + h * .72], w * .19, w * .16, MAT.gAmber, 9); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = Math.cos(a), s = Math.sin(a); G.limb([c * w * .32, s * w * .32, hip], [c * w * .2, s * w * .2, hip + h * .78], 2.4, 2, pal.b); G.box(c * w * .42, s * w * .42, 0, 7, 7, 12, MAT.metal, 'r', .8, .8); } G.tube([0, 0, hip + h * .7], [0, 0, hip + h * .84], w * .25, w * .2, pal.a, 8); G.tube([0, 0, hip + h * .84], [0, 0, hip + h], w * .1, w * .08, MAT.rust, 7, 0, MAT.dark); }
    else { G.tube([0, 0, hip * .5], [0, 0, hip], w * .3, w * .24, pal.a, 8, 'p'); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .78; G.box(Math.cos(a) * w * .4, Math.sin(a) * w * .4, 0, 6, 6, hip * .8, MAT.haz, 'h', .8, .8); } if (!gone('RT')) { G.at(st.torso, 0, 0, hip); D('RT'); G.box(-1, 0, 0, l * .5, w * .44, h, pal.a, 'r', .8, .8); G.box(-l * .24, 0, 1, l * .14, w * .34, h * .7, pal.b); G.box(l * .16, 0, h * .55, 1.5, w * .2, 2, pal.g); mts.forEach((m, i) => { G.at(st.torso, 0, 0, hip); drawGun(m, pal, st.kick?.[i] || 0); }); } }
    G.dmg(0); return;
  }
  const sink = Math.min(1, (st.crouch || 0) / hip), H = L.unit === 'skim' ? hip * (1 - sink) : hip * .5; G.at(st.leg, 0, 0, 0);
  if (L.unit === 'tank') {
    for (const sd of [-1, 1]) { const q = sd < 0 ? 'LL' : 'RL', y = sd * w * .39; D(q); G.box(0, y, 0, l * .98, w * .2, h * .72, gone(q) ? MAT.char : MAT.dark, 't', .84, 1); if (!gone(q)) for (const j of [-.32, 0, .32]) G.tube([l * j, y + sd * w * .08, h * .3], [l * j, y + sd * w * .12, h * .3], h * .22, h * .2, MAT.metal, 7); D('CT'); G.box(0, y, h * .74, l * .9, w * .23, 1.2 * k, pal.b); }
    D('CT'); G.box(0, 0, H * .6, l * .9, w * .58, h * .8, pal.a, 'p', .8, .95); G.box(l * .36, 0, H, l * .2, w * .5, h * .45, pal.a, 'r', .5, .9); G.box(-l * .4, 0, h * .55, l * .12, w * .44, h * .4, MAT.dark, 'g'); for (const sd of [-1, 1]) G.tube([-l * .4, sd * w * .2, h * .8], [-l * .52, sd * w * .2, h * 1.05], 1.2 * k, 1.1 * k, MAT.metal, 6, 0, MAT.dark);
  } else {
    G.box(0, 0, H * .4, l, w * .86, 3.4, MAT.dark, 't', .94, .92); D('CT'); G.box(-l * .02, 0, H * .4 + 3, l * .92, w * .72, h * .55, pal.a, 'p', .74, .72); G.box(l * .2, 0, H * .4 + h * .7, l * .26, w * .4, h * .5, pal.b, 0, .6, .7); G.box(l * .31, 0, H * .4 + h * .85, 1.4, w * .26, h * .22, pal.g);
    for (const sd of [-1, 1]) { const q = sd < 0 ? 'LL' : 'RL', y = sd * w * .24, z = H * .4 + h * 1.05; D(q); if (gone(q)) { G.box(-l * .42, y, z - h * .4, 3, 4, 3, MAT.char); continue; } G.tube([-l * .52, y, z], [-l * .36, y, z], w * .19, w * .19, pal.b, 9, 0, MAT.dark); G.box(-l * .54, y, z - w * .16, .8, 1.3, w * .32, MAT.metal); }
  }
  if (!gone('RT')) { G.at(st.torso, 0, 0, H + 2 * k); D('RT'); if (L.unit === 'tank') { G.box(-l * .03, 0, h * .7, l * .46, w * .46, h * .72, pal.a, 'r', .72, .78); G.box(-l * .1, w * .1, h * 1.4, 4 * k, 4 * k, 1.4 * k, pal.b, 0, .7, .7); G.box(-l * .27, 0, h * .85, l * .1, w * .34, h * .4, pal.b); G.limb([-l * .16, -w * .16, h * 1.35], [-l * .22, -w * .16, h * 2.5], .7, .7, MAT.metal); } else G.tube([w * .16, 0, h * .4], [w * .16, 0, h * 1.1], 2, 1.8, MAT.metal, 7); }
  mts.forEach((m, i) => { if (gone(m.comp)) return; D(m.comp); G.at(m.comp === 'RT' ? st.torso : st.leg, 0, 0, H + 2 * k); drawGun(m, pal, st.kick?.[i] || 0); });
  G.dmg(0);
}
// st: leg, torso, armL, armR, phase, stride, crouch, dmg{comp:0..1, 2=gone}, kick[]
function meshMech(ch, mts, pal, st) {
  const L = ch.look, k = CLS[WC(ch)].guns, { w, l, h } = L, gone = c => (st.dmg?.[c] ?? 0) >= 2, D = c => G.dmg(Math.min(1, st.dmg?.[c] ?? 0), c.charCodeAt(0)), LM = LIMBS[L.hull];
  if (L.unit) return meshUnit(ch, mts, pal, st, D, gone); if (ch.flesh) return fleshBody(ch, mts, pal, st, D, gone);
  // head
  function hullHead(hx, hz, q) {
    if (gone('HD')) return; D('HD');
    if (L.head === 'skull') { G.box(hx, 0, hz, 6 * q, 5.4 * q, 4.6 * q, MAT.bone, 0, .8, .8); G.box(hx + 2.4 * q, 0, hz - 1.2 * q, 2 * q, 3.2 * q, 1.8 * q, MAT.bone, 't'); for (const s of [-1, 1]) G.box(hx + 3 * q, s * 1.3 * q, hz + 1.6 * q, 1, 1.5 * q, 1.4 * q, pal.g); }
    else if (L.head === 'helm') { G.box(hx, 0, hz, 6 * q, 5 * q, 5 * q, pal.a, 0, .75, .7); G.box(hx + 2.8 * q, 0, hz + 2 * q, 1.4, 4 * q, 1.1 * q, pal.g); G.box(hx - .4 * q, 0, hz + 4 * q, 5.4 * q, 1.3 * q, 2.6 * q, MAT.cloth); G.box(hx + 3 * q, 0, hz, 1, 1.4 * q, 1.8 * q, pal.b); }
    else if (L.head === 'cowl') { G.tube([hx - q, 0, hz - 1], [hx - 2 * q, 0, hz + 7 * q], 4 * q, .8, pal.a, 6); G.box(hx + 2 * q, 0, hz, 1.6, 3.2 * q, 3.4 * q, MAT.dark); for (const s of [-1, 1]) G.box(hx + 2.9 * q, s * .9 * q, hz + 1.5 * q, .8, .9 * q, .9 * q, pal.g); }
    else { G.box(hx, 0, hz, 7 * q, 6 * q, 3.6 * q, pal.a, 0, .6, .8); G.box(hx + 2.6 * q, 0, hz + 1.1 * q, 2 * q, 4.8 * q, 1.2 * q, pal.g); }
  }
  const hip = L.hip - (st.crouch || 0), ph = st.phase || 0, str = (st.stride ?? 0) * L.hip * .5, bob = Math.abs(Math.sin(ph)) * (st.stride ?? 0) * k * 1.2, H = hip + bob;
  G.at(st.leg, 0, 0, 0); D('LL');
  const legs = L.legs === 'hover' ? [] : L.legs === 'tri' ? [[1, -1, 0], [1, 1, 2.1], [-1.2, 0, 4.2]] : L.legs === 'hex' ? [[1, -1, 0], [1, 1, Math.PI], [.05, -1.25, Math.PI], [.05, 1.25, 0], [-1, -1, 0], [-1, 1, Math.PI]] : L.legs === 'quad' ? [[1, -1, 0], [1, 1, Math.PI], [-1, -1, Math.PI], [-1, 1, 0]] : [[0, -1, 0], [0, 1, Math.PI]], lw = L.lw || w * (L.legs === 'quad' ? .17 : .23);
  if (L.legs === 'hover') for (const [c, sd] of [['LL', -1], ['RL', 1]]) { D(c); const y = sd * w * .28; G.tube([0, y, H - 5 * k], [0, y, H + 1], w * .1, w * .2, MAT.bone, 8); if (!gone(c)) G.tube([0, y, H - 8 * k], [0, y, H - 5 * k], w * .05, w * .13, MAT.gVio, 8); }
  for (const [fb, sd, o] of legs) {
    const c = sd < 0 ? 'LL' : 'RL', off = gone(c); D(off ? 'LL' : c); if (off) G.dmg(1, 3);
    const s = Math.sin(ph + o), lift = off ? 0 : Math.max(0, Math.cos(ph + o)) * (st.stride ?? 0) * L.hip * .28;
    const hy = sd * w * .25, hp = [fb * l * .3, hy, H], ft = [fb * l * .85 + s * str + (off ? -4 : 0), sd * w * (fb ? .52 : .33), lift];
    const mid = [(hp[0] + ft[0]) / 2, (hp[1] + ft[1]) / 2, (H + lift) / 2];
    let kn; if (fb) kn = [mid[0] + fb * l * .22, mid[1] + sd * w * .1, H * .95 + lift * .5]; else if (L.legs === 'bird') kn = [mid[0] - L.hip * .33, mid[1], mid[2] + 1]; else kn = [mid[0] + L.hip * .16, mid[1], mid[2] + 1.5];
    if (LM) { hullLeg(LM[1], LM[2], hp, kn, ft, lift, lw, fb, k, off ? MAT.char : pal.a, pal.b); continue; }
    G.limb(hp, kn, lw * .8, lw * .85, MAT.dark, 't'); G.limb([ft[0], ft[1], lift + 2], kn, lw, lw * 1.05, off ? MAT.char : pal.a, 'p', .9, .9);
    G.tube([kn[0], kn[1] - lw * .7, kn[2]], [kn[0], kn[1] + lw * .7, kn[2]], lw * .5, lw * .5, pal.b, 6);
    if (L.body) continue; const fl = fb ? lw * 1.6 : l * .62; G.box(ft[0] + fl * .12, ft[1], lift, fl, lw * 1.35, 3.2 * k, MAT.metal, 0, .75, .8); G.box(ft[0] + fl * .5, ft[1], lift, fl * .3, lw * 1.1, 2 * k, MAT.dark, 0, .5, 1);
  }
  if (ch.siege) for (const fx of [-1, 1]) for (const sd of [-1, 1]) { // outriggers: folded up the flanks, or feet on the ground
    if (gone(sd < 0 ? 'LL' : 'RL')) continue; D(sd < 0 ? 'LL' : 'RL'); const q = st.dep || 0, t = lw * .55, a = [fx * l * .3, sd * w * .3, H + 1], kn = [fx * l * lerp(.42, .62, q), sd * w * lerp(.5, .66, q), H * lerp(1.35, 1.05, q)], ft = [fx * l * lerp(.46, .85, q), sd * w * lerp(.52, .95, q), lerp(H * .55, 0, q)];
    G.limb(a, kn, t, t, MAT.metal); G.limb([ft[0], ft[1], ft[2] + 2], kn, t * .8, t * 1.1, pal.b); G.tube([ft[0], ft[1], ft[2]], [ft[0], ft[1], ft[2] + 2.4], t * lerp(1, 2, q), t * lerp(.8, 1.5, q), q > .95 ? MAT.haz : MAT.dark, 8);
  }
  if (L.body) { alienBody(ch, mts, pal, st, D, gone, H); G.dmg(0); if (st.tk) drawTrinkets(ch, st.tk, pal, st, gone, H); return; }
  D('CT'); G.box(0, 0, H - 3 * k, l * .55, w * .5, 5 * k, MAT.dark, 'p'); G.box(l * .28, 0, H - 4 * k, 2, w * .16, 6 * k, MAT.cloth);
  // torso
  const tz = H + 2 * k; G.at(st.torso, 0, 0, tz);
  const cw = w * .4;
  if (LM) HULLS[L.hull]({ w, l, h, k, A: pal.a, B: pal.b, g: pal.g, part: (c, f) => { if (!gone(c)) { D(c); f(); } else if (c === 'LT' || c === 'RT') { G.dmg(1, 5); G.limb([-l * .1, 0, h * .4], [-l * .05, (c === 'LT' ? -1 : 1) * w * .22, h * .45], l * .3, h * .3, MAT.char, 0, .6, .6); } }, head: (x, z, q) => hullHead(x, z, q * k * 1.05) }); else {
  G.box(0, 0, -1, l * .8, cw, h * .92, pal.a, 'p', .8, .85); G.box(l * .28, 0, h * .08, l * .4, cw * .82, h * .6, pal.a, 'r', .7, .8);
  // winged skull on the chest
  const ek = k * .9; G.box(l * .47, 0, h * .42, 1.6, 3.4 * ek, 3 * ek, MAT.bone); G.box(l * .47, 0, h * .36, 1.2, 2 * ek, 1.4 * ek, MAT.bone); G.box(l * .45, 0, h * .5, .9, cw * .95, 1.4 * ek, pal.b);
  for (const sd of [-1, 1]) {
    const c = sd < 0 ? 'LT' : 'RT', y = sd * w * .33; if (gone(c)) { G.dmg(1, 5); G.box(-l * .1, y * .7, 0, l * .4, w * .12, h * .4, MAT.char); continue; } D(c);
    G.box(-l * .03, y, 1, l * .78, w * .28, h * .84, pal.a, 'p', .78, .82); G.box(l * .02, y, h * .84, l * .66, w * .26, 1.6 * k, pal.b);
    G.box(-l * .42, y, h * .15, l * .16, w * .2, h * .5, MAT.dark, 'g'); G.box(-l * .5, y, h * .25, 1.4, w * .13, h * .22, pal.g);
  }
  D('CT'); G.box(-l * .4, 0, h * .1, l * .3, cw * .8, h * .75, MAT.dark, 'g'); }
  const X = L.x || []; D('CT');
  if (X.includes('stack')) for (const s of [-1, 1]) { G.tube([-l * .42, s * cw * .32, h * .5], [-l * .5, s * cw * .36, h * 1.45], 1.5 * k, 1.3 * k, MAT.metal, 6, 0, MAT.dark); G.tube([-l * .49, s * cw * .36, h * 1.32], [-l * .5, s * cw * .36, h * 1.46], 2 * k, 2 * k, pal.b, 6, 0, MAT.dark); }
  if (X.includes('tank')) for (const s of [-1, 1]) G.tube([-l * .5, s * cw * .3, h * .25], [-l * .5, s * cw * .3, h], 2.2 * k, 2 * k, pal.b, 7);
  if (X.includes('fin')) G.box(-l * .4, w * .16, h * .8, l * .3, 1, h * .6, pal.b, 0, .4, 1);
  if (X.includes('fin2')) G.box(-l * .4, -w * .16, h * .8, l * .3, 1, h * .6, pal.b, 0, .4, 1);
  if (X.includes('spire')) for (const [a, b, z] of [[-.3, 0, 1.1], [-.3, -.18, .7], [-.3, .18, .7]]) { G.box(l * a, w * b, h * .8, 3.4 * k, 3.4 * k, h * .3, MAT.stone); G.tube([l * a, w * b, h * 1.1], [l * a, w * b, h * (1.1 + z * .7)], 2.2 * k, .1, pal.b, 4); }
  if (X.includes('halo')) { const R = 5 * k, z = h * 1.25; for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI, b = (i + 1) / 8 * Math.PI; if (i < 8) G.limb([-l * .22, Math.cos(a) * R, z + Math.sin(a) * R], [-l * .22, Math.cos(b) * R, z + Math.sin(b) * R], 1.4, 1.6, MAT.brass); if (i % 2 === 0) G.limb([-l * .22, Math.cos(a) * R, z + Math.sin(a) * R], [-l * .22, Math.cos(a) * R * 1.5, z + Math.sin(a) * R * 1.5], 1, 1, MAT.brass, 0, .2, .2); } }
  if (X.includes('keep')) for (const s of [-1, 1]) for (const j of [-.25, 0, .25]) G.box(l * j, s * w * .43, h * .86, 2.4 * k, 2.4 * k, 3 * k, MAT.stone);
  if (X.includes('banner')) { const y = -w * .2; G.limb([-l * .5, y, h * .4], [-l * .5, y, h * 1.85], 1, 1, MAT.metal); G.box(-l * .52, y - 0, h * 1.0, 1, 6.4 * k, h * .8, MAT.cloth); G.box(-l * .5, y, h * 1.4, 1.3, 2.4 * k, 2.4 * k, MAT.bone); }
  if (L.rag) { G.box(l * .43, -cw * .2, h * .5, 2, cw * .5, h * .3, MAT.wood, 'r'); G.box(-l * .1, -w * .3, h * .9, l * .5, w * .2, 2, MAT.rust, 'h'); G.box(-l * .56, cw * .1, -h * .3, 1, cw * .9, h * .9, MAT.cloth, 't'); }
  if (!LM) hullHead(l * .2, h * .84, k * 1.05);
  mts.forEach((m, i) => { if (m.comp !== 'LA' && m.comp !== 'RA' && !gone(m.comp)) { D(m.comp); drawGun(m, pal, st.kick?.[i] || 0); } });
  // arms and pauldrons
  const ap = armPivot(ch), c = Math.cos(st.torso), s = Math.sin(st.torso);
  for (const sd of [-1, 1]) {
    const cp = sd < 0 ? 'LA' : 'RA'; if (gone(cp)) continue;
    G.at(st.torso + (sd < 0 ? st.armL || 0 : st.armR || 0), -s * sd * ap.y, c * sd * ap.y, tz); D(cp);
    const aw = w * .15; if (LM) { hullArm(sd > 0 && LM[3] || LM[0], sd, { w, l, h, k, z: ap.z }, sd > 0 && LM[3] ? { ...pal, a: pal.b, b: pal.a } : pal, () => mts.forEach((m, i) => { if (m.comp === cp) drawGun({ ...m, y: m.y + sd * aw * .4 }, pal, st.kick?.[i] || 0); })); continue; }
    G.limb([0, sd * aw * .3, ap.z], [-l * .08, sd * aw * .5, h * .2], aw, aw * 1.1, MAT.dark, 't'); G.box(l * .14, sd * aw * .4, h * .02, l * .52, aw * 1.5, h * .36, pal.a, 'p', .9, .85);
    mts.forEach((m, i) => { if (m.comp === cp) drawGun({ ...m, y: m.y + sd * aw * .4 }, pal, st.kick?.[i] || 0); });
    const ps = w * .26; if (L.rag && sd > 0) { G.box(0, ps * .1, ap.z - h * .1, l * .5, ps * .8, h * .22, MAT.rust, 't'); G.box(-l * .1, ps * .5, ap.z - h * .7, l * .5, 1.2, h * .7, MAT.cloth, 't'); continue; }
    G.box(0, sd * ps * .16, ap.z - h * .16, l * .72, ps, h * .5, pal.a, 'r', .62, .55); G.box(0, sd * ps * .18, ap.z - h * .24, l * .78, ps * 1.1, h * .12, pal.b);
    if (X.includes('spikes')) for (const j of [-.18, .12]) G.tube([l * j, sd * ps * .2, ap.z + h * .28], [l * j, sd * ps * .5, ap.z + h * .72], 1.2 * k, .1, MAT.bone, 5);
  }
  G.dmg(0); if (st.ten || L.ten) tenLights(L, k, st.ten || L.ten, gone, tz, st.torso); if (st.tk) drawTrinkets(ch, st.tk, pal, st, gone, tz);
}
// Sprite size: wide enough for the hull, tall enough for its spines and for anything flown from the back.
const spriteBox = (ch, tk) => { if (ch.look.box) return ch.look.box; const { w, l, h, hip } = ch.look, k = CLS[WC(ch)].guns, up = tk?.back ? (hip + h + 25 * k) * .72 + l * .54 + 15 * k + 4 : (hip + h * 1.3) * .72 + l * .65 + 4, s = Math.ceil(Math.max(w * 2.3 + 34, l * 2.2 + hip + 30, up / .62)); const q = s + (ch.look.body === 'bird' ? 60 : ch.siege ? 24 : ch.war === 'leg' ? 56 : ch.war ? 40 : 0); return q + (q & 1); };
function mechSprite(cv, ch, mts, pal, st) { const s = spriteBox(ch, st.tk); G.begin(s, s, s / 2, s * .62); meshMech(ch, mts, pal, st); return G.end(cv, true, st.lit && Decks.mech); }
// Lower camera for the hangar and title: size in pixels, s scale.
function mechPortrait(cv, ch, lo, pal, ang, size, s, st = {}) { if (lo.tk?.back && !st.oy) s = Math.min(s, size * .84 / ((ch.look.hip + ch.look.h + 26 * CLS[WC(ch)].guns) * .92 + (ch.look.l * .54 + 14 * CLS[WC(ch)].guns) * .42)); G.begin(size, size, size / 2, size * .86 + (st.oy || 0), { q: .42, k: .92, s }); meshMech(ch, mounts(ch, lo), pal, { leg: ang, torso: ang + (st.twist || 0), phase: .6, stride: .35, tk: lo.tk, ...st }); return G.end(cv); }

// ---------- scenery ----------
// hard: lowest class index that can trample it (4 = nobody). fl flammable, ex explosion radius, rub rubble material.
const PROPS = {
  pod: { w: 30, d: 26, h: 30, hp: 95, hard: 4, draw() { ball(0, 0, 13, 13, MAT.sinew); ball(1, 0, 19, 9, MAT.flesh); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = Math.cos(a), s = Math.sin(a); G.limb([c * 10, s * 10, 8], [c * 19, s * 16, 0], 4, 3, MAT.gut); G.limb([c * 6, s * 6, 24], [c * 3, s * 3, 31], 3, 2.4, MAT.flesh, 0, .3, .3); } for (const y of [-5, 4]) G.tube([11, y, 14], [13, y * 1.1, 14.5], 2.6, 1.8, MAT.gGreen, 7); } },
  root: { w: 40, d: 32, h: 62, hp: 210, hard: 4, draw() { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, c = Math.cos(a), s = Math.sin(a); G.limb([c * 5, s * 5, 14], [c * 23, s * 18, 0], 7, 4, i % 2 ? MAT.gut : MAT.sinew); G.limb([c * 5, s * 5, 12], [c * 3, s * 3, 40], 6, 5, i % 2 ? MAT.flesh : MAT.sinew); G.limb([c * 3, s * 3, 40], [c * 15, s * 12, 60], 4, 2.6, i % 2 ? MAT.bone : MAT.flesh, 0, .3, .3); } ball(0, 0, 42, 8, MAT.gGreen); ball(3, 6, 22, 5, MAT.gut); } },
  mesa: { w: 72, d: 48, h: 64, hp: 420, hard: 4, rub: 'redrock', v: 2, draw(r, v) { G.box(0, 0, 0, 70, 46, 22, MAT.redrock, 0, .86, .86); G.box(v ? -6 : 6, 0, 22, 54, 34, 20, MAT.redrock, 'b', .9, .86); G.box(v ? -10 : 8, -2, 42, 36, 24, 14 + v * 4, MAT.redrock, 0, .8, .8); } },
  ribs: { w: 78, d: 34, h: 48, hp: 130, hard: 3, rub: 'bone', draw() { G.tube([-38, 0, 5], [38, 0, 4], 4, 3, MAT.bone, 6); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const x = -28 + i * 14, h = 42 - Math.abs(i - 2) * 6; G.limb([x, 0, 5], [x + 2, 15 * s, h * .55], 2.6, 2.6, MAT.bone); G.limb([x + 2, 15 * s, h * .55], [x + 4, 6 * s, h], 2, 2, MAT.bone, 0, .5, .5); } } },
  thorn: { w: 12, d: 12, h: 36, hp: 10, hard: 0, fl: 1, tree: 1, v: 2, draw(r, v) { const s = v ? 1 : -1; G.tube([0, 0, 0], [0, 0, 32], 3.4, 2.6, MAT.moss, 6); G.limb([0, 0, 13], [9 * s, 0, 16], 3.4, 3.4, MAT.moss); G.limb([9 * s, 0, 15], [10 * s, 0, 28], 3.2, 3.2, MAT.moss); G.limb([0, 0, 18], [-7 * s, 1, 21], 3, 3, MAT.moss); G.limb([-7 * s, 1, 20], [-8 * s, 1, 29], 2.8, 2.8, MAT.moss); } },
  derrick: { w: 40, d: 30, h: 70, hp: 70, hard: 3, rub: 'rust', ex: 50, draw() { G.box(0, 0, 0, 38, 28, 6, MAT.conc, 'p'); for (const x of [-9, 9]) for (const y of [-9, 9]) G.limb([x, y, 6], [x * .2, y * .2, 66], 2, 2, MAT.rust); for (const z of [22, 40]) G.box(0, 0, z, 17 - z * .2, 17 - z * .2, 2, MAT.rust); G.tube([13, 6, 6], [13, 6, 20], 6, 6, MAT.red, 8, 'p'); G.box(0, 0, 66, 7, 7, 5, MAT.dark); G.box(0, 2, 71, 2, 2, 2, MAT.gRed); } },
  gnarl: { w: 16, d: 14, h: 54, hp: 18, hard: 1, fl: 1, tree: 1, v: 3, draw(r, v) { const s = v % 2 ? 1 : -1; for (const [a, b] of [[-8, 4], [8, 5], [1, -8]]) G.limb([a, b, 0], [0, 0, 16], 2.6, 2.6, MAT.wood); G.tube([0, 0, 14], [3 * s, 0, 38], 3.4, 2.2, MAT.wood, 6); for (const [x, y, z, w] of [[4, 1, 34, 15], [-8, 0, 30, 10], [9, 3, 28, 9]]) { G.tube([x * s, y, z], [x * s, y, z + 12 + v], w, w * .35, MAT.moss, 7); G.limb([(x + w * .6) * s, y + 5, z + 2], [(x + w * .6) * s, y + 5, z - 11], 1, 1, MAT.moss); } } },
  spore: { w: 22, d: 18, h: 30, hp: 14, hard: 0, ex: 26, v: 2, draw(r, v) { for (const [x, y, h, w] of v ? [[0, 0, 24, 9], [-8, 5, 13, 6], [8, 4, 16, 6]] : [[2, 0, 19, 8], [-7, 3, 25, 7], [8, 6, 10, 5]]) { G.tube([x, y, 0], [x, y, h], 2.2, 1.8, MAT.bone, 6); G.tube([x, y, h - 2], [x, y, h + 5], w, w * .3, MAT.fungus, 8); G.box(x, y + w * .7, h - 2, 3, 2, 2, MAT.gGreen); } } },
  tomb: { w: 14, d: 10, h: 18, hp: 12, hard: 0, rub: 'stone', v: 4, draw(r, v) { const m = v % 2 ? MAT.slate : MAT.stone; G.box(0, 0, 0, 13, 8, 3, m); if (v < 2) G.box(0, 0, 3, 9, 3.4, 13, m, 0, .8, .8); else { G.box(0, 0, 3, 3, 3, 16, m); G.box(0, 0, 11, 10, 3, 3, m); } } },
  crypt: { w: 60, d: 46, h: 58, hp: 300, hard: 4, rub: 'stone', v: 2, draw(r, v) { const m = v ? MAT.slate : MAT.stone; G.box(0, 0, 0, 60, 46, 5, m, 'b'); G.box(0, -2, 5, 50, 36, 24, m, 'b'); for (const x of [-20, -8, 8, 20]) G.tube([x, 19, 5], [x, 19, 29], 2.4, 2.2, MAT.bone, 6); G.box(0, 1, 29, 58, 44, 5, m); G.box(0, 0, 34, 50, 36, 13, MAT.slate, 't', .2, .9); G.box(0, 17, 5, 10, 3, 17, MAT.dark); G.box(0, 19, 13, 3, 1.5, 4, MAT.gGreen); G.box(0, 12, 45, 2.4, 2.4, 13, MAT.brass); G.box(0, 12, 52, 8, 2.4, 2.4, MAT.brass); } },
  obelisk: { w: 24, d: 20, h: 74, hp: 130, hard: 3, rub: 'stone', draw() { G.box(0, 0, 0, 24, 20, 7, MAT.slate, 'b'); G.box(0, 0, 7, 15, 13, 50, MAT.slate, 't', .62, .62); G.tube([0, 0, 57], [0, 0, 67], 6.5, .4, MAT.brass, 4); G.box(0, 6, 20, 5, 2, 7, MAT.bone); } },
  basalt: { w: 38, d: 28, h: 46, hp: 240, hard: 3, rub: 'basalt', v: 3, draw(r, v) { for (const [x, y, h] of [[-12, -5, 30], [0, -6, 42], [12, -4, 26], [-13, 6, 16], [-2, 6, 27], [10, 7, 14]]) G.tube([x, y, 0], [x, y, h * (.8 + v * .14)], 7.6, 7.2, MAT.basalt, 6); } },
  vent: { w: 34, d: 28, h: 24, hp: 60, hard: 2, rub: 'basalt', ex: 48, draw() { G.tube([0, 0, 0], [0, 0, 20], 17, 7, MAT.basalt, 9, 0, MAT.gAmber); G.limb([5, 8, 16], [10, 13, 1], 2.4, 3, MAT.gRed); G.limb([-6, 7, 14], [-10, 12, 1], 1.8, 2, MAT.gAmber); } },
  cinder: { w: 10, d: 10, h: 40, hp: 8, hard: 0, fl: 1, tree: 1, v: 2, draw(r, v) { const s = v ? 1 : -1; G.tube([0, 0, 0], [-2 * s, 0, 30], 2.8, 1.4, MAT.char, 5); G.limb([-1 * s, 0, 16], [10 * s, 2, 29], 1.8, 1.8, MAT.char); G.limb([-2 * s, 0, 24], [-10 * s, -1, 36], 1.5, 1.5, MAT.char); G.box(0, 2, 7, 1.6, 1.4, 5, MAT.gRed); } },
  hab: { w: 70, d: 52, h: 88, hp: 260, hard: 4, rub: 'stone', v: 3, draw(r, v) { const a = [MAT.stone, MAT.slate, MAT.brick][v]; G.box(0, 0, 0, 70, 52, 70 + v * 7, a, 'w'); G.box(0, 0, 68 + v * 7, 74, 56, 4, MAT.slate); G.box(-18, -6, 72 + v * 7, 18, 16, 10, a, 'b'); G.tube([18, 4, 70 + v * 7], [18, 4, 86 + v * 7], 5, 5, MAT.rust, 7, 0, MAT.dark); for (const x of [-32, 32]) { G.box(x, 26, 0, 6, 6, 78 + v * 7, MAT.slate, 0); G.tube([x, 26, 78 + v * 7], [x, 26, 90 + v * 7], 4, .1, MAT.brass, 4); } } },
  chapel: { w: 92, d: 66, h: 112, hp: 380, hard: 4, rub: 'stone', v: 2, draw(r, v) { const a = v ? MAT.slate : MAT.stone; G.box(10, 0, 0, 70, 50, 44, a, 'w'); G.box(10, 0, 44, 74, 54, 26, MAT.slate, 't', 1, .06); for (const x of [-10, 12, 34]) for (const y of [-29, 29]) G.box(x, y, 0, 7, 9, 38, a, 0, .8, .5); G.box(-32, 0, 0, 28, 34, 82, a, 'w'); G.box(-32, 0, 82, 32, 38, 4, MAT.slate); G.tube([-32, 0, 86], [-32, 0, 124], 15, .1, MAT.slate, 4, 't'); G.box(-32, 18, 46, 10, 2, 10, MAT.gAmber); for (const x of [-45, -19]) G.tube([x, 16, 84], [x, 16, 98], 3.5, .1, MAT.brass, 4); } },
  works: { w: 84, d: 58, h: 70, hp: 280, hard: 4, rub: 'rust', v: 2, ex: 40, draw() { G.box(0, 0, 0, 84, 58, 34, MAT.brick, 'b'); for (const x of [-28, 0, 28]) G.box(x, 0, 34, 24, 58, 11, MAT.slate, 't', .3, 1); G.tube([-28, -14, 34], [-28, -14, 92], 8, 6, MAT.brick, 8, 'b', MAT.dark); G.tube([4, -16, 34], [4, -16, 82], 7, 5, MAT.brick, 8, 'b', MAT.dark); G.box(20, 29, 0, 26, 2, 20, MAT.dark, 'g'); G.box(-20, 29, 6, 22, 2, 9, MAT.gAmber); } },
  fuel: { w: 24, d: 24, h: 26, hp: 26, hard: 3, rub: 'rust', ex: 62, draw() { G.tube([0, 0, 0], [0, 0, 22], 12, 12, MAT.red, 10, 'p'); G.tube([0, 0, 8], [0, 0, 13], 12.4, 12.4, MAT.haz, 10, 'h'); G.tube([0, 0, 22], [0, 0, 26], 11, 4, MAT.metal, 10); } },
  wall: { w: 40, d: 12, h: 16, hp: 60, hard: 2, rub: 'conc', draw() { G.box(0, 0, 0, 40, 12, 16, MAT.conc, 'r', .96, .6); G.box(0, 6, 3, 34, 1.4, 5, MAT.haz, 'h'); } },
  car: { w: 26, d: 14, h: 10, hp: 14, hard: 0, rub: 'rust', v: 3, ex: 24, draw(r, v) { const a = [MAT.rust, MAT.blue, MAT.slate][v]; G.box(0, 0, 2, 26, 12, 5, a); G.box(-2, 0, 7, 14, 11, 5, a, 0, .7, .8); G.box(-2, 5, 7, 9, 1.6, 3, MAT.dark); for (const x of [-8, 8]) for (const y of [-6, 6]) G.box(x, y, 0, 5, 2, 4, MAT.dark); } },
  statue: { w: 26, d: 22, h: 60, hp: 120, hard: 3, rub: 'stone', draw() { G.box(0, 0, 0, 26, 22, 16, MAT.stone, 'r', .85, .85); G.box(0, 0, 16, 12, 9, 26, MAT.stone, 't', .7, .8); G.tube([0, 0, 42], [0, 0, 50], 4, 3, MAT.stone, 6); G.box(-9, 0, 26, 5, 7, 18, MAT.stone, 0, .4, .4); G.box(9, 0, 26, 5, 7, 18, MAT.stone, 0, .4, .4); G.box(0, 7, 6, 3, 3, 40, MAT.brass); G.box(0, 7, 32, 12, 3, 3, MAT.brass); } },
  pine: { w: 14, d: 14, h: 62, hp: 16, hard: 1, fl: 1, tree: 1, v: 3, draw(r, v) { const k = .85 + v * .14; G.tube([0, 0, 0], [0, 0, 16], 3, 2.6, MAT.wood, 6); [[10, 17, 20], [24, 13.5, 18], [38, 9.5, 20]].forEach(([z, a, h]) => G.tube([0, 0, z * k], [0, 0, (z + h) * k], a * k, 1, MAT.pine, 8, 't')); } },
  dead: { w: 10, d: 10, h: 44, hp: 8, hard: 0, fl: 1, tree: 1, v: 2, draw(r, v) { const s = v ? 1 : -1; G.tube([0, 0, 0], [2 * s, 0, 30], 2.6, 1.4, MAT.wood, 5); G.limb([1 * s, 0, 18], [12 * s, 3, 32], 1.8, 1.8, MAT.wood); G.limb([1 * s, 0, 24], [-9 * s, -2, 38], 1.6, 1.6, MAT.wood); G.limb([2 * s, 0, 30], [6 * s, 2, 44], 1.4, 1.4, MAT.wood); } },
  rock: { w: 34, d: 26, h: 22, hp: 200, hard: 3, rub: 'rock', v: 3, draw(r, v) { G.box(0, 0, 0, 32, 24, 14 + v * 3, MAT.rock, 0, .6, .6); G.box(-9, 6, 0, 18, 15, 10, MAT.rock, 0, .7, .5); G.box(9, -3, 0, 14, 18, 20, MAT.rock, 0, .5, .5); } },
  cabin: { w: 50, d: 38, h: 40, hp: 90, hard: 3, fl: 1, rub: 'wood', draw() { G.box(0, 0, 0, 48, 34, 20, MAT.wood, 'b'); G.box(0, 0, 20, 54, 42, 19, MAT.pine, 't', 1, .06); G.box(15, -8, 20, 8, 8, 24, MAT.rock, 'b'); G.box(-8, 17, 0, 9, 2, 13, MAT.dark); G.box(10, 17, 7, 8, 2, 7, MAT.gAmber); } },
  shrine: { w: 44, d: 36, h: 60, hp: 170, hard: 4, rub: 'stone', draw() { G.box(0, 0, 0, 44, 36, 6, MAT.rock, 'b'); for (const x of [-16, 16]) for (const y of [-12, 12]) G.box(x, y, 6, 6, 6, 28, MAT.stone); G.box(0, 0, 34, 42, 34, 5, MAT.slate); G.tube([0, 0, 39], [0, 0, 62], 20, .5, MAT.slate, 4, 't'); G.box(0, 0, 6, 9, 9, 16, MAT.bone, 0, .7, .7); G.box(0, 4, 14, 4, 2, 3, MAT.gGreen); } },
  logs: { w: 36, d: 16, h: 14, hp: 24, hard: 1, fl: 1, rub: 'wood', draw() { for (const [y, z] of [[-5, 4], [5, 4], [0, 11]]) G.tube([-18, y, z], [18, y, z], 4.4, 4.4, MAT.wood, 7); } },
  spine: { w: 14, d: 14, h: 62, hp: 16, hard: 1, fl: 1, tree: 1, v: 3, draw(r, v) { const k = .85 + v * .14; G.tube([0, 0, 0], [0, 0, 14], 3, 2.6, MAT.wood, 6);[[9, 16, 18], [23, 13, 18], [37, 9, 20]].forEach(([z, a, h]) => { G.tube([0, 0, z * k], [0, 0, (z + h) * k], a * k, 1, MAT.pine, 8, 't'); G.tube([0, 0, (z + h * .35) * k], [0, 0, (z + h) * k], a * .8 * k, .6, MAT.snow, 8); }); } },
  ice: { w: 32, d: 24, h: 46, hp: 80, hard: 2, rub: 'ice', v: 2, draw(r, v) { const s = v ? 1 : -1; G.tube([0, 0, 0], [3 * s, 0, 48], 9, .5, MAT.ice, 5); G.tube([10 * s, 3, 0], [18 * s, 5, 28], 7, .5, MAT.ice, 5); G.tube([-9 * s, 4, 0], [-15 * s, 7, 32], 7, .5, MAT.ice, 5); G.box(0, 2, 0, 30, 20, 5, MAT.snow, 0, .6, .6); } },
  bunker: { w: 66, d: 46, h: 26, hp: 330, hard: 4, rub: 'conc', v: 2, draw(r, v) { G.box(0, 0, 0, 66, 46, 20, MAT.conc, 'p', .82, .78); G.box(0, 0, 20, 46, 28, 6, v ? MAT.snow : MAT.conc, 0, .85, .8); G.box(0, 20.5, 9, 34, 3, 4, MAT.dark); G.tube([20, -6, 20], [20, -6, 44], .9, .7, MAT.metal, 4); G.box(20, -6, 43, 2.4, 2.4, 2.4, MAT.gRed); G.box(-20, 4, 22, 10, 9, 7, MAT.metal, 'g'); } },
  dish: { w: 34, d: 30, h: 62, hp: 90, hard: 3, rub: 'rust', draw() { G.box(0, 0, 0, 30, 26, 14, MAT.slate, 'p'); G.tube([0, 0, 14], [0, 0, 40], 4, 3, MAT.metal, 6); G.tube([0, 0, 42], [5, 9, 50], 3, 17, MAT.conc, 10, 0, MAT.slate); G.limb([4, 7, 48], [9, 16, 58], 1.4, 1.4, MAT.metal); G.box(-9, 13, 4, 6, 1.6, 5, MAT.gBlue); } },
  srock: { w: 34, d: 26, h: 22, hp: 200, hard: 3, rub: 'rock', v: 3, draw(r, v) { G.box(0, 0, 0, 32, 24, 14 + v * 3, MAT.rock, 0, .6, .6); G.box(9, -3, 0, 14, 18, 20, MAT.rock, 0, .5, .5); G.box(0, 0, 12 + v * 3, 21, 15, 4, MAT.snow, 0, .7, .7); G.box(9, -3, 18, 9, 11, 4, MAT.snow, 0, .5, .5); } },
  palm: { w: 10, d: 10, h: 58, hp: 14, hard: 0, fl: 1, tree: 1, v: 2, draw(r, v) { const s = v ? 1 : -1, t = [8 * s, 0, 46]; G.limb([0, 0, 0], [3 * s, 0, 24], 4, 4, MAT.wood, 't', .8, .8); G.limb([3 * s, 0, 24], t, 3.4, 3.4, MAT.wood, 't', .8, .8); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .3, m = [t[0] + Math.cos(a) * 11, Math.sin(a) * 11, 51]; G.limb(t, m, 5, 1.6, MAT.palm); G.limb(m, [t[0] + Math.cos(a) * 22, Math.sin(a) * 22, 38], 5.4, 1.4, MAT.palm, 0, .2, 1); } } },
  trap: { w: 20, d: 18, h: 20, hp: 50, hard: 2, rub: 'rust', draw() { G.limb([-9, -6, 0], [9, 6, 20], 3.4, 3.4, MAT.rust); G.limb([9, -6, 0], [-9, 6, 20], 3.4, 3.4, MAT.rust); G.limb([0, 9, 1], [0, -8, 18], 3.4, 3.4, MAT.rust); } },
  crate: { w: 46, d: 22, h: 24, hp: 80, hard: 3, rub: 'rust', v: 3, draw(r, v) { G.box(0, 0, 0, 46, 22, 22, [MAT.red, MAT.blue, MAT.rust][v], 't'); G.box(0, 0, 22, 46, 22, 1.5, MAT.metal); } },
  srk: { w: 34, d: 26, h: 22, hp: 200, hard: 3, rub: 'rock', v: 3, draw(r, v) { G.box(0, 0, 0, 32, 24, 14 + v * 3, MAT.sandrock, 0, .6, .6); G.box(-9, 6, 0, 18, 15, 10, MAT.sandrock, 0, .7, .5); G.box(9, -3, 0, 14, 18, 20, MAT.sandrock, 0, .5, .5); } },
  hulk: { w: 128, d: 46, h: 60, hp: 520, hard: 4, rub: 'rust', draw() { G.box(0, 0, 0, 112, 42, 26, MAT.rust, 'p', 1.12, 1.05); G.box(-30, 0, 26, 38, 32, 18, MAT.slate, 'w'); G.box(-30, 0, 44, 28, 24, 10, MAT.slate, 'p'); G.tube([-42, 0, 54], [-46, 0, 76], 6, 5, MAT.red, 7, 0, MAT.dark); G.limb([28, 0, 26], [32, 0, 74], 3, 3, MAT.metal, 0, .5, .5); G.limb([30, 0, 48], [54, 0, 38], 2, 2, MAT.metal); G.box(10, 0, 26, 24, 26, 5, MAT.dark, 'g'); } },
  furnace: { w: 84, d: 58, h: 82, hp: 300, hard: 4, rub: 'rust', ex: 52, v: 2, draw(r, v) { const s = v ? -1 : 1; G.box(0, 0, 0, 84, 58, 10, MAT.conc, 'p'); G.tube([-16 * s, 0, 10], [-16 * s, 0, 62], 26, 20, MAT.rust, 10, 'p'); G.tube([-16 * s, 0, 62], [-16 * s, 0, 82], 16, 11, MAT.dark, 10, 0, MAT.gAmber); G.box(-16 * s, 24, 10, 16, 6, 16, MAT.dark, 'g'); G.box(-16 * s, 27, 12, 11, 2, 10, MAT.gAmber); G.box(24 * s, -4, 10, 28, 36, 26, MAT.brick, 'b'); G.tube([24 * s, -6, 36], [24 * s, -6, 74], 6, 5, MAT.brick, 8, 'b', MAT.dark); G.limb([20 * s, 6, 34], [-6 * s, 4, 52], 4, 4, MAT.metal); } },
  crucible: { w: 34, d: 30, h: 36, hp: 70, hard: 3, rub: 'rust', ex: 46, draw() { for (const x of [-15, 15]) { G.box(x, 0, 0, 4, 20, 5, MAT.dark); G.box(x, 0, 5, 3, 7, 22, MAT.metal); } G.tube([0, 0, 7], [0, 0, 30], 9, 14, MAT.dark, 10, 0, MAT.gAmber); G.tube([0, 0, 24], [0, 0, 27], 14.4, 14.6, MAT.rust, 10); G.limb([10, 9, 28], [11, 13, 8], 1.8, 1.4, MAT.gRed); } },
  pipes: { w: 46, d: 14, h: 18, hp: 60, hard: 2, rub: 'rust', v: 2, draw(r, v) { for (const [y, z, a] of [[-3, 5, 4], [4, 5, 4], [0, 13, 3.4]]) G.tube([-23, y, z], [23, y, z], a, a, v ? MAT.rust : MAT.metal, 8); for (const x of [-16, 16]) G.box(x, 0, 0, 4, 14, 17, MAT.dark); G.tube([0, 5, 8], [0, 10, 8], 4, 4, MAT.red, 8); } },
  coil: { w: 28, d: 22, h: 24, hp: 120, hard: 3, rub: 'rust', draw() { G.tube([-13, 0, 11], [13, 0, 11], 11.5, 11.5, MAT.metal, 12, 0, MAT.dark); for (const x of [-7, 7]) G.tube([x - 1.5, 0, 11], [x + 1.5, 0, 11], 12.2, 12.2, MAT.haz, 12); } },
  gantry: { w: 62, d: 20, h: 74, hp: 140, hard: 4, rub: 'rust', draw() { for (const x of [-26, 26]) { G.box(x, 0, 0, 10, 20, 4, MAT.conc); for (const y of [-7, 7]) G.limb([x, y, 4], [x, y * .4, 62], 2.4, 2.4, MAT.haz); G.limb([x, -7, 10], [x, 5, 40], 1.4, 1.4, MAT.rust); } G.box(0, 0, 60, 62, 8, 7, MAT.haz, 'h'); G.box(8, 0, 54, 12, 12, 7, MAT.dark); G.limb([8, 0, 54], [8, 0, 30], 1, 1, MAT.metal); G.box(8, 0, 25, 7, 5, 6, MAT.metal); } },
  stalk: { w: 12, d: 12, h: 52, hp: 14, hard: 0, tree: 1, v: 3, draw(r, v) { const s = v % 2 ? 1 : -1; G.limb([0, 0, 0], [4 * s, 0, 22], 4, 3, MAT.sinew); G.limb([4 * s, 0, 22], [-2 * s, 0, 40], 3, 2.4, MAT.flesh); ball(-2 * s, 0, 44, 6 + v, v === 2 ? MAT.gut : MAT.flesh); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + v; G.limb([-2 * s, 0, 46], [-2 * s + Math.cos(a) * 13, Math.sin(a) * 9, 38 + i * 3], 1.8, 1, MAT.gut); } } },
  blister: { w: 22, d: 18, h: 22, hp: 16, hard: 0, acid: 5, v: 2, draw(r, v) { ball(0, 0, 8, 10, MAT.sinew); ball(1, 1, 13, 8, MAT.gGreen); if (v) ball(-8, 4, 5, 5, MAT.gGreen); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; G.limb([Math.cos(a) * 7, Math.sin(a) * 6, 6], [Math.cos(a) * 13, Math.sin(a) * 10, 0], 2.4, 1.6, MAT.gut); } } },
  tusk: { w: 36, d: 26, h: 56, hp: 160, hard: 3, rub: 'bone', v: 2, draw(r, v) { const s = v ? 1 : -1; for (const [x, y, h, q] of [[-10, -3, 52, 8], [4, 4, 38, 7], [13, -5, 28, 6]]) { G.limb([x * s, y, 0], [(x + 5) * s, y, h * .55], q, q * .7, MAT.bone); G.limb([(x + 5) * s, y, h * .55], [(x - 3) * s, y, h], q * .7, 1, MAT.bone, 0, .4, .4); } ball(0, 0, 2, 13, MAT.sinew); } },
  gullet: { w: 66, d: 48, h: 40, hp: 260, hard: 4, rub: 'flesh', v: 2, draw(r, v) { ball(-14, -4, 12, 21, MAT.sinew); ball(14, -4, 10, 20, MAT.flesh); ball(0, 8, 9, 18, MAT.flesh); G.tube([0, -2, 22], [0, 1, 34], 14, 17, MAT.gut, 10, 0, MAT.dark); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; G.limb([Math.cos(a) * 15, Math.sin(a) * 14, 33], [Math.cos(a) * 9, Math.sin(a) * 8, 42], 2, .8, MAT.bone); } if (v) G.box(0, 0, 32, 8, 8, 2, MAT.gGreen); } },
  stack: { w: 30, d: 26, h: 56, hp: 110, hard: 3, rub: 'salt', v: 3, draw(r, v) { const s = v % 2 ? 1 : -1; G.tube([0, 0, 0], [2 * s, 0, 18], 15, 11, MAT.salt, 8); G.tube([2 * s, 0, 18], [-1 * s, 0, 36 + v * 5], 11, 7, MAT.salt, 7); G.tube([-1 * s, 0, 36 + v * 5], [1 * s, 0, 42 + v * 6], 10, 6, MAT.salt, 7); G.tube([11 * s, 7, 0], [11 * s, 7, 14], 7, 4, MAT.salt, 6); } },
  drift: { w: 40, d: 24, h: 12, hp: 40, hard: 1, rub: 'salt', v: 2, draw(r, v) { const s = v ? 1 : -1; G.box(0, 0, 0, 40, 24, 7, MAT.salt, 0, .7, .6); G.box(-6 * s, 1, 6, 20, 12, 5, MAT.salt, 0, .5, .5); G.box(12 * s, 4, 4, 12, 9, 5, MAT.salt, 0, .5, .5); } },
  bow: { w: 86, d: 44, h: 74, hp: 420, hard: 4, rub: 'rust', v: 2, draw(r, v) { const s = v ? -1 : 1; G.box(-8 * s, 0, 0, 62, 40, 30, MAT.rust, 'p', 1.14, 1.12); G.box(28 * s, 0, 0, 24, 26, 40, MAT.rust, 'p', 1.5, .8); G.box(-8 * s, 0, 30, 66, 40, 3, MAT.dark, 'g'); G.box(-26 * s, 0, 33, 20, 28, 16, MAT.salt, 'w'); G.limb([14 * s, 0, 33], [18 * s, 0, 72], 2.6, 1.6, MAT.metal); G.limb([16 * s, 0, 56], [-10 * s, 0, 47], 1.2, 1.2, MAT.metal); G.box(-8 * s, 0, 0, 80, 46, 5, MAT.salt, 0, .9, .85); } },
  anchor: { w: 28, d: 16, h: 34, hp: 60, hard: 2, rub: 'rust', v: 2, draw(r, v) { const s = v ? 1 : -1; G.limb([-4 * s, 0, 3], [6 * s, 0, 32], 2.4, 2, MAT.rust); G.limb([-1 * s, -7, 24], [9 * s, 7, 26], 1.6, 1.6, MAT.rust); G.limb([-4 * s, 0, 4], [-13 * s, 0, 14], 3, 1.4, MAT.rust); G.limb([-4 * s, 0, 4], [9 * s, 2, 8], 3, 1.4, MAT.rust); G.box(0, 0, 0, 26, 14, 4, MAT.salt, 0, .7, .7); } },
  module: { w: 78, d: 40, h: 36, hp: 340, hard: 4, rub: 'hull', v: 2, draw(r, v) { G.tube([-37, 0, 18], [37, 0, 18], 18, 18, MAT.hull, 12, 'p', MAT.dark); for (const x of [-26, 0, 26]) G.tube([x - 2, 0, 18], [x + 2, 0, 18], 19, 19, MAT.slate, 12); if (v) { G.box(12, 14, 14, 12, 8, 9, MAT.gAmber); G.box(-14, 0, 34, 18, 12, 4, MAT.dark, 'g'); } else { G.box(-12, 14, 12, 10, 9, 12, MAT.dark); G.tube([20, 0, 34], [20, 0, 42], 6, 6, MAT.metal, 8, 0, MAT.gRed); } for (const x of [-26, 26]) G.box(x, 0, 0, 10, 34, 6, MAT.dark); } },
  panel: { w: 60, d: 18, h: 44, hp: 60, hard: 2, rub: 'hull', v: 2, draw(r, v) { const s = v ? 1 : -1; G.box(0, 0, 0, 12, 14, 5, MAT.dark); G.limb([0, 0, 4], [0, 0, 24], 2.4, 2.4, MAT.metal); for (const x of [-20, 0, 20]) if (v || x < 20) G.box(x, 3, 14 + x * s * .15, 18, 4, 26, MAT.blue, 'g'); G.box(0, 2, 26, 58, 3, 2, MAT.metal); } },
  truss: { w: 54, d: 16, h: 34, hp: 90, hard: 3, rub: 'hull', v: 2, draw(r, v) { const s = v ? 1 : -1, z = x => 15 + x * s * .3; for (const y of [-6, 6]) for (const k of [-5, 5]) G.limb([-26, y, z(-26) + k], [26, y, z(26) + k], 1.6, 1.6, MAT.hull); for (let x = -26; x < 20; x += 13) { G.limb([x, 6, z(x) - 5], [x + 13, 6, z(x + 13) + 5], 1.2, 1.2, MAT.metal); G.limb([x, -6, z(x) + 5], [x, 6, z(x) + 5], 1.2, 1.2, MAT.metal); } G.box(-14 * s, 0, 0, 14, 12, 8, MAT.dark); } },
  oxy: { w: 24, d: 20, h: 26, hp: 20, hard: 1, rub: 'hull', ex: 54, draw() { G.box(0, 0, 0, 22, 18, 4, MAT.dark); for (const x of [-5.5, 5.5]) { G.tube([x, 0, 4], [x, 0, 20], 5.5, 5.5, MAT.blue, 9); G.tube([x, 0, 20], [x, 0, 24], 5.5, 2.4, MAT.bone, 9); } G.box(0, 6, 10, 20, 1.5, 3, MAT.haz, 'h'); } },
  capsule: { w: 32, d: 28, h: 30, hp: 100, hard: 3, rub: 'hull', v: 2, draw(r, v) { G.tube([0, 0, 0], [0, 0, 8], 16, 15, MAT.char, 10); G.tube([0, 0, 8], [2, 0, 27], 15, 6, MAT.hull, 10, 'p'); G.box(0, 12, 10, 9, 4, 8, v ? MAT.gAmber : MAT.dark); G.tube([2, 0, 27], [2, 0, 30], 4, 3, MAT.red, 8); } },
  toad: { w: 30, d: 26, h: 88, hp: 120, hard: 3, rub: 'cap', v: 3, draw(r, v) { const s = v % 2 ? 1 : -1, h = 52 + v * 8; G.tube([0, 0, 0], [0, 0, 10], 13, 8, MAT.bone, 9); G.tube([0, 0, 10], [3 * s, 0, h], 8, 6, MAT.bone, 8); G.tube([3 * s, 0, h - 5], [3 * s, 0, h], 15, 28, MAT.gTeal, 12); G.tube([3 * s, 0, h], [3 * s, 0, h + 9], 30, 21, MAT.cap, 12); G.tube([3 * s, 0, h + 9], [3 * s, 0, h + 15], 21, 7, MAT.cap, 12); for (const [x, y] of [[-10, 9], [9, 12], [2, -8], [16, -2]]) G.box(3 * s + x, y, h + 8, 5, 4, 3, MAT.gTeal); } },
  glowcap: { w: 14, d: 12, h: 26, hp: 10, hard: 0, tree: 1, v: 3, draw(r, v) { for (const [x, y, h, w] of [[[0, 0, 22, 7], [-7, 3, 12, 5]], [[1, 0, 16, 8], [8, 3, 10, 4], [-7, 2, 8, 4]], [[0, 0, 28, 6], [6, 3, 17, 5]]][v % 3]) { G.limb([x, y, 0], [x, y, h], 1.6, 1.3, MAT.bone); G.tube([x, y, h - 2], [x, y, h], w * .7, w, MAT.gTeal, 8); G.tube([x, y, h], [x, y, h + 4], w, w * .4, v === 1 ? MAT.fungus : MAT.cap, 8); } } },
  puffball: { w: 24, d: 20, h: 22, hp: 12, hard: 0, jam: 1, rub: 'cap', v: 2, draw(r, v) { ball(0, 0, 10, 11, MAT.fungus); ball(v ? 9 : -9, 4, 5, 6, MAT.fungus); G.tube([0, 0, 19], [0, 0, 22], 4, 2.4, MAT.gVio, 7); } },
  shelf: { w: 58, d: 40, h: 50, hp: 260, hard: 4, rub: 'rock', v: 2, draw(r, v) { const s = v ? 1 : -1; G.tube([0, 0, 0], [3 * s, 0, 30], 27, 19, MAT.slate, 8); G.tube([3 * s, 0, 30], [6 * s, 0, 46], 17, 8, MAT.slate, 7); G.tube([-19 * s, 8, 0], [-18 * s, 8, 18], 13, 8, MAT.slate, 7); for (const [x, y, z, w] of [[-9, 17, 12, 11], [9, 18, 22, 10], [-2, 14, 32, 9]]) { G.tube([x * s, y, z], [x * s, y, z + 2], w * .7, w, MAT.gTeal, 9); G.tube([x * s, y, z + 2], [x * s, y, z + 5], w, w * .6, MAT.cap, 9); } } },
  tower: { w: 26, d: 26, h: 72, hp: 70, hard: 3, fl: 1, rub: 'wood', draw() { for (const x of [-10, 10]) for (const y of [-10, 10]) G.limb([x * 1.2, y * 1.2, 0], [x * .8, y * .8, 48], 3, 3, MAT.wood); G.limb([-11, 11, 6], [9, 9, 42], 2, 2, MAT.wood); G.box(0, 0, 46, 28, 26, 14, MAT.wood, 'b'); G.box(0, 13, 53, 18, 1.6, 4, MAT.dark); G.tube([0, 0, 60], [0, 0, 72], 20, 1, MAT.rust, 4, 't'); } },
};
const propCache = {};
function propSprite(kind, v, broken) {
  const key = kind + v + broken + (propSprite.fine ? 'f' : ''); if (propCache[key]) return propCache[key];
  const p = PROPS[kind], pad = p.tree ? 26 : 12, w = p.w + pad * 2, h = Math.ceil(p.d + (p.h + 26) * .72 + pad), oy = h - p.d / 2 - pad / 2;
  G.begin(w, h, w / 2, oy); G.dmg(broken ? .5 : 0, v * 13 + 1); G.cut(broken === 2 ? p.h * .55 : 0); p.draw(0, v); G.cut(0); const cv = G.end(null); return propCache[key] = { cv: propSprite.fine ? Decks.finish(cv, .7) : cv, ox: w / 2, oy };
}
function rubbleSprite(kind) {
  const key = 'rub' + kind; if (propCache[key]) return propCache[key];
  const p = PROPS[kind], w = p.w + 24, h = p.d + 30; G.begin(w, h, w / 2, h - p.d / 2 - 8);
  if (p.tree && p.rub !== 'glass') { G.tube([0, 0, 0], [0, 0, 5], 3, 2.4, MAT.char, 5); G.limb([4, 2, 2], [p.h * .45, 5, 2], 3, 3, MAT.char); }
  else { const m = p.rub === 'glass' ? MAT.ice : MAT[p.rub] || MAT.rust, n = Math.min(46, p.w * p.d / 55 | 0); for (let i = 0; i < n; i++) { const a = hash(i, 1, p.w), b = hash(i, 2, p.w), c = hash(i, 3, p.w), s = 3 + c * 8; G.at(a * 6, (a - .5) * p.w * .92, (b - .5) * p.d * .9, 0); G.dmg(.5, i); G.box(0, 0, 0, s, s * .7, 2 + c * (p.h > 40 ? 9 : 5), i % 4 ? m : MAT.char, 0, .7, .7); } }
  return propCache[key] = { cv: G.end(null), ox: w / 2, oy: h - p.d / 2 - 8 };
}

// ---------- bitmap font: width, then five rows, base 32 ----------
const GL = { A: '469f99', B: '4e9e9e', C: '478887', D: '4e999e', E: '4f8e8f', F: '4f8e88', G: '478b97', H: '499f99', I: '111111', J: '411196', K: '49aca9', L: '48888f', M: '5hrlhh', N: '49db99', O: '469996', P: '4e9e88', Q: '4699b7', R: '4e9ea9', S: '47861e', T: '372222', U: '499996', V: '5hhha4', W: '5hhlrh', X: '499699', Y: '355222', Z: '4f168f', 0: '469996', 1: '326227', 2: '4e168f', 3: '4e161e', 4: '499f11', 5: '4f8e1e', 6: '468e96', 7: '4f1244', 8: '469696', 9: '469716', '.': '100001', ',': '200012', ':': '101010', '-': '300700', '+': '302720', '/': '311244', '%': '351245', '!': '111101', "'": '111000', '(': '212221', ')': '221112', '?': '361202', '>': '342124', '<': '312421' };
const txtCache = new Map();
function textW(s) { let w = 0; for (const c of String(s).toUpperCase()) w += c === ' ' ? 3 : (GL[c] ? +GL[c][0] : 0) + 1; return Math.max(1, w - 1); }
let EYE = null; const eyed = c => EYE?.[c] || c, eyedSet = o => Object.defineProperties({}, Object.fromEntries(Object.entries(o).map(([k, c]) => [k, { enumerable: true, get: () => eyed(c) }]))); // other signal colors, see comfort.js
// z and k: larger words in battle, z times the size on a canvas of k pixels to the unit (Comfort, Text size).
function text(ctx, s, x, y, col = '#d8ccb0', align = 0, shadow = true, z = 1, k = 1) {
  col = eyed(col); s = String(s).toUpperCase(); const key = col + s; let c = txtCache.get(key);
  if (!c) {
    if (txtCache.size > 600) txtCache.clear();
    c = mkCanvas(textW(s) + 1, 6); const g = c.getContext('2d');
    for (const p of shadow ? [['#0d0708', 1], [col, 0]] : [[col, 0]]) { g.fillStyle = p[0]; let X = 0; for (const ch of s) { const q = GL[ch]; if (!q) { X += 3; continue; } const w = +q[0]; for (let r = 0; r < 5; r++) { const b = parseInt(q[r + 1], 32); for (let k = 0; k < w; k++) if (b >> (w - 1 - k) & 1) g.fillRect(X + k + p[1], r + p[1], 1, 1); } X += w + 1; } }
    txtCache.set(key, c);
  }
  if (z !== 1) return ctx.drawImage(c, Math.round((x - (c.width - 1) * z * align) * k) / k, Math.round(y * k) / k, c.width * z, c.height * z);
  ctx.drawImage(c, Math.round(x - (c.width - 1) * align), Math.round(y));
}

// ---------- ground ----------
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function vnoise(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), f = x - xi, g = y - yi, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash(xi, yi, s), hash(xi + 1, yi, s), u), lerp(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), u), v); }
const GROUND = {
  city: ['#232127', '#2c2a30', '#36333a', '#413d43', '#4c474b'], road: ['#1a191e', '#201f24', '#26242a', '#2c2a30', '#333036'],
  forest: ['#1d2a1f', '#253423', '#2f3f28', '#3b4a2d', '#4c5534'], arctic: ['#8398aa', '#9db1c0', '#b4c5d1', '#c8d6de', '#dbe5e9'],
  waste: ['#6a3524', '#7c412b', '#8f4e33', '#a15e3e', '#b4714c'], mire: ['#20251c', '#292f22', '#343a29', '#404630', '#50553a'], bog: ['#141d17', '#19251b', '#203021', '#2a3c27', '#3f5533'],
  necro: ['#2b2830', '#36323b', '#423d47', '#4f4a54', '#5e5862'], pave: ['#57545c', '#625f67', '#6d6a71', '#79767c', '#87848a'],
  caldera: ['#1b1719', '#241e20', '#2e2728', '#3a3130', '#483c39'], crust: ['#2a1512', '#3c1a13', '#542214', '#742d15', '#9a3d17'], lava: ['#a83212', '#cc4814', '#e8691c', '#f7932e', '#ffcf62'],
  foundry: ['#25262b', '#2e2f35', '#383940', '#44454c', '#54555c'], hive: ['#2a1418', '#371a1e', '#462226', '#582c2e', '#6e3a38'], slime: ['#27301a', '#34411f', '#445525', '#5a6d2c', '#7f9440'], bile: ['#1f2a10', '#2f3f14', '#465c18', '#66821e', '#9ab83a'], salt: ['#8f8b80', '#a8a497', '#bfbbad', '#d2cebf', '#e6e2d4'], thin: ['#68797c', '#7f9294', '#94a8a8', '#a9bcba', '#c4d4d0'], brine: ['#1d3a40', '#28505a', '#356a72', '#4c8a90', '#a8d4d0'], orbit: ['#23272f', '#2f353f', '#3c434e', '#4b5360', '#69727f'], shoal: ['#0b0814', '#150f22', '#221834', '#352444', '#4e3452'], void: ['#020205', '#040409', '#07070e', '#3a4668', '#e8f0ff'], coolant: ['#14262e', '#1c3640', '#264854', '#356472', '#6ab0b8'], fungal: ['#11181b', '#182327', '#202e33', '#2a3d42', '#3a5458'], yard: ['#2a2420', '#352d27', '#41372f', '#4e4238', '#5f5144'], oil: ['#08080c', '#0d0d14', '#14141e', '#22222f', '#48465e'], glass: ['#16262a', '#1d3336', '#264244', '#315452', '#4a7a70'], grit: ['#5a5348', '#6a6254', '#7a7162', '#8a8172', '#9c9384'], glow: ['#0e2c30', '#14474a', '#1d6a68', '#35a092', '#8ae8c8'],
  pit: ['#060508', '#0b090d', '#121015', '#2a262c', '#48434a'], plank: ['#2f2a28', '#3f3935', '#524b45', '#665d55', '#7e7368'],
  beach: ['#8a6d4a', '#9c7f57', '#ae9166', '#bfa376', '#ceb488'], ice: ['#4c7488', '#5a869a', '#6b99ab', '#7dabba', '#98c1cb'],
  water: ['#182c38', '#1d3542', '#23404e', '#2b4d5b', '#38606c'], wet: ['#5d4a37', '#6a553f', '#776148', '#856d51', '#93795b'], mud: ['#2a2119', '#352a1f', '#403326', '#4b3d2d', '#584836'],
};
const GU = {}; for (const k in GROUND) GU[k] = GROUND[k].map(h => u32(...rgb(h)));
// Paints the terrain canvas; kind(x, y) returns [palette, bias] for a pixel.
function paintGround(w, h, kind, seed) {
  const c = mkCanvas(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), o = new Uint32Array(im.data.buffer);
  for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
    const n = vnoise(X / 46, y / 34, seed) * .5 + vnoise(X / 13, y / 9, seed + 1) * .32 + hash(X >> 1, y, seed) * .18;
    const k = kind(X, y, n), v = n * 5.4 - .6 + k[1] + BAY[(y & 3) * 4 + (X & 3)] / 16 - .5; o[y * w + X] = GU[k[0]][v < 0 ? 0 : v > 4 ? 4 : v | 0];
  }
  x.putImageData(im, 0, 0); return c;
}
