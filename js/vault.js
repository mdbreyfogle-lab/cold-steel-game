// Cold Steel: player profiles. One save shared by all of a player's devices, kept on the game's server under a private code of twenty letters. The device keeps its own copy, so everything works without the server.
// Vault.host is the server's address; '' hides profiles. This device remembers { code, rev: the version it last agreed on, sum: what that looked like } outside the save.
const Vault = {
  host: 'https://cold-steel.mdbreyfogle.workers.dev', KEY: 'coldsteel.profile.v1', st: null, state: '', at: 0, clash: null, io: null, busy: false, timer: 0,
  LET: 'ABCDEFGHJKLMNPQRSTUVWXYZ',
  get here() { return !!this.host && !window.claude; },
  tidy(s) { const c = String(s).toUpperCase().replace(/[^A-Z]/g, ''); return c.length === 20 && [...c].every(l => this.LET.includes(l)) ? c : ''; },
  show(c) { return c.match(/.{5}/g).join('-'); },
  make() { let c = ''; while (c.length < 20) for (const b of crypto.getRandomValues(new Uint8Array(32))) if (b < 240 && c.length < 20) c += this.LET[b % 24]; return c; },
  // What counts as progress: options belong to the device, the time says nothing.
  sum(S) { const { t, opt, ...o } = S; let a = 7, b = 11; for (const ch of JSON.stringify(o)) { const c = ch.charCodeAt(0); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b + c, 0x5bd1e995) ^ b >>> 13; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); },
  older(v) { return v.localeCompare(VERSION, 'en', { numeric: true }) > 0; },
  keep() { try { if (this.st) localStorage.setItem(this.KEY, JSON.stringify(this.st)); else localStorage.removeItem(this.KEY); } catch (e) { } },
  async ask(o, last) { let r, j; try { const body = JSON.stringify(o); r = await fetch(this.host + '/api/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: !!last && body.length < 60000, signal: last ? undefined : AbortSignal.timeout(20000) }); j = await r.json(); } catch (e) { throw Error('offline'); } if (r.ok || r.status === 409) return { ...j, code_: r.status }; throw Error(j.error === 'no profile' ? 'gone' : r.status === 429 ? 'busy' : 'offline'); },
  // io: get() the save, put(save) takes one over (its options stay the device's), read(json) checks one, free() whether it may be swapped now, tell() redraws.
  start(io) {
    this.io = io; if (!this.here) return; try { const q = JSON.parse(localStorage.getItem(this.KEY)); if (q && this.tidy(q.code) === q.code) this.st = { code: q.code, rev: q.rev | 0, sum: String(q.sum) }; } catch (e) { }
    addEventListener('visibilitychange', () => { if (document.hidden) this.flush(); else if (Date.now() - this.at > 30000) this.sync(); }); addEventListener('online', () => this.sync()); this.sync();
  },
  set(s) { if (s !== this.state) { this.state = s; this.io.tell(); } },
  dirty() { return !!this.st && this.sum(this.io.read(JSON.stringify(this.io.get()))) !== this.st.sum; },
  // Called after every save of the game: waits a little, so a row of clicks is one upload.
  touch() { if (!this.st || this.clash || this.timer) return; this.timer = setTimeout(() => { this.timer = 0; this.sync(); }, 4000); },
  flush() { if (!this.st || this.clash || this.busy || this.state === 'old' || !this.dirty()) return; clearTimeout(this.timer); this.timer = 0; this.up(true).catch(() => { }); },
  async sync() {
    if (!this.here || !this.st || this.clash || this.busy || !this.io.free()) return; this.busy = true; const code = this.st.code; this.set('busy');
    try { const r = await this.ask({ op: 'load', code, rev: this.st.rev }); if (this.st?.code !== code) return; this.at = Date.now(); if (r.same) { if (this.dirty()) await this.up(); this.set('ok'); } else this.meet(r); }
    catch (e) { if (this.st?.code === code) this.set(e.message); } finally { this.busy = false; }
  },
  async up(last) {
    const S = this.io.get(), json = JSON.stringify(S), sum = this.sum(this.io.read(json)), code = this.st.code, r = await this.ask({ op: 'save', code, rev: this.st.rev, json, v: VERSION }, last);
    if (this.st?.code !== code) return; if (r.code_ === 409) return this.meet(r); Object.assign(this.st, { rev: r.rev, sum }); this.keep(); this.at = Date.now();
  },
  // The server has a save this device does not know.
  meet(r) {
    if (this.older(r.v)) return this.set('old'); const theirs = this.io.read(r.json), sum = this.sum(theirs), mine = this.sum(this.io.read(JSON.stringify(this.io.get()))); if (!this.io.free()) return this.set('wait');
    if (sum === mine) { Object.assign(this.st, { rev: r.rev, sum }); this.keep(); return this.set('ok'); }
    if (mine === this.st.sum) return this.take(r, theirs); this.clash = { rev: r.rev, theirs }; this.set('clash'); this.io.choose(this.clash);
  },
  take(r, theirs) { this.io.put(theirs); Object.assign(this.st, { rev: r.rev, sum: this.sum(this.io.read(JSON.stringify(this.io.get()))) }); this.keep(); this.clash = null; this.set('ok'); },
  // The player has chosen between this device's save and the profile's. The other one stays on this device as the spare.
  async pick(mine) { const c = this.clash; if (!c) return; if (!mine) { this.io.spare(this.io.get()); return this.take(c, c.theirs); } this.io.spare(c.theirs); this.clash = null; this.st.rev = c.rev; this.st.sum = ''; this.keep(); await this.sync(); },
  async create() { const S = this.io.get(), json = JSON.stringify(S), code = this.make(), r = await this.ask({ op: 'new', code, json, v: VERSION }); if (r.code_ === 409) throw Error('offline'); this.st = { code, rev: r.rev, sum: this.sum(this.io.read(json)) }; this.at = Date.now(); this.keep(); this.set('ok'); },
  // Joins a profile made elsewhere. A device without progress takes it over, any other is asked.
  async join(code, blank) { const r = await this.ask({ op: 'load', code, rev: 0 }); if (this.older(r.v)) throw Error('old'); this.st = { code, rev: 0, sum: blank ? this.sum(this.io.read(JSON.stringify(this.io.get()))) : '' }; this.keep(); this.at = Date.now(); this.meet(r); },
  leave() { clearTimeout(this.timer); this.timer = 0; this.st = this.clash = null; this.state = ''; this.keep(); },
  async drop() { await this.ask({ op: 'drop', code: this.st.code }); this.leave(); },
};
