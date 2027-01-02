// Cold Steel: replays, of every battle but the sandbox and Training. Three kinds of record, one player for all:
// 1. Battles of your own without a mission (skirmish, modes, Conquest, Boss Hunts, maps of the Workshop; no `k`) are written down by the code that sends a battle to a second player (netHost in net.js, `rec`): ten pictures of the state a second and every event. To watch one, the battle is built again from its seed and fed with that record (netGuest).
// 2. Whatever has a mission (the campaigns, jobs, Last Stand, nests; `k: 'run'`) is fought again: the same battle from the same dice with the same hands. From begin() on, a step and every command roll seeded dice; what only shows or sounds rolls the usual ones, so the view and the options cannot shift them (DRAWN). Written down is what control, sailSteer and scope made of the devices, never the devices, and the commands given between two steps (CMD): a new one of these needs an entry. Every half second a check sum: a replay that no longer agrees stops there.
// 3. Online battles (`k: 'net'`, `you` host or guest): the host writes down what it sends, the guest what it hears; netGuest plays both.
// Writing changes nothing in the battle. The camera, the looks and the pictures are those of photo mode (photo.js), whose clock runs on here: host.film = Replay.
// A record: v version, at when, cfg, sum (the props, so that a map that is built otherwise today is refused), M the mechs at the start, T seconds and L lines (1 and 3); ref the mission, mem, dice, n steps, A C E hands, O commands, S check sums (2); win, secs, who, foes.
const Replay = (() => {
  const LONG = 1500, MAX = 45e6, KEEP = 10, STEP = 1 / 60, SPEED = [.25, .5, 1, 2, 4], copy = o => JSON.parse(JSON.stringify(o)), clock = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`, esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  const sum = B => B.props.reduce((h, o) => (h * 31 + (o.x * 10 | 0) + (o.y * 10 | 0) * 7 + o.k.length) | 0, B.props.length);
  let last = null, lastId = 0, mine = false, B = null, F = null, H = null;

  // ----- writing -----
  const rollCall = b => b.mechs.map(m => [m.ch.id, m.side, m.name, m.pal, m.x, m.y, m.leg, m.torso, ...['arn', 'arx', 'str', 'stx'].map(k => COMPS.map(c => m[k][c]))]);
  // mine: the newest record is that of the battle entered last, so its result may offer it. fresh() at every start.
  const can = c => !c.box && (!c.mission || !!refOf(c.mission)), done = (R, win) => { R.win = !!win; if (R.secs > 3) { last = R; lastId = 0; mine = true; } }, fresh = () => { mine = false; };
  function record(b, cfg) {
    let size = 0, full = false; const R = { v: VERSION, at: Date.now(), cfg, sum: sum(b), M: rollCall(b), T: [], L: [], win: false, secs: 0, who: b.me.ch.id, foes: b.mechs.filter(m => m.side && !m.hull).map(m => m.name).slice(0, 8) };
    const put = (...d) => { if (full) return; const s = JSON.stringify(d); size += s.length; if (b.t > LONG || size > MAX) { full = true; return; } R.T.push(b.t); R.L.push(s); R.secs = b.t; };
    netHost(b, put, put, r => done(R, r));
  }
  // Online, before netHost or netGuest take the battle over. Returns what hears every message; every second picture of the state is enough.
  function online(b, cfg, you) {
    let size = 0, full = false, n = -9; const flip = you === 'guest' && b.cfg.duel, me = you === 'guest' ? b.guest : b.me, R = { k: 'net', you, v: VERSION, at: Date.now(), cfg, sum: sum(b), M: rollCall(b), T: [], L: [], win: false, secs: 0, who: me.ch.id, foes: b.mechs.filter(m => !m.side === !!flip && !m.hull).map(m => m.name).slice(0, 8) };
    const hear = (...d) => { if (full || d[0] !== 'ev' && d[0] !== 'st') return; if (d[0] === 'st') { if (!(d[1]?.[0] >= n + 2)) return; n = d[1][0]; } const s = JSON.stringify(d); size += s.length; if (b.t > LONG || size > MAX) { full = true; return; } R.T.push(b.t); R.L.push(s); R.secs = b.t; };
    hear.on = () => { if (you === 'guest') { const h = b.hear, c = b.close_; b.hear = d => { if (!b.done) hear(...d); h(d); }; b.close_ = r => { if (!b.done) done(R, r.win); c(r); }; } else { const f = b.finish; b.finish = () => { if (!b.done) done(R, b.over === 'win'); f(); }; } }; return hear;
  }

  // ----- writing a mission: dice, hands, commands -----
  // Where a mission is found again, and what it is called.
  const BOOK = { camp: ['The Mercenary', () => MISSIONS], twenty: ['Twenty', () => TWENTY], debt: ['Debt', () => DEBT], echo: ['The Long Echo', () => ECHO], passenger: ['Passenger', () => PASS], vesper: ['The Walking Cathedral', () => VESP], inquest: ['The Inquest', () => [...INQ, INQ_X]], supper: ['The Supper', () => SUPPER], light: ['Old Light', () => LIGHT.flatMap(c => c.parts)], sublet: ['Sublet', () => SUBLET], small: ['Small Hours', () => SMALL] };
  const refOf = M => { if (M === HORDE) return ['horde']; if (M.cqn) return ['nest', M.lv]; if (M.duel) return ['duel', M.duel, M.me]; for (const k in CREW_M) if (CREW_M[k] === M) return ['crew', k]; for (const k in BOOK) { const i = BOOK[k][1]().indexOf(M); if (i >= 0) return [k, i]; } return null; };
  const missionOf = ([k, i, me]) => k === 'horde' ? HORDE : k === 'nest' ? Conq.nest(i) : k === 'duel' ? RIVALS[i] && crewDuel(i, me) : k === 'crew' ? CREW_M[i] : BOOK[k]?.[1]()[i];
  // Bytes in and out. A lane holds one entry per step or call; those in which nothing changed are only counted.
  function pen() {
    let a = new Uint8Array(4096), v = new DataView(a.buffer), n = 0, idle = 0; const room = k => { if (n + k > a.length) { const b = new Uint8Array(a.length * 2); b.set(a); a = b; v = new DataView(a.buffer); } }, u8 = x => { room(1); a[n++] = x; }, int = x => { while (x > 127) { u8(x & 127 | 128); x = x / 128 | 0; } u8(x); }, rest = () => { if (idle) { u8(0); int(idle); idle = 0; } };
    return { u8, int, f64: x => { room(8); v.setFloat64(n, x); n += 8; }, head: h => { if (!h) { idle++; return; } rest(); u8(h); }, get size() { return n; }, text() { rest(); let s = ''; for (let i = 0; i < n; i += 8192) s += String.fromCharCode(...a.subarray(i, Math.min(n, i + 8192))); return btoa(s); } };
  }
  function eye(t) { const s = atob(t), a = Uint8Array.from(s, c => c.charCodeAt(0)), v = new DataView(a.buffer); let n = 0, idle = 0; const int = () => { let x = 0, k = 1, b; do { b = a[n++] ?? 0; x += (b & 127) * k; k *= 128; } while (b > 127); return x; }; return { u8: () => a[n++], int, f64: () => { n += 8; return v.getFloat64(n - 8); }, head: () => { if (idle) { idle--; return 0; } if (n >= a.length) return 0; const h = a[n++]; if (h) return h; idle = int() - 1; return 0; } }; }
  const dice = s => { const f = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.at = () => s; return f; };
  const CMD = ['deploy', 'order', 'hack', 'gadUse', 'beamer', 'footBail', 'footHide', 'skill', 'supply', 'surge', 'gain', 'tenAsk'], DRAWN = ['fx', 'camera', 'scope', 'burst', 'chunk', 'smoke', 'dust', 'boom', 'num', 'float', 'flames'];
  // The dice of a battle: roll(f) runs f with them, plain(f) inside it with the browser's own.
  const split = seed => { const d = dice(seed), q = { d, own: Math.random, roll(f) { const o = Math.random; if (o !== q.d) q.own = o; Math.random = q.d; try { return f(); } finally { Math.random = o; } }, plain(f) { const o = Math.random; Math.random = q.own; try { return f(); } finally { Math.random = o; } } }; return q; };
  function loose(b, q) {  for (const f of DRAWN) { const o = b[f]; b[f] = function (...a) { const r = Math.random; Math.random = q.own; try { return o.apply(b, a); } finally { Math.random = r; } }; } }
  const hushed = (q, f) => { const p = Snd.play; Snd.play = (...a) => q.plain(() => p.apply(Snd, a)); try { return q.roll(f); } finally { Snd.play = p; } };
  function check(b, q, i) { let h = q.d.at() ^ i; const k = v => { h = Math.imul(h ^ v, 16777619); h ^= h >>> 13; }; for (const m of b.mechs) { k(m.x * 64 | 0); k(m.y * 64 | 0); k((m.dead ? 1 : 0) + (m.side ? 2 : 0) + (m === b.me ? 4 : 0)); let s = m.heat || 0; for (const c of COMPS) s += m.arn[c] + m.str[c]; k(s * 16 | 0); } k(b.shots.length); k(b.wrecks.length); k(b.over ? 1 : 0); if (!i) k(sum(b)); return h >>> 0; }
  const EVERY = 30, FULL = 12e6, HAND = { touch: { l: null, r: null, ang: 0, hold: 0, fT: -9 }, pad: { l: null, r: null, ang: 0, hold: 0, fT: -9, trig: 0 } };
  const aimD = (m, a, d, dt) => d + (Math.hypot(a.x - m.x, a.y - m.y) - d) * Math.min(1, dt * 7);
  // Builds the battle (make) and writes it down.
  function begin(C, mem, make) {
    const { mission, teach, mem: _, ...c } = C, ref = refOf(mission), R = { k: 'run', ref, n_: mission.title, v: VERSION, at: Date.now(), cfg: copy(c), mem: mem ? copy(mem) : null, dice: Math.random() * 4294967296 | 0, n: 0, O: [], S: [], win: false, secs: 0, foes: [] }, q = split(api.die ?? R.dice), b = hushed(q, make); if (api.roll) q.d = api.roll(b);
    const A = pen(), I = pen(), E = pen(), was = { kind: 0, pick: null, aid: 'null', aidO: null, ix: 0, iy: 0, ax: 0, ay: 0, tgt: null, trig: 0, lock: 0, shots: '', spot: false }, met = new Set(), idx = m => b.mechs.indexOf(m) + 1; let deep = 0, full = false, over = false, on = false; R.who = b.me.ch.id; R.S.push(check(b, q, 0)); loose(b, q);
    const write = f => { if (!full) { f(); if (A.size + I.size + E.size > FULL) { full = true; R.n = R.now; } } }; R.now = 0;
    const order = (f, ...a) => { const p = b.pickT !== was.pick ? idx(was.pick = b.pickT) : -1; R.O.push([R.now, p, f, ...a]); };
    for (const f of CMD) { const o = b[f]; if (o) b[f] = function (...a) { if (deep) return o.apply(b, a); if (!full) { const t = f === 'footBail' ? b.outT || 0 : 0; order(f, t, ...a.map(v => v instanceof Mech ? { m: v === b.me ? -1 : idx(v) } : v)); } deep++; try { return hushed(q, () => o.apply(b, a)); } finally { deep--; } }; }
    // What the hands did in one call, and the guns that went off in it. They roll the dice of the battle, aiming does not.
    const hands = name => { const o = b[name]; b[name] = function (m, dt) {
      if (on || full) return o.call(b, m, dt); on = true; const d0 = m.aimD, sh = [], fire = b.fire; b.fire = function (m, w) { const i = m.w.indexOf(w); if (i >= 0) sh.push(i); return q.roll(() => fire.call(b, m, w)); }; try { q.plain(() => o.call(b, m, dt)); } finally { b.fire = fire; on = false; }
      const w = was, a = b.aim || m, S = sh.join(), tr = m.trig | (m.ch.sail && m.shone === b.t + .3 ? 128 : 0), far = m.aimA !== Math.atan2(a.y - m.y, a.x - m.x) || m.aimD !== aimD(m, a, d0, dt), h = (m.ix !== w.ix || m.iy !== w.iy ? 1 : 0) | (a.x !== w.ax || a.y !== w.ay ? 2 : 0) | (m.tgt !== w.tgt ? 4 : 0) | (tr !== w.trig ? 8 : 0) | (b.lockT !== w.lock ? 16 : 0) | (S !== w.shots ? 32 : 0) | (far ? 64 : 0) | (b.pickT !== w.pick ? 128 : 0);
      I.head(h); if (h & 1) { I.f64(w.ix = m.ix); I.f64(w.iy = m.iy); } if (h & 2) { I.f64(w.ax = a.x); I.f64(w.ay = a.y); } if (h & 128) I.int(idx(w.pick = b.pickT)); if (h & 4) { w.tgt = m.tgt; const i = idx(m.tgt); I.int(!m.tgt ? 0 : i ? i + 1 : 1); } if (h & 8) I.u8(w.trig = tr); if (h & 16) I.f64(w.lock = b.lockT); if (h & 32) { w.shots = S; I.int(sh.length); sh.forEach(I.int); } if (h & 64) { I.f64(m.aimA); I.f64(m.aimD); }
    }; }; hands('control'); hands('sailSteer');
    { const o = b.scope; b.scope = dt => { o(dt); if (!full) { const s = !!b.spot; E.head(s !== was.spot ? 1 : 0); was.spot = s; } }; }
    { const o = b.finish; b.finish = () => { if (b.done) return; if (!full) R.n = R.now + (deep ? 1 : 0); R.secs = R.n / 60; R.foes = [...met].slice(0, 8); R.A = A.text(); R.C = I.text(); R.E = E.text(); delete R.now; full = true; over = true; done(R, b.over === 'win'); q.plain(() => o.call(b)); }; }
    const step = b.step; b.step = dt => {
      write(() => { const k = b.keys, t = was, kind = (k.KeyF || k.KeyE ? 1 : 0) | (k.Space ? 2 : 0) | (b.touch ? 4 : 0) | (b.pad ? 8 : 0), h = (kind !== t.kind ? 1 : 0) | (b.pickT !== t.pick ? 2 : 0); if (b.aid !== t.aidO) { t.aidO = b.aid; const s = JSON.stringify(b.aid ?? null); if (s !== t.aid) { t.aid = s; order('aid', 0, JSON.parse(s)); } } A.head(h); if (h & 1) A.u8(t.kind = kind); if (h & 2) A.int(idx(t.pick = b.pickT)); });
      deep++; try { hushed(q, () => step.call(b, dt)); } finally { deep--; } if (over || full) return; R.n = ++R.now; if (R.n % EVERY === 0) { R.S.push(check(b, q, R.n)); for (const m of b.mechs) if (m.side && m.met && !m.hull) met.add(m.name); }
    }; return b;
  }
  // The same battle again, led by the hands of the record. Null if this version has no such mission or builds it otherwise.
  function again(r) {
    const M = missionOf(r.ref); if (!M) return null; const q = split(r.dice), c = { ...copy(r.cfg), mission: M }, mem = r.mem && copy(r.mem), b = hushed(q, () => { const b = new Battle(c, quiet); if (b.mem = mem) Past.setup(b); return b; }); if (check(b, q, 0) !== r.S[0]) return null; loose(b, q);
    const A = eye(r.A), I = eye(r.C), E = eye(r.E), w = { kind: 0, ix: 0, iy: 0, aim: { x: 0, y: 0 }, tgt: null, trig: 0, lock: 0, shots: [], spot: false }, mech = i => b.mechs[i - 1] || null; let n = 0, o = 0, nid = 0;
    const hands = (m, dt) => {
      const h = I.head(), d0 = m.aimD; if (h & 1) { w.ix = I.f64(); w.iy = I.f64(); } if (h & 2) w.aim = { x: I.f64(), y: I.f64() }; if (h & 128) b.pickT = mech(I.int()); if (h & 4) { const i = I.int(); w.tgt = i === 1 ? b.pickT : mech(i - 1); } if (h & 8) w.trig = I.u8(); if (h & 16) w.lock = I.f64(); if (h & 32) w.shots = Array.from({ length: I.int() }, I.int);
      m.ix = w.ix; m.iy = w.iy; b.aim = { ...w.aim }; m.tgt = w.tgt; if (m.tgt) b.mark = { e: m.tgt, t: b.t }; if (h & 64) { m.aimA = I.f64(); m.aimD = I.f64(); } else { m.aimA = Math.atan2(b.aim.y - m.y, b.aim.x - m.x); m.aimD = aimD(m, b.aim, d0, dt); } m.trig = w.trig & 127; if (w.trig & 128) m.shone = b.t + .3; b.lockT = w.lock; for (const i of w.shots) if (m.w[i]) b.fire(m, m.w[i]);
    };
    b.control = b.sailSteer = hands; b.camera = b.toast = b.finish = () => { }; b.scope = () => { if (E.head()) w.spot = !w.spot; b.spot = w.spot && b.aim ? { x: b.aim.x, y: b.aim.y, st: { sens: 130 } } : null; }; b.film = true; b.aid = null; b.touch = b.pad = null;
    const step = b.step.bind(b), draw = b.draw.bind(b), call = m => { m.nid ??= nid++; }; b.mechs.forEach(call); call(b.me);
    // While it thinks the battle knows nothing of the camera that watches it, and while it is drawn the whole field may be seen.
    b.step = dt => {
      const v = { spec: b.spec, fp: b.fp, keys: b.keys, x: b.cam.x, y: b.cam.y }; b.spec = null; b.fp = false;
      hushed(q, () => { for (; o < r.O.length && r.O[o][0] === n; o++) { const [, p, f, t, ...a] = r.O[o]; if (p >= 0) b.pickT = mech(p); if (f === 'aid') b.aid = a[0]; else if (CMD.includes(f) && b[f]) { if (t) b.outT = t; b[f](...a.map(v => v?.m !== undefined ? v.m < 0 ? b.me : mech(v.m) : v)); if (t === 1e9) b.outT = 0; } } const h = A.head(); if (h & 1) w.kind = A.u8(); if (h & 2) b.pickT = mech(A.int()); b.keys = { KeyF: !!(w.kind & 1), Space: !!(w.kind & 2) }; b.touch = w.kind & 4 ? { ...HAND.touch } : null; b.pad = w.kind & 8 ? { ...HAND.pad } : null; step(dt); });
      b.touch = b.pad = null; b.keys = v.keys; b.spec = v.spec; b.fp = v.fp; b.cam.x = v.x; b.cam.y = v.y; b.mechs.forEach(call); call(b.me); n++; if (n % EVERY === 0 && n / EVERY < r.S.length /* none for a battle that ended within that very step */ && check(b, q, n) !== r.S[n / EVERY]) b.film_off = true; b.film_n = n;
    };
    b.draw = x => { const L = F?.all && B === b ? b.mechs.map(m => [m, m.vis]) : []; b.spec = L.length ? {} : null; for (const [m] of L) m.vis = !m.dead && !m.under; try { draw(x); } finally { for (const [m, v] of L) m.vis = v; } };
    b.film_n = 0; return b;
  }

  // ----- on this device: the packed records and a list of them -----
  const db = f => new Promise((ok, no) => { const o = indexedDB.open('cold-steel-replays', 1); o.onupgradeneeded = () => { o.result.createObjectStore('list', { keyPath: 'id' }); o.result.createObjectStore('data'); }; o.onerror = () => no(o.error); o.onsuccess = () => { const t = o.result.transaction(['list', 'data'], 'readwrite'), r = f(t.objectStore('list'), t.objectStore('data')); t.oncomplete = () => { o.result.close(); ok(r?.result); }; t.onerror = t.onabort = () => { o.result.close(); no(t.error); }; }; });
  const pipe = (d, S) => new Response(new Blob([d]).stream().pipeThrough(S)).arrayBuffer();
  const list = () => db(l => l.getAll()).then(a => a.sort((p, q) => q.at - p.at));
  const title = r => { const c = r.cfg; if (r.k === 'run') { const [k, i] = r.ref; return k === 'horde' ? 'Last Stand, ' + (c.own ? c.own.n : BIOMES[c.biome].name) : k === 'nest' ? 'Conquest, ' + r.n_ + ', ' + BIOMES[c.biome].name : (k === 'duel' ? RIVALS[i]?.name || 'Crew' : BOOK[k]?.[0] || 'Crew') + ', ' + r.n_; } return (r.k ? c.duel ? 'Online duel, ' : 'Online co-op, ' : '') + (c.hunt ? WAR[c.hunt.k]?.name || 'Boss Hunt' : c.own ? c.own.n : c.cq ? 'Conquest' : c.mode ? MODES[c.mode].name : c.wide ? 'Wide Field' : r.k ? '' : 'Skirmish') + (c.own ? '' : (r.k && !c.hunt && !c.mode ? '' : ', ') + BIOMES[c.biome].name); };
  const info = r => ({ at: r.at, n: title(r), win: r.win, secs: r.secs, who: r.who, foes: r.foes, v: r.v });
  // Resolves with a word for the player.
  async function keep(r = last) {
    if (!r) return 'Nothing to keep'; if (r === last && lastId) return 'Kept already'; if ((await list()).length >= KEEP) return `Only ${KEEP} fit. Delete one first`;
    const z = typeof CompressionStream === 'function', t = new TextEncoder().encode(JSON.stringify(r)), d = z ? await pipe(t, new CompressionStream('gzip')) : t.buffer, id = Date.now(); await db((l, q) => { q.put({ z, d }, id); return l.put({ id, ...info(r), size: d.byteLength }); }); if (r === last) lastId = id; return 'Kept';
  }
  async function load(id) { const q = await db((l, d) => d.get(id)); if (!q) throw Error('gone'); return JSON.parse(new TextDecoder().decode(q.z ? await pipe(q.d, new DecompressionStream('gzip')) : q.d)); }
  const drop = id => db((l, d) => { d.delete(id); return l.delete(id); }).then(() => { if (id === lastId) lastId = 0; });

  // ----- watching -----
  const quiet = { shake: () => false, hush: () => { }, nums: () => false, auto: () => true, phase: () => { }, end: () => { } };
  function build(r) {
    if (r.k === 'run') return again(r); const c = copy(r.cfg), b = new Battle(c, quiet); if (c.mem) { b.mem = c.mem; Past.setup(b); } if (sum(b) !== r.sum || b.mechs.length !== r.M.length || b.mechs.some((m, i) => m.ch.id !== r.M[i][0])) return null;
    b.mechs.forEach((m, i) => { const q = r.M[i]; Object.assign(m, { side: q[1], name: q[2], pal: q[3], x: q[4], y: q[5], leg: q[6], torso: q[7], key: '' }); ['arn', 'arx', 'str', 'stx'].forEach((k, n) => COMPS.forEach((p, j) => { m[k][p] = q[8 + n][j]; })); });
    b.film = r.you || true; if (r.you) for (const m of [b.me, b.guest]) { m.tag = m.name; m.human = false; } if (r.you !== 'guest') b.guest = b.me; b.guest.stat = { ...b.stat }; netGuest(b, () => { }, () => { }); b.control = b.scope = b.camera = b.toast = () => { }; b.comms = []; b.touch = b.pad = null; b.hurtT = -9; b.senT = 0;
    const sense = b.sense; b.sense = function () { sense.call(b); if (F?.all) for (const m of b.mechs) m.vis = !m.dead && !m.under; }; return b;
  }
  // host: use(B) makes a battle the one on the screen, view, scale, back as for photo mode, flip() changes between the flat and the 3D view, three() whether 3D is there. False if the record does not fit this version.
  function open(r, host) {
    if (F) return false; const b = build(r); if (!b) return false; H = host; B = b; F = { r, i: 0, acc: 0, on: true, speed: 1, goal: null, all: r.k !== 'run', who: b.me, pos: [b.me.x, b.me.y], behind: false, off: 0, yaw: 0, list: '', clip: null, end: r.k === 'run' ? r.n / 60 - .002 : r.secs, play: null, cut: false };
    host.use(b); b.spec = F.all ? {} : null; b.cam.x = b.me.x; b.cam.y = b.me.y; Photo.open(b, { ...host, back: shut, words: [CHASSIS[r.who]?.name || '', title(r)], film: Replay }); return true;
  }
  function shut() { unmute(); stopClip(true); const h = H; F = B = H = null; h.back(); }
  // Fast through the record without a sound.
  const mute = () => { if (!F.play) { F.play = Snd.play; Snd.play = () => { }; } }, unmute = () => { if (F?.play) { Snd.play = F.play; F.play = null; } };
  function feed(dt) {
    if (F.r.k === 'run') { B.step(STEP); B.shake = 0; if (B.film_off) { /* the last place where it still agreed */ F.end = Math.max(0, B.film_n - EVERY) / 60; F.cut = true; F.on = false; return seek(F.end); } if (F.want !== undefined) { const m = B.mechs.find(m => m.nid === F.want); if (m) { F.who = m; F.want = undefined; F.pos = [m.x, m.y]; F.hop = true; } } return body(); }
    const { r } = F, t = B.t + dt; while (F.i < r.T.length && r.T[F.i] <= t) { try { B.hear(JSON.parse(r.L[F.i])); } catch (e) { console.warn('replay', e); } F.i++; } B.spec = F.all ? {} : null; B.step(dt); B.shake = 0; B.comms = []; body();
  }
  const body = () => { if (F.me !== B.me) { if (F.who === F.me) { F.who = B.me; F.hop = !!F.r.k; } F.me = B.me; } };
  function seek(t) {
    t = clamp(t, 0, F.end); if (t < B.t - .05) { const n = B.mechs.findIndex(m => m === F.who), b = build(F.r), me = F.who === B.me, id = F.who?.nid; F.i = 0; F.acc = 0; F.want = undefined; if (F.r.k !== 'run') F.who = me || n < 0 ? F.who && b.me : b.mechs[n] || b.me; else if (F.who && !me) { F.who = b.mechs.find(m => m.nid === id) || b.me; if (F.who.nid !== id) F.want = id; } else if (F.who) F.who = b.me; F.me = b.me; Photo.swap(b, H.use); B = b; F.pos = F.who && [F.who.x, F.who.y]; } F.goal = t; F.jump = true; F.at = F.shown = null;
  }
  // Called by photo mode for every picture on the screen, with real seconds.
  function step(dt) {
    if (!F) return; const w0 = F.who; if (F.goal !== null) { mute(); const t0 = performance.now(); while (B.t < F.goal && performance.now() - t0 < 45) feed(Math.min(.1, Math.max(.001, F.goal - B.t))); if (B.t >= F.goal - .002) { F.goal = null; unmute(); } }
    else if (F.on && dt) { F.acc = Math.min(F.acc + dt * F.speed, STEP * 8); while (F.acc >= STEP && B.t < F.end && F.goal === null) { F.acc -= STEP; feed(STEP); } if (B.t >= F.end && F.goal === null) { F.on = false; } }
    const m = F.who; if (m && !m.dead) { if (F.pos && (m === w0 || F.hop)) { F.hop = false; const P = F.at || { x: B.cam.x, y: B.cam.y }, s = F.shown || P; P.x += m.x - F.pos[0] + B.cam.x - s.x; P.y += m.y - F.pos[1] + B.cam.y - s.y; if (F.jump && !F.behind) { P.x = m.x; P.y = m.y; } const [hx, hy] = B.fp ? [10, 10] : B.rim(), lim = (v, h, M) => h * 2 >= M ? M / 2 : clamp(v, h, M - h); B.cam.x = lim(P.x, hx, MAPW); B.cam.y = lim(P.y, hy, MAPH); F.at = P; F.shown = { ...B.cam }; } F.pos = [m.x, m.y]; } else F.pos = null; if (F.goal === null) F.jump = false; if (F.behind) { chase(dt); F.at = F.shown = null; } bar();
  }
  // Behind a machine, over its shoulder. Turning the camera by hand shifts the place it stands at.
  function chase(dt) {
    const m = F.who; if (!B.fp || !m || m.dead) return; if (F.yaw !== null) F.off += angDiff(B.yaw, F.yaw); const r = 46 + m.hgt * 1.5, want = m.torso + F.off; F.dir = F.yaw === null || F.jump ? want : F.dir + angDiff(want, F.dir) * (1 - Math.exp(-(dt || 0) * 5)); B.cam.x = clamp(m.x - Math.cos(F.dir) * r, 12, MAPW - 12); B.cam.y = clamp(m.y - Math.sin(F.dir) * r, 12, MAPH - 12); B.yaw = F.dir + Math.PI / 2; F.yaw = B.yaw; Photo.rise(m.hgt * 1.25 + 14 + (m.hop || 0));
  }
  function follow(m, jump = true) { F.who = m; F.at = F.shown = null; F.yaw = null; F.pos = m && !m.dead ? [m.x, m.y] : null; if (m && jump && !m.dead && !F.behind) { B.cam.x = m.x; B.cam.y = m.y; } }
  function behind(yes) { F.behind = yes; F.at = F.shown = null; F.yaw = null; F.off = 0; if (yes) { if (!F.who || F.who.dead) follow(B.me.dead ? B.mechs.find(m => !m.dead) || B.me : B.me, false); B.pit = -.12; } }

  // ----- the bar under the picture -----
  const $ = q => document.querySelector('#photo ' + q);
  const html = () => `<div class="film panel"><button id="flPlay" class="go">Pause</button><button id="flBack">Back 10</button><input id="flAt" type="range" min="0" max="${F.end}" step=".1" value="0" aria-label="Place in the replay"><output id="flT"></output><label>Speed<select id="flSpeed">${SPEED.map(v => `<option value="${v}" ${v === F.speed ? 'selected' : ''}>${v === .25 ? 'Quarter' : v === .5 ? 'Half' : v === 1 ? 'Normal' : v + ' times'}</option>`).join('')}</select></label><label>Follow<select id="flWho"></select></label>${clips() ? '<button id="flClip">Record clip</button>' : ''}<p id="flCut" class="hot" aria-live="polite" ${F.cut ? '' : 'hidden'}>The game has changed since this battle. The replay can only go as far as this.</p></div>`;
  const extra = () => `<label>Show the whole field<input id="flAll" type="checkbox" ${F.all ? 'checked' : ''}></label>${H.three() ? `<label>3D view<input id="fl3" type="checkbox" ${B.v3 ? 'checked' : ''}></label>` : ''}<button id="flKeep">${F.r === last && !lastId ? 'Keep this replay' : 'Kept'}</button>`;
  function bind() {
    F.list = ''; $('#flPlay').onclick = play; $('#flBack').onclick = () => seek(B.t - 10); $('#flAt').oninput = e => { F.drag = true; $('#flT').textContent = clock(+e.target.value) + ' / ' + clock(F.end); }; $('#flAt').onchange = e => { F.drag = false; seek(+e.target.value); }; $('#flSpeed').onchange = e => { F.speed = +e.target.value; };
    $('#flWho').onchange = e => { const v = e.target.value; F.want = undefined; follow(v === '' ? null : B.me.nid === +v ? B.me : B.mechs.find(m => m.nid === +v) || null); if (!F.who && F.behind) Photo.low('up'); }; $('#flAll').onchange = e => { F.all = e.target.checked; B.spec = F.all ? {} : null; if (F.r.k !== 'run') B.sense(); };
    const c = $('#flClip'), k = $('#flKeep'), t = $('#fl3'); if (c) c.onclick = () => F.clip ? stopClip() : startClip(); k.disabled = F.r !== last || !!lastId; k.onclick = () => { k.disabled = true; keep(F.r).then(s => { k.textContent = s; k.disabled = s === 'Kept' || s === 'Kept already'; }, () => { k.textContent = 'This browser cannot keep it'; }); }; if (t) t.onchange = () => { stopClip(); F.behind = false; Photo.turn(H.flip); };
  }
  function play() { if (!F.on && B.t >= F.end - .05) { F.on = true; return seek(0); } F.on = !F.on; }
  function bar() {
    const p = $('#flPlay'); if (!p) return; const w = F.goal !== null ? 'Winding' : F.on ? 'Pause' : B.t >= F.end - .05 ? 'Again' : 'Play'; if (p.textContent !== w) p.textContent = w; if (!F.drag) { $('#flAt').value = B.t; const s = clock(B.t) + ' / ' + clock(F.end); if ($('#flT').textContent !== s) $('#flT').textContent = s; }
    const L = B.mechs.filter(m => !m.dead && !m.hull && !m.owner || m === F.who); if (F.r.k === 'run' && !B.me.dead && !L.includes(B.me)) L.unshift(B.me); const k = L.map(m => m.nid + m.side + (m === B.me)).join() + '|' + (F.who?.nid ?? ''); if (k !== F.list && document.activeElement !== $('#flWho')) { F.list = k; $('#flWho').innerHTML = `<option value="">Nobody</option>` + L.map(m => `<option value="${m.nid}" ${m === F.who ? 'selected' : ''}>${esc(m === B.me ? 'You' : m.name)}${m.side ? ', enemy' : ''}</option>`).join(''); }
    if (F.cut && $('#flCut').hidden) { $('#flCut').hidden = false; $('#flAt').max = F.end; } const c = F.clip, b = $('#flClip'); if (c) { const s = (performance.now() - c.t0) / 1000; b.textContent = 'Stop, ' + clock(s); if (s > 60) stopClip(); } else if (b && b.textContent !== 'Record clip') b.textContent = 'Record clip';
  }
  function key(c) { if (c === 'Space') play(); else if (c === 'Comma') seek(B.t - 5); else if (c === 'Period') seek(B.t + 5); else return false; return true; }

  // ----- a clip: what the screen shows, without the bar, with sound -----
  const MIME = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'], clips = () => typeof MediaRecorder === 'function' && !!HTMLCanvasElement.prototype.captureStream;
  function startClip() {
    const [, , w, h] = Photo.rect(), k = Math.min(1920 / Math.max(w, h), Math.max(1, 1280 / Math.max(w, h))), c = mkCanvas(Math.round(w * k / 2) * 2, Math.round(h * k / 2) * 2), mime = MIME.find(m => MediaRecorder.isTypeSupported(m)), x = c.getContext('2d'); x.fillRect(0, 0, c.width, c.height); Snd.init(); const s = c.captureStream(30), a = Snd.tap(); a?.getAudioTracks().forEach(t => s.addTrack(t));
    let r; try { r = new MediaRecorder(s, { mimeType: mime, videoBitsPerSecond: 9e6 }); } catch (e) { console.warn(e); return; } const q = F.clip = { r, c, x, t0: performance.now(), D: [], off: false }; r.ondataavailable = e => e.data.size && q.D.push(e.data); r.onstop = () => { s.getTracks().forEach(t => t.stop()); if (!q.off && F) { F.on = false; Photo.film(new Blob(q.D, { type: r.mimeType || mime })); } }; r.start(1000); if (!F.on) play();
  }
  function stopClip(off) { const q = F?.clip; if (!q) return; F.clip = null; q.off = !!off; if (q.r.state !== 'inactive') q.r.stop(); }
  // After every drawn picture.
  function drawn() { const q = F?.clip; if (q) Photo.copy(q.c, q.x); }

  const api = { record, online, begin, fresh, can, dice, open, step, html, extra, bind, key, drawn, behind, follow, keep, load, drop, list, title, info, clock, KEEP, stop: () => stopClip(), get last() { return last; }, get lastId() { return lastId; }, get F() { return F; }, get on() { return !!F; }, get mine() { return mine && !!last; } }; return api;
})();
