// Cold Steel: comfort. Color sets, larger text and assist mode; the Options button Comfort (comfortDlg in ui.js). Kept in S.opt: eye, big, cap, hurt, pace, cool, ammo, aim. All off by default.
// Colors: EYE maps the signal colors (good, warning, bad, yours, theirs) to another set. text() asks eyed() itself; Comfort.eyes puts the same map in front of fillStyle of the two canvases, so new drawing needs nothing. The style sheet follows by body.eye-*.
// While a set is on, enemies also carry a mark by shape: a wedge over the bar, a cross on the map.
// Assist: B.aid = { hurt, cool, ammo, aim }, only for the player's own mech, null online and in the weekly hunt (its times are compared). Comfort.pace the speed of the battle.
// Text size: the whole HUD grows where there is room (fit in ui.js). On a phone there is none, so only the words grow: B.wz how much, B.hudK pixels of the canvas per unit, both 1 otherwise. Below: hudLay, which gives every word in battle a place of its own.
// Captions (cap): B.caps, three slots of [word, rank, arrow, last heard, arrow since]. Snd.play tells hear() about every sound, also with no sound at all. Nothing of it is sent, stored or rolled.
const Comfort = (() => {
  const set = (good, fair, warn, hot, bad, mine, foe) => ({ '#8fd05a': good, '#8fb86a': good, '#74d85a': good, '#a6dc8c': good, '#9ad83a': good, '#a8f0c8': good, '#8fc45a': good, '#7f9a78': good, '#a8a060': fair, '#d8a030': warn, '#f0a030': warn, '#f0b94a': warn, '#d8641e': hot, '#c02a1c': bad, '#b0381c': bad, '#58b6e8': mine, '#58b0c4': mine, '#e8553a': foe, '#ff5a3c': foe, '#e8391f': foe, '#ff4a2c': foe, '#ff6a4a': foe, '#ff8a68': foe, '#e2604c': foe });
  const SETS = { rg: set('#7ab8ff', '#a8c8e0', '#fff08a', '#ff9a30', '#c24a00', '#58b6e8', '#ff8a1c'), by: set('#2ad0c0', '#a8d8d0', '#ffd8e4', '#ff86a4', '#c8143c', '#2ad0c0', '#ff4468') }, NAMES = { '': 'Standard', rg: 'Red and green look alike', by: 'Blue and yellow look alike' }, BIG = [1, 1.15, 1.3], HURT = [1, .75, .5, .25], PACE = [1, .85, .7, .55];
  const own = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'fillStyle');
  function eyes(k, list) { EYE = SETS[k] || null; for (const c of ['rg', 'by']) document.body.classList.toggle('eye-' + c, k === c); for (const x of list) if (EYE) Object.defineProperty(x, 'fillStyle', { configurable: true, get() { return own.get.call(this); }, set(v) { own.set.call(this, EYE?.[v] || v); } }); else delete x.fillStyle; }
  const pick = (v, l, d) => l.includes(v) ? v : d, clean = o => ({ eye: Object.hasOwn(SETS, o.eye) ? o.eye : '', big: pick(o.big, BIG, 1), cap: o.cap === true, hurt: pick(o.hurt, HURT, 1), pace: pick(o.pace, PACE, 1), cool: o.cool === true, ammo: o.ammo === true, aim: o.aim === true });
  const fair = B => !B.net && !B.guest && !B.cfg.hunt?.week, on = o => o.hurt < 1 || o.pace < 1 || o.cool || o.ammo || o.aim;
  const aid = (B, o) => { B.aid = fair(B) && on(o) ? { hurt: o.hurt, cool: o.cool, ammo: o.ammo, aim: o.aim } : null; };
  // Words for what is heard: word, rank (a higher one takes the place of a lower one). Without a place only the last group is worth a line; the others are your own doing then.
  const shot = ['Gunfire', 1], HEAR = { gun: shot, stub: shot, rail: shot, plas: shot, beam: shot, arc: ['Sparks', 1], flame: ['Flames', 1], melee: ['Heavy blow', 1], acid: ['Hissing', 1], step: ['Heavy steps', 2], lodge: ['Lights on', 4], cry: ['Cry', 3], down: ['Mech down', 4], miss: ['Missiles', 4],
    boom: ['Explosion', 3], crash: ['Crash', 3], thunder: ['Thunder', 3], roar: ['Roar', 4], knock: ['Knocking', 4], warn: ['Warning', 4] }, LOOSE = ['boom', 'crash', 'thunder', 'roar', 'knock', 'warn'], LAST = 2.5;
  function hear(B, n, v, p, at) {
    const q = HEAR[n], m = B.me; if (!q || v < .03 || B.done || B.pic || !m) return; if (!at) { if (LOOSE.includes(n) && !(n === 'knock' && v < .4) /* the pulse in Sublet has a gauge */) n === 'knock' ? note(B, q, null) : B.capQ.push([q, B.t]); return; }
    if (at === m || Math.hypot(at.x - m.x, at.y - m.y) < m.r + 14 && n !== 'knock') return; if (n === 'step' && !(at.ch ? at.ch.war || !at.ch.unit && CLS[WC(at.ch)].i > 1 : p > 1.3 || p === .5)) return; if (n === 'warn') return void B.capQ.push([q, B.t]);
    const [X, Y] = B.scr(at.x, at.y), on = X > 0 && Y > 0 && X < B.lw && Y < B.lh, who = at.ch ? at : q[1] < 3 || n === 'miss' ? B.mechs.find(e => Math.hypot(e.x - at.x, e.y - at.y) < 30) : null; if (on && n !== 'knock' && (!who || who.vis || !who.side)) return; // in plain sight
    const c = B.fp || !B.spec ? m : B.cam, dx = at.x - c.x, dy = at.y - c.y, [a, b] = B.face(1, 0), [e, f] = B.face(0, 1); note(B, q, on || B.sl && who?.side && !who.vis /* slow light: a dark ship gives nothing away */ ? null : Math.round(Math.atan2(dx * e + dy * f, dx * a + dy * b) / TAU * 8) + 8 & 7);
  }
  function note(B, [s, r], dir) {
    const L = B.caps, t = B.t, e = L.find(q => q && q[0] === s && t - q[3] <= LAST); if (e) { e[3] = t; if (dir != null && dir !== e[2] && t - e[4] > .7) { e[2] = dir; e[4] = t; } return; }
    let i = L.findIndex(q => !q || t - q[3] > LAST); if (i < 0) { i = L.reduce((n, q, k) => q[1] < L[n][1] ? k : n, 0); if (L[i][1] >= r) return; } L[i] = [s, r, dir, t, t];
  }
  // Once a picture: a sound without a place says nothing new if a message came with it.
  function heard(B) { for (const [q, t] of B.capQ) if (!B.toasts.some(f => Math.abs(B.t - f.t - t) < .1)) note(B, q, null); B.capQ.length = 0; return B.caps.map(q => q && B.t - q[3] <= LAST ? q : null); }
  const captions = (B, on) => { B.caps = on ? [null, null, null] : null; B.capQ = []; Snd.listen(on ? (...a) => hear(B, ...a) : null); };
  // How dangerous it is, 0 to 3, for the music. Up at once, down after six quiet seconds.
  function danger(B) {
    const m = B.me, foes = B.mechs.filter(e => e.side && !e.dead && !e.empty && !e.asleep && e.vis), near = foes.filter(e => Math.hypot(e.x - m.x, e.y - m.y) < 520); let v = 0; if (near.length || B.t < B.alert) v = 1; if (near.length > 2 || B.t - (B.hurtT ?? -99) < 4) v = 2;
    if (v && (B.war || near.includes(B.boss) || footWorn(m) < .5) || v > 1 && near.length > 4) v = 3; if (B.over || m.dead) v = 0; if (v >= (B.mood || 0)) { B.mood = v; B.moodT = B.t; } else if (B.over || B.t - B.moodT > 6) { B.mood--; B.moodT = B.t; } return B.mood || 0;
  }
  return { SETS, NAMES, BIG, HURT, PACE, eyes, clean, captions, heard, HEAR, aid, fair, on, danger, pace: (B, o) => fair(B) && o.pace || 1 };
})();
// ----- the place of every word in battle -----
// Boxes are [left, top, right, bottom] in units of the HUD. What stands still (map, doll, target, B.dom = the buttons of the page) comes first, then goal, captions, radio, toasts; each keeps its usual place while that is free, else it moves to the best free spot.
const wrapW = (s, w) => { const L = ['']; for (let q of String(s).split(' ')) { const t = L.at(-1) ? L.at(-1) + ' ' + q : q; if (textW(t) <= w) { L[L.length - 1] = t; continue; } if (L.at(-1)) L.push(''); while (textW(q) > w && q.length > 1) { let n = q.length - 1; while (n > 1 && textW(q.slice(0, n)) > w) n--; L[L.length - 1] = q.slice(0, n); L.push(''); q = q.slice(n); } L[L.length - 1] = q; } return L; };
const boxHit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], boxOver = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
// Every largest free box at least w wide and h high.
const boxFree = (W, H, O, w, h) => { const S = []; for (const l of new Set([4, ...O.map(o => o[2] + 3)])) for (const r of new Set([W - 4, ...O.map(o => o[0] - 3)])) { if (r - l < w) continue; let y = 4; for (const b of [...O.filter(o => o[0] < r && o[2] > l).sort((a, b) => a[1] - b[1]), [0, H - 1, 0, H]]) { if (b[1] - 3 - y >= h) S.push([l, y, r, b[1] - 3]); y = Math.max(y, b[3] + 3); } } return S; };
// Arrows of the captions, east and south-east; the others are these two turned.
const CAP_A = ['...#... ...##.. ######. ####### ######. ...##.. ...#...', '##..... ###...# .###..# ..###.# ...#### ....### .######'].map(s => s.split(' ').flatMap((l, y) => [...l].flatMap((c, x) => c === '#' ? [[x, y]] : [])));
Object.assign(Battle.prototype, {
  hudWord(x, s, X, Y, c, al = 0, z = this.wz || 1) { text(x, s, X, Y, c, al, true, z, this.hudK || 1); },
  // The sizes words can have, from the one asked for down to the usual one: whatever finds no room takes the next smaller.
  sizes() { const k = this.hudK || 1, L = []; for (let n = Math.round((this.wz || 1) * k); n >= k; n--) L.push(n / k); return L; },
  hudLay(W, H) {
    const Zs = this.sizes(), T = this.touch, small = W < 250, m = this.me, M = this.cfg.mission || this.wd?.M, lift = this.lift || 0, c = this.comms[0], mid = [W / 2 - 18, H / 2 - 24, W / 2 + 18, H / 2 + 16];
    const mw = this.mode && !this.over ? this.modeWords() : null, goal = this.cfg.box ? 'Damage/s ' + Math.round(this.box.dps) : this.over ? '' : M ? M.goal(this) : mw ? mw[0] : this.ord ? this.ordGoal() : this.war ? this.war.D.goal(this.war) : '';
    const rec = !this.over && M?.record ? M.record.map(([s, f]) => [typeof s === 'function' ? s(this) : s, f(this)]) : [], rows = M?.rows?.(small, W) || 0, dom = this.dom || [], said = c ? TEN_WHO.test(c.who) ? rune(c.s) : this.sub && SUB_WHO.test(c.who) ? subSay(c.s, this.sub.know) : c.s : '';
    const key = [W, H, this.wz, lift, goal, mw, rec, rows, M?.record?.length, said, c?.who, !!this.caps, this.over, m.w.length, m.rig ? 1 : 0, m.sh ? 1 : 0, m.ch.id, m.ammoX.B > 0, m.ammoX.M > 0, this.dark, dom].join('|'); if (this.hl?.key === key) { this.hl.mids = []; return this.hl; }
    // What stands still.
    const st = T ? 8 + (m.ch.menu ? 26 : 0) + (m.rig ? 8 : 0) + (m.sh ? 8 : 0) + (m.ammoX.B ? 8 : 0) + (m.ammoX.M ? 8 : 0) + (this.dark ? small ? 20 : 8 : 0) : 0, doll = [4, H - 50 - st, 72, H], tgt = T ? [W - 96, H - 46 - lift, W, H] : small ? [W - 122, H - 46 - lift, W, H] : [W - 122, H - m.w.length * 8 - (m.ammoX.B ? 8 : 0) - (m.ammoX.M ? 8 : 0) - 56 - lift, W, H], map = [W - 80, 4, W, 71], O = [map, doll, tgt, ...dom];
    // Goal, record and score, under each other.
    let gx = small ? W / 2 : 6, hl, y, z, P; const top = small ? 76 : 28, lowAt = z => z > 1 ? Math.max(top, ...dom.filter(d => d[1] < top && d[0] < (small ? W : 100) && d[3] < top + 20).map(d => d[3] + 1)) : top;
    const tries = Zs.map(z => [z, small ? W / 2 : 6]); if (!small) for (const d of dom) if (d[0] < W / 2 && d[3] > 32) tries.push([1, d[2] + 4]); tries.push([1, gx]);
    for (const [tz, tx] of tries) { z = tz; gx = tx; P = 9 * z; const low = lowAt(z), room = small ? W - 8 : W - 86 - gx, lines = goal ? wrapW(goal, room / z) : []; if (room < 60) continue; y = low + Math.max(1, lines.length) * P;
    hl = this.hl = { key, z, gx, al: small ? .5 : 0, low, lines, rec: [], st, O, mids: [], box: [], room_: room }; const wide = L => Math.max(0, ...L.map(textW)) * z, put = (L, a, b, more = 0) => { const w = wide(L) + more, l = small ? W / 2 - w / 2 : gx; hl.box.push([l, a, l + w, b]); };
    if (lines.length) put(lines, low, y - 3 * z); for (const [s, v] of rec) { const L = wrapW(s, (room - 7) / z); hl.rec.push([L, v, y + 1]); put(L, y + 1, y + 1 + L.length * P - 3, 14); y += L.length * P; }
    hl.under = y; hl.stack = false;
    let base = M?.record || this.cfg.box || this.ord || M ? small ? 86 : 40 : this.mode ? small ? 105 : 57 : this.war ? small ? 104 : 54 : small ? 86 : 28;
    if (M?.record) y += P * (M.record.length - rec.length) + (rec.length ? 2 : 0); // the room stays when the record is closed
    if (mw) { const [, a, b] = mw, w = textW(a) * z, v = textW(b) * z; hl.stack = small ? Math.max(w, v) + 4 > W / 2 - 3 : w + v + 8 * z > room; const n = (hl.stack ? 2 : 1) + 1; const q = hl.stack ? Math.max(w, v) : small ? 2 * Math.max(w, v) + 8 : w + v + 8 * z; hl.box.push([small ? W / 2 - q / 2 : gx, y, small ? W / 2 + q / 2 : gx + q, y + n * P]); y += n * P; }
    const was = (small ? 76 : 28) + 9 + (M?.record ? M.record.length * 9 + 2 : 0) + (this.mode ? 18 : 0); hl.hy = this.over || !goal ? 0 : y - was; if (this.war) hl.box.push([small ? W / 2 - 50 : gx, y, small ? W / 2 + 76 : gx + 126, y + 12]);
    if (rows) hl.box.push([small ? W / 2 - 80 : gx, base + hl.hy - 2, small ? W / 2 + 80 : gx + 192, base + hl.hy + rows - 3]); base += (M?.record ? M.record.length * 9 + 3 : 0) + rows + hl.hy; hl.base = base; if (this.over || !hl.box.some(b => O.some(o => boxHit(o, b)))) break; }
    const room = hl.room_; if (!rows && M?.panel && this.sub && !this.over) hl.box.push([(W - 104) / 2, H - 82, (W + 104) / 2, H - 59]); const G = [...O, ...hl.box];
    // Captions: beside the map. Three lines, or two where it is very tight.
    hl.cap = null; if (this.caps) { for (const [z, n, any] of [...Zs.filter(z => z > 1 || Zs.length < 2).map(z => [z, 3]), ...Zs.filter(z => z > 1).map(z => [z, 2]), [1, 3], [1, 2], ...Zs.map(z => [z, 3, 1]), [1, 2, 1]]) { const w = Math.max(...Object.values(Comfort.HEAR).map(q => textW(q[0]))) * z + 15, p = 8 * z + 3, tops = dom.filter(d => d[0] < w && d[3] < 60).map(d => d[3] + 2), h = n * p, L = small ? [[4, Math.max(26, ...tops)], [W - 4 - w, tgt[1] - h - 3], [4, doll[1] - h - 3], [W - 4 - w, 75]] : [[W - 4 - w, 74], [W - 4 - w, tgt[1] - h - 3]], f = L.find(([X, Y]) => X >= 2 && Y + h < H && !G.some(o => boxHit(o, [X, Y, X + w, Y + h]))) || any && boxFree(W, H, G, w, h).sort((a, b) => boxOver(a, mid) - boxOver(b, mid))[0]; if (f) { hl.cap = { X: f[0], Y: f[1], w, n, p, z }; G.push([f[0], f[1], f[0] + w, f[1] + h]); break; } } }
    hl.rad = c && said ? Zs.reduce((q, z) => q && q.pages < 4 ? q : this.radLay(W, H, G, said, c.who, mid, z), null) : null; const r = hl.rad; if (r) { G.push([r.X, r.Y, r.X + r.w, r.Y + r.h]); hl.box.push(G.at(-1)); if (r.face) { G.push([r.face[0], r.face[1], r.face[0] + 24, r.face[1] + 26]); hl.box.push(G.at(-1)); } }
    // Toasts: as ever, unless too few fit there.
    const cx = hl.cap, base = hl.base; hl.spot = more => { const A = [...G, ...more]; for (const z of Zs) { const P = 9 * z, l = small ? 4 : gx, R = small ? W - 4 : cx && cx.X > W / 2 && cx.Y < base + 5 * P ? Math.min(gx + room, cx.X - 3) : gx + room, cols = [l, base, R, Math.min(H - 4, z > 1 ? Math.max(mid[1], base + 3 * P) : H, ...A.filter(o => o[0] < R && o[2] > l && o[3] > base).map(o => o[1]))], fit = b => Math.max(0, (b[3] - b[1] + 3 * z) / P | 0), val = b => Math.min(5, fit(b)) * Math.min(1, (b[2] - b[0]) / (130 * z)) - boxOver(b, mid) / 2400;
    hl.toast = cols; if (fit(cols) < (z > 1 ? 3 : 4)) for (const b of boxFree(W, H, A, Math.min(110, 60 * z), 6 * z)) { if (b[1] < base && b[3] > base + 2 * P) b[1] = base; if (val(b) > val(hl.toast) + (fit(hl.toast) ? .8 : 0)) hl.toast = b; } hl.fit = fit(hl.toast); hl.tz = z; if (hl.fit > 1) break; } }; hl.spot([]); return hl;
  },
  // The radio box: L its lines, n of them at a time; one = the name stands in the first line.
  radLay(W, H, G, s, who, mid, z) {
    const small = W < 250, T = this.touch, base = this.hl.base, hits = b => b[0] < 1 || b[1] < 1 || b[2] > W || b[3] > H || G.some(o => boxHit(o, b)), keep = small ? null : [6, base, 156, base + (z > 1 ? 15 : 33) * z], head = one => (one ? 8 : 17) * z + 2, most = H < 190 ? z > 1 ? 5 : 8 : z > 1 ? H < 340 ? 3 : 4 : 20;
    const make = (X, Y, w, n, one) => { const L = wrapW(one ? who + ': ' + s : s, (w - 14) / z), k = Math.min(n, L.length), h = Math.round((head(one) + k * 8 * z) * 4) / 4; return { X, Y, w, h, L, n: Math.ceil(L.length / Math.ceil(L.length / k)), pages: Math.ceil(L.length / k), who, one, z }; };
    const face = q => { const { X, Y, w, h } = q, L = [[X + 4, Y - 25], [X + w - 28, Y - 25], [X + w - 28, Y + h + 1], [X + 4, Y + h + 1], [X - 25, Y], [X + w + 1, Y]], ok = L.slice(small ? 2 : 0).concat(small ? L.slice(0, 2) : []).filter(([a, b]) => !hits([a, b, a + 24, b + 26])), f = b => [b[0], b[1], b[0] + 24, b[1] + 26]; q.face = ok.find(b => !(keep && boxHit(keep, f(b))) && !boxOver(f(b), mid)) || (z > 1 ? null : ok[0]) || null; return q; };
    // Where it always was.
    const w0 = small ? W - 8 : z > 1 ? Math.min(210 * z, W - (T ? 176 : 200)) | 0 : Math.min(210, W - 200), q = make(small ? 4 : z > 1 && T ? 74 + (W - 172 - w0) / 2 | 0 : (T ? W / 2 - w0 / 2 : 78) | 0, 0, w0, most, false), b = Y => { q.Y = Y; return [q.X, Y, q.X + w0, Y + q.h]; }; if (small) b(base + (z > 1 ? 18 * z : 34)); else b(H - q.h - 4);
    if (w0 > 110 * z && !(z > 1 && boxOver(b(q.Y), mid) > 300) && !hits(b(q.Y)) && !(keep && boxHit(keep, b(q.Y))) && q.L.length <= q.n * 2) return face(q);
    // Anywhere else: few pages, off your own mech, off the toasts, low on a wide screen and high on a tall one.
    let best = null, low = 1e9; for (const O of [G, G.filter(o => !this.dom?.includes(o))]) { for (const [l, t, r, e] of boxFree(W, H, O, 84, head(true) + 8 * z)) for (const one of z > 1 || H < 190 ? [false, true] : [false]) for (const w of new Set([Math.min(r - l, 210 * z), Math.min(r - l, 150 * z), Math.min(r - l, 112)])) { const n = Math.min(most, (e - t - head(one)) / (8 * z) | 0); if (n < 1) continue; const p = make(0, 0, w | 0, n, one), pages = p.pages; for (const X of new Set([clamp(W / 2 - w / 2, l, r - w) | 0, l, r - w | 0])) for (const Y of [t, e - p.h]) { const B = [X, Y, X + w, Y + p.h], v = 42 * (pages - 1) ** 1.6 + boxOver(B, mid) / 12 + (keep ? boxOver(B, keep) / 60 : 0) + Math.abs(Y - (small ? base + 30 : H - p.h)) * .15 + (one ? 6 : 0) + Math.abs(X + w / 2 - W / 2) * .1; if (v < low) { low = v; best = { ...p, X, Y }; } } } if (best) break; }
    return face(best || q);
  },
  goalHud(x, W) {
    const { gx, al, low, lines, rec, z } = this.hl, P = 9 * z; lines.forEach((s, i) => this.hudWord(x, s, gx, low + i * P, '#f0c876', al, z));
    // The record of an Inquest mission: green is true, bone still open, red can no longer be.
    for (const [L, v, Y] of rec) { const c = v > 0 ? '#a8f0c8' : v < 0 ? '#e8553a' : '#d8ccb0', w = Math.max(...L.map(textW)) * z, X = al ? (W - w) / 2 | 0 : gx + 7 * z, d = Math.round(4 * z); x.fillStyle = c; x.fillRect(X - 7 * z, Y + z, d, d); if (!v) { x.fillStyle = '#0d0708'; x.fillRect(X - 7 * z + 1, Y + z + 1, d - 2, d - 2); } L.forEach((s, i) => this.hudWord(x, s, X, Y + i * P, c, 0, z)); }
  },
  // The newest stay when room runs out.
  toastHud(x, W) {
    const hl = this.hl, { toast, fit, tz } = hl; if (hl.mids.some(b => boxHit(b, [toast[0], toast[1], toast[2], toast[1] + 9 * tz * Math.min(fit, 6)]))) hl.spot(hl.mids); const z = hl.tz, P = 9 * z, mid = W < 250, A = [], [l, t, r] = hl.toast; let n = hl.fit; if (hl.toast !== toast) Object.assign(hl, { toast, fit, tz });
    for (let i = this.toasts.length; i-- && n > 0;) { const f = this.toasts[i], L = wrapW(f.s, (r - l) / z); if (L.length > n && A.length) break; A.unshift([L.slice(0, n), f.c]); n -= L.length; }
    let i = 0; for (const [L, c] of A) for (const s of L) this.hudWord(x, s, mid ? (l + r) / 2 : l, t + i++ * P, c, mid ? .5 : 0, z);
  },
  // A word in the middle of the screen (more: room under it) makes way for everything that has a place: up or down, else wherever it fits. Returns [x, y, size].
  seat(s, y, more = 0) {
    const W = this.hudW, H = this.hudH, hl = this.hl, c = hl.cap, B = hl.seats ||= {}, k = s + y, box = (X, Y, z, w = Math.max(textW(s) * z, more ? 54 : 0) / 2 + 1) => [X - w, Y, X + w, Y + (6 + more) * z], O = [...hl.box, ...hl.O, ...c ? [[c.X, c.Y, c.X + c.w, c.Y + c.n * c.p]] : [], ...hl.mids], ok = q => q[1] > 3 && q[3] < H - 2 && !O.some(o => boxHit(o, q)); let p = B[k]; if (p && ok(box(...p))) { hl.mids.push(box(...p)); return p; } p = null;
    for (const z of this.sizes()) { for (let d = 0; d < 70 && !p; d += 3) for (const q of [y - d, y + d]) if (!p && ok(box(W / 2, q, z))) p = [W / 2, q, z]; if (p) break; const [, , w, h] = box(0, 0, z), f = boxFree(W, H, O, w * 2, h).sort((a, b) => Math.abs(a[1] - y) - Math.abs(b[1] - y))[0]; if (!f && z === 1 && hl.rad?.face && !more) { const [a, b] = hl.rad.face; hl.box = hl.box.filter(o => o[0] !== a || o[1] !== b); hl.rad.face = null; return this.seat(s, y); } if (f) { p = [clamp(W / 2, f[0] + w, f[2] - w), clamp(y, f[1], f[3] - h), z]; break; } } B[k] = p ||= [W / 2, y, 1]; hl.mids.push(box(...p)); return p;
  },
  // Larger words over the field stay on the screen and beside the map.
  floatAt(x, f, X, Y, W) { const w = textW(f.s) * this.wz / 2 + 2; if (X < -w || X > W + w) return; X = clamp(X, w, W - w); if (Y < 73 && X + w > W - 82) X = W - 82 - w; this.hudWord(x, f.s, X, Y, f.c, .5); },
  capHud(x) {
    const c = this.hl.cap, z = c?.z, L = Comfort.heard(this); if (!c) return; if (c.n < 3) { const k = L.filter(Boolean).sort((a, b) => b[1] - a[1])[c.n]; if (k) L.splice(L.indexOf(k), 1); }
    L.forEach((q, i) => { if (!q || i >= c.n) return; const [s, r, d] = q, Y = c.Y + i * c.p; x.fillStyle = '#0d0708c0'; x.fillRect(c.X, Y, (d == null ? 5 : 15) + textW(s) * z, 6 * z + 4); let X = c.X + 3; if (d != null) { x.fillStyle = '#f0c876'; for (let [a, b] of CAP_A[d & 1]) { for (let n = d >> 1; n--;) [a, b] = [6 - b, a]; x.fillRect(X + a, Y + 1 + b + (z > 1 ? z : 0), 1, 1); } X += 10; } this.hudWord(x, s, X, Y + 2, r > 3 ? '#f0c876' : '#d8ccb0', 0, z); });
  },
});
