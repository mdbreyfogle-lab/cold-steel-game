// Online play for two. Net is the connection (WebRTC, introduced by /api/room); netHost and netGuest turn a Battle into the two ends of a match.
// The host's device runs the battle. The guest sends sticks, aim and triggers, and shows what the host reports.
// ev (reliable): things that happen. st (fast, may be lost): where everything is, 20 times a second.
const NET_V = LIB_SIG ? '17 ' + LIB_SIG.split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) : 17;
const Net = {
  pc: null, ch: null, fast: null, role: '', state: 'off', code: '', peer: null, on: () => { }, change: () => { }, note: '', heard: 0, run: 0,
  async api(body, q = '') { let r; try { r = await fetch(Vault.host + '/api/room' + q, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' }); } catch (e) { throw Error('site'); } let j = null; try { j = await r.json(); } catch (e) { throw Error('site'); } if (!r.ok) throw Error(j.error || 'site'); return j; },
  why(e) { return { site: 'The game\'s server cannot be reached. Check the connection. Some pages, such as the version inside Claude, do not allow it.', 'no room': 'No room with that code. Codes last ten minutes.', full: 'Someone has already joined that room.', busy: 'No room free. Try again.', late: 'Nobody joined within ten minutes.', path: 'The two devices could not reach each other. A strict office, school or mobile network usually causes this. Try another network.' }[e.message] || 'The connection failed. Try again.'; },
  set(s, note = '') { this.state = s; this.note = note; this.change(); },
  make() {
    this.close(true); const n = ++this.run, pc = this.pc = new RTCPeerConnection({ iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] });
    pc.onconnectionstatechange = () => { if (n !== this.run) return; if (pc.connectionState === 'failed') this.lost(this.state === 'on' ? '' : 'path'); };
    return pc;
  },
  wire(c) { const n = this.run; if (c.label === 'st') this.fast = c; else this.ch = c; c.onopen = () => { if (n === this.run && this.ch?.readyState === 'open' && this.fast?.readyState === 'open') { clearTimeout(this.limit); this.heard = Date.now(); this.set('on'); } }; c.onclose = () => { if (n === this.run) this.lost(); }; c.onmessage = m => { if (n !== this.run) return; this.heard = Date.now(); let d; try { d = JSON.parse(m.data); } catch (e) { return; } if (Array.isArray(d)) this.on(d); }; },
  // Waits until the browser has found its addresses, so that one message each way is enough.
  async full(pc, d) { await pc.setLocalDescription(d); if (pc.iceGatheringState !== 'complete') await new Promise(r => { const t = setTimeout(r, 2500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); }); return pc.localDescription.sdp; },
  async host() {
    const pc = this.make(), n = this.run; this.role = 'host'; this.set('making');
    try {
      this.wire(pc.createDataChannel('ev')); this.wire(pc.createDataChannel('st', { ordered: false, maxRetransmits: 0 }));
      const { code, key } = await this.api({ offer: await this.full(pc, await pc.createOffer()) }); if (n !== this.run) return; this.code = code; this.set('waiting');
      for (const end = Date.now() + 595e3; ;) { await new Promise(r => setTimeout(r, 2500)); if (n !== this.run) return; if (Date.now() > end) throw Error('late'); let a; try { a = await this.api(null, `?code=${code}&key=${key}`); } catch (e) { if (e.message === 'site') continue; throw e; } if (n !== this.run) return; if (a.answer) { await pc.setRemoteDescription({ type: 'answer', sdp: a.answer }); this.set('joining'); this.limit = setTimeout(() => n === this.run && this.state !== 'on' && this.lost('path'), 20000); return; } }
    } catch (e) { if (n === this.run) { this.close(true); this.set('off', this.why(e)); } }
  },
  async join(code) {
    const pc = this.make(), n = this.run; this.role = 'guest'; this.code = code; this.set('joining');
    try {
      pc.ondatachannel = e => this.wire(e.channel); const { offer } = await this.api(null, '?code=' + encodeURIComponent(code)); await pc.setRemoteDescription({ type: 'offer', sdp: offer });
      const answer = await this.full(pc, await pc.createAnswer()); if (n !== this.run) return; await this.api({ code, answer }); this.limit = setTimeout(() => n === this.run && this.state !== 'on' && this.lost('path'), 25000);
    } catch (e) { if (n === this.run) { this.close(true); this.set('off', this.why(e)); } }
  },
  send(...d) { if (this.ch?.readyState === 'open') try { this.ch.send(JSON.stringify(d)); } catch (e) { } },
  quick(...d) { if (this.fast?.readyState === 'open' && this.fast.bufferedAmount < 60000) try { this.fast.send(JSON.stringify(d)); } catch (e) { } },
  lost(why = '') { if (this.state === 'off') return; const was = this.state === 'on'; this.close(true); this.set('off', why ? this.why(Error(why)) : was ? 'The other player left or the connection dropped.' : 'The connection failed. Try again.'); this.on(['gone']); },
  // Both ends say something every two seconds, so a silent drop shows. A tab that slept itself starts counting afresh.
  beat() { const t = Date.now(), slept = t - (this.tick || t) > 6000; this.tick = t; if (this.state !== 'on') return; if (slept) this.heard = t; this.send('p'); if (t - this.heard > 15000) this.lost(); },
  close(quiet) { this.run++; clearTimeout(this.limit); const { ch, fast, pc } = this; this.pc = this.ch = this.fast = null; this.peer = null; this.code = ''; for (const c of [ch, fast]) try { c?.close(); } catch (e) { } if (pc) setTimeout(() => { try { pc.close(); } catch (e) { } }, 300); if (!quiet) this.set('off'); }
};
setInterval(() => Net.beat(), 2000);
const n1 = v => Math.round(v * 10) / 10, n2 = v => Math.round(v * 100) / 100, fin = (v, a, b, d = 0) => Number.isFinite(v) ? clamp(v, a, b) : d;
const NET_FX = ['burst', 'chunk', 'gore', 'scorch', 'dust', 'flash', 'boom', 'float', 'smoke', 'part', 'crack', 'kindle', 'spanGo', 'spanOut'];

// ---------- the host's end ----------
// rec: nobody is at the other end, the battle is written down for a replay (replay.js), seen from the player's own mech. It is called with win or loss at the end.
function netHost(B, send = (...d) => Net.send(...d), quick = (...d) => Net.quick(...d), rec = null) {
  let g = rec ? B.me : B.guest, depth = 0, mute = 0, flying = false, spot = null, ev = [], acc = 0, seq = 0, next = 0, shot = 0, over = ''; if (!rec) { B.net = 'host'; B.me.tag = B.me.name; g.tag = g.name; }
  B.mechs.forEach(m => { m.nid = next++; }); B.props.forEach((o, i) => { o.n = i; });
  const nid = m => { if (!m) return -1; if (m.nid === undefined) { m.nid = next++; ev.push(['new', m.nid, m.ch.id, m.side, n1(m.x), n1(m.y), m.owner ? nid(m.owner) : -1, COMPS.map(c => n1(m.arx[c])), COMPS.map(c => n1(m.stx[c])), m.fake ? 1 : 0]); } return m.nid; };
  const wrap = (f, fn) => { const o = B[f].bind(B); B[f] = (...a) => fn(o, a); }, inside = (o, a, d) => { const was = depth; depth = d; try { return o(...a); } finally { depth = was; } };
  for (const f of NET_FX) wrap(f, (o, a) => { if (!depth && !mute && !(flying && f === 'smoke')) ev.push([f, ...a.map(v => typeof v === 'number' ? n2(v) : v)]); return inside(o, a, 1); });
  for (const f of ['wound', 'hurt', 'splash']) wrap(f, (o, a) => { const was = mute; mute = 0; const p = f === 'hurt' && a[0], h = p && p.hp; const r = inside(o, a, 0); mute = was; if (p && p.hp > 0 && h >= p.p.hp * .5 && p.hp < p.p.hp * .5) ev.push(['half', p.n]); return r; });
  wrap('lose', (o, a) => { ev.push(['lose', nid(a[0]), a[1], nid(a[2])]); return inside(o, a, 1); });
  wrap('kill', (o, a) => { if (a[0].dead) return; ev.push(['kill', nid(a[0]), n1(a[0].x), n1(a[0].y), nid(a[1])]); return inside(o, a, 1); });
  wrap('raze', (o, a) => { ev.push(['raze', a[0].n]); return inside(o, a, 1); });
  wrap('ignite', (o, a) => { if (!a[0].fire) ev.push(['ign', a[0].n]); return o(...a); });
  wrap('leaveWreck', (o, a) => { const w = inside(o, a, 1); ev.push(['wr', nid(a[0]), n1(w.x), n1(w.y), w.done]); return w; });
  if (B.ten) { for (const w of B.wrecks) w.m.nid ??= next++; wrap('tenGone', (o, a) => { if (!a[0].dead) ev.push(['off', nid(a[0])]); return inside(o, a, 0); }); wrap('tenSwap', (o, a) => { ev.push(['swap', nid(a[0]), nid(a[1])]); if (a[0] === g) g = a[1]; return o(...a); }); wrap('tenUp', (o, a) => { const r = inside(o, a, 1); ev.push(['tenUp', nid(a[1]), nid(a[0].m)]); return r; }); wrap('tenArm', (o, a) => { const r = o(...a); ev.push(['tenArm', nid(a[0]), a[1], a[2]]); return r; }); wrap('tenSlag', (o, a) => { ev.push(['tenSlag', nid(a[0].m), a[1] || '']); return inside(o, a, 1); }); }
  wrap('num', (o, a) => { const [e, v, k, src] = a; if (((src?.owner || src) === g && e !== g) || (e === g && src && k !== 'hit')) ev.push(['num', nid(e), n1(v), k, nid(src)]); return o(...a); });
  wrap('fly', (o, a) => { flying = true; try { o(...a); } finally { flying = false; } }); for (const f of ['fires', 'fx']) wrap(f, (o, a) => { mute++; try { o(...a); } finally { mute--; } });
  wrap('vol', (o, a) => { const v = o(...a); spot = [n1(a[0].x), n1(a[0].y), v]; return v; });
  // Skirmish modes: announcements, and the next mech of a pilot, with its number for the guest.
  wrap('modeSay', (o, a) => { ev.push(['mode', a[0], a[1], nid(a[2])]); return inside(o, a, 1); });
  wrap('modeBorn', (o, a) => { const m = o(...a); m.nid = next++; if (a[0] === g) g = m; ev.push(['born', a[0].nid, m.nid, n1(m.x), n1(m.y), m.left, COMPS.map(c => n1(m.arx[c])), COMPS.map(c => n1(m.stx[c])), ...a[0].src ? [nid(a[0].src)] : []]); return m; });
  // Missions of the Workshop: weather, and walls that open by a rule.
  // (clearAt: newcomers make room for themselves.)
  // On foot (foot.js): a player changes bodies, or is out of the battle alive.
  if (!rec) { wrap('footSeat', (o, a) => { ev.push(['seat', nid(a[0]), nid(a[1]), a[2]]); if (a[0] === g) g = a[1]; return o(...a); }); wrap('footOff', (o, a) => { ev.push(['away', nid(a[0])]); return o(...a); }); }
  if (rec) wrap('footMe', (o, a) => { ev.push(['me', nid(a[0])]); g = a[0]; return o(...a); });
  if (B.ord || rec) for (const f of ['setWx', 'ordOpen', 'clearAt']) wrap(f, (o, a) => { ev.push([f, ...a]); return inside(o, a, 1); });
  B.tell = (s, c) => ev.push(['toast', s, c]); B.onStrip = w => ev.push(['strip', nid(w.m)]);
  const play = Snd.play, loud = (n, v, p) => { if (!depth && v !== undefined && spot) ev.push(['s', n, spot[0], spot[1], spot[2] > .01 ? n2(Math.min(2, v / spot[2])) : 1, n2(p ?? 1)]); play(n, v, p); };
  if (B.live) { const { say, giveUp, ranOff } = B; B.say = (w, s) => { ev.push(['say', w, s]); say.call(B, w, s); }; B.giveUp = m => { if (!m.dead) ev.push(['yield', nid(m)]); giveUp.call(B, m); }; B.ranOff = m => { if (!m.dead) ev.push(['off', nid(m)]); ranOff.call(B, m); }; }
  const flush = () => { while (ev.length) send('ev', ev.splice(0, 250)); };
  const round = () => { const Z = B.mode, F = Z?.flag; return Z ? [Z.score.map(n2), Z.hold, F ? [n1(F.x), n1(F.y), F.by ? nid(F.by) : -1, F.side | 0, F.home ? 1 : 0, F.wait > 0 ? 1 : 0] : 0] : 0; };
  const state = () => {
    const M = B.mechs.filter(m => !m.dead).map(m => {
      const x = {}; if (m.dep) x.d = n2(m.dep); if (m.jam > 0) x.j = n1(m.jam); if (m.stun > 0) x.st = n1(m.stun); if (m.ctrl) x.c = [n1(m.ctrl.t), nid(m.ctrl.by), m.ctrl.side]; if (m.link) x.l = [m.link.id, nid(m.link.e), n2(m.link.t), n1(m.link.bad)]; if (m.hatch) x.h = [m.hatch.id, n1(m.hatch.t)]; if (m.weldT && B.t - m.weldT.t < .1) x.w = nid(m.weldT.e); if (m.ice > 0) x.i = n1(m.ice); if (m.curl > 0) x.cu = n1(m.curl); if (m.hop > .5) x.ho = n1(m.hop); if (m.jamT > B.t) x.jt = n1(m.jamT - B.t); if (m === g && m.gad) x.g = [n1(Math.max(0, m.gad.t)), m.gad.n]; if (m.sh) x.sh = [Math.ceil(m.sh.v), Math.ceil(m.sh.t), m.sh.off ? 1 : 0]; if (m.footT !== undefined && m.ch.solo) x.ft = n1(Math.max(0, m.footT)); if (!rec && m === g && m.ch.solo && B.footK(m).boardT > 0) x.bd = n2(B.footK(m).boardT);
      const b = m.w.map((w, i) => w.beam > 0 && w.vis ? [i, n1(w.vis.x), n1(w.vis.y), n1(w.vis.z), n1(w.vis.X), n1(w.vis.Y)] : 0).filter(Boolean); if (b.length) x.b = b;
      if (m === g) x.me = [n1(m.ammo.B), n1(m.ammo.M), n1(m.alloy || 0), m.bcd || 0, n1(m.trace || 0), m.rig ? n1(m.rig.t) : -1, n2(m.sal || 0)];
      const fl = (m.down ? 1 : 0) | (m.flash > .5 ? 2 : 0) | (B.t < m.ping ? 4 : 0) | (m.guard > B.t ? 8 : 0) | (m.paint > B.t ? 16 : 0) | (m.depWant ? 32 : 0) | (m.side ? 64 : 0) | (m.lit ? 128 : 0) | (m.empty ? 256 : 0);
      return [nid(m), n1(m.x), n1(m.y), n2(m.leg), n2(m.torso), n2(m.arm), n2(m.phase), n2(m.stride), n1(m.v), n1(m.crouch), Math.round(m.heat), fl, COMPS.map(c => Math.ceil(m.arn[c])), COMPS.map(c => Math.ceil(m.str[c])), m.w.map(w => Math.round(w.cd * 10)), x];
    });
    const L = B.shots.filter(s => !(s.wait > 0)).slice(-140).map(s => { s.nid ??= ++shot; const o = [s.nid, s.D.id, s.D.load || 0, n1(s.x), n1(s.y), Math.round(s.z), Math.round(s.up || 0), n2(s.a), Math.round(s.v), Math.round(s.d), Math.round(Math.min(s.rng, 5000)), s.side]; if (s.lob) o.push(Math.round(s.lob), n1(s.tx), n1(s.ty)); return o; });
    return [seq += rec ? 2 : 1, n2(B.t), M, L, B.pools.map(p => [n1(p.x), n1(p.y), n1(p.r), n1(p.t)]), B.sky.map(s => [n1(s.x), n1(s.y), n2(s.t), s.k]), n2(B.bolt), round(), B.liveState(), (B.mineL || []).map(q => [n1(q.x), n1(q.y), q.side]), B.ordState(), B.tenState(), ...B.wd ? [B.wdState(nid)] : []];
  };
  const step = B.step.bind(B); B.step = dt => {
    Snd.play = loud; try { step(dt); } finally { Snd.play = play; }
    for (const m of B.mechs) nid(m); for (const b of B.beams) if (!b.sent) { b.sent = true; ev.push(['beam', { ...b, m: b.m ? nid(b.m) : -1 }]); }
    if (B.over && B.over !== over) { over = B.over; if (!rec) B.overT ??= B.t; ev.push(['over', B.cfg.duel ? over !== 'win' : over === 'win', B.overT ?? B.t]); } if (B.done) return; if (rec && ev.length) flush(); if ((acc += dt) >= (rec ? .099 : .049)) { acc = 0; flush(); quick('st', state()); }
  };
  const finish = B.finish.bind(B); B.finish = () => { if (B.done) return; flush(); const w = B.over === 'win'; if (rec) { quick('st', state()); rec(w); } else if (g.human) send('end', { win: B.cfg.duel ? !w : w, loot: B.cfg.duel ? [] : B.loot, ...g.stat, time: B.overT ?? B.t, survived: !(B.footG?.ride0 || g).dead, got: !B.cfg.duel && !!g.stolen && !g.dead }); finish(); };
  if (rec) return;
  // The guest's stick, aim and triggers, and its orders. Everything is checked: it comes from another device.
  B.hear = d => {
    if (!g.human) return; const who = i => B.mechs.find(m => m.nid === i && !m.dead && m.side !== g.side);
    if (d[0] === 'in' && Array.isArray(d[1])) { const [n, ix, iy, ax, ay, t, tr, want, sv] = d[1]; if (!(n > (g.inN || 0))) return; g.inN = n; const l = Math.max(1, Math.hypot(fin(ix, -1, 1), fin(iy, -1, 1))); g.inp = { t: B.t, ix: fin(ix, -1, 1) / l, iy: fin(iy, -1, 1) / l, ax: fin(ax, -500, MAPW + 500, g.x + 100), ay: fin(ay, -500, MAPH + 500, g.y), tgt: who(t), tr: tr & 7, want: want | 0, sv: !!sv }; }
    else if (d[0] === 'order' && g.ch.brood && Object.hasOwn(KIT(g.ch), d[1])) B.order(g, d[1]); else if (d[0] === 'hack' && g.ch.hack && Object.hasOwn(HACKS, d[1])) { const e = who(d[2]); if (e) { g.tgt = e; B.hack(g, d[1]); } } else if (d[0] === 'deploy') B.deploy(g); else if (d[0] === 'lamp') B.beamer(g); else if (d[0] === 'gad') B.gadUse(g); else if (d[0] === 'ten' && g.lv) B.tenAsk(g); else if (d[0] === 'foot') B.footBail(true, g); else if (d[0] === 'hide') B.footHide(g);
    else if (d[0] === 'extract' && B.over === 'win' && !B.cfg.duel) B.finish(); else if (d[0] === 'leave') B.left();
  };
  // The guest is gone: a computer pilot takes the seat, or the duel is over.
  B.left = () => { if (!g.human) return; g.human = false; B.toast((B.cfg.guest.name || 'The other pilot') + ' has left', '#e8553a'); if (B.cfg.duel) { if (!B.over) { B.over = 'win'; B.overT = B.t; B.ui.phase('win'); } } else if (g.ch.solo && !g.dead) B.footGone(g); else if (!g.dead) B.brain(g, DIFF.medium); };
}

// ---------- the guest's end ----------
function netGuest(B, send = (...d) => Net.send(...d), quick = (...d) => Net.quick(...d)) {
  const P = Battle.prototype, duel = !!B.cfg.duel && B.film !== 'host' /* a replay from the host's seat */, F = s => !duel || s < 0 ? s : s ? 0 : 1, by = new Map(), props = [...B.props], shots = new Map(); let seq = 0, inN = 0, acc = 0, want = 0, last = 0; const kinds = new Set([...B.mechs, ...B.wrecks.map(w => w.m)].map(m => m.ch.id)); const hostNid = B.mechs.indexOf(B.me); B.net = 'guest';
  B.mechs.forEach((m, i) => { m.nid = i; by.set(i, m); m.ai = null; m.side = F(m.side); m.met = !m.side; }); if (B.ten) { B.ten.quiet = false; B.wrecks.forEach((w, i) => { w.m.nid = B.mechs.length + i; by.set(w.m.nid, w.m); }); } let g = B.guest; B.me.player = false; B.me = g; g.player = true; g.human = false; for (const m of [B.me, B.mechs.find(m => m.nid === hostNid)]) if (m) m.tag = m.name; B.stat = g.stat; B.cam.x = g.x; B.cam.y = g.y; props.forEach((o, i) => { o.n = i; });
  { const f = B.fogM.getContext('2d'); f.globalCompositeOperation = 'source-over'; f.fillStyle = '#0d0708'; f.fillRect(0, 0, 72, 54); B.toasts = []; B.sense(); }
  const rig = () => { g.rig = null; for (const c of COMPS) for (const i of g.lo.items[c]) if (ITEMS[i.id].mend) g.rig = { c, d: ITEMS[i.id], t: 8 }; }; rig();
  // A mode's places are laid out as the host sees them: in a duel this side is the other one.
  const Z = B.mode; if (Z && duel) { Z.base?.reverse(); if (Z.core) { Z.core.reverse(); Z.core[0].pal = ALLY_PAL[0]; Z.core[1].pal = ENEMY_PAL[0]; } }
  for (const f of ['wound', 'hurt', 'splash', 'lose', 'kill', 'raze', 'ignite', 'leaveWreck', 'judge', 'release', 'salvage', 'think']) B[f] = () => { };
  B.fire = (m, w) => { want |= 1 << m.w.indexOf(w); return true; }; B.strip = () => [];
  B.order = (m, id) => { if (B.noBrood(m, id)) { Snd.play('no'); return false; } Snd.play('ok'); send('order', id); return true; };
  B.hack = (m, id) => { const t = B.hackTgt(m); if (B.noHack(m, id, t)) { Snd.play('no'); return false; } Snd.play('ok'); send('hack', id, t.nid); return true; };
  B.deploy = m => { if (m.ch.siege && !m.dead && !m.down) send('deploy'); };
  B.gadUse = (m = g) => { if (!m.gad || B.gadWhy(m)) { Snd.play('no', .5); return false; } send('gad'); return true; }; B.gadTick = () => { };
  B.tenAsk = m => { if (m.dead || m.ch.ten === 'caller') return false; if (!B.tenNear(m)) { B.tenTell(m, 'No empty wreck beside you'); return false; } send('ten'); return true; };
  B.footPut = (m, how) => { if (how === 'own') send('foot'); }; B.footHide = () => send('hide');
  B.beamer = () => { if (!B.dark || g.dead) return false; Snd.play('ui'); send('lamp'); return true; };
  B.finish = () => { if (B.done) return; if (B.over === 'win') return send('extract'); send('leave'); B.close_({ win: false, loot: [], ...B.stat, time: B.t, survived: !(B.ride0 || g).dead }); };
  B.close_ = r => { if (B.done) return; B.done = true; B.ui.end(r); };
  const seen = (x, y) => B.spec || B.eyes().some(e => (e.x - x) ** 2 + (e.y - y) ** 2 < (e.st.sens + 20) ** 2);
  const E = {
    new: (n, id, side, x, y, o, ax, sx, fake) => { const ch = CHASSIS[id], own = by.get(o); if (!ch || by.has(n) || by.size > 5000) return; const m = new Mech(ch, fake && own?.ch === ch ? own.lo : stock(id), F(side), x, y, own?.pal || ENEMY_PAL[0], null); m.nid = n; m.at_ = B.t; if (fake) { m.fake = true; m.gad = m.sh = null; m.name = own?.name || m.name; m.tag = own?.tag; m.end = 1e9; } m.owner = own; m.met = true; COMPS.forEach((c, i) => { m.arx[c] = m.arn[c] = ax[i]; m.stx[c] = m.str[c] = sx[i]; }); B.tune(m); by.set(n, m); B.mechs.push(m); },
    born: (o, n, x, y, left, ax, sx, src) => { const w = by.get(o), q = by.get(src) || w; if (!Z || !w || by.has(n) || by.size > 5000) return; const m = new Mech(q.ch, q.lo, w.side, x, y, q.pal, null); Object.assign(m, { nid: n, name: B.film === true ? q.name : w.name, tag: w.tag, met: true, at_: B.t, left: left | 0, safe: B.t + MODE_.safe }); COMPS.forEach((c, i) => { m.arx[c] = m.arn[c] = ax[i]; m.stx[c] = m.str[c] = sx[i]; }); by.set(n, m); B.mechs = B.mechs.filter(e => e !== w); B.mechs.push(m); if (w === g) { m.stat = B.stat; g = B.guest = m; B.modeSeat(m); rig(); } else B.tune(m); },
    // Replays only: the player is on foot, or has climbed into another machine, perhaps one that had given up.
    me: n => { const m = by.get(n); if (!B.film || !m || m === g) return; if (m.dead) { m.dead = m.gaveUp = false; B.wrecks = B.wrecks.filter(w => w.m !== m); if (!B.mechs.includes(m)) B.mechs.push(m); } if (m.ch.solo) { m.pal = g.pal; m.name = 'Pilot'; } else m.name = m.ch.name; m.key = ''; g.player = false; m.player = true; m.stat = B.stat; m.to = null; if (g.ch.solo) { g.dead = true; B.mechs = B.mechs.filter(q => q !== g); } g = B.guest = B.me = m; B.tune(m); rig(); },
    // One of the two has climbed out, was thrown out or has taken a machine, perhaps one that had given up.
    seat: (a, b, how) => {
      const o = by.get(a), m = by.get(b); if (!o || !m || o === m || B.film === true || m.ch.unit && !m.ch.solo) return; if (m.dead) { m.dead = m.gaveUp = false; B.wrecks = B.wrecks.filter(w => w.m !== m); if (!B.mechs.includes(m)) B.mechs.push(m); } m.at_ = B.t; m.met = true; m.name = o.name; m.tag = o.tag; if (Z) { m.left = o.left; o.left = 0; } m.wait = undefined;
      if (m.ch.solo) { m.pal = o.pal; m.key = ''; m.hulk = o; o.empty = !o.dead; o.name = o.ch.name; o.tag = undefined; if (duel && !Z) m.footT = FOOT_T; } else { if (m.side !== o.side) m.stolen = true; m.side = o.side; m.empty = false; m.lv = 0; if (o.ch.solo) { o.dead = true; B.mechs = B.mechs.filter(q => q !== o); } }
      if (o !== g) return; if (m.ch.solo) B.ride0 ||= o; o.player = false; m.player = true; m.stat = B.stat; g = B.guest = m; B.footMe(m); rig(); B.footWords(m, how);
    },
    away: n => { const m = by.get(n); if (m?.ch.solo) { if (m === g && !B.film) B.gotOut = true; B.footOff(m); } },
    // Somebody who is a Tenant has changed bodies. In a replay `me` does that.
    swap: (a, b) => { const o = by.get(a), m = by.get(b); if (!o || !m || B.film === true) return; Object.assign(m, { lv: 1, name: o.name, tag: o.tag, met: true, gad: o.gad || null, end: m.ch.ten === 'caller' ? B.t + TEN.air : 0, aimA: o.aimA, aimD: o.aimD }); if (m.gad) m.gad.c = 'CT'; o.dead = true; if (o !== g) return; o.player = false; m.player = true; m.stat = B.stat; g = B.guest = m; B.footMe(m); rig(); },
    say: (w, s) => { if (B.live) B.comms.push({ who: String(w).slice(0, 24), s: String(s).slice(0, 140), t: 0 }); }, yield: n => { const e = by.get(n); if (e) { e.gaveUp = e.dead = true; e.v = 0; } }, off: n => { const e = by.get(n); if (e) { e.dead = true; e.v = 0; } },
    mode: (k, s, n) => { if (Z) B.modeSay(k, F(s ? 1 : 0), by.get(n)); },
    lose: (n, c, s) => { const e = by.get(n); if (e && COMP[c]) { e.str[c] = 0; P.lose.call(B, e, c, by.get(s)); } },
    kill: (n, x, y, s) => { const e = by.get(n); if (!e) return; e.x = x; e.y = y; P.kill.call(B, e, by.get(s)); if (e.owner) B.mechs = B.mechs.filter(m => m !== e); },
    wr: (n, x, y, done) => { const e = by.get(n); if (!e) return; e.x = x; e.y = y; const w = P.leaveWreck.call(B, e); w.done = !!done; }, strip: n => { for (const w of B.wrecks) if (w.m.nid === n) w.done = true; },
    tenUp: (n, o) => { const m = by.get(n), w = B.wrecks.find(q => q.m.nid === o); if (m && w) P.tenUp.call(B, w, m); }, tenArm: (n, c, ids) => { const m = by.get(n); if (m && COMP[c] && Array.isArray(ids)) P.tenArm.call(B, m, c, ids); }, tenSlag: (n, y) => { const w = B.wrecks.find(q => q.m.nid === n); if (w) P.tenSlag.call(B, w, String(y).slice(0, 20)); },
    setWx: k => { if (B.ord && Object.hasOwn(WEATHER, k)) B.setWx(k); }, ordOpen: k => { if (B.ord && Object.hasOwn(PROPS, k)) B.ordOpen(k); },
    clearAt: (x, y, r) => { if (B.ord || B.film) B.clearAt(fin(x, 0, MAPW), fin(y, 0, MAPH), fin(r, 0, 60)); },
    raze: i => { const o = props[i]; if (!o || o.gone) return; o.gone = true; o.hp = 0; P.raze.call(B, o, null); }, half: i => { if (props[i]) props[i].hp = Math.min(props[i].hp, props[i].p.hp * .4); }, ign: i => { if (props[i] && !props[i].gone) P.ignite.call(B, props[i]); },
    num: (n, v, k, s) => { const e = by.get(n); if (e && LUCK[k] || k === 'miss' && e) P.num.call(B, e, v, k, by.get(s)); }, beam: b => { b.m = by.get(b.m); if (b.arc && !b.m) return; b.r = fin(b.r, 0, 400); b.t = b.T = fin(b.T, .01, 2, .2); B.beams.push(b); }, toast: (s, c) => B.toast(String(s).slice(0, 80), c),
    s: (n, x, y, r, p) => Snd.play(n, B.vol({ x, y }) * r, p), over: (win, t) => { if (B.film === 'host' && B.cfg.duel) win = !win; B.over = win ? 'win' : 'loss'; B.overT = Number.isFinite(t) ? t : B.t; Snd.play(win ? 'win' : 'lose'); B.toast(B.ord ? win ? 'Mission complete' : 'Mission failed' : Z ? win ? 'The round is yours' : 'The round is lost' : B.war && win ? B.war.D.name + ' is dead' : duel ? win ? 'Duel won' : 'Duel lost' : win ? 'Field secured' : 'All forces lost', win ? '#e8c36a' : '#e8553a'); if (win && !duel && !g.dead) B.toast('Strip the wrecks, then extract'); B.ui.phase(B.over); }
  };
  const apply = ([n, t, M, L, pools, sky, bolt, R, Lv, mines, Od, Tn, Wd]) => {
    if (!(n > seq)) return; B.ordTake(Od); const gap = clamp((n - seq) * .05, .05, .4); seq = n; last = B.t; B.mineL = (Array.isArray(mines) ? mines : []).slice(0, 60).map(q => ({ x: fin(q[0], 0, MAPW), y: fin(q[1], 0, MAPH), side: F(q[2] ? 1 : 0), t: 0 }));
    for (const [i, x, y, leg, torso, arm, phase, stride, v, crouch, heat, fl, arn, str, cds, X] of M) {
      const m = by.get(i); if (!m || m.dead) continue; const o = m.to; m.to = { x, y, leg, torso, arm, vx: o ? clamp((x - o.x) / gap, -160, 160) : 0, vy: o ? clamp((y - o.y) / gap, -160, 160) : 0 }; if (!o || Math.hypot(x - m.x, y - m.y) > 70) Object.assign(m, { x, y, leg, torso, arm });
      Object.assign(m, { phaseT: phase, stride, v, crouch, heat, down: fl & 1, lit: !!(fl & 128), empty: !!(fl & 256), footT: X.ft === undefined ? undefined : fin(X.ft, 0, FOOT_T), side: F(fl & 64 ? 1 : 0), depWant: !!(fl & 32), dep: X.d || 0, jam: X.j || 0, stun: X.st || 0, ice: X.i || 0, curl: X.cu || 0, hop: fin(X.ho, 0, 90, 0), jamT: X.jt ? B.t + fin(X.jt, 0, 9, 0) : 0 }); if (X.g && m.gad) { m.gad.t = X.g[0]; m.gad.n = X.g[1]; } if (m.sh && X.sh) { if (X.sh[0] < m.sh.v) m.sh.hit = B.t; m.sh.v = X.sh[0]; m.sh.t = X.sh[1]; m.sh.off = !!X.sh[2]; } if (fl & 2) m.flash = 1; if (fl & 4) m.ping = B.t + .3; if (fl & 8) m.guard = B.t + .15; if (fl & 16) m.paint = B.t + .2; m.tr = m.ch.look.legs === 'hover' ? 'air' : B.terr(m.x, m.y);
      if (m === g && m.ch.solo) B.boardT = fin(X.bd, 0, 1); let hurt = 0; COMPS.forEach((c, k) => { hurt += Math.max(0, m.arn[c] - arn[k]) + Math.max(0, m.str[c] - str[k]); m.arn[c] = arn[k]; m.str[c] = str[k]; }); if (m === g && hurt > 1.5) { B.hurtT = B.t; B.shake = Math.max(B.shake, Math.min(6, hurt * .3)); }
      m.w.forEach((w, k) => { const c = (cds[k] || 0) / 10; if (c > w.cd + .25) w.kick = Math.min(5, w.d.g + 1); w.cd = c; }); for (const [k, a, b, z, U, V] of X.b || []) { const w = m.w[k]; if (w) { w.beam = .12; w.vis = { x: a, y: b, z, X: U, Y: V }; } }
      m.ctrl = X.c ? { t: X.c[0], by: by.get(X.c[1]), side: F(X.c[2]) } : null; m.link = X.l && by.get(X.l[1]) && HACKS[X.l[0]] ? { id: X.l[0], e: by.get(X.l[1]), t: X.l[2], bad: X.l[3] } : null; m.hatch = X.h ? { id: X.h[0], t: X.h[1] } : null; if (X.w !== undefined && by.get(X.w)) m.weldT = { e: by.get(X.w), t: B.t };
      if (X.me && m === g) { const [b, s, al, cd, tr, rg, sal] = X.me; m.ammo.B = b; m.ammo.M = s; m.alloy = al; m.bcd = cd || {}; m.trace = tr; if (m.rig && rg >= 0) m.rig.t = rg; B.sal = sal; }
    }
    if (B.film === true || B.ten) { const on = new Set(M.map(q => q[0])); for (const m of B.mechs) if (!m.dead && !on.has(m.nid) && (B.film === true || B.t - (m.at_ || 0) > 1)) m.dead = true; } const live = new Set(); for (const [i, id, load, x, y, z, up, a, v, d, rng, side, lob, tx, ty] of L) { live.add(i); let s = shots.get(i); if (!s) { const D = ITEMS[id]; if (!D?.weapon) continue; s = { D: loaded(D, LOADS[load] ? load : undefined), x, y, wait: 0 }; shots.set(i, s); } const near = Math.hypot(x - s.x, y - s.y) < 40; s.x = near ? lerp(s.x, x, .5) : x; s.y = near ? lerp(s.y, y, .5) : y; Object.assign(s, { z, up, a, v, d, rng, side: F(side) }); if (lob) Object.assign(s, { lob, tx, ty }); }
    for (const i of shots.keys()) if (!live.has(i)) shots.delete(i); B.shots = [...shots.values()]; try { B.liveTake(Lv); } catch (e) { } B.tenTake(Tn, by); if (B.wd) B.wdTake(Wd, by); B.pools = pools.map(([x, y, r, t]) => ({ x, y, r, t })); B.sky = sky.map(([x, y, t, k]) => ({ x, y, t, k })); B.bolt = bolt;
    if (Z && R) { const [q, hold, f] = R; Z.score = duel ? [q[1], q[0]] : q; Z.hold = hold === 0 || hold === 1 ? F(hold) : hold; if (f && Z.flag) Object.assign(Z.flag, { x: f[0], y: f[1], by: by.get(f[2]) || null, side: F(f[3]), home: !!f[4], wait: f[5] }); }
  };
  B.hear = d => {
    if (B.done) return; if (d[0] === 'st') apply(d[1]); else if (d[0] === 'end') { const r = d[1] || {}, o = { win: !!r.win, survived: !!r.survived, time: fin(r.time, 0, 1e5), loot: (Array.isArray(r.loot) ? r.loot : []).filter(i => ITEMS[i] && !ITEMS[i].engine).slice(0, 60) }; for (const k in B.stat) o[k] = fin(r[k], 0, 1e6); if (r.got === true && o.win && !duel && g.stolen && !g.dead && !g.ch.npc && kinds.has(g.ch.id)) o.got = g; /* this device's own copy of the machine, never one that was sent */ B.close_(o); }
    else if (d[0] === 'ev' && Array.isArray(d[1])) for (const [f, ...a] of d[1]) try { if (Object.hasOwn(E, f)) E[f](...a); else if (NET_FX.includes(f)) { if (f === 'float' && !seen(a[0], a[1])) continue; if (f === 'burst') a[2] = Math.min(60, a[2]); if (f === 'boom') a[2] = Math.min(130, a[2]); P[f].apply(B, a); } } catch (e) { console.warn('net event', f, e); }
  };
  B.left = () => { if (!B.done) B.close_({ win: false, loot: [], ...B.stat, time: B.t, survived: !(B.ride0 || g).dead }); };
  B.step = dt => {
    B.t += dt; B.shake = Math.max(0, B.shake - dt * 14); if ((B.senT -= dt) <= 0) B.sense(); const k = 1 - Math.exp(-dt * 13), quiet = B.t - last; B.quiet = quiet;
    for (const m of B.mechs) { if (m.dead) continue; const o = m.to; if (o) { if (quiet < .3) { o.x += o.vx * dt; o.y += o.vy * dt; } m.x += (o.x - m.x) * k; m.y += (o.y - m.y) * k; m.leg += angDiff(o.leg, m.leg) * k; m.torso += angDiff(o.torso, m.torso) * k; m.arm += (o.arm - m.arm) * k; m.phase += clamp((m.phaseT - m.phase), -3, 3) * k; m.vx = o.vx; m.vy = o.vy; } m.flash = Math.max(0, m.flash - dt * 8); for (const w of m.w) { w.cd = Math.max(0, w.cd - dt); w.kick = Math.max(0, w.kick - dt * 18); w.beam = Math.max(0, w.beam - dt); } }
    if (Z) { const q = Z.flag; if (q?.by) { q.x = q.by.x; q.y = q.by.y; } if ((g.dead || B.footLost(g)) && g.left > 0) g.wait = Math.max(0, (g.wait ?? MODE_.back) - dt); }
    if (B.war) B.warPose(dt); if (!g.dead) { B.control(g, dt); if (g.ch.solo) B.boardE = B.over || B.film ? null : B.footNext(g); } for (const s of B.shots) { const c = s.v * dt; s.x += Math.cos(s.a) * c; s.y += Math.sin(s.a) * c; s.d += c; if (s.lob) { const f = Math.min(1, s.d / s.lob); s.up = Math.sin(f * Math.PI) * Math.min(190, 40 + s.lob * .4); s.z = lerp(LIFT, 0, f); } if ((s.D.kind === 'missile' || s.lob) && Math.random() < .5) B.smoke(s.x, s.y, s.z + s.up, s.D.g > 3 ? 5 : 2, '#6a6462'); }
    B.fires(dt); if (B.live) B.groundTick(dt); B.fx(dt); for (const s of B.sky) s.t -= dt; B.bolt = Math.max(0, B.bolt - dt * 4); let n = null; if (!g.dead) for (const w of B.wrecks) if (!w.done && Math.hypot(w.x - g.x, w.y - g.y) < w.r + g.r + 24) n = w; B.near_ = n; B.scope(dt); B.camera(dt);
    if ((acc += dt) >= 1 / 30) { acc = 0; if (!g.dead) quick('in', [++inN, n2(g.ix || 0), n2(g.iy || 0), n1(B.aim?.x ?? g.x + 100), n1(B.aim?.y ?? g.y), g.tgt ? g.tgt.nid : -1, g.trig | 0, want, B.keys.KeyF || B.keys.KeyE || B.touch || B.pad ? 1 : 0]); want = 0; }
  };
}
