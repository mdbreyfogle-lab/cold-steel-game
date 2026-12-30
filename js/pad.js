// Game controllers. Pad.read() merges every connected controller (two loose Joy-Cons count as one) into named actions, each 0 to 1.
// A control is written id|b3 (button) or id|a1+0.00 (axis, direction, rest value), so any controller can be set up by pressing things.
const PADS = { ok: 'Choose', back: 'Back, let go of target', target: 'Next target', extra: 'Extract, whole map', l: 'Fire everything', r: 'Fire group 3', zl: 'Fire group 2', zr: 'Fire group 1', minus: 'Range controls, camera straight', plus: 'Pause', up: 'D-pad up, tilt camera', down: 'D-pad down, tilt camera', left: 'D-pad left, turn camera', right: 'D-pad right, turn camera', l3: '', r3: '' };
// Everything a key, button or screen button can do in battle: id: [group, name, devices (k keyboard and mouse, p controller, t screen), short name].
const ACTS = {
  up: ['Walking', 'Walk up', 'k'], down: ['Walking', 'Walk down', 'k'], left: ['Walking', 'Walk left', 'k'], right: ['Walking', 'Walk right', 'k'],
  f1: ['Fighting', 'Fire group 1', 'kpt', 'Fire 1'], f2: ['Fighting', 'Fire group 2', 'kpt', 'Fire 2'], f3: ['Fighting', 'Fire group 3', 'kpt', 'Fire 3'], all: ['Fighting', 'Fire everything ready', 'kpt', 'Fire all'], target: ['Fighting', 'Target the next enemy', 'kpt', 'Target'], drop: ['Fighting', 'Let go of the target', 'kpt', 'Let go'], spec: ['Fighting', 'Outriggers, squads, hacking or meat', 'kp'], lamp: ['Fighting', 'Headlights on or off', 'kpt', 'Lights'], gad: ['Fighting', 'Use the gadget', 'kpt', 'Gadget'], eject: ['Fighting', 'Climb out of your mech', 'kpt', 'Climb out'], q1: ['Fighting', 'Squad, drone or hack 1', 'kp'], q2: ['Fighting', 'Squad, drone or hack 2', 'kp'], q3: ['Fighting', 'Squad, drone or hack 3', 'kp'], q4: ['Fighting', 'Squad, drone or hack 4', 'kp'], q5: ['Fighting', 'Squad, drone or hack 5', 'kp'], salv: ['Fighting', 'Salvage or eat a wreck', 'k'], box: ['Fighting', 'Supplies, instinct or sandbox range', 'kp'], end: ['Fighting', 'Extract after a win', 'kp'],
  v3: ['Camera', '3D or flat view', 'kpt', '3D'], one: ['Camera', 'First person', 'kpt', 'Cockpit'], tail: ['Camera', 'Follow from behind', 'kpt', 'Follow'], camL: ['Camera', 'Turn camera left', 'kp'], camR: ['Camera', 'Turn camera right', 'kp'], camU: ['Camera', 'Tilt camera up', 'kp'], camD: ['Camera', 'Tilt camera down', 'kp'], level: ['Camera', 'Set the camera straight', 'kpt', 'Straight'], zin: ['Camera', 'Zoom in', 'kpt', 'Zoom +'], zout: ['Camera', 'Zoom out', 'kpt', 'Zoom -'],
  pause: ['Game', 'Pause', 'kp'], photo: ['Game', 'Photo mode', 'kpt', 'Photo'], mute: ['Game', 'Sound off or on', 'kpt', 'Sound'], help: ['Game', 'Field guide', 'kpt', 'Guide'], opts: ['Game', 'Options', 'kpt', 'Options'], keys: ['Game', 'This list of controls', 'kp'], full: ['Game', 'Full screen', 'kt', 'Full']
};
// Standard layout: key or button to action. The player's changes ('' for nothing) are kept in S.opt.keys and S.opt.btns, screen buttons in S.opt.taps.
const BINDS = {
  k: { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', Mouse0: 'f1', Mouse2: 'f2', Space: 'f3', Tab: 'target', KeyQ: 'spec', Digit1: 'q1', Digit2: 'q2', Digit3: 'q3', Digit4: 'q4', Digit5: 'q5', KeyF: 'salv', KeyE: 'salv', KeyR: 'box', Enter: 'end', KeyV: 'v3', KeyT: 'one', KeyX: 'tail', KeyZ: 'camL', KeyC: 'camR', KeyP: 'pause', KeyM: 'mute', KeyL: 'lamp', KeyG: 'gad', KeyJ: 'eject', KeyH: 'help', KeyO: 'opts', KeyK: 'keys', KeyN: 'photo' },
  p: { zr: 'f1', zl: 'f2', r: 'f3', l: 'all', target: 'target', r3: 'target', back: 'drop', ok: 'spec', extra: 'end', minus: 'box', plus: 'pause', up: 'camU', down: 'camD', left: 'camL', right: 'camR', l3: 'lamp' }
};
// Actions that last while held, and the key the battle knows them by.
const HOLDS = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', f1: 'Fire1', f2: 'Fire2', f3: 'Space', all: 'FireAll', salv: 'KeyF', camL: 'KeyZ', camR: 'KeyC', camU: 'CamU', camD: 'CamD' };
const KEYOK = c => typeof c === 'string' && /^(Key[A-Z]|Digit\d|Numpad\w{1,12}|Arrow(Up|Down|Left|Right)|Mouse[0234]|Shift(Left|Right)|Space|Tab|Enter|Backspace|Delete|Insert|Home|End|PageUp|PageDown|CapsLock|Minus|Equal|Bracket(Left|Right)|Backslash|Semicolon|Quote|Backquote|Comma|Period|Slash|Intl\w{1,12})$/.test(c);
const bindClean = (m, dev) => { const o = {}; if (m && typeof m === 'object') for (const c of Object.keys(m).slice(0, 150)) if ((dev === 'k' ? KEYOK(c) : Object.hasOwn(BINDS.p, c)) && (m[c] === '' || Object.hasOwn(ACTS, m[c]) && ACTS[m[c]][2].includes(dev)) && m[c] !== (BINDS[dev][c] || '')) o[c] = m[c]; if (dev === 'p' && !Object.values({ ...BINDS.p, ...o }).includes('pause')) for (const c in o) if (BINDS.p[c] === 'pause') delete o[c]; return o; };
const tapClean = a => Array.isArray(a) ? [...new Set(a)].filter(x => typeof x === 'string' && Object.hasOwn(ACTS, x) && ACTS[x][2].includes('t')).slice(0, 4) : [];
const STICKS = { 'ly-': 'Push the left stick up', 'lx+': 'Push the left stick right', 'ry-': 'Push the right stick up', 'rx+': 'Push the right stick right' };
const Pad = {
  use: BINDS.p, on(a) { return Object.keys(this.use).some(k => this.use[k] === a && this.down[k]); }, struck() { return Object.keys(this.hit).length > 0; }, pressed(a) { return Object.keys(this.hit).some(k => this.use[k] === a); },
  map: null, down: {}, hit: {}, v: {}, blocked: false, active: false,
  list() { try { return [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected !== false); } catch (e) { this.blocked = true; return []; } },
  key(p) { return p.id.replace(/\|/g, ''); },
  nintendo(p) { return /057e|nintendo|joy-?con|switch/i.test(p.id) || /^pro controller/i.test(p.id); },
  // What the buttons are called on the connected controller; Nintendo's names when there is none.
  names() { const L = this.list(), id = L.map(p => p.id).join(), n = !L.length || L.some(p => this.nintendo(p)), s = !n && /054c|sony|dualshock|dualsense|playstation/i.test(id), T = (a, b, c) => n ? a : s ? b : c; return { ok: T('A', 'Cross', 'A'), back: T('B', 'Circle', 'B'), target: T('Y', 'Square', 'X'), extra: T('X', 'Triangle', 'Y'), l: T('L', 'L1', 'LB'), r: T('R', 'R1', 'RB'), zl: T('ZL', 'L2', 'LT'), zr: T('ZR', 'R2', 'RT'), minus: T('−', 'Share', 'View'), plus: T('+', 'Options', 'Menu'), l3: 'Left stick press', r3: 'Right stick press', up: 'D-pad up', down: 'D-pad down', left: 'D-pad left', right: 'D-pad right' }; },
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
      ['ok', 'back', 'target', 'extra', 'l', 'r', 'zl', 'zr', 'minus', 'plus', 'l3', 'r3', 'up', 'down', 'left', 'right'].forEach((k, i) => { if (k) on(k, b(n && i < 2 ? 1 - i : i)); });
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
