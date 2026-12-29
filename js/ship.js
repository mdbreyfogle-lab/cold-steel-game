// Cold Steel: the ship. It brings your mech down in a pod, picks it up again and has a bay to stand in between two missions of The Mercenary. Looks only, no battle knows about it.
// Ship.snap(B) keeps the battlefield as it stood at the end, Ship.field / lift / bay paint behind the pages of the same names (ui.js: V.field, V.aboard), Ship.drop(B, x, dt) is the landing (true when it is over).
const Ship = (() => {
  const INK = { hull: '#7d3a34', trim: '#c9a36a', fire: '#ff8a4a' }, mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const TOP = [[40, 52], [62, 20], [440, 20], [478, 34], [566, 56], [596, 92]], LOW = [[40, 162], [72, 196], [430, 196], [524, 178], [596, 108]], at = (P, x) => { for (let i = 1; i < P.length; i++) if (x <= P[i][0]) { const [a, b] = P[i - 1], [c, d] = P[i]; return Math.round(b + (d - b) * (x - a) / (c - a)); } return P.at(-1)[1]; };
  let hullCv = null, shadeCv = null, F = null, bayCv = null, bayK = '', T = 0;
  // The Drover from the side, 640 x 206. The bay doors are in the middle of its belly, at DOOR.
  const DOOR = 300;
  function hull() {
    if (hullCv) return hullCv; const c = hullCv = mkCanvas(640, 206), x = c.getContext('2d'), C = INK.hull, D = INK.trim, R = (a, b, w, h, q) => { x.fillStyle = q; x.fillRect(a | 0, b | 0, w | 0, h | 0); };
    for (let i = 0; i < 3; i++) { const y = 52 + i * 42; for (let q = 0; q < 26; q++) { const h = Math.round(20 * (1 - q / 26)); R(26 - q, y + 10 - h / 2, 1, h, mix(INK.fire, '#ffe0a0', 1 - q / 26)); } R(26, y - 2, 18, 24, '#2a2028'); R(26, y - 2, 18, 3, '#6a5a60'); }
    R(96, 8, 300, 12, mix(C, '#000000', .3)); for (let i = 0; i < 10; i++) { R(100 + i * 30, 0, 22, 16, i % 3 ? mix(D, '#000000', .35) : mix(C, '#ffffff', .12)); R(100 + i * 30, 0, 22, 2, '#ffffff44'); }
    for (let X = 40; X < 596; X++) { const a = at(TOP, X), b = at(LOW, X), h = b - a; R(X, a, 1, h, C); R(X, a, 1, 3, mix(C, '#ffffff', .38)); R(X, a + 3, 1, h * .16, mix(C, '#ffffff', .12)); R(X, a + h * .68, 1, h * .32, mix(C, '#000000', .28)); R(X, b - 6, 1, 6, mix(C, '#000000', .52)); if (X % 46 === 0) R(X, a + 3, 1, h - 6, mix(C, '#000000', .45)); if (h > 30 && X < 590) R(X, a + h * .3, 1, 5, D); }
    for (let i = 0; i < 90; i++) { const X = 60 + hash(i, 5) * 480 | 0, a = at(TOP, X), b = at(LOW, X); R(X, a + (b - a) * (.45 + hash(i, 6) * .4), 1 + hash(i, 7) * 2, 2 + hash(i, 8) * 7, '#2a141433'); }
    for (let i = 0; i < 9; i++) { R(112 + i * 33, 82, 14, 9, '#1a0d14'); R(113 + i * 33, 83, 12, 7, hash(i, 9) > .3 ? '#ffd58a' : '#5a3a34'); } R(466, 64, 52, 16, '#1a0d14'); for (let i = 0; i < 5; i++) R(468 + i * 10, 66, 8, 12, '#ffd58a');
    for (let q = 0; q < 34; q++) { const z = Math.max(2, 18 * (1 - q / 34)); R(590 + q, 100 - z / 2, 1, z, q % 7 ? '#8a7f86' : '#5a5058'); } R(DOOR - 46, 188, 92, 8, '#1a0d14'); R(DOOR - 46, 186, 92, 2, D); return c;
  }
  const shade = () => { if (shadeCv) return shadeCv; const c = shadeCv = mkCanvas(640, 206), x = c.getContext('2d'); x.drawImage(hull(), 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#0c0508'; x.fillRect(0, 0, 640, 206); return c; };
  const ell = (x, X, Y, a, b, c) => { x.fillStyle = c; x.beginPath(); x.ellipse(X, Y, a, b, 0, 0, TAU); x.fill(); }, wide = (W, H) => W > H * 1.05;
  // The mech standing in the bay, with the damage it came home with. The battle's sprite is 1 to 1, here it is twice the size.
  const stand = (ch, lo, pal, dmg) => mechSprite(null, ch, mounts(ch, lo), pal, { tk: lo.tk, leg: 1.1, torso: 1.1, armL: 0, armR: 0, phase: 0, stride: 0, dep: 0, crouch: 0, dmg, kick: [] });
  function snap(B) {
    F = null; const m = B.me, L = B.mechs, v3 = B.v3, one = B.fp; try {
      const W = B.lw, H = B.lh, c = mkCanvas(W, H), x = c.getContext('2d'); B.v3 = false; B.fp = null; B.spec = null; B.toasts = []; B.shake = 0; B.cam.x = m.x; B.cam.y = m.y - 12; const [hx, hy] = B.rim(); B.cam.x = clamp(B.cam.x, hx, MAPW - hx); B.cam.y = clamp(B.cam.y, hy, MAPH - hy); B.size(W, H); B.mechs = L.filter(q => q !== m || m.dead); B.draw(x);
      const s = m.dead ? null : B.sprite(m), k = s && mkCanvas(s.width, s.height); if (k) k.getContext('2d').drawImage(s, 0, 0);
      const f = { cv: c, W, H, X: m.x - B.ox, Y: m.y - B.oy, me: k, id: m.ch.id, dmg: m.dmgState(), lost: COMPS.filter(q => m.str[q] <= 0), hurt: 1 - COMPS.reduce((n, q) => n + m.arn[q] + m.str[q], 0) / COMPS.reduce((n, q) => n + m.arx[q] + m.stx[q], 0), dead: m.dead, t: 0, smoke: B.wrecks.map(w => [w.x - B.ox, w.y - B.oy]).filter(p => p[0] > -20 && p[0] < W + 20 && p[1] > -20 && p[1] < H + 40).slice(0, 8) }; F = f;
    } catch (e) { console.error(e); } B.mechs = L; B.v3 = v3; B.fp = one; return !!F;
  }
  const slip = H => wide(F.W, F.H) ? 0 : -Math.round(H * .24); // on a tall screen the page covers the lower half
  function field(x, W, H, dt, me = true) {
    x.fillStyle = '#0d0708'; x.fillRect(0, 0, W, H); if (!F) return; T += dt; const ox = (W - F.W) / 2 | 0, oy = ((H - F.H) / 2 | 0) + slip(H); x.drawImage(F.cv, ox, oy);
    for (const [i, p] of F.smoke.entries()) for (let j = 0; j < 7; j++) { const u = (T * .22 + j / 7 + hash(i, 3)) % 1, r = 3 + u * 9 | 0; x.globalAlpha = .4 * (1 - u); x.drawImage(puff('#2a2024', r), ox + p[0] - r + Math.sin(u * 5 + i) * 6 | 0, oy + p[1] - 6 - u * 60 - r | 0, r * 2, r * 2); } x.globalAlpha = 1;
    if (me && F.me) x.drawImage(F.me, ox + F.X - F.me.width / 2 | 0, oy + F.Y - F.me.height * .62 | 0); return [ox + F.X, oy + F.Y];
  }
  // The ship comes down over the field and takes the mech up on two cables. True when it is gone.
  function lift(x, W, H, dt) {
    if (!F || !F.me) return true; const a = F.t, t = F.t += dt, p = field(x, W, H, dt, false), ez = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, cue = (s, f) => { if (a < s && t >= s) f(); };
    cue(.05, () => Snd.play('flame', .5, .4)); cue(1.25, () => Snd.play('melee', .4, .6)); cue(2.75, () => Snd.play('crash', .35, .8)); const [X, Y] = p, hang = Math.min(74, Y * .42), away = ez((t - 2.9) / .9), top = -210 + ez(t / 1.1) * (hang + 14) - away * 120, belly = top + 196, up = ez((t - 1.4) / 1.4), y = Y - up * Math.max(0, Y - belly - F.me.height * .3) - away * 120;
    x.globalAlpha = .4 * ez(t / 1.1) * (1 - away); x.drawImage(shade(), X - DOOR | 0, Y - 60 | 0, 640, 130); x.globalAlpha = 1; if (t < 3) for (let i = 0; i < 26; i++) { const u = (t * 1.1 + hash(i, 1)) % 1, g = hash(i, 2) * TAU, r = 3 + u * 9 | 0; x.globalAlpha = .35 * (1 - u) * ez(t); x.drawImage(puff('#b09070', r), X + Math.cos(g) * (20 + u * 110) - r | 0, Y + Math.sin(g) * (8 + u * 46) - r | 0, r * 2, r * 2); } x.globalAlpha = 1;
    ell(x, X, Y, 24 * (1 - up * .6), 8 * (1 - up * .6), '#0008'); x.fillStyle = '#ffe2a8'; x.globalAlpha = .1 * ez(t) * (1 - away); x.beginPath(); x.moveTo(X - 30, belly); x.lineTo(X + 30, belly); x.lineTo(X + 62, Y + 12); x.lineTo(X - 62, Y + 12); x.fill(); x.globalAlpha = 1;
    const hook = belly + (y - F.me.height * .3 - belly) * ez((t - .9) / .4); if (t > .9) for (const k of [-9, 8]) { x.fillStyle = '#1a0d10'; x.fillRect(X + k | 0, belly | 0, 2, Math.max(0, hook - belly) | 0); x.fillStyle = '#c9a36a'; x.fillRect(X + k - 1 | 0, hook - 2 | 0, 4, 4); }
    x.drawImage(F.me, X - F.me.width / 2 + Math.sin(t * 5) * up * (1 - up) * 8 | 0, y - F.me.height * .62 | 0); x.drawImage(hull(), X - DOOR | 0, top | 0); const k = ez((t - 3.1) / .7); if (k) { x.fillStyle = `rgba(13,7,8,${k})`; x.fillRect(0, 0, W, H); } return t > 3.9;
  }
  const PLANET = { waste: '#a8583c', city: '#5c5a66', forest: '#4f6a48', beach: '#5a8a98', arctic: '#b8ccd8', foundry: '#8a4a2c', mire: '#66683c', necro: '#6a5a6a', caldera: '#a03a24', hive: '#7a6a2c', salt: '#c8bca0', fungal: '#4a7a78', orbit: '#4a4a68', yard: '#5a4a48', glass: '#6a9a8a' };
  function hold(W, H, biome) {
    const k = [W, H, biome].join(); if (k === bayK) return bayCv; bayK = k; const c = bayCv = mkCanvas(W, H), x = c.getContext('2d'), R = (a, b, w, h, q) => { x.fillStyle = q; x.fillRect(a | 0, b | 0, w | 0, h | 0); }, L = wide(W, H), fl = L ? H * .8 | 0 : H * .36 | 0, cx = L ? W * .32 | 0 : W / 2 | 0;
    for (let j = 0; j * 26 < fl; j++) for (let i = -1; i * 44 < W; i++) { const X = i * 44 + (j % 2 ? 22 : 0), v = hash(i + 1, j, 4); R(X, j * 26, 44, 26, ['#3a2a30', '#3f2e33', '#35262c'][v * 3 | 0]); R(X, j * 26, 44, 1, '#ffffff12'); R(X, j * 26, 1, 26, '#00000055'); R(X + 3, j * 26 + 3, 1, 1, '#8a7468'); R(X + 40, j * 26 + 3, 1, 1, '#8a7468'); if (v > .82) R(X + 12, j * 26 + 8, 2, 14, '#5a3424'); }
    const ww = L ? Math.min(W * .56, 250) | 0 : Math.min(W - 24, 220), wh = Math.min(fl * .62, 130) | 0, wx = cx - ww / 2 | 0, wy = Math.max(L ? 14 : 34, fl * .12) | 0; R(wx - 5, wy - 5, ww + 10, wh + 10, '#17101a'); R(wx - 5, wy - 5, ww + 10, 2, '#8a7468'); x.save(); x.beginPath(); x.rect(wx, wy, ww, wh); x.clip(); R(wx, wy, ww, wh, '#0a0610'); for (let i = 0; i < 90; i++) R(wx + hash(i, 1) * ww, wy + hash(i, 2) * wh, 1, 1, ['#5a3f50', '#8a6a74', '#e8d0b8'][hash(i, 3) * 3 | 0]);
    const P = PLANET[biome] || '#8a5a4a', r = wh * .9, px = wx + ww * .8, py = wy + wh * 1.12; ell(x, px, py, r + 3, r + 3, mix(P, '#0a0610', .7)); ell(x, px, py, r, r, mix(P, '#000000', .3)); x.save(); x.beginPath(); x.arc(px, py, r, 0, TAU); x.clip(); ell(x, px - r * .16, py - r * .13, r * .95, r * .95, P); for (let i = 0; i < 16; i++) { const a = r * (.1 + hash(i, 5) * .28); ell(x, px - r + hash(i, 6) * r * 1.7, py - r + hash(i, 7) * r, a, a * .3, mix(P, i % 2 ? '#ffffff' : '#000000', .16)); } x.restore(); x.restore(); for (let i = 1; i < 4; i++) { R(wx + ww * i / 4 - 2, wy, 4, wh, '#241820'); R(wx + ww * i / 4 - 2, wy, 1, wh, '#6a5a60'); }
    R(0, fl, W, H - fl, '#2a1c20'); for (let i = 0; i < 14; i++) { const u = i / 14, y = fl + u * u * (H - fl); R(0, y, W, 1, '#00000050'); R(0, y + 1, W, 1, '#ffffff0c'); } for (let i = -9; i < 10; i++) { x.strokeStyle = '#00000040'; x.beginPath(); x.moveTo(cx + i * 40, fl); x.lineTo(cx + i * 92, H); x.stroke(); } R(0, fl - 4, W, 4, '#17101a'); R(0, fl - 5, W, 1, '#8a7468');
    for (const s of [-1, 1]) { const X = cx + s * 78 - 4; R(X, 0, 9, fl + 16, '#5a4a48'); R(X, 0, 2, fl + 16, '#8a7a70'); R(X + 7, 0, 2, fl + 16, '#2a2028'); for (let j = 0; j < fl; j += 18) R(X + 2, j, 5, 2, '#33262a'); R(X - 5, fl + 12, 19, 6, '#3a2c30'); } for (let i = 0; i < 20; i++) R(cx - 82 + i * 8.6, 7, 5, 5, i % 2 ? '#c8a050' : '#241820');
    for (const [a, w, h, q] of [[-122, 26, 20, '#6a4a30'], [-116, 18, 14, '#7a3a30'], [100, 30, 24, '#4a5a48'], [134, 20, 16, '#6a4a30']]) { const Y = fl + 14 - h - (w === 18 ? 20 : 0); R(cx + a, Y, w, h, q); R(cx + a, Y, w, 2, '#ffffff33'); R(cx + a, Y + h - 3, w, 3, '#00000044'); R(cx + a + w / 2 - 1, Y, 2, h, '#00000033'); }
    ell(x, cx, fl + 20, 72, 15, '#17101a'); ell(x, cx, fl + 18, 70, 14, '#5a4a48'); ell(x, cx, fl + 18, 58, 11, '#33262c'); bayCv.at = [cx, fl]; return c;
  }
  // o: ch, lo, pal, dmg, biome (where the ship lies now).
  let meCv = null, meK = '', sparks = [];
  function bay(x, W, H, dt, o) {
    T += dt; const c = hold(W, H, o.biome), [cx, fl] = c.at, k = o.ch.id + JSON.stringify([o.lo, o.pal, o.dmg]); if (k !== meK) { meK = k; meCv = stand(o.ch, o.lo, o.pal, o.dmg); } x.drawImage(c, 0, 0); const z = Math.min(2, Math.max(1, (fl - 6) / (meCv.height * .55) | 0)), w = meCv.width * z, h = meCv.height * z, was = x.imageSmoothingEnabled; x.imageSmoothingEnabled = false; ell(x, cx, fl + 17, 44, 8, '#0007'); x.drawImage(meCv, cx - w / 2 | 0, fl + 18 - h * .62 | 0, w, h); x.imageSmoothingEnabled = was;
    x.globalCompositeOperation = 'lighter'; const g = .1 + .015 * Math.sin(T * 9) * (hash(T * 3 | 0) > .8); for (const X of [cx - 40, cx + 40]) { x.fillStyle = `rgba(255,214,150,${g})`; x.beginPath(); x.moveTo(X - 7, 0); x.lineTo(X + 7, 0); x.lineTo(X + 44, fl + 24); x.lineTo(X - 44, fl + 24); x.fill(); }
    if (o.fix && (T % 3.1) < 1.3 && Math.random() < dt * 26) sparks.push([cx + o.fix * 20, fl - 24, (Math.random() - .5) * 70, -Math.random() * 60, .5]); if (o.fix && (T % 3.1) < 1.3) ell(x, cx + o.fix * 20, fl - 24, 3 + Math.random() * 5, 3 + Math.random() * 5, '#9ad0ff88'); for (const s of sparks) { s[0] += s[2] * dt; s[1] += s[3] * dt; s[3] += 190 * dt; s[4] -= dt; x.fillStyle = '#ffd890'; x.fillRect(s[0] | 0, s[1] | 0, 1, 1); } sparks = sparks.filter(s => s[4] > 0); x.globalCompositeOperation = 'source-over';
  }
  // ---------- the landing ----------
  const END = 2.7;
  function shell(x, X, Y, w, h, o) {
    const R = (a, b, c, d, q) => { x.fillStyle = q; x.fillRect(X + a | 0, Y + b | 0, c | 0, d | 0); }, C = INK.hull, D = INK.trim, u = w / 2; if (o < 1) { const t = -h + o * h * .8, v = h * (1 - o * .85) - 5; R(-u, t, w, v, C); R(-u, t, w * .2, v, mix(C, '#ffffff', .22)); R(u - w * .24, t, w * .24, v, mix(C, '#000000', .35)); R(-1, t, 1, v, '#0005'); if (!o) { for (let q = 0; q < 12; q++) R(-u + q * u / 14, -h - q, w - q * u / 7, 1, mix(C, '#ffffff', .3 - q * .02)); R(-u, -h * .34, w, 4, D); R(-u, -h * .34 + 4, w, 1, '#0006'); for (let i = 0; i < 3; i++) R(-6 + i * 5, -h * .72, 3, 12, D); } }
    else for (const s of [-1, 1]) { const a = s < 0 ? -u - h * .4 : u; R(a, -8, h * .4, 9, C); R(a, -8, h * .4, 2, mix(C, '#ffffff', .3)); R(a, 0, h * .4, 2, '#0006'); } R(-u - 3, -5, w + 6, 7, '#33262a'); R(-u - 3, -5, w + 6, 1, '#8a7468');
  }
  function drop(B, x, dt) {
    const D = B.drop, m = B.me, W = B.lw, H = B.lh, a = D.t, t = D.t += dt, cue = (s, f) => { if (a < s && t >= s) f(); }, L = B.mechs, sh = B.shake; cue(.05, () => Snd.play('flame', .45, .4)); cue(.75, () => Snd.play('miss', .6, .6)); cue(1.4, () => { Snd.play('boom', .8, .6); B.shake = Math.max(B.shake, 6); }); cue(1.95, () => Snd.play('crash', .45, .9)); if (t > 1.4) B.shake = Math.max(0, B.shake - dt * 7);
    if (t < 1.95) B.mechs = L.filter(q => q !== m); try { B.draw(x); } finally { B.mechs = L; } if (t < 1.4 || t > 2.3) B.shake = sh;
    const dark = q => { x.fillStyle = `rgba(13,7,8,${q})`; x.fillRect(0, 0, W, H); }; if (B.fp) { const o = clamp((t - 1.5) / .8, 0, 1), y = Math.round(H / 2 * (1 - o * o)); for (const s of [0, 1]) { x.fillStyle = '#2a1c20'; x.fillRect(0, s ? H - y : 0, W, y); x.fillStyle = INK.trim; if (y) x.fillRect(0, s ? H - y : y - 3, W, 3); } if (t < 1.4) { x.fillStyle = '#ff8a4a'; x.globalAlpha = .1 + .08 * Math.sin(t * 40); x.fillRect(0, 0, W, H); x.globalAlpha = 1; } }
    else {
      const [X, Y] = B.scr(m.x, m.y, 0), z = B.zoom && B.v3 ? 1 : 1, w = Math.max(38, m.r * 2.5) * z, h = Math.max(62, m.hgt * 1.15 + 18) * z, f = (t - .7) / .7; if (t < 1.5) { x.globalAlpha = .42; x.drawImage(shade(), -430 + t * (W + 460) / 1.5 | 0, Y - 110 | 0, 420, 135); x.globalAlpha = 1; }
      if (f > 0 && f < 1) { ell(x, X, Y, 12 + f * w * .5, 5 + f * w * .18, `rgba(10,5,8,${.15 + f * .45})`); const y = Y - (1 - f) * (H * .9 + 120); for (let i = 0; i < 26; i++) { const q = w * .44 - i * .6; if (q < 1) break; x.globalAlpha = 1 - i / 28; x.fillStyle = ['#ffdf9a', '#ff8a4a', '#c8553a'][i % 3]; x.fillRect(X - q / 2 + Math.sin(i * 7 + t * 60) * 3 | 0, y - h - 12 - i * 7 | 0, q | 0, 8); } x.globalAlpha = 1; shell(x, X, y, w, h, 0); }
      if (t >= 1.4) { const q = t - 1.4, o = clamp((q - .3) / .3, 0, 1); if (o < 1) shell(x, X, Y + 3, w, h, o); for (let i = 0; i < 40; i++) { const g = hash(i, 1) * TAU, l = (26 + hash(i, 2) * 90) * Math.min(1, q * 2.4), r = (5 + hash(i, 3) * 9) * Math.max(0, 1 - q / 1.25) | 0; if (r > 0) { x.globalAlpha = .7 * (1 - q / 1.3); x.drawImage(puff(i % 2 ? '#b08a68' : '#d0ac84', r), X + Math.cos(g) * l - r | 0, Y + Math.sin(g) * l * .45 - q * 16 - r | 0, r * 2, r * 2); } } x.globalAlpha = 1; }
      if (t >= 2 && !D.mark) { D.mark = true; const g = B.gx, P = (a, b, c, d, q) => { g.fillStyle = q; g.fillRect(m.x + a | 0, m.y + b | 0, c | 0, d | 0); }, u = w / 2, C = mix(INK.hull, '#000000', .25); P(-u - 5, -5, w + 10, 13, '#1a0d1088'); P(-u - 1, -3, w + 2, 9, '#33262a'); P(-u - 1, -3, w + 2, 1, '#8a7468'); for (const s of [-1, 1]) { const A = s < 0 ? -u - h * .4 - 1 : u + 1; P(A, -3, h * .4, 10, C); P(A, -3, h * .4, 1, mix(C, '#ffffff', .35)); P(A, 6, h * .4, 2, '#1a0d1099'); } }
    }
    if (t < .35) dark(1 - t / .35); if (D.n && t < 2.4) { x.globalAlpha = clamp((2.4 - t) * 3, 0, 1); text(x, D.n, (W - textW(D.n)) / 2 | 0, H * .2 | 0, '#f0c876'); if (D.s) text(x, D.s, (W - textW(D.s)) / 2 | 0, (H * .2 | 0) + 11, '#d8ccb0'); x.globalAlpha = 1; } return t >= END;
  }
  // ---------- what they say ----------
  // One entry per finished mission of The Mercenary: the first words aboard.
  const TALK = [
    [['Quill', 'Three wrecks, one pilot, no paperwork. You are Drume\'s favourite person until payday.'], ['Drume', 'Vermin cost me more in ammunition than in wages. Do carry on.']],
    [['Quill', 'We have a passenger. Wren says the Crutch can stay on the beach.'], ['Old Wren', 'You could have fired. I want you to know I noticed.']],
    [['Quill', 'The Templar is in the yard with your name on it. Look at the hull before you look at the bill.'], ['Drume', 'Sorrel taught that machine to kneel. Teach it something useful.']],
    [['Quill', 'It is in the forward hold, under canvas. Nobody walks past it twice.'], ['Drume', 'The manifest is correct. Stop asking about the manifest.']],
    [['Quill', 'Ashlock said a name before the end. I wrote it down, then I burned the page.'], ['Old Wren', 'They told us it was about the pay. It was never about the pay.']],
    [['Quill', 'You have my map. Do not tell me whether you have opened it.'], ['Drume', 'You broke something that belonged to me. We will settle accounts at the yard.']],
    [['Old Wren', 'First time I have been aboard with the lights on. It is smaller than I thought.'], ['Quill', 'This was Drume\'s boat. Nobody has come to ask for it back.']],
    [['Quill', 'Orsk Vane signed for it in ink that was not dry. I went to that funeral.'], ['Old Wren', 'We all did. I carried a corner.']],
    [['Quill', 'I have played it forty times. It is Vane, and it is not a recording.'], ['Old Wren', 'Turn it off, or finish the sentence.']],
    [['Old Wren', 'I saluted. I know what it was. I saluted anyway.'], ['Quill', 'The signal is south now, and it is louder.']],
    [['Quill', 'It was going to say something. I had the pencil ready.'], ['Old Wren', 'It can stay almost said. Eat something.']],
    [['Quill', 'It is asleep in bay two. It is not allowed in bay two.'], ['Old Wren', 'It followed me to the galley and back. Politely.']],
    [['Old Wren', 'Nineteen helmets. I counted them twice, and then I counted us.'], ['Quill', 'Nobody walks last in a line on this ship from now on.']],
    [['Quill', 'The boats are past the bar. Somebody on the last one waved a lamp at us.'], ['Old Wren', 'The bird is still behind us. Same distance.']],
    [['Quill', 'Forty radios, all tuned to you. I would like to change your frequency.'], ['Old Wren', 'Keeping them out. All that time it was on our side of the door.']],
    [['Quill', 'I matched the brands to the calendar and ran out of calendar.'], ['Old Wren', 'Then we were the ones who came through. Think about that on your own time.']],
    [['Quill', 'It is quiet. I keep checking whether the radio is broken.'], ['Old Wren', 'Sit down, {n}. Nobody has ever had a day off on this boat. Somebody should start.']],
  ];
  const LOST = { HD: 'Mind your head next time. We are out of cockpits.', CT: 'I can see through it.', LA: 'You left an arm down there.', RA: 'You left an arm down there.', LT: 'Half your side is still on the ground.', RT: 'Half your side is still on the ground.', LL: 'You came up on one leg. I have never seen the cables do that.', RL: 'You came up on one leg. I have never seen the cables do that.' };
  // st: missions done, win: how the last one went (null: just looking in).
  function talk(st, win) {
    const L = win === false ? [['Quill', ['We found the cockpit. We always find the cockpit.', 'The crawler got to you first. I told the crew to look away while you climbed out.', 'You are in one piece. The mech was in rather more.'][Math.random() * 3 | 0]]] : st ? TALK[Math.min(st, TALK.length) - 1].map(q => [...q]) : [['Quill', 'That hook is yours, and the machine on it. The rest of the bay belongs to Drume.']];
    if (win && F) { const k = F.lost.find(c => LOST[c]); L.push(['Quill', k ? LOST[k] : F.hurt < .06 ? 'Not a scratch on you. I am almost disappointed.' : F.hurt > .45 ? 'Do not lean on anything until the welders are done.' : 'The welders are on it. It will be ready when you are.']); } return L;
  }
  return { snap, field, lift, bay, drop, talk, TALK, get last() { return F; }, forget() { F = null; } };
})();
