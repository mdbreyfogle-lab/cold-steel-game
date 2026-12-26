// Game controllers. Pad.read() merges every connected controller (two loose Joy-Cons count as one) into named actions, each 0 to 1.
// A control is written id|b3 (button) or id|a1+0.00 (axis, direction, rest value), so any controller can be set up by pressing things.
const PADS = { ok: 'Choose', back: 'Back, let go of target', target: 'Next target', extra: 'Extract, whole map', l: 'Fire everything', r: 'Fire group 3', zl: 'Fire group 2', zr: 'Fire group 1', minus: 'Range controls, camera straight', plus: 'Pause', up: 'D-pad up, tilt camera', down: 'D-pad down, tilt camera', left: 'D-pad left, turn camera', right: 'D-pad right, turn camera' };
const STICKS = { 'ly-': 'Push the left stick up', 'lx+': 'Push the left stick right', 'ry-': 'Push the right stick up', 'rx+': 'Push the right stick right' };
const Pad = {
  map: null, down: {}, hit: {}, v: {}, blocked: false, active: false,
  list() { try { return [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected !== false); } catch (e) { this.blocked = true; return []; } },
  key(p) { return p.id.replace(/\|/g, ''); },
  nintendo(p) { return /057e|nintendo|joy-?con|switch/i.test(p.id) || /^pro controller/i.test(p.id); },
  name() { const L = this.list(); return L.length ? L.map(p => /joy-?con.*l ?[/+&] ?r|200e/i.test(p.id) ? 'Joy-Con pair' : /joy-?con.*\(r\)|2007/i.test(p.id) ? 'Joy-Con (R)' : /joy-?con|2006/i.test(p.id) ? 'Joy-Con (L)' : /2009|pro controller/i.test(p.id) ? 'Pro Controller' : p.id.replace(/\s*\(.*/, '').slice(0, 40) || 'Controller').join(' and ') : ''; },
  at(L, k) { // value of one control, 0 to 1
    const [id, c] = k.split('|'); let v = 0; for (const p of L) if (this.key(p) === id) { if (c[0] === 'b') { const b = p.buttons[+c.slice(1)]; v = Math.max(v, b ? Math.max(b.value || 0, b.pressed ? 1 : 0) : 0); } else { const m = /^a(\d+)([+-])(-?[\d.]+)$/.exec(c), q = m && p.axes[+m[1]]; if (m && q !== undefined) v = Math.max(v, clamp((q - +m[3]) * (m[2] === '+' ? 1 : -1), 0, 1)); } } return v;
  },
  raw(L) { const o = {}; for (const p of L) { p.buttons.forEach((b, i) => { o[this.key(p) + '|b' + i] = Math.max(b.value || 0, b.pressed ? 1 : 0); }); p.axes.forEach((a, i) => { o[this.key(p) + '|a' + i] = a; }); } return o; },
  read() {
    const L = this.list(), v = { lx: 0, ly: 0, rx: 0, ry: 0 }, big = (k, q) => { if (Math.abs(q) > Math.abs(v[k])) v[k] = q; }, on = (k, q) => { v[k] = Math.max(v[k] || 0, q || 0); }; for (const k in PADS) v[k] = 0;
    const right = p => /joy-?con.*\(r\)|2007/i.test(p.id), pair = L.some(right) && L.some(p => /joy-?con.*\(l\)|2006/i.test(p.id)), M = this.map && Object.values(this.map).some(k => L.some(p => k.startsWith(this.key(p) + '|'))) ? this.map : null;
    for (const p of L) {
      if (M && Object.values(M).some(k => k.startsWith(this.key(p) + '|'))) continue; const b = i => { const q = p.buttons[i]; return q ? Math.max(q.value || 0, q.pressed ? 1 : 0) : 0; }, n = this.nintendo(p), a = p.axes;
      if (pair && right(p) && a.length < 4) { big('rx', a[0] || 0); big('ry', a[1] || 0); } else { big('lx', a[0] || 0); big('ly', a[1] || 0); if (a.length > 3) { big('rx', a[2]); big('ry', a[3]); } }
      // Buttons by place: Nintendo's A is on the right, elsewhere the confirm button is at the bottom.
      ['ok', 'back', 'target', 'extra', 'l', 'r', 'zl', 'zr', 'minus', 'plus', '', 'target', 'up', 'down', 'left', 'right'].forEach((k, i) => { if (k) on(k, b(n && i < 2 ? 1 - i : i)); });
    }
    if (M) { for (const k in PADS) if (M[k]) on(k, this.at(L, M[k])); for (const s of ['lx+', 'ly-', 'rx+', 'ry-']) if (M[s]) { const m = M[s], o = /[|]a/.test(m) ? m.replace(/^(.*\|a\d+)([+-])/, (q, i, d) => i + (d === '+' ? '-' : '+')) : null, q = this.at(L, m) - (o ? this.at(L, o) : 0); big(s.slice(0, 2), s[2] === '+' ? q : -q); } }
    // Round dead zone, then the full range again.
    for (const [x, y] of [['lx', 'ly'], ['rx', 'ry']]) { const l = Math.hypot(v[x], v[y]), q = l < .18 ? 0 : Math.min(1, (l - .18) / .74) / l; v[x] *= q; v[y] *= q; }
    this.hit = {}; let any = Math.hypot(v.lx, v.ly) > .3 || Math.hypot(v.rx, v.ry) > .3; for (const k in PADS) { const d = v[k] > (this.down[k] ? .3 : .5); if (d && !this.down[k]) this.hit[k] = true; this.down[k] = d; any ||= d; }
    this.v = v; this.any = any; this.n = L.length; return v;
  },
  // Setup: the control that moved clearly since base was taken, or ''.
  moved(base, want) { const L = this.list(), r = this.raw(L); for (const k in r) { const w = base[k] ?? 0; if (/\|b\d+$/.test(k)) { if (!want && r[k] > .6 && w < .4) return k; } else if (Math.abs(r[k] - w) > .6) return k + (r[k] > w ? '+' : '-') + w.toFixed(2); } return ''; },
  clean(m) { if (!m || typeof m !== 'object') return null; const o = {}; for (const k of [...Object.keys(PADS), ...Object.keys(STICKS)]) if (typeof m[k] === 'string' && m[k].length < 200 && /^[^|]*\|(b\d+|a\d+[+-]-?[\d.]+)$/.test(m[k])) o[k] = m[k]; return Object.keys(o).length ? o : null; }
};
