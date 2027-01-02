'use strict';
// ===== Ground that changes for good =====
// Only in battles of the living battlefield (B.live) and not on maps of the Workshop, so missions stay step for step what they were. Three things, each kept for the rest of the battle:
// fire runs through grass and oil (spark > kindle, one square of 32 px at a time, leaves ash that will not burn again), the water rises (flood), bridges break (spanHit > spanGo > spanOut), but never the last way across.
// The host decides about sparks and bridges and sends kindle, spanGo and spanOut (NET_FX); the flood follows from the seed and the clock on both devices.
const GR = { live: [4, 7.5], hot: 90, spread: .3, hurt: .45, heat: 1.5, rise: 18, over: 85, reach: 17, most: .5, dry: .53, span: 140, pit: 320, go: 2.4 };
Object.assign(CHAT, {
  blaze: ['Quill', ['The ground is on fire. It goes where the wind goes, so do not.', 'That is a grass fire now. Stay out of it, it cooks reactors.']],
  flood: ['Quill', ['The water is coming up. It will not go down again while you are here.', 'The bank was over there a minute ago. Keep to the high ground.']],
  span: ['Quill', ['The bridge is gone. Plan around it.', 'Well, nobody is crossing there again.']]
});
Object.assign(Battle.prototype, {
  groundSetup() {
    if (this.cfg.own) return; const b = this.cfg.biome, L = this.plan; this.ash = new Uint8Array(GW * GH); this.gHot = []; this.hotT = 0; this.hotN = 0; this.damp = ['storm', 'acid', 'snow'].includes(this.cfg.weather);
    if (L?.deep && L.bridge?.length && !(L.pit && this.mode)) { L.out = []; this.spans = L.bridge.map(y => { const x = L.pit ? L.pit.x : MAPW / 2 + Math.sin(y / 170 + L.wob) * 85 + Math.sin(y / 53) * 9, hp = L.pit ? GR.pit : GR.span; return { x, y, a: L.pit ? L.pit.a + 40 : 84, hp, max: hp, t: 0 }; }); }
    // Rain fills rivers, pools and shallows; on the Beach the tide comes in, in every storm and every other battle.
    const S = this.seed % 9973, wet = ['forest', 'mire', 'beach'].includes(b) && !L?.deep || L?.dry && (WADE[b] || 'water') !== 'glow'; if (wet && (['storm', 'acid'].includes(this.cfg.weather) || b === 'beach' && hash(S, 1, 91) < .5)) this.gRise();
  },
  // ----- water -----
  // The order in which squares of 8 px go under: by distance from the water, uneven.
  gRise() {
    const W = 224, H = 168, N = W * H, d = new Float32Array(N).fill(99); let q = []; for (let k = 0; k < N; k++) if (this.terr(k % W * 8 + 4, (k / W | 0) * 8 + 4) === 'water') { d[k] = 0; q.push(k); }
    if (!q.length) return; const had = q.length; for (let n = 1; n <= GR.reach + 4; n++) { const z = []; for (const k of q) for (const e of [k % W ? k - 1 : -1, k % W < W - 1 ? k + 1 : -1, k - W, k + W]) if (e >= 0 && e < N && d[e] === 99) { d[e] = n; z.push(e); } q = z; }
    const L = []; for (let k = 0; k < N; k++) if (d[k] > 0 && d[k] < 99) { const v = d[k] + vnoise(k % W / 9, (k / W | 0) / 8, this.seed + 21) * 14 - 5; if (v < GR.reach) L.push([k, v]); } L.sort((a, b) => a[1] - b[1] || a[0] - b[0]); L.length = Math.min(L.length, Math.max(0, N * GR.most - had | 0)); this.gWet = new Uint8Array(N); this.flood = { L, i: 0 };
  },
  // How many squares are under by now, a few dozen a step at most.
  rising() {
    const F = this.flood, f = (this.t - GR.rise) / GR.over; if (f <= 0 || F.i >= F.L.length) return; const v = Math.min(1, f) * GR.reach; if (!F.told) { F.told = true; this.toast('The water is rising', '#7fc8e0'); this.chat('flood', null, 1); }
    const W = 224, U = this.gWet, c = GROUND[WADE[this.cfg.biome] || (this.cfg.biome === 'mire' ? 'bog' : 'water')], cell = (k, n) => { const i = k % W, j = k / W | 0; for (let q = 0; q < 4; q++) { this.gx.fillStyle = c[1 + (hash(i * 2 + q % 2, j * 2 + (q >> 1), 6) * 2.3 | 0)]; this.gx.fillRect(i * 8 + q % 2 * 4, j * 8 + (q >> 1) * 4, 4, 4); } if (n) { this.gx.fillStyle = c[4]; this.gx.fillRect(i * 8, j * 8, 8, 2); } }, wet = k => k < 0 || U[k] || this.terr(k % W * 8 + 4, (k / W | 0) * 8 + 4) === 'water';
    for (let n = 0; n < 40 && F.i < F.L.length && F.L[F.i][1] <= v; n++) { const k = F.L[F.i++][0]; U[k] = 1; cell(k, !wet(k - W)); if (k + W < U.length && U[k + W]) cell(k + W, false); }
  },
  // ----- fire -----
  // Whether the square burns: forest floor, the growth of the Fungal Deep and oil, dry enough, and only once.
  fuel(k) { if (!(k >= 0 && k < GW * GH) || this.ash[k]) return false; const i = k % GW, j = k / GW | 0, t = this.terr(i * CELL + 16, j * CELL + 16); return t === 'oil' || ['forest', 'fungal'].includes(t) && !this.damp && vnoise(i / 4.5, j / 4, this.seed + 77) < GR.dry; },
  // Something burns at this place. Sparks wait for the next step, where the other device hears of them.
  spark(x, y) { if (this.ash && this.net !== 'guest' && (this.sparks ||= []).length < 20) this.sparks.push((clamp(y, 0, MAPH - 1) / CELL | 0) * GW + (clamp(x, 0, MAPW - 1) / CELL | 0)); },
  kindle(k) {
    if (!this.ash || !Number.isInteger(k) || !(k >= 0 && k < GW * GH) || this.ash[k]) return; this.ash[k] = 1; const x = k % GW * CELL + 16, y = (k / GW | 0) * CELL + 16; this.gHot.push({ k, x, y, t: lerp(...GR.live, hash(k, 3, 9)), n: 0 }); this.char(x, y, .55); if (this.hotN++ === 3) { this.chat('blaze', null, 1); this.toast('The ground is burning', '#ff9a50'); }
  },
  // Black patches that run into each other.
  char(x, y, a) { this.gx.globalAlpha = a; this.gx.drawImage(puff('#0e0a09', 26), x - 26, y - 23, 52, 46); this.gx.globalAlpha = 1; },
  // Seen only near the camera: looks, nothing that counts.
  flames(h, dt) { if (Math.abs(h.x - this.cam.x) < 420 && Math.abs(h.y - this.cam.y) < 330) { if (Math.random() < dt * 9) this.parts.push({ x: h.x + $rand(-17, 17), y: h.y + $rand(-15, 15), z: 2, vx: Math.cos(this.wa) * this.gust() * .3, vy: 0, vz: 32, t: 0, l: .55, k: 'fire', s: $rand(3, 6), c: '' }); if (Math.random() < dt * .5) this.parts.push({ x: h.x, y: h.y, z: 18, vx: Math.cos(this.wa) * 12, vy: 0, vz: 20, t: 0, l: 1.6, k: 'smoke', s: 9, c: '#38332f' }); } },
  burnGround(dt) {
    const guest = this.net === 'guest'; if (this.sparks?.length) { for (const k of this.sparks) if (this.gHot.length < GR.hot && this.fuel(k)) this.kindle(k); this.sparks.length = 0; } if (!this.gHot.length) return;
    for (const h of this.gHot) { h.t -= dt; if (h.t <= 0) this.char(h.x, h.y, .5); this.flames(h, dt); }
    this.gHot = this.gHot.filter(h => h.t > 0); if (guest || (this.hotT -= dt) > 0) return; this.hotT = .25;
    // With the wind it runs, against it it creeps.
    const w = Math.min(1, this.gust() / 30), wx = Math.cos(this.wa) * w, wy = Math.sin(this.wa) * w, n = this.gHot.length; for (let q = 0; q < n && this.gHot.length < GR.hot; q++) { const h = this.gHot[q], a = Math.random() * 8 | 0, X = [1, 1, 0, -1, -1, -1, 0, 1][a], Y = [0, 1, 1, 1, 0, -1, -1, -1][a], i = h.k % GW + X, k = h.k + X + Y * GW; if (i >= 0 && i < GW && Math.random() < GR.spread * (1 + (X * wx + Y * wy) * .9) * (a & 1 ? .6 : 1) && this.fuel(k)) this.kindle(k); }
    const on = new Set(this.gHot.map(h => h.k)), at = (x, y) => on.has((clamp(y, 0, MAPH - 1) / CELL | 0) * GW + (clamp(x, 0, MAPW - 1) / CELL | 0));
    for (const h of this.gHot) if (Math.random() < .12) for (const o of this.near(h.x, h.y, 14)) if (o.p.fl) this.ignite(o);
    for (const m of [...this.mechs]) if (!m.dead && !m.ch.fly && !m.hop && !m.fix && !(m.safe > this.t) && at(m.x, m.y) && !this.gWet?.[(m.y >> 3) * 224 + (m.x >> 3)]) { m.heat += GR.heat * (m.ch.flesh ? 0 : 1); this.wound(m, GR.hurt * (m.ch.flesh ? 1.6 : 1), 0, 0, m.x, m.y, null, true, Math.random() < .5 ? 'LL' : 'RL'); if (m.player && this.once('inFire')) this.toast('You are standing in the fire', '#ff9a50'); }
    for (const f of this.folk) if (!f.run && this.gHot.some(h => Math.hypot(h.x - f.x, h.y - f.y) < 90)) f.run = this.t; if (!(this.hotNav > this.t)) { this.hotNav = this.t + 2; this.navDirty = true; }
  },
  // ----- bridges -----
  spanAt(x, y) { return this.spans.findIndex((s, i) => !this.plan.out[i] && Math.abs(x - s.x) < s.a && Math.abs(y - s.y) < 66); },
  // Blasts near a bridge. The last one across a trench holds; round a pit there is always a way.
  spanHit(x, y, r, dmg) { if (this.net === 'guest') return; const i = this.spans.findIndex((s, i) => !this.plan.out[i] && Math.abs(x - s.x) < s.a + r * .4 && Math.abs(y - s.y) < 64 + r * .4); if (i >= 0) this.spanLoad(i, dmg); },
  spanLoad(i, v) {
    const s = this.spans[i]; if (s.t || this.over || !this.plan.pit && this.spans.filter((q, k) => !this.plan.out[k] && !q.t).length < 2) return; const was = s.hp; s.hp -= v; if (was > s.max * .5 && s.hp <= s.max * .5) { this.toast('The bridge is cracking', '#f0c876'); this.burst(s.x, s.y, 14, '#8a7a5a', 70, 50); Snd.play('crash', this.vol(s) * .6, 1.3); } if (s.hp <= 0) this.spanGo(i);
  },
  // It groans for a moment, then it goes.
  spanGo(i) { const s = this.spans?.[i]; if (!s || s.t || this.plan.out[i]) return; s.t = GR.go; this.toast('The bridge is going. Get off it', '#ff8a68'); Snd.play('warn', Math.max(.4, this.vol(s))); },
  spanOut(i) {
    const s = this.spans?.[i], L = this.plan; if (!s || L.out[i]) return; const on = this.mechs.filter(m => !m.dead && this.spanAt(m.x, m.y) === i), W = this.wrecks.filter(w => this.spanAt(w.x, w.y) === i), T = this.props.filter(o => this.spanAt(o.x, o.y) === i); L.out[i] = true; s.t = 0; this.navDirty = true;
    const x0 = Math.max(0, s.x - s.a - 60) | 0, x1 = Math.min(MAPW, s.x + s.a + 60) | 0; for (let y = (s.y | 0) - 72; y < s.y + 72; y += 2) { let c0 = '', from = x0; for (let x = x0; x <= x1; x += 2) { const c = x < x1 && this.trench(x, y) === 'deep' ? this.shadeAt(x, y) : ''; if (c !== c0) { if (c0) { this.gx.fillStyle = c0; this.gx.fillRect(from, y, x - from, 2); } c0 = c; from = x; } } }
    const out = o => { for (let r = 8; r < 420; r += 8) for (let q = 0; q < 24; q++) { const a = q / 24 * TAU, x = o.x + Math.cos(a) * r, y = o.y + Math.sin(a) * r; if (x > 30 && y > 40 && x < MAPW - 30 && y < MAPH - 30 && !this.isDeep(x, y) && !this.isDeep(x + 12, y) && !this.isDeep(x - 12, y)) { o.x = x; o.y = y; return; } } };
    for (const w of W) out(w); this.shake = Math.max(this.shake, 9 * this.near_v(s)); Snd.play('crash', Math.max(.3, this.vol(s)), .7); for (let q = 0; q < 26; q++) this.parts.push({ x: s.x + $rand(-s.a, s.a) * .8, y: s.y + $rand(-60, 60), z: 4, vx: $rand(-30, 30), vy: $rand(-20, 20), vz: $rand(20, 90), g: 190, t: 0, l: $rand(.5, .9), k: 'px', s: 2, c: pick(['#6a5238', '#8a7a5a', '#4a3a2c']) }); this.toast('The bridge is down', '#e8c36a'); this.chat('span', null, 1);
    if (this.net === 'guest') return; for (const o of T) if (o.hp > 0) this.hurt(o, 9999, null); for (const m of on) if (!m.ch.fly && m.ch.look.legs !== 'hover' && !m.hop && !m.fix) for (const c of ['LL', 'RL']) if (!m.dead) this.wound(m, 9, 0, 0, m.x, m.y, null, true, c);
    for (const o of this.convoy) if (!o.gone_ && o.hp > 0 && o.trail.length) o.trail = this.path({ x: o.x, y: o.y, cl: CLS.L }, ...o.trail[o.trail.length - 1]).map(p => [...p]);
  },
  // The color of the ground at a place, as when it was painted.
  shadeAt(x, y) { const S = this.seed % 999, n = vnoise(x / 46, y / 34, S) * .5 + vnoise(x / 13, y / 9, S + 1) * .32 + hash(x >> 1, y, S) * .18, q = this.layPaint(x, y, n); return q ? GROUND[q[0]][clamp(n * 5.4 - .6 + q[1], 0, 4) | 0] : ''; },
  groundTick(dt) {
    if (!this.ash) return; if (this.flood) this.rising(); this.burnGround(dt); if (!this.spans || this.net === 'guest') return;
    this.spans.forEach((s, i) => { if (s.t) { if (Math.random() < dt * 14) this.burst(s.x + $rand(-s.a, s.a) * .8, s.y + $rand(-60, 60), 3, '#8a7a5a', 40, 40, 2); if ((s.t -= dt) <= 0) this.spanOut(i); } else if (!this.plan.out[i] && s.hp < s.max * .5) for (const m of this.mechs) if (!m.dead && !m.ch.fly && m.cl.i > 1 && Math.abs(m.x - s.x) < s.a && Math.abs(m.y - s.y) < 66 && !s.t) this.spanLoad(i, m.ch.tons * .1 * dt); });
  }
});
