// Cold Steel: replays. Every battle of your own that can be fought online too (skirmish, modes, Conquest, Boss Hunts, maps of the Workshop) is written down while it runs, with the code that sends a battle to a second player (netHost in net.js, `rec`): ten pictures of the state a second and every event.
// To watch one, the same battle is built again from its seed and fed with that record (netGuest). Writing changes nothing in the battle. The camera, the looks and the pictures are those of photo mode (photo.js), whose clock runs on here: host.film = Replay.
// A record: v version, at when, cfg, sum (the props, so that a map that is built otherwise today is refused), M the mechs at the start, T seconds and L lines, win, secs, who.
const Replay = (() => {
  const LONG = 1500, MAX = 45e6, KEEP = 10, STEP = 1 / 60, SPEED = [.25, .5, 1, 2, 4], copy = o => JSON.parse(JSON.stringify(o)), clock = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`, esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
  const sum = B => B.props.reduce((h, o) => (h * 31 + (o.x * 10 | 0) + (o.y * 10 | 0) * 7 + o.k.length) | 0, B.props.length);
  let last = null, lastId = 0, B = null, F = null, H = null;

  // ----- writing -----
  const can = c => !c.mission && !c.box && !c.guest && !c.duel;
  function record(b, cfg) {
    let size = 0, full = false; const R = { v: VERSION, at: Date.now(), cfg, sum: sum(b), M: b.mechs.map(m => [m.ch.id, m.side, m.name, m.pal, m.x, m.y, m.leg, m.torso, ...['arn', 'arx', 'str', 'stx'].map(k => COMPS.map(c => m[k][c]))]), T: [], L: [], win: false, secs: 0, who: b.me.ch.id, foes: b.mechs.filter(m => m.side && !m.hull).map(m => m.name).slice(0, 8) };
    const put = (...d) => { if (full) return; const s = JSON.stringify(d); size += s.length; if (b.t > LONG || size > MAX) { full = true; return; } R.T.push(b.t); R.L.push(s); R.secs = b.t; };
    netHost(b, put, put, r => { R.win = !!r; if (R.secs > 3) { last = R; lastId = 0; } });
  }

  // ----- on this device: the packed records and a list of them -----
  const db = f => new Promise((ok, no) => { const o = indexedDB.open('cold-steel-replays', 1); o.onupgradeneeded = () => { o.result.createObjectStore('list', { keyPath: 'id' }); o.result.createObjectStore('data'); }; o.onerror = () => no(o.error); o.onsuccess = () => { const t = o.result.transaction(['list', 'data'], 'readwrite'), r = f(t.objectStore('list'), t.objectStore('data')); t.oncomplete = () => { o.result.close(); ok(r?.result); }; t.onerror = t.onabort = () => { o.result.close(); no(t.error); }; }; });
  const pipe = (d, S) => new Response(new Blob([d]).stream().pipeThrough(S)).arrayBuffer();
  const list = () => db(l => l.getAll()).then(a => a.sort((p, q) => q.at - p.at));
  const title = r => { const c = r.cfg; return (c.hunt ? WAR[c.hunt.k]?.name || 'Boss Hunt' : c.own ? c.own.n : c.cq ? 'Conquest' : c.mode ? MODES[c.mode].name : 'Skirmish') + (c.own ? '' : ', ' + BIOMES[c.biome].name); };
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
    const c = copy(r.cfg), b = new Battle(c, quiet); if (c.mem) { b.mem = c.mem; Past.setup(b); } if (sum(b) !== r.sum || b.mechs.length !== r.M.length || b.mechs.some((m, i) => m.ch.id !== r.M[i][0])) return null;
    b.mechs.forEach((m, i) => { const q = r.M[i]; Object.assign(m, { side: q[1], name: q[2], pal: q[3], x: q[4], y: q[5], leg: q[6], torso: q[7], key: '' }); ['arn', 'arx', 'str', 'stx'].forEach((k, n) => COMPS.forEach((p, j) => { m[k][p] = q[8 + n][j]; })); });
    b.film = true; b.guest = b.me; b.me.stat = { ...b.stat }; netGuest(b, () => { }, () => { }); b.control = b.scope = b.camera = b.toast = () => { }; b.comms = []; b.touch = b.pad = null; b.hurtT = -9; b.senT = 0;
    const sense = b.sense; b.sense = function () { sense.call(b); if (F?.all) for (const m of b.mechs) m.vis = !m.dead && !m.under; }; return b;
  }
  // host: use(B) makes a battle the one on the screen, view, scale, back as for photo mode, flip() changes between the flat and the 3D view, three() whether 3D is there. False if the record does not fit this version.
  function open(r, host) {
    if (F) return false; const b = build(r); if (!b) return false; H = host; B = b; F = { r, i: 0, acc: 0, on: true, speed: 1, goal: null, all: true, who: b.me, pos: [b.me.x, b.me.y], behind: false, off: 0, yaw: 0, list: '', clip: null, end: r.secs, play: null };
    host.use(b); b.spec = {}; b.cam.x = b.me.x; b.cam.y = b.me.y; Photo.open(b, { ...host, back: shut, words: [CHASSIS[r.who].name, title(r)], film: Replay }); return true;
  }
  function shut() { unmute(); stopClip(true); const h = H; F = B = H = null; h.back(); }
  // Fast through the record without a sound.
  const mute = () => { if (!F.play) { F.play = Snd.play; Snd.play = () => { }; } }, unmute = () => { if (F?.play) { Snd.play = F.play; F.play = null; } };
  function feed(dt) { const { r } = F, t = B.t + dt; while (F.i < r.T.length && r.T[F.i] <= t) { try { B.hear(JSON.parse(r.L[F.i])); } catch (e) { console.warn('replay', e); } F.i++; } B.spec = F.all ? {} : null; B.step(dt); B.shake = 0; B.comms = []; if (F.me !== B.me) { if (F.who === F.me) F.who = B.me; F.me = B.me; } }
  function seek(t) {
    t = clamp(t, 0, F.end); if (t < B.t - .05) { const n = B.mechs.findIndex(m => m === F.who), b = build(F.r), me = F.who === B.me; F.i = 0; F.acc = 0; F.who = me || n < 0 ? F.who && b.me : b.mechs[n] || b.me; F.me = b.me; Photo.swap(b, H.use); B = b; F.pos = F.who && [F.who.x, F.who.y]; } F.goal = t; F.jump = true; F.at = F.shown = null;
  }
  // Called by photo mode for every picture on the screen, with real seconds.
  function step(dt) {
    if (!F) return; const w0 = F.who; if (F.goal !== null) { mute(); const t0 = performance.now(); while (B.t < F.goal && performance.now() - t0 < 45) feed(Math.min(.1, Math.max(.001, F.goal - B.t))); if (B.t >= F.goal - .002) { F.goal = null; unmute(); } }
    else if (F.on && dt) { F.acc = Math.min(F.acc + dt * F.speed, STEP * 8); while (F.acc >= STEP && B.t < F.end) { F.acc -= STEP; feed(STEP); } if (B.t >= F.end) { F.on = false; } }
    const m = F.who; if (m && !m.dead) { if (F.pos && m === w0) { const P = F.at || { x: B.cam.x, y: B.cam.y }, s = F.shown || P; P.x += m.x - F.pos[0] + B.cam.x - s.x; P.y += m.y - F.pos[1] + B.cam.y - s.y; if (F.jump && !F.behind) { P.x = m.x; P.y = m.y; } const [hx, hy] = B.fp ? [10, 10] : B.rim(), lim = (v, h, M) => h * 2 >= M ? M / 2 : clamp(v, h, M - h); B.cam.x = lim(P.x, hx, MAPW); B.cam.y = lim(P.y, hy, MAPH); F.at = P; F.shown = { ...B.cam }; } F.pos = [m.x, m.y]; } else F.pos = null; if (F.goal === null) F.jump = false; if (F.behind) { chase(dt); F.at = F.shown = null; } bar();
  }
  // Behind a machine, over its shoulder. Turning the camera by hand shifts the place it stands at.
  function chase(dt) {
    const m = F.who; if (!B.fp || !m || m.dead) return; if (F.yaw !== null) F.off += angDiff(B.yaw, F.yaw); const r = 46 + m.hgt * 1.5, want = m.torso + F.off; F.dir = F.yaw === null || F.jump ? want : F.dir + angDiff(want, F.dir) * (1 - Math.exp(-(dt || 0) * 5)); B.cam.x = clamp(m.x - Math.cos(F.dir) * r, 12, MAPW - 12); B.cam.y = clamp(m.y - Math.sin(F.dir) * r, 12, MAPH - 12); B.yaw = F.dir + Math.PI / 2; F.yaw = B.yaw; Photo.rise(m.hgt * 1.25 + 14 + (m.hop || 0));
  }
  function follow(m, jump = true) { F.who = m; F.at = F.shown = null; F.yaw = null; F.pos = m && !m.dead ? [m.x, m.y] : null; if (m && jump && !m.dead && !F.behind) { B.cam.x = m.x; B.cam.y = m.y; } }
  function behind(yes) { F.behind = yes; F.at = F.shown = null; F.yaw = null; F.off = 0; if (yes) { if (!F.who || F.who.dead) follow(B.me.dead ? B.mechs.find(m => !m.dead) || B.me : B.me, false); B.pit = -.12; } }

  // ----- the bar under the picture -----
  const $ = q => document.querySelector('#photo ' + q);
  const html = () => `<div class="film panel"><button id="flPlay" class="go">Pause</button><button id="flBack">Back 10</button><input id="flAt" type="range" min="0" max="${F.end}" step=".1" value="0" aria-label="Place in the replay"><output id="flT"></output><label>Speed<select id="flSpeed">${SPEED.map(v => `<option value="${v}" ${v === F.speed ? 'selected' : ''}>${v === .25 ? 'Quarter' : v === .5 ? 'Half' : v === 1 ? 'Normal' : v + ' times'}</option>`).join('')}</select></label><label>Follow<select id="flWho"></select></label>${clips() ? '<button id="flClip">Record clip</button>' : ''}</div>`;
  const extra = () => `<label>Show the whole field<input id="flAll" type="checkbox" ${F.all ? 'checked' : ''}></label>${H.three() ? `<label>3D view<input id="fl3" type="checkbox" ${B.v3 ? 'checked' : ''}></label>` : ''}<button id="flKeep">${F.r === last && !lastId ? 'Keep this replay' : 'Kept'}</button>`;
  function bind() {
    F.list = ''; $('#flPlay').onclick = play; $('#flBack').onclick = () => seek(B.t - 10); $('#flAt').oninput = e => { F.drag = true; $('#flT').textContent = clock(+e.target.value) + ' / ' + clock(F.end); }; $('#flAt').onchange = e => { F.drag = false; seek(+e.target.value); }; $('#flSpeed').onchange = e => { F.speed = +e.target.value; };
    $('#flWho').onchange = e => { const v = e.target.value; follow(v === '' ? null : B.mechs.find(m => m.nid === +v) || null); if (!F.who && F.behind) Photo.low('up'); }; $('#flAll').onchange = e => { F.all = e.target.checked; B.spec = F.all ? {} : null; B.sense(); };
    const c = $('#flClip'), k = $('#flKeep'), t = $('#fl3'); if (c) c.onclick = () => F.clip ? stopClip() : startClip(); k.disabled = F.r !== last || !!lastId; k.onclick = () => { k.disabled = true; keep(F.r).then(s => { k.textContent = s; k.disabled = s === 'Kept' || s === 'Kept already'; }, () => { k.textContent = 'This browser cannot keep it'; }); }; if (t) t.onchange = () => { stopClip(); F.behind = false; Photo.turn(H.flip); };
  }
  function play() { if (!F.on && B.t >= F.end - .05) { F.on = true; return seek(0); } F.on = !F.on; }
  function bar() {
    const p = $('#flPlay'); if (!p) return; const w = F.goal !== null ? 'Winding' : F.on ? 'Pause' : B.t >= F.end - .05 ? 'Again' : 'Play'; if (p.textContent !== w) p.textContent = w; if (!F.drag) { $('#flAt').value = B.t; const s = clock(B.t) + ' / ' + clock(F.end); if ($('#flT').textContent !== s) $('#flT').textContent = s; }
    const L = B.mechs.filter(m => !m.dead && !m.hull && !m.owner || m === F.who), k = L.map(m => m.nid + m.side + (m === B.me)).join() + '|' + (F.who?.nid ?? ''); if (k !== F.list && document.activeElement !== $('#flWho')) { F.list = k; $('#flWho').innerHTML = `<option value="">Nobody</option>` + L.map(m => `<option value="${m.nid}" ${m === F.who ? 'selected' : ''}>${esc(m === B.me ? 'You' : m.name)}${m.side ? ', enemy' : ''}</option>`).join(''); }
    const c = F.clip, b = $('#flClip'); if (c) { const s = (performance.now() - c.t0) / 1000; b.textContent = 'Stop, ' + clock(s); if (s > 60) stopClip(); } else if (b && b.textContent !== 'Record clip') b.textContent = 'Record clip';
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

  return { record, can, open, step, html, extra, bind, key, drawn, behind, follow, keep, load, drop, list, title, info, clock, KEEP, stop: () => stopClip(), get last() { return last; }, get lastId() { return lastId; }, get F() { return F; }, get on() { return !!F; } };
})();
