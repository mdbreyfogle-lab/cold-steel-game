// Cold Steel: opening cutscene. A small perspective camera over a noise-textured plain; every mech and skull is the game's own model, rendered at the camera's angle.
// World: x right, z away from the viewer, y up, in model units. The hero stands at 0,0. ui.js owns the overlay (#intro), the title card and skipping.
const Intro = (() => {
  const LAND = 5.4, CARD = 20.6, END = 25.4, STEP = .95, FACE = -.35, MX = 23, MZ = -12;
  // Camera: time, x, height, distance in front of z = 0, horizon as a share of the screen.
  const CAM = [[0, -250, 8, 62, .5], [4.3, MX - 4, 11, 52, .44], [7.4, MX + 2, 13, 50, .46], [10.8, 92, 58, 215, .36], [15.5, 80, 52, 200, .37], [18, 34, 40, 165, .4], [21, 30, 46, 185, .42]];
  const FOES = [['templar', 168, 34, 0, 11.7], ['bastion', 205, 118, 1, 14.1], ['harrow', 236, 10, 2, 0], ['mortis', 150, 150, 1, 0]];
  const RAMP = ['#140a0b', '#22110f', '#351a15', '#4c261a', '#683521', '#874828', '#a65e38'], SKY = ['#140a10', '#200c12', '#371116', '#561a19', '#7a281c', '#a04224', '#c46a32'];
  const ez = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, rnd = (a, b) => a + Math.random() * (b - a);
  let t, W, H, f, port, cam, ev, parts, bolts, shots, shake, flash, bones, mound, props, wind, poles, hero, foes, noise, sky, hills, skulls = {}, heroCv, gnd;
  const col = h => { const [r, g, b] = rgb(h); return u32(r, g, b); };

  // ----- models -----
  function skullSprite(v, s) {
    const k = v + ':' + s; if (skulls[k]) return skulls[k]; const n = Math.ceil(s * 9) + 4; G.begin(n, n, n / 2, n - 3, { q: .3, k: .95, s }); G.at([1.57, 1.1, 2.1, .5, 2.7][v % 5], 0, 0, 0); const B = MAT.bone, D = MAT.char;
    G.tube([0, 0, 2.2], [0, 0, 4.2], 1.9, 2.8, B, 9); G.tube([0, 0, 4.2], [-.2, 0, 6], 2.8, 2.4, B, 9); G.tube([-.2, 0, 6], [-.4, 0, 7], 2.4, 1.1, B, 9);
    G.box(1.5, 0, 1.1, 2, 2.8, 1.7, B); if (v < 5) G.box(1.2, 0, 0, 2, 2.4, 1, B); for (const y of [-1, 1]) G.box(2.6, y * 1.2, 3.3, 1, 1.5, 1.6, D); G.box(2.7, 0, 2.5, .7, .7, .9, D); for (const y of [-.8, 0, .8]) G.box(2.5, y, 1, .3, .25, 1, D); if (v % 3 === 1) { G.box(-.6, 1, 6.2, 1.6, 1, .9, D); }
    return skulls[k] = G.end();
  }
  const skull = (x, v, X, Y, s, flip) => { if (s < .28) return; const q = [.5, 1, 2, 3, 4.5, 6.5, 9, 13].find(a => a >= s * .92) || 13, c = skullSprite(v, q), n = c.width * s / q; if (X + n < 0 || X - n > W || Y - n > H) return; if (flip) { x.save(); x.translate(X, Y - n * .42); x.rotate(flip); x.drawImage(c, -n / 2 | 0, -n / 2 | 0, Math.round(n), Math.round(n)); x.restore(); } else x.drawImage(c, X - n / 2 | 0, Y - n * .93 | 0, Math.round(n), Math.round(n)); };
  const ribs = k => skulls[k] ||= (() => { const p = PROPS[k], s = k === 'ribs' ? 2 : 1.6, w = Math.min(400, (p.w + 26) * s | 0), h = Math.min(400, (p.h + p.d * .4 + 20) * s | 0); G.begin(w, h, w / 2, h - (p.d * .15 + 6) * s, { q: .28, k: .96, s }); p.draw((i, j = 0) => hash(i, j, 5), 0); const c = G.end(); c.s = s; c.o = (p.d * .15 + 6); return c; })();

  function reset() {
    t = 0; parts = []; bolts = []; shots = {}; shake = flash = 0; ev = new Set; W = H = 0; hero = { ch: CHASSIS.cathedral, lo: stock('cathedral'), pal: palOf('#6a2320', '#a8874c', 'gAmber'), dmg: {}, hit: 0 }; hero.mts = mounts(hero.ch, hero.lo); heroCv = null;
    foes = FOES.map(([id, x, z, p, die], i) => ({ ch: CHASSIS[id], mts: mounts(CHASSIS[id], stock(id)), pal: ENEMY_PAL[p % ENEMY_PAL.length], x0: x, z0: z, die, i, dmg: {}, next: 9.2 + i * .35 }));
    bones = []; for (let i = 0; i < 620; i++) { const x = hash(i, 1) * 780 - 380, z = hash(i, 2) ** 1.3 * 460 - 205; if (Math.hypot(x - MX, (z - MZ) * 1.2) < 24) continue; bones.push({ x, z, y: 0, v: i % 10, r: hash(i, 3) > .8 ? hash(i, 4) * 5 - 2.5 : 0, k: .7 + hash(i, 5) * .7 }); }
    mound = []; for (let l = 0; l < 5; l++) { const R = 17 - l * 3.7, n = [30, 22, 14, 7, 2][l]; for (let i = 0; i < n; i++) { const a = i / n * TAU + l, q = R * Math.sqrt(hash(i, l, 7) * .6 + .4); mound.push({ x: MX + Math.cos(a) * q, z: MZ + Math.sin(a) * q * .75, y: l * 4, v: (i * 3 + l) % 10, r: hash(i, l, 9) > .7 ? hash(i, l, 8) * 4 - 2 : 0, k: 1 }); } }
    props = [['ribs', -190, 40], ['ribs', -70, 95], ['ribs', -110, -60], ['derrick', -120, 210], ['obelisk', 60, 235], ['ribs', 300, 60], ['derrick', 270, 250], ['obelisk', -290, 160]].map(([k, x, z]) => ({ k, x, z }));
    poles = [[-215, 22], [-140, -16], [-48, 30], [66, 62], [-20, 150], [255, 90]].map(([x, z], i) => ({ x, z, h: 26 + i % 3 * 7, i })); wind = Array.from({ length: 46 }, (_, i) => ({ x: hash(i, 21), y: hash(i, 22), d: .35 + hash(i, 23) }));
  }
  function size(w, h) {
    W = w; H = h; port = h > w; f = port ? w * 1.3 : h * 1.12; gnd = null; if (!noise) { noise = new Float32Array(65536); for (let i = 0; i < 65536; i++) noise[i] = vnoise((i & 255) / 9, (i >> 8) / 9, 5) * .65 + hash(i, 6) * .35; }
    const sh = Math.ceil(h * .62); sky = mkCanvas(w, sh); const x = sky.getContext('2d'), im = x.createImageData(w, sh), o = new Uint32Array(im.data.buffer), C = SKY.map(col); for (let y = 0; y < sh; y++) for (let X = 0; X < w; X++) { const u = y / sh, n = vnoise(X / 90 + y / 40, y / 11, 3) * 1.5, g = Math.max(0, 1 - Math.hypot((X - w * .7) / w * 1.3, (y - sh) / sh)); o[y * w + X] = C[clamp(u * u * 4 + g * 2.6 - n + .5 + (BAY[(y & 3) * 4 + (X & 3)] / 16 - .5), 0, 6) | 0]; } x.putImageData(im, 0, 0);
    hills = [['#4a1a1a', .11, 46, 1], ['#2a1014', .2, 30, 2]].map(([c, par, hh, s]) => { const cv = mkCanvas(w * 2, 90), q = cv.getContext('2d'); q.fillStyle = c; for (let X = 0; X < w * 2; X++) { const m = vnoise(X / 52, s, 8), y = Math.max(m > .62 ? hh * .95 : 0, m * hh * .8) + vnoise(X / 7, s, 9) * 4 | 0; q.fillRect(X, 90 - y, 1, y); } for (let i = 0; i < 9; i++) { const X = hash(i, s, 11) * w * 2 | 0, a = 26 + hash(i, s, 12) * 42 | 0, b = 5 + hash(i, s, 13) * 9 | 0; q.fillRect(X, 90 - a, b, a); for (let k = 0; k < b * 2; k++) q.fillRect(X + k / 4 | 0, 90 - a - k, Math.max(1, b - k / 2 | 0), 1); } return { cv, par }; });
  }
  function camera() { let i = 0; while (i < CAM.length - 2 && t > CAM[i + 1][0]) i++; const a = CAM[i], b = CAM[i + 1], u = ez((t - a[0]) / (b[0] - a[0])), L = k => a[k] + (b[k] - a[k]) * u; const wide = clamp((L(3) - 60) / 140, 0, 1); cam = { x: L(1) - (port ? wide * 26 : 0), h: L(2) * (port ? 1 + wide * .5 : 1), z: -L(3) * (port ? 1 + wide * .22 : 1), hor: H * (L(4) + (port ? .06 : 0)) }; if (shake > .3) { cam.sx = rnd(-shake, shake); cam.sy = rnd(-shake, shake); } else cam.sx = cam.sy = 0; }
  const P = (x, y, z) => { const d = z - cam.z, s = f / d; return d < 9 ? null : [W / 2 + (x - cam.x) * s + cam.sx, cam.hor + (cam.h - y) * s + cam.sy, s]; };
  const fx = m => port ? m.x0 * .62 : m.x0;

  // ----- effects -----
  const part = (k, x, y, z, vx, vy, vz, l, r, c, g = 0) => { if (parts.length < 420) parts.push({ k, x, y, z, vx, vy, vz, l, t: 0, r, c, g }); };
  function boom(x, y, z, r) { for (let i = 0; i < 9 + r; i++) { const a = rnd(0, TAU), v = rnd(.2, 1) * r * 1.6; part('fire', x + rnd(-r, r) * .3, y + rnd(-r, r) * .3, z - 2, Math.cos(a) * v, Math.sin(a) * v + r * .5, 0, rnd(.3, .8), rnd(.35, .8) * r); } for (let i = 0; i < r * .7; i++) part('smoke', x + rnd(-r, r) * .5, y + rnd(0, r), z, rnd(4, 22), rnd(8, 26), 0, rnd(1.2, 2.6), rnd(.3, .6) * r); for (let i = 0; i < r; i++) part('bit', x, y, z, rnd(-70, 70), rnd(20, 90), rnd(-30, 10), rnd(.6, 1.4), 1.4, Math.random() < .5 ? '#ffb850' : '#5a5458', 110); flash = Math.max(flash, r / 80); shake = Math.max(shake, r / 5); Snd.play('boom', .8, clamp(r / 16, .7, 2.2)); }
  const dust = (x, z, n, s) => { for (let i = 0; i < n; i++) part('dust', x + rnd(-14, 14), rnd(0, 3), z + rnd(-8, 8), rnd(-s, s) + 8, rnd(2, s * .6), 0, rnd(.6, 1.7), rnd(2.5, 6)); };
  const once = (k, at) => t >= at && !ev.has(k) && ev.add(k);
  function gun(side) { const a = hero.aim ?? FACE, c = Math.cos(a), s = Math.sin(a), y = side * 24; return [hero.x + c * 34 - s * y, 34 - (hero.crouch || 0), -(s * 34 + c * y)]; }
  function shoot(a, b, c, sp, w, hurt) { bolts.push({ a, b, c, w, t: 0, l: Math.hypot(b[0] - a[0], b[2] - a[2]) / sp, hurt }); part('fire', a[0], a[1], a[2] - 1, 0, 0, 0, .09, 3.4 + w); }

  function step(dt) {
    t += dt; shake *= .86; flash *= .8; const n = Math.ceil((LAND - t) / STEP - 1e-6), walk = Math.max(0, LAND - t);
    hero.x = -34 * walk / STEP; hero.ph = Math.PI * 1.5 - Math.PI * walk / STEP;
    // Footfalls, felt before anything is seen.
    if (n >= 0 && n < 5 && once('f' + n, LAND - n * STEP) && n) { shake = 1.2 + (5 - n) * .5; Snd.play('step', .5 + (5 - n) * .1, 2.1); mound.forEach(m => { m.hop = .12 + Math.random() * .1; }); }
    if (once('crush', LAND)) { shake = 7; Snd.play('step', 1, 2.4); Snd.play('crash', 1); mound.forEach(m => { const d = Math.hypot(m.x - MX, m.z - MZ); if (d < 15 || m.y > 5) { m.off = true; const a = Math.atan2(m.z - MZ, m.x - MX) + rnd(-.4, .4), v = rnd(20, 72); part(Math.random() < .6 ? 'skull' : 'bit', m.x, m.y + 2, m.z, Math.cos(a) * v + 8, rnd(18, 64), Math.sin(a) * v * .5, rnd(1.1, 2.2), m.k, '#c9b893', 95); for (let i = 0; i < 2; i++) part('bit', m.x, m.y + 2, m.z, rnd(-60, 60), rnd(10, 70), rnd(-24, 10), rnd(.5, 1.3), rnd(.5, 1.2), i ? '#d8caa4' : '#8f7f62', 110); } }); dust(MX, MZ, 34, 26); }
    // The hero fires into the distance, then at whoever is nearest.
    const alive = foes.filter(e => !e.dead), tg = t > 12 ? alive.find(e => e.i === 1) || alive[0] : alive[0]; hero.tg = tg;
    const want = tg && t > 6.6 ? Math.atan2(-tg.z, tg.x - hero.x) : FACE - .06; hero.aim = (hero.aim ?? FACE) + clamp(want - (hero.aim ?? FACE), -dt * .8, dt * .8);
    if (t > LAND + .5 && t < 16.4 && (t * 1.6 % 1 < .62 || t < 9)) for (const [k, gap, sd, c] of [['r', .13, 1, '#ffd070'], ['l', 1.15, -1, '#ff5a3a']]) { if ((k === 'l' && hero.dmg.LA > 1) || (k === 'r' && hero.dmg.RA > 1) || t < (shots[k] || 0)) continue; shots[k] = t + gap; const a = gun(sd), b = tg && t > 9 ? [tg.x + rnd(-8, 8), rnd(16, 42), tg.z - 3] : [hero.x + Math.cos(hero.aim) * 420, 34 + rnd(-8, 12), -Math.sin(hero.aim) * 420]; if (k === 'l') { bolts.push({ a, b, c, w: 2.6, beam: true, t: 0, l: .24 }); flash = Math.max(flash, .16); Snd.play('beam', .8, 1.5); if (t > 9) boom(b[0], b[1], b[2], 6); } else { shoot(a, b, c, 520, 1.3, tg); Snd.play('gun', .6, 1.2); part('case', a[0] - 26, a[1] - 2, a[2] - 3, rnd(-14, -2), rnd(14, 30), rnd(-14, -4), 1.6, .9, '#e0b050', 100); if (t < 9) shake = Math.max(shake, .9); } }
    for (const e of foes) {
      const u = clamp((t - 8) / 5, 0, 1); e.x = fx(e) + (1 - u) * 60; e.z = e.z0; e.ph = u < 1 ? t * 5 : 1; e.ang = Math.atan2(e.z, hero.x - e.x);
      if (!e.dead && e.die && t > e.die - 1.2) { e.dmg.LA = e.dmg.LT = .9; e.dmg.CT = .8; } if (e.die && !e.dead && t > e.die) { e.dead = true; e.dmg = { LA: 2, RT: 1.6, CT: 1.6, LT: 1.4, HD: 2, LL: 1.2, RL: 1.2 }; e.crouch = e.ch.look.hip * .7; boom(e.x, 26, e.z, 30); for (const q of [.15, .32]) shots['b' + e.i + q] = [t + q, e]; }
      if (!e.dead && t > e.next && t < 18) { e.next = t + rnd(.28, .6); const c = Math.cos(e.ang), s = Math.sin(e.ang); shoot([e.x + c * 18, 30, -(-e.z) - s * 18], [hero.x + rnd(-14, 14), rnd(14, 58) - (hero.crouch || 0), rnd(-6, 6) - 10], e.i === 2 ? '#8fd0ff' : '#ff9a50', 330, 1.4, hero); Snd.play(e.i === 2 ? 'plas' : 'stub', .35); }
    }
    for (const k in shots) if (Array.isArray(shots[k]) && t > shots[k][0]) { const e = shots[k][1]; delete shots[k]; boom(e.x + rnd(-12, 12), rnd(10, 34), e.z, 17); }
    // It wins two of the fights and loses the third.
    if (once('d1', 11)) hero.dmg = { LT: .5, RT: .3 }; if (once('d2', 12.7)) { hero.dmg = { LT: .9, RT: .5, LA: 2, CT: .4 }; boom(hero.x - 10, 40, -24, 17); } if (once('d3', 14.8)) { Object.assign(hero.dmg, { CT: .8, HD: .6, RT: .9, RA: .8, LL: .8 }); boom(hero.x + 8, 48, -14, 14); } if (once('d4', 16)) { Object.assign(hero.dmg, { RA: 2, RL: .9, LL: 1.2 }); boom(hero.x + 20, 36, 14, 19); Snd.play('down'); }
    hero.crouch = ez((t - 16.3) / .9) * hero.ch.look.hip * .74; if (once('fall', 17.1)) { shake = 6; Snd.play('crash'); dust(hero.x, -20, 30, 30); }
    if (t > 12.7 && Math.random() < dt * 16) part('smoke', hero.x + rnd(-14, 14), 56 - hero.crouch, -8, rnd(14, 34), rnd(10, 22), 0, rnd(1, 2.2), rnd(4, 8)); if (t > 14.8 && Math.random() < dt * 22) part('fire', hero.x + rnd(-18, 18), rnd(24, 56) - hero.crouch, -16, 10, 16, 0, .4, rnd(2, 5));
    for (const e of foes) if (e.dead && Math.random() < dt * 9) part(Math.random() < .6 ? 'smoke' : 'fire', e.x + rnd(-12, 12), rnd(6, 26), e.z - 6, rnd(12, 30), rnd(10, 24), 0, rnd(.5, 1.8), rnd(4, 8));
    [17.6, 17.85, 18.05].forEach((a, i) => { if (once('p' + i, a)) boom(hero.x + rnd(-20, 20), rnd(10, 44), -16, 13 + i * 3); }); if (once('blow', 18.35)) { hero.gone = true; hero.dmg = { LA: 2, RA: 2, HD: 2, CT: 1.8, LT: 2, RT: 1.8, LL: 1.5, RL: 1.5 }; for (let i = 0; i < 4; i++) boom(hero.x + rnd(-20, 20), 16 + i * 12, -20, 44 - i * 5); flash = 1.5; shake = 12; dust(hero.x, -20, 40, 60); }
    if (hero.gone && t < CARD && Math.random() < dt * 40) part('fire', hero.x + rnd(-24, 24), rnd(2, 24), -20, 12, rnd(12, 34), 0, rnd(.4, .9), rnd(4, 9));
    for (const m of mound) if (m.hop > 0) m.hop -= dt;
    for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= p.g * dt; if (p.g && p.y < 0) { p.y = 0; p.vy *= -.35; p.vx *= .5; p.vz *= .5; } if (!p.g) { p.vx += 14 * dt; p.vy *= 1 - dt; } } parts = parts.filter(p => p.t < p.l);
    for (const b of bolts) { b.t += dt; if (b.t >= b.l && !b.beam) { for (let i = 0; i < 4; i++) part('bit', ...b.b, rnd(-30, 30), rnd(0, 40), rnd(-9, 0), .4, .7, '#ffd890', 60); part('fire', ...b.b, 0, 4, 0, .16, 3.5); } } bolts = bolts.filter(b => b.t < b.l);
  }

  // ----- drawing -----
  function ground(x) {
    const y0 = clamp(Math.ceil(cam.hor + cam.sy), 0, H), h = H - y0; if (h < 1) return; const im = x.createImageData(W, h), o = new Uint32Array(im.data.buffer), C = RAMP.map(col), M = a => { a &= 511; return a > 255 ? 511 - a : a; };
    for (let y = 0; y < h; y++) { const d = cam.h * f / (y + .6), s = d / f, z = cam.z + d, a = M(z * 2.2 | 0) << 8, a2 = M((z / 5 | 0) + 90) << 8, fog = clamp(d / 520, 0, 1), base = 1.35 + fog * fog * 3.6, det = 2.4 * clamp(1.15 - d / 420, .15, 1); let X = (cam.x - cam.sx * s - W / 2 * s), i = y * W; const by = (y + y0 & 3) * 4; for (let q = 0; q < W; q++, X += s) { const v = base + (noise[a + M(X * 2.2 | 0)] - .5) * det + (noise[a2 + M((X / 5 | 0) + 40)] - .5) * 3 + BAY[by + (q & 3)] / 16 - .1; o[i + q] = C[v < 0 ? 0 : v > 6 ? 6 : v | 0]; } }
    x.putImageData(im, 0, y0);
  }
  function disc(x, X, Y, r, c) { x.fillStyle = c; X |= 0; Y |= 0; if (r < 1) return x.fillRect(X, Y, 1, 1); const st = r > 30 ? 2 : 1; for (let y = -r | 0; y <= r; y += st) { const w = Math.sqrt(r * r - y * y) | 0; x.fillRect(X - w, Y + y, w * 2 + 1, st); } }
  function shadow(x, X, Z, r) { const p = P(X, 0, Z); if (!p) return; const rx = r * p[2], ry = Math.max(1.5, rx * clamp(cam.h / (Z - cam.z), .06, .6)); x.fillStyle = '#0a040699'; for (let y = -ry | 0; y <= ry; y++) { const w = rx * Math.sqrt(1 - y * y / ry / ry) | 0; x.fillRect(p[0] - w | 0, p[1] + y | 0, w * 2, 1); } }
  // Draws a mech at the camera's pitch. Beyond the renderer's 420 px limit only the part on screen is drawn.
  function mech(x, m, X, Z, ang, st, cv) {
    const p = P(X, 0, Z); if (!p) return cv; const s = p[2], L = m.ch.look, nw = s * (L.w * 1.25 + 74), nh = s * (L.hip + L.h + 62), w = Math.min(420, Math.ceil(nw)), h = Math.min(420, Math.ceil(nh)); let x0 = Math.round(p[0] - w / 2), y0 = Math.round(p[1] - h * .84); if (nw > w) x0 = clamp(x0, 0, Math.max(0, W - w)); if (nh > h) y0 = clamp(y0, 0, Math.max(0, H - h)); if (x0 > W || x0 + w < 0) return cv;
    const e = Math.atan2(cam.h, Z - cam.z), q = Math.max(.16, Math.sin(e)); G.begin(w, h, p[0] - x0, p[1] - y0, { q, k: Math.cos(e), s }); meshMech(m.ch, m.mts, st.pal || m.pal, { leg: ang, torso: ang, phase: 1, stride: .5, ...st, dmg: m.dmg }); cv = G.end(cv); x.drawImage(cv, x0, y0); return cv;
  }
  const DEAD = palOf('#2c2624', '#3a2c22', 'gRed');
  // Tall phone canvases have finer pixels, so the scene is drawn at half size there and doubled: chunkier, and a quarter of the work.
  let half = null;
  function draw(x, w, h) {
    const k = Math.max(1, Math.round(Math.min(w, h) / 235)); if (k < 2) return paint(x, w, h); const a = Math.ceil(w / k), b = Math.ceil(h / k); if (!half || half.width !== a || half.height !== b) half = mkCanvas(a, b); const y = half.getContext('2d'); paint(y, a, b); Decks.air(y, a, b, .22); x.imageSmoothingEnabled = false; x.drawImage(half, 0, 0, a * k, b * k);
  }
  function paint(x, w, h) {
    if (w !== W || h !== H) size(w, h); x.imageSmoothingEnabled = false; if (t > CARD) { card(x); return; } camera();
    x.fillStyle = SKY[0]; x.fillRect(0, 0, W, H); x.drawImage(sky, 0, Math.round(cam.hor + cam.sy) - sky.height + 2); for (const q of hills) { const o = ((cam.x * q.par * f / 260 + W * .6) % (W * 2) + W * 2) % (W * 2) | 0, y = Math.round(cam.hor + cam.sy) - 88; x.drawImage(q.cv, -o, y); x.drawImage(q.cv, W * 2 - o, y); } ground(x);
    const L = []; for (const b of bones) L.push([b.z, 0, b]); for (const b of mound) if (!b.off) L.push([b.z, 0, b]); for (const p of props) L.push([p.z, 1, p]); for (const p of poles) L.push([p.z, 2, p]); for (const p of parts) L.push([p.z - 2, 3, p]); for (const b of bolts) L.push([Math.min(b.a[2], b.b[2]), 4, b]); for (const e of foes) if (t > 7.5) L.push([e.z, 5, e]); if (t > 1.5) L.push([MZ + (t < LAND ? 6 : 0), 6, hero]); L.sort((a, b) => b[0] - a[0]);
    for (const [z, k, o] of L) {
      if (k === 0) { const p = P(o.x, o.y + (o.hop > 0 ? Math.sin(o.hop * 14) * 1.5 : 0), z); if (p) skull(x, o.v, p[0], p[1], p[2] * o.k * .82, o.r); }
      else if (k === 1) { const p = P(o.x, 0, z), c = ribs(o.k); if (!p) continue; const s = p[2] / c.s; x.drawImage(c, p[0] - c.width * s / 2 | 0, p[1] - (c.height - c.o * c.s) * s | 0, c.width * s | 0, c.height * s | 0); }
      else if (k === 2) banner(x, o);
      else if (k === 3) { const p = P(o.x, o.y, o.z), u = o.t / o.l; if (!p) continue; const r = Math.min(o.r * p[2], 90); if (p[0] < -r || p[0] > W + r) continue; if (o.k === 'fire') { const q = r * (u < .3 ? .6 + u : 1.1 - u * .8), i = u < .25 ? 0 : u < .5 ? 1 : u < .75 ? 2 : 3, C = ['#fff0c0', '#ffc050', '#f07030', '#a03420', '#4a1c18']; disc(x, p[0], p[1], q, C[i + 1]); if (q > 2) disc(x, p[0] - q * .12, p[1] + q * .16, q * .68, C[i]); if (q > 7 && i) disc(x, p[0] - q * .16, p[1] + q * .3, q * .34, C[i - 1]); } else if (o.k === 'smoke') { x.globalAlpha = .55 * (1 - u); disc(x, p[0], p[1], r * (.5 + u), u < .3 ? '#3a2a26' : '#241a1a'); x.globalAlpha = 1; } else if (o.k === 'dust') { x.globalAlpha = .4 * (1 - u); disc(x, p[0], p[1], r * (.5 + u * .8), '#9a6a48'); x.globalAlpha = 1; } else if (o.k === 'skull') skull(x, 3, p[0], p[1], p[2] * .8, o.t * (o.vx > 0 ? 7 : -7) + .01); else { x.fillStyle = o.c; const q = Math.max(1, r | 0); x.fillRect(p[0] | 0, p[1] | 0, o.k === 'case' ? q * 2 : q, q); } }
      else if (k === 4) bolt(x, o);
      else if (k === 5) { shadow(x, o.x, z, 24); o.cv = mech(x, o, o.x, z, o.ang, { phase: o.ph, stride: o.ph === 1 ? .4 : .8, crouch: o.crouch, pal: o.dead ? DEAD : 0 }, o.cv); }
      else { shadow(x, hero.x, 0, 40); heroCv = mech(x, hero, hero.x, 0, FACE, { torso: hero.aim, phase: hero.ph, stride: 1.2, crouch: hero.crouch, pal: hero.gone ? DEAD : 0 }, heroCv); }
    }
    // Wind: streaks and a thin sheet of dust racing past.
    x.fillStyle = '#d8b08a'; for (const q of wind) { const X = ((q.x * W * 1.4 + (t * 260 * q.d - cam.x * q.d * 1.5)) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * .2, Y = q.y * H * .9 + Math.sin(t * 3 + q.x * 9) * 5; x.globalAlpha = .16 + q.d * .22; x.fillRect(X | 0, Y | 0, 10 + q.d * 34 | 0, 1); } x.globalAlpha = .09; for (let i = 0; i < 6; i++) { const X = ((t * 170 + i * W * .37) % (W * 1.8)) - W * .5; x.fillRect(X | 0, cam.hor + (H - cam.hor) * (i * .17) | 0, W * .5 | 0, 5 + i * 4); } x.globalAlpha = 1;
    if (flash > .05) { x.fillStyle = `rgba(255,${200 + flash * 30 | 0},150,${Math.min(.95, flash * .7)})`; x.fillRect(0, 0, W, H); }
    const bar = Math.round(H * (port ? .05 : .075)); x.fillStyle = '#000'; x.fillRect(0, 0, W, bar); x.fillRect(0, H - bar, W, bar); const a = Math.max(1 - t / 1.6, clamp((t - 19.2) / 1.2, 0, 1)); if (a > 0) { x.globalAlpha = Math.min(1, a); x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
  }
  function bolt(x, b) { const u = b.t / b.l, at = v => P(...[0, 1, 2].map(i => lerp(b.a[i], b.b[i], v))), p = at(b.beam ? 0 : Math.max(0, u - .12)), q = at(b.beam ? 1 : u); if (!p || !q) return; const n = Math.min(500, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]))), g = b.beam ? 1 - u : 1; for (const [k, c] of [[2, b.c], [.8, '#fff4d8']]) { x.fillStyle = c; for (let i = 0; i <= n; i++) { const v = i / (n || 1), w = Math.max(1, Math.min(6, lerp(p[2], q[2], v) * b.w * k * g * .6) | 0); x.fillRect(lerp(p[0], q[0], v) - w / 2 | 0, lerp(p[1], q[1], v) - w / 2 | 0, w, w); } } }
  // A torn cloth on a stake, topped with a skull.
  function banner(x, o) { const a = P(o.x, 0, o.z), b = P(o.x - 1.5, o.h, o.z); if (!a || a[0] < -200 || a[0] > W + 90) return; const s = a[2]; x.fillStyle = '#1c1210'; const w = Math.max(1, s | 0), n = Math.ceil(a[1] - b[1]); for (let i = 0; i < n; i++) x.fillRect(lerp(b[0], a[0], i / n) | 0, b[1] + i | 0, w, 1); const len = 19 * s | 0; for (let i = 0; i < len; i++) { const u = i / len, y = Math.sin(t * 11 - u * 7 + o.i) * u * 2.6 * s + u * 3 * s, hh = (9 - u * 3.5 + Math.sin(i * 1.7) * (u > .7 ? 1.6 : .3)) * s; if (u > .55 && hash(i / s | 0, o.i) > .86) continue; x.fillStyle = Math.sin(t * 11 - u * 7 + o.i) > .25 ? '#8c2a24' : '#5e1a1a'; x.fillRect(b[0] + w + i | 0, b[1] + 2 * s + y | 0, 1, Math.max(1, hh | 0)); } skull(x, o.i % 5, b[0] + w / 2, b[1] + s, s * .8); }
  // Behind the title card: embers on black.
  function card(x) { x.fillStyle = '#090405'; x.fillRect(0, 0, W, H); const a = clamp((t - CARD) / 1.5, 0, 1); for (let y = 0; y < H * .45; y += 2) { x.globalAlpha = a * .34 * (1 - y / (H * .45)); x.fillStyle = '#8a2d1d'; x.fillRect(0, H - y, W, 1); } for (let i = 0; i < 70; i++) { const h = hash(i, 31), g = hash(i, 32), y = H - (g * H + (t - CARD) * (14 + h * 34)) % H, X = (h * W * 3 + Math.sin(t + i) * 8 + t * 16) % W; x.globalAlpha = a; x.fillStyle = h > .6 ? '#ffb850' : '#d8582a'; x.fillRect(X | 0, y | 0, h > .85 ? 2 : 1, h > .85 ? 2 : 1); } x.globalAlpha = 1; }
  return { reset, step, draw, get t() { return t; }, get over() { return t >= END; }, get carded() { return t >= CARD; }, get fight() { return t > LAND && t < 19; } };
})();
