import { h, Component as PreactComponent, hydrate } from './vendor/preact.module.js';
import htm from './vendor/htm.module.js';
const html = htm.bind(h);
class DCLogic extends PreactComponent { render() { return template(this.renderVals()); } }
const NAV = ['projects', 'lab', 'experience', 'skills', 'contact'];
const LAYERS = ['client', 'gateway', 'cache', 'workers', 'storage'];
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*/<>';
const PROJ = ['Customer Retention Platform', 'RateShield', 'Smart File Backup System', 'AutoDoc'];
const T = { txt: 'color: #E9E7F2', dim: 'color: #9D9AAF', cmd: 'color: #2DE2E6', err: 'color: #FF70BC', ok: 'color: #3DFFA2' };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const line = (text, style) => ({ text: text, style: style || T.txt });
const HELP = [
  line('commands:', T.dim),
  line('  about       who is this'),
  line('  projects    what I have built'),
  line('  skills      what I build with'),
  line('  experience  where I have worked'),
  line('  contact     how to reach me'),
  line('  resume      download my résumé (PDF)'),
  line('  drive       take it for a spin'),
  line('  clear       wipe the screen'),
  line('  (there may be a secret one or two)', T.dim)
];
const OUT = {
  about: [line('Megh Gajjar — software engineer.'), line('M.S. Computer Science, Binghamton University, Dec 2026.'), line('Likes rate limits, retries, cache races and fast cars.', T.dim)],
  projects: [line('01  Customer Retention Platform  React · FastAPI · PostgreSQL · Celery'), line('02  RateShield                   Express · Redis · Lua · k6'), line('03  Smart File Backup System     Python · SQLite · MinIO'), line('04  AutoDoc                      TypeScript · ts-morph · Ollama')],
  skills: [line('languages  Python, TypeScript, JavaScript, SQL'), line('backend    FastAPI, Node.js, Express, Celery, SQLAlchemy'), line('data       PostgreSQL, Redis, SQLite, MinIO, Alembic'), line('infra      Docker, GitHub Actions'), line('tools      React, pytest, k6, Git, scikit-learn, ts-morph, Ollama')],
  experience: [line('2026       Binghamton University — Master’s project (faculty-supervised)'), line('2024       Edunet Foundation — Intern'), line('2023       Silver Oak University (CCE) — Internship Trainee, data science'), line('2022       Maxgen Technologies — Summer Intern, Python')],
  contact: [line('email     mgajjar@binghamton.edu'), line('linkedin  linkedin.com/in/meghgajjar'), line('github    github.com/meghgajjar')],
  whoami: [line('a visitor with excellent taste in portfolios.')],
  ls: [line('projects/  lab/  experience/  skills/  contact.txt')],
  vroom: [line('vroom vroom. try: drive', T.dim)],
  '429': [line('Too Many Requests. Retry-After: never, you are welcome here.', T.ok)]
};
class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = {
      dark: props.startDark === true, flips: 0, shrunk: false, active: '', loading: true, moved: false,
      searchOpen: false, query: '', idx: 0, pinOff: false, preview: false, narrow: false, menuOpen: false,
      tokens: 5, log: [], limited: false, labTab: 'gateway',
      chTenure: 12, chBill: 85, chContract: 'monthly',
      rcText: 'Reviewed proposal', rcDeleted: false, rcVersions: [], rcSel: '', rcMsg: 'Edit the note, save versions, delete it, then restore one.', rcMsgKind: 'info',
      docSrc: 'function total(price, quantity = 1) {\n  return price * quantity;\n}', docOut: 'Press “Generate JSDoc”.',
      term: [line('MRG OS v1.0 — type “help” and press Enter.', T.dim)], termIn: '', driving: false
    };
    this.links = {};
    this.hist = []; this.hIdx = 0;
    this.bucket = { t: 5, last: 0 }; this.rev = 0; this.logArr = []; this.blobs = {};
    this.reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  componentDidMount() {
    this.onScroll = () => this.handleScroll();
    this.onMove = (e) => this.handleMove(e);
    this.onOut = (e) => { if (!e.relatedTarget && this.cursor) this.cursor.classList.remove('on'); };
    this.onResize = () => { this.checkMode(); this.layoutPin(); this.frame(); if (this.netSize) this.netSize(); };
    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('pointermove', this.onMove, { passive: true });
    window.addEventListener('mouseout', this.onOut);
    window.addEventListener('resize', this.onResize);
    this.loadT = setTimeout(() => this.setState({ loading: false }), 1200);
    this.bucket.last = performance.now();
    const root = this.root;
    if (root) {
      this.magnets = Array.from(root.querySelectorAll('[data-magnet]'));
      this.magnets.forEach((el) => { el._mx = 0; el._my = 0; });
      this.cards = Array.from(root.querySelectorAll('.spot'));
      this.pcards = Array.from(root.querySelectorAll('[data-card]'));
      this.dots = Array.from(root.querySelectorAll('.tl-dot'));
      if ('IntersectionObserver' in window) {
        this.dio = new IntersectionObserver((ents) => ents.forEach((en) => {
          if (!en.isIntersecting) return;
          const el = en.target;
          if (el.dataset.decode) this.decode(el);
          this.reveal(el);
          this.dio.unobserve(el);
        }), { threshold: 0.5 });
        root.querySelectorAll('[data-decode],[data-count],[data-gauge]').forEach((el) => this.dio.observe(el));
      }
      this.unrevealed = Array.from(root.querySelectorAll('[data-count],[data-gauge]'));
    }
    this.prev = { shrunk: this.state.shrunk, query: this.state.query, pinOff: this.state.pinOff, term: this.state.term };
    this.checkMode();
    this.intro();
    this.initNet();
    this.seedRecovery();
    setTimeout(() => { this.layoutPin(); this.frame(); }, 300);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { this.layoutPin(); this.frame(); });
    this.handleScroll();
  }
  componentWillUnmount() {
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('mouseout', this.onOut);
    window.removeEventListener('resize', this.onResize);
    clearTimeout(this.loadT); clearTimeout(this.trailT); clearTimeout(this.searchT);
    if (this.dio) this.dio.disconnect();
    if (this.raf) cancelAnimationFrame(this.raf);
    if (this.labRaf) cancelAnimationFrame(this.labRaf);
    if (this.netRaf) cancelAnimationFrame(this.netRaf);
    if (this.onVis) document.removeEventListener('visibilitychange', this.onVis);
    this.dead = true;
  }
  componentDidUpdate() {
    const ps = this.prev || {}, st = this.state;
    this.prev = { shrunk: st.shrunk, query: st.query, pinOff: st.pinOff, term: st.term, dark: st.dark };
    if (ps.shrunk !== undefined && ps.shrunk !== st.shrunk) setTimeout(() => this.frame(), 380);
    if (ps.query !== undefined && ps.query !== st.query) this.applySearch();
    if (ps.pinOff !== undefined && ps.pinOff !== st.pinOff) { this.layoutPin(); this.frame(); }
    if (ps.term !== st.term && this.termEl) this.termEl.scrollTop = this.termEl.scrollHeight;
    if (ps.dark !== undefined && ps.dark !== st.dark) this.drawNet();
  }
  checkMode() {
    const preview = false, narrow = window.innerWidth < 760;
    const pinOff = preview || narrow;
    if (preview !== this.state.preview || pinOff !== this.state.pinOff || narrow !== this.state.narrow) this.setState({ preview: preview, pinOff: pinOff, narrow: narrow });
  }
  handleScroll() {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    const s = y > 40;
    if (s !== this.state.shrunk) this.setState({ shrunk: s });
    this.vel = Math.abs(y - (this.lastY == null ? y : this.lastY)); this.lastY = y;
    this.frame();
  }
  frame() {
    if (this.raf) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      this.updatePill(); if (this.stackDirty) { this.stackDirty = false; this.updateStack(); } this.updatePin(); this.updateTimeline(); this.updateGauges();
    });
  }
  pageProgress() {
    const doc = document.documentElement, max = Math.max(1, doc.scrollHeight - window.innerHeight);
    return clamp((window.scrollY || doc.scrollTop || 0) / max, 0, 1);
  }
  // Background: a slow data-flow network. Packets hop between nodes; now and then one is throttled (pink) and waits.
  initNet() {
    const c = this.netEl;
    if (!c || !c.getContext) return;
    this.netCtx = c.getContext('2d');
    this.netSize = () => {
      const big = false, dpr = big ? 1 : Math.min(1.5, window.devicePixelRatio || 1);
      this.netW = c.clientWidth; this.netH = c.clientHeight;
      c.width = Math.round(this.netW * dpr); c.height = Math.round(this.netH * dpr);
      this.netCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.buildNet(); this.drawNet();
    };
    this.netSize();
    this.onVis = () => { if (!document.hidden) this.netLoop(); };
    document.addEventListener('visibilitychange', this.onVis);
    this.netLoop();
  }
  buildNet() {
    const W = this.netW, H = this.netH, sp = W < 760 ? 120 : 96;
    const cols = Math.ceil(W / sp) + 1, rows = Math.ceil(H / sp) + 2, nodes = [], adj = [], edges = [];
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { nodes.push({ x: k * sp + (Math.random() - 0.5) * sp * 0.55, y: r * sp + (Math.random() - 0.5) * sp * 0.55, pulse: 0 }); adj.push([]); }
    const link = (a, b) => { edges.push([a, b]); adj[a].push(b); adj[b].push(a); };
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const i = r * cols + k;
      if (k + 1 < cols && Math.random() < 0.7) link(i, i + 1);
      if (r + 1 < rows && Math.random() < 0.7) link(i, i + cols);
      if (k + 1 < cols && r + 1 < rows && Math.random() < 0.14) link(i, i + cols + 1);
    }
    const spawn = (p) => { let a = (Math.random() * nodes.length) | 0; let g = 0; while (!adj[a].length && g++ < 20) a = (Math.random() * nodes.length) | 0; p.a = a; p.b = adj[a].length ? adj[a][(Math.random() * adj[a].length) | 0] : a; p.t = Math.random(); p.v = 0.006 + Math.random() * 0.008; p.hold = 0; return p; };
    const count = clamp(Math.round(nodes.length * 0.05), 8, 40);
    this.net = { nodes: nodes, adj: adj, edges: edges, sp: sp, period: rows * sp, spawn: spawn, packets: Array.from({ length: count }, () => spawn({})) };
  }
  netLoop() {
    if (this.netRaf || document.hidden || !this.net) return;
    const big = false;
    const step = (t) => {
      this.netRaf = 0;
      if (this.dead || document.hidden) return;
      if (!this.lastNet || t - this.lastNet > (big ? 120 : 33)) { this.lastNet = t; this.tickNet(); this.drawNet(); }
      if (!this.reduce) this.netRaf = requestAnimationFrame(step);
    };
    this.netRaf = requestAnimationFrame(step);
  }
  tickNet() {
    const N = this.net;
    N.packets.forEach((p) => {
      if (p.hold > 0) { p.hold--; if (!p.hold) N.spawn(p); return; }
      p.t += p.v;
      if (p.t < 1) return;
      const at = p.b;
      if (Math.random() < 0.07) { p.hold = 26; N.nodes[at].pulse = 1; p.t = 1; return; }
      const next = N.adj[at].filter((n) => n !== p.a);
      if (!next.length) { N.spawn(p); return; }
      p.a = at; p.b = next[(Math.random() * next.length) | 0]; p.t = 0;
    });
  }
  drawNet() {
    const ctx = this.netCtx, N = this.net;
    if (!ctx || !N) return;
    const W = this.netW, H = this.netH, dark = this.state.dark, sp = N.sp;
    const off = ((window.scrollY || 0) * 0.12) % N.period;
    const Y = (y) => { let v = y - off; if (v < -sp) v += N.period; return v; };
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1;
    ctx.strokeStyle = dark ? 'rgba(170,180,240,0.10)' : 'rgba(45,50,100,0.11)';
    ctx.beginPath();
    N.edges.forEach((e) => {
      const a = N.nodes[e[0]], b = N.nodes[e[1]], ya = Y(a.y), yb = Y(b.y);
      if (Math.abs(ya - yb) > sp * 2 || (ya < -sp && yb < -sp) || (ya > H + sp && yb > H + sp)) return;
      ctx.moveTo(a.x, ya); ctx.lineTo(b.x, yb);
    });
    ctx.stroke();
    ctx.fillStyle = dark ? 'rgba(190,200,255,0.24)' : 'rgba(45,50,100,0.22)';
    N.nodes.forEach((n) => {
      const y = Y(n.y);
      if (y < -20 || y > H + 20) return;
      ctx.fillRect(n.x - 1.5, y - 1.5, 3, 3);
      if (n.pulse > 0) {
        ctx.strokeStyle = 'rgba(255,62,165,' + (n.pulse * 0.6).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(n.x, y, 4 + (1 - n.pulse) * 16, 0, 6.283); ctx.stroke();
        n.pulse = Math.max(0, n.pulse - 0.035);
      }
    });
    const cyan = dark ? '45,226,230' : '14,140,155';
    N.packets.forEach((p) => {
      const a = N.nodes[p.a], b = N.nodes[p.b];
      const x = a.x + (b.x - a.x) * p.t, ya = Y(a.y), yb = Y(b.y);
      if (Math.abs(ya - yb) > sp * 2) return;
      const y = ya + (yb - ya) * p.t;
      if (y < -10 || y > H + 10) return;
      const col = p.hold ? '255,62,165' : cyan;
      ctx.fillStyle = 'rgba(' + col + ',0.16)'; ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(' + col + ',0.9)'; ctx.beginPath(); ctx.arc(x, y, 2, 0, 6.283); ctx.fill();
    });
  }
  // Header speedometer and the little car driving down the road on the left.
  reveal(el) {
    if (el._shown) return;
    el._shown = true;
    if (el.dataset.count) this.countUp(el);
    if (el.dataset.gauge) el.style.strokeDashoffset = String(125.7 * (1 - parseFloat(el.dataset.gauge)));
  }
  checkReveal() {
    if (!this.unrevealed || !this.unrevealed.length) return;
    const H = window.innerHeight;
    this.unrevealed = this.unrevealed.filter((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < H * 0.92) { this.reveal(el); return false; }
      return true;
    });
  }
  updateGauges() {
    this.checkReveal();
    const p = this.pageProgress(), y = window.scrollY || 0;
    if (this.speedArc) this.speedArc.setAttribute('stroke-dasharray', (75.4 * p).toFixed(1) + ' 100.5');
    if (this.speedNeedle) this.speedNeedle.setAttribute('transform', 'rotate(' + (-135 + 270 * p).toFixed(1) + ' 23 23)');
    if (this.state.preview || !this.car) return;
    this.car.style.top = 'calc(' + (12 + p * 72).toFixed(2) + '% - 22px)';
    if (this.road) this.road.style.backgroundPosition = '0 ' + (-y).toFixed(0) + 'px';
    if (this.carLabel) this.carLabel.textContent = LAYERS[Math.min(4, Math.floor(p * 5))];
    if (this.trail && !this.reduce) {
      this.trail.style.height = Math.min(70, (this.vel || 0) * 1.6).toFixed(0) + 'px';
      clearTimeout(this.trailT);
      this.trailT = setTimeout(() => { if (this.trail) this.trail.style.height = '0px'; }, 140);
    }
  }
  // Glass gear pill: glides between tabs as the page scrolls.
  updatePill() {
    const pe = this.pillEl, root = this.root;
    if (!pe || !root) return;
    const L = NAV.map((id) => this.links[id]);
    if (L.some((l) => !l)) return;
    const vh = Math.min(window.innerHeight, 1000), probe = vh * 0.4, Z = Math.min(280, vh * 0.35);
    const tops = NAV.map((id) => { const el = root.querySelector('#' + id); return el ? el.getBoundingClientRect().top - probe : 1e9; });
    const doc = document.documentElement;
    const atBottom = (window.scrollY || doc.scrollTop || 0) + window.innerHeight >= doc.scrollHeight - 4;
    let i = -1;
    tops.forEach((t, k) => { if (t <= 0) i = k; });
    const last = NAV.length - 1;
    let from = L[0], to = L[0], e = 0, op = 1, act;
    if (atBottom && !this.state.preview) { from = to = L[last]; act = NAV[last]; }
    else if (i < 0) { op = clamp(1 - tops[0] / Z, 0, 1); act = op > 0.5 ? NAV[0] : ''; }
    else if (i >= last) { from = to = L[last]; act = NAV[last]; }
    else {
      const f = clamp(1 - tops[i + 1] / Z, 0, 1);
      e = f * f * (3 - 2 * f); from = L[i]; to = L[i + 1];
      act = e > 0.5 ? NAV[i + 1] : NAV[i];
    }
    if (this.state.preview) { op = 0; act = ''; }
    const lerp = (a, b) => a + (b - a) * e;
    pe.style.transform = 'translate(' + lerp(from.offsetLeft, to.offsetLeft).toFixed(1) + 'px,' + lerp(from.offsetTop, to.offsetTop).toFixed(1) + 'px)';
    pe.style.width = lerp(from.offsetWidth, to.offsetWidth).toFixed(1) + 'px';
    pe.style.height = from.offsetHeight + 'px';
    pe.style.opacity = String(op);
    if (act !== this.state.active) this.setState({ active: act });
  }
  // Exploded stack: closed on load, fully apart about two seconds later.
  updateStack() {
    const iso = this.iso, viz = this.viz;
    if (!iso || !viz) return;
    const k = this.introK == null ? 1 : this.introK;
    const e = this.reduce ? 1 : (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
    iso.style.setProperty('--g', (18 + e * (this.state.narrow ? 112 : 70)).toFixed(1) + 'px');
    const vr = viz.getBoundingClientRect(), op = clamp((e - 0.55) / 0.25, 0, 1);
    if (!this.plates) { this.plates = Array.from(viz.querySelectorAll('[data-plate]')); this.labels = Array.from(viz.querySelectorAll('[data-label]')); }
    this.labels.forEach((lab) => {
      const pl = this.plates[+lab.dataset.label];
      if (!pl) return;
      const r = pl.getBoundingClientRect();
      lab.style.transform = 'translateY(' + (r.top + r.height / 2 - vr.top).toFixed(1) + 'px) translateY(-50%)';
      lab.style.opacity = String(op);
    });
  }
  intro() {
    if (this.reduce) { this.introK = 1; this.updateStack(); return; }
    this.introK = 0;
    const t0 = performance.now() + 350;
    const f = (t) => { if (this.dead) return; this.introK = clamp((t - t0) / 1600, 0, 1); this.updateStack(); if (this.introK < 1) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }
  // Pinned projects: the section holds still while the cards slide sideways.
  layoutPin() {
    const sec = this.pinSec, st = this.stage, tr = this.track;
    if (!sec || !st || !tr) return;
    if (this.state.pinOff) { sec.style.height = ''; st.style.height = ''; tr.style.transform = ''; this.travel = 0; this.pcards.forEach((c) => { c.style.transform = ''; c.style.opacity = ''; }); return; }
    const stageH = Math.min(window.innerHeight, 900);
    st.style.height = stageH + 'px';
    tr.style.transform = '';
    const W = st.clientWidth;
    // Each card has a stop where it sits in the middle of the screen.
    this.stops = this.pcards.map((c) => c.offsetLeft + c.offsetWidth / 2 - W / 2);
    const span = this.stops.length > 1 ? this.stops[this.stops.length - 1] - this.stops[0] : 0;
    this.travel = Math.max(0, span) * 1.8 + 200;
    sec.style.height = (stageH + this.travel) + 'px';
  }
  updatePin() {
    if (this.state.pinOff || !this.pinSec || !this.track) return;
    const r = this.pinSec.getBoundingClientRect();
    const prog = this.travel ? clamp((-r.top - 100) / (this.travel - 200), 0, 1) : 0;
    const n = (this.stops || []).length - 1;
    let pos = 0, x = 0;
    if (n > 0) {
      const s2 = prog * n, i = Math.min(n - 1, Math.floor(s2)), f = s2 - i;
      // Hold on each card for a moment, then glide to the next.
      const g = clamp((f - 0.22) / 0.56, 0, 1), e = g * g * (3 - 2 * g);
      pos = i + e;
      x = this.stops[i] + (this.stops[i + 1] - this.stops[i]) * e;
    }
    this.track.style.transform = 'translateX(' + (-x).toFixed(1) + 'px)';
    const W = window.innerWidth;
    this.pcards.forEach((c) => {
      const cr = c.getBoundingClientRect(), d = (cr.left + cr.width / 2 - W / 2) / W;
      if (this.reduce) return;
      c.style.transform = 'perspective(1200px) rotateY(' + (-d * 16).toFixed(2) + 'deg) scale(' + (1 - Math.min(0.1, Math.abs(d) * 0.14)).toFixed(3) + ')';
      c.style.opacity = String(1 - Math.min(0.45, Math.abs(d) * 0.55));
    });
    const idx = Math.round(pos);
    if (idx !== this.state.idx) this.setState({ idx: idx });
  }
  pickCard(i) {
    const c = this.pcards && this.pcards[i];
    if (!c) return;
    const beh = this.reduce ? 'auto' : 'smooth';
    if (this.state.narrow && this.track) {
      const r = this.pinSec.getBoundingClientRect();
      if (r.top > window.innerHeight * 0.6 || r.bottom < 0) this.pinSec.scrollIntoView({ behavior: beh, block: 'start' });
      this.track.scrollTo({ left: c.offsetLeft - (this.track.clientWidth - c.offsetWidth) / 2, behavior: beh });
      return;
    }
    if (this.state.pinOff || !this.travel) { c.scrollIntoView({ behavior: beh, block: 'center' }); return; }
    const top = (window.scrollY || 0) + this.pinSec.getBoundingClientRect().top + 100 + (this.travel - 200) * i / (PROJ.length - 1);
    window.scrollTo({ top: top, behavior: beh });
  }
  // Experience timeline draws itself and lights each job as it passes.
  updateTimeline() {
    const tl = this.tl, fill = this.tlFill;
    if (!tl || !fill) return;
    const r = tl.getBoundingClientRect();
    const reach = this.state.preview ? r.height : clamp(window.innerHeight * 0.62 - r.top, 0, r.height - 16);
    fill.style.height = reach.toFixed(0) + 'px';
    (this.dots || []).forEach((d) => { const dr = d.getBoundingClientRect(); d.classList.toggle('lit', dr.top + 7 - r.top <= reach + 8); });
  }
  handleMove(e) {
    if (e.pointerType === 'touch') return;
    const x = e.clientX, y = e.clientY;
    if (!this.state.moved) this.setState({ moved: true });
    if (this.root) {
      this.root.style.setProperty('--cx', x + 'px'); this.root.style.setProperty('--cy', y + 'px');
      this.root.style.setProperty('--sx', (10 + 60 * x / window.innerWidth).toFixed(1));
    }
    if (this.cursor) {
      this.cursor.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      this.cursor.classList.add('on');
      const t = e.target && e.target.closest ? e.target.closest('.spot[data-card]') : null;
      this.cursor.classList.toggle('big', !!t && !(e.target.closest('a,button')));
    }
    if (!this.reduce && this.magnets) this.moveMagnets(x, y);
    if (this.cards) this.cards.forEach((el) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (x - r.left) + 'px');
      el.style.setProperty('--my', (y - r.top) + 'px');
    });
    if (this.iso && !this.reduce) {
      const nx = clamp((x / window.innerWidth) * 2 - 1, -1, 1), ny = clamp((y / window.innerHeight) * 2 - 1, -1, 1);
      this.iso.style.transform = 'rotateX(' + (58 - ny * 6).toFixed(2) + 'deg) rotateZ(' + (-45 + nx * 9).toFixed(2) + 'deg)';
      this.stackDirty = true; this.frame();
    }
  }
  // Magnetic chrome buttons: only the nearest moves, never past the gap to a neighbour.
  moveMagnets(x, y) {
    const base = (el) => { const r = el.getBoundingClientRect(); return { l: r.left - el._mx, r: r.right - el._mx, t: r.top - el._my, b: r.bottom - el._my }; };
    let best = null, bestD = Infinity;
    this.magnets.forEach((el) => {
      const b = base(el);
      const dx = Math.max(b.l - x, 0, x - b.r), dy = Math.max(b.t - y, 0, y - b.b), d = Math.hypot(dx, dy);
      if (d < 36 && d < bestD) { best = el; bestD = d; }
    });
    this.magnets.forEach((el) => {
      if (el === best) return;
      if (el._mx || el._my) { el._mx = 0; el._my = 0; el.style.transform = ''; const m = el.querySelector('.mg'); if (m) m.style.transform = ''; }
    });
    if (!best) return;
    const b = base(best), cx = (b.l + b.r) / 2, cy = (b.t + b.b) / 2;
    let minX = -10, maxX = 10, minY = -8, maxY = 8;
    this.magnets.forEach((o) => {
      if (o === best || o.parentElement !== best.parentElement) return;
      const s = base(o);
      if (s.t < b.b && s.b > b.t) { if (s.l >= b.r) maxX = Math.min(maxX, s.l - b.r - 4); if (s.r <= b.l) minX = Math.max(minX, s.r - b.l + 4); }
      if (s.l < b.r && s.r > b.l) { if (s.t >= b.b) maxY = Math.min(maxY, s.t - b.b - 4); if (s.b <= b.t) minY = Math.max(minY, s.b - b.t + 4); }
    });
    const mx = clamp((x - cx) * 0.3, Math.min(0, minX), Math.max(0, maxX)), my = clamp((y - cy) * 0.35, Math.min(0, minY), Math.max(0, maxY));
    best._mx = mx; best._my = my;
    best.style.transform = 'translate(' + mx.toFixed(1) + 'px,' + my.toFixed(1) + 'px)';
    const m = best.querySelector('.mg');
    if (m) m.style.transform = 'translate(' + clamp((x - cx) * 0.12, -6, 6).toFixed(1) + 'px,' + clamp((y - cy) * 0.15, -4, 4).toFixed(1) + 'px)';
  }
  decode(el) {
    if (this.reduce) return;
    const final = el.dataset.final || el.textContent;
    el.dataset.final = final;
    const dur = Math.min(1300, 450 + final.length * 14), t0 = performance.now();
    const step = (t) => {
      if (this.dead) return;
      const k = Math.min(1, (t - t0) / dur), n = Math.floor(k * final.length);
      let s = final.slice(0, n);
      for (let i = n; i < final.length; i++) { const ch = final[i]; s += ch === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0]; }
      el.textContent = k >= 1 ? final : s;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  countUp(el) {
    const end = parseFloat(el.dataset.count), dec = +el.dataset.dec || 0;
    const fmt = (v) => v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    if (this.reduce) { el.textContent = fmt(end); return; }
    const t0 = performance.now(), dur = 1500;
    const step = (t) => { if (this.dead) return; const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(end * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  applySearch() {
    if (!this.root) return;
    const q = this.state.query.trim().toLowerCase();
    let first = -1;
    this.root.querySelectorAll('[data-find]').forEach((el) => {
      const hit = !q || el.textContent.toLowerCase().indexOf(q) >= 0;
      el.classList.toggle('dim', !!q && !hit);
      el.classList.toggle('hit', !!q && hit);
      if (q && hit && el.dataset.card != null && first < 0) first = +el.dataset.card;
    });
    clearTimeout(this.searchT);
    if (first >= 0) this.searchT = setTimeout(() => this.pickCard(first), 450);
  }
  // Skill-to-project links.
  linkSkills(t) {
    const wrap = this.skillsEl;
    if (!wrap) return;
    (this.lit || []).forEach((el) => el.classList.remove('lk'));
    this.lit = [];
    const path = this.linkPath;
    if (!t) { if (path) path.setAttribute('d', ''); return; }
    const pills = Array.from(wrap.querySelectorAll('[data-proj]'));
    const chipsAll = Array.from(wrap.querySelectorAll('[data-uses]'));
    let pairs = [];
    if (t.dataset.uses != null) t.dataset.uses.split(',').forEach((i) => pairs.push([t, pills[+i]]));
    else chipsAll.forEach((c) => { if (c.dataset.uses.split(',').indexOf(t.dataset.proj) >= 0) pairs.push([c, t]); });
    const wr = wrap.getBoundingClientRect();
    const links = pairs.filter((p) => p[1]).map((p, n) => {
      const a = p[0].getBoundingClientRect(), b = p[1].getBoundingClientRect();
      const ax = a.left + a.width / 2 - wr.left, ay = a.top - wr.top, bx = b.left + b.width / 2 - wr.left, by = b.bottom - wr.top;
      const mid = (ay - by) * 0.5;
      [p[0], p[1]].forEach((el) => { el.classList.add('lk'); this.lit.push(el); });
      return ('M' + ax.toFixed(1) + ' ' + ay.toFixed(1) + ' C ' + ax.toFixed(1) + ' ' + (ay - mid).toFixed(1) + ', ' + bx.toFixed(1) + ' ' + (by + mid).toFixed(1) + ', ' + bx.toFixed(1) + ' ' + by.toFixed(1));
    });
    if (path) { path.classList.remove('lkp'); path.setAttribute('d', links.join(' ')); void path.getBoundingClientRect(); path.classList.add('lkp'); }
  }
  // Rate limiter: token bucket of 5, refilling one token every 800 ms.
  refill() {
    const now = performance.now(), b = this.bucket;
    b.t = Math.min(5, b.t + (now - b.last) / 800); b.last = now;
    return now;
  }
  sendReq() {
    this.refill();
    const b = this.bucket;
    let entry;
    if (b.t >= 1) {
      b.t -= 1; this.rev = Math.min(7400, this.rev + 1700);
      entry = { code: '200', text: 'OK · ' + Math.floor(b.t) + ' token' + (Math.floor(b.t) === 1 ? '' : 's') + ' left', codeStyle: 'background: #12A150; color: #FFFFFF' };
    } else {
      this.rev = 8000;
      const wait = Math.max(1, Math.ceil((1 - b.t) * 0.8));
      entry = { code: '429', text: 'Too Many Requests · Retry-After: ' + wait + 's', codeStyle: 'background: #FF3EA5; color: #15141B; box-shadow: 0 0 12px #FF3EA5' };
      this.setState({ limited: true });
      clearTimeout(this.limT); this.limT = setTimeout(() => this.setState({ limited: false }), 700);
    }
    entry.key = (this.seq = (this.seq || 0) + 1);
    this.logArr = [entry].concat(this.logArr).slice(0, 6);
    this.setState({ log: this.logArr, tokens: Math.floor(b.t) });
    this.labLoop();
  }
  burst() { for (let i = 0; i < 10; i++) this.sendReq(); }
  resetBucket() {
    this.bucket = { t: 5, last: performance.now() }; this.rev = 0; this.logArr = [];
    clearTimeout(this.limT);
    this.setState({ tokens: 5, log: [], limited: false });
    if (this.needle) this.needle.setAttribute('transform', 'rotate(-135 120 120)');
    if (this.rpm) this.rpm.textContent = '0';
  }
  // Churn: an illustrative logistic formula, not the trained model.
  churn() {
    const st = this.state, con = { monthly: 0.9, one: -0.7, two: -1.8 }[st.chContract] || 0;
    const parts = [
      { v: con, txt: st.chContract === 'monthly' ? 'a month-to-month contract raises the risk' : 'a ' + (st.chContract === 'one' ? 'one-year' : 'two-year') + ' contract lowers the risk' },
      { v: -0.045 * st.chTenure, txt: st.chTenure + ' months as a customer ' + (st.chTenure >= 6 ? 'lowers' : 'barely lowers') + ' the risk' },
      { v: 0.025 * (st.chBill - 65), txt: 'a $' + st.chBill + ' monthly bill ' + (st.chBill >= 65 ? 'raises' : 'lowers') + ' the risk' }
    ];
    const z = parts.reduce((a, p) => a + p.v, 0), p = 1 / (1 + Math.exp(-z)), pct = Math.round(p * 100);
    const top = parts.slice().sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0];
    const tier = pct < 25 ? ['Low', 'background: #3DFFA2; color: #0B2A1C'] : pct <= 55 ? ['Medium', 'background: #FFC7A8; color: #3A1E0C'] : ['High', 'background: #FF3EA5; color: #2A0518'];
    return { pct: pct, tier: tier[0], tierStyle: tier[1], reason: top.txt + '.' };
  }
  // Recovery: versions stored by SHA-256; restores verify the hash and never overwrite.
  async sha(text) {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) return null;
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map((x) => x.toString(16).padStart(2, '0')).join('');
  }
  async seedRecovery() {
    const v = [];
    for (const text of ['Draft proposal', 'Reviewed proposal']) {
      const h = await this.sha(text) || ('local' + text.length);
      const reused = !!this.blobs[h];
      this.blobs[h] = text;
      v.push({ n: v.length + 1, hash: h.slice(0, 10), full: h, note: reused ? 'same contents as an earlier version: stored once' : 'new contents stored' });
    }
    if (!this.dead) this.setState({ rcVersions: v, rcSel: String(v.length) });
  }
  async rcSave() {
    const st = this.state;
    if (st.rcDeleted && !st.rcText) { this.setState({ rcMsg: 'There is no file to save. Type something to create notes.txt again.', rcMsgKind: 'warn' }); return; }
    const h = await this.sha(st.rcText) || ('local' + st.rcText.length);
    const last = st.rcVersions[st.rcVersions.length - 1];
    if (last && last.full === h) { this.setState({ rcMsg: 'No changes since v' + last.n + ', so nothing new was saved.', rcMsgKind: 'info' }); return; }
    const twin = st.rcVersions.find((x) => x.full === h);
    this.blobs[h] = st.rcText;
    const n = st.rcVersions.length + 1;
    const ver = { n: n, hash: h.slice(0, 10), full: h, note: twin ? 'same contents as v' + twin.n + ': stored once' : 'new contents stored' };
    this.setState({ rcVersions: st.rcVersions.concat([ver]), rcSel: String(n), rcDeleted: false, rcMsg: twin ? 'Saved v' + n + '. Its contents match v' + twin.n + ', so no new copy was stored.' : 'Saved v' + n + '.', rcMsgKind: 'ok' });
  }
  rcDelete() {
    if (this.state.rcDeleted) { this.setState({ rcMsg: 'notes.txt is already deleted.', rcMsgKind: 'info' }); return; }
    this.setState({ rcDeleted: true, rcText: '', rcMsg: 'Deleted notes.txt. Its versions are still in the history.', rcMsgKind: 'info' });
  }
  async rcRestore() {
    const st = this.state, ver = st.rcVersions.find((x) => String(x.n) === st.rcSel);
    if (!ver) return;
    if (!st.rcDeleted) { this.setState({ rcMsg: 'notes.txt already exists, so the restore stops instead of overwriting it. Delete the file first.', rcMsgKind: 'warn' }); return; }
    const text = this.blobs[ver.full];
    const check = await this.sha(text) || ver.full;
    if (check !== ver.full) { this.setState({ rcMsg: 'Hash check failed: v' + ver.n + ' was not restored.', rcMsgKind: 'warn' }); return; }
    this.setState({ rcText: text, rcDeleted: false, rcMsg: 'Restored v' + ver.n + '. SHA-256 checked: ' + ver.hash + '… matches.', rcMsgKind: 'ok' });
  }
  // Docs: a JSDoc template from the parsed signature. No model is called.
  docGen() {
    const src = this.state.docSrc;
    const m = src.match(/function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/) || src.match(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:function\s*)?\(([^)]*)\)/);
    if (!m) { this.setState({ docOut: '// No function declaration found.\n// Try: function total(price, quantity = 1) { … }' }); return; }
    const name = m[1];
    const words = name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/_/g, ' ').toLowerCase();
    const typeOf = (d) => d === undefined ? '*' : /^-?\d/.test(d) ? 'number' : /^['"`]/.test(d) ? 'string' : /^(true|false)$/.test(d) ? 'boolean' : /^\[/.test(d) ? 'Array' : /^\{/.test(d) ? 'Object' : '*';
    const params = m[2].split(',').map((x) => x.trim()).filter(Boolean).map((raw) => {
      const eq = raw.indexOf('='), left = (eq >= 0 ? raw.slice(0, eq) : raw).trim(), def = eq >= 0 ? raw.slice(eq + 1).trim() : undefined;
      const colon = left.indexOf(':'), pname = (colon >= 0 ? left.slice(0, colon) : left).replace(/\?$/, '').trim(), ann = colon >= 0 ? left.slice(colon + 1).trim() : '';
      const t = ann || typeOf(def);
      return ' * @param {' + t + '} ' + (def !== undefined ? '[' + pname + '=' + def + ']' : pname) + ' (description from the model)';
    });
    const lines = ['/**', ' * ' + words.charAt(0).toUpperCase() + words.slice(1) + '. (summary from the model)'].concat(params);
    if (/\breturn\b/.test(src)) lines.push(' * @returns {*} (description from the model)');
    lines.push(' */');
    const sig = src.slice(m.index, m.index + m[0].length);
    this.setState({ docOut: lines.join('\n') + '\n' + sig });
  }
  labLoop() {
    if (this.labRaf) return;
    let last = performance.now();
    const f = (t) => {
      if (this.dead) return;
      const dt = t - last; last = t;
      this.refill();
      this.rev = Math.max(0, this.rev - dt * (this.state.limited ? 1.2 : 3.4));
      let v = this.rev / 1000;
      if (this.state.limited && !this.reduce) v += Math.sin(t / 30) * 0.18;
      if (this.needle) {
        this.needle.setAttribute('transform', 'rotate(' + (-135 + 270 * clamp(v, 0, 8) / 8).toFixed(1) + ' 120 120)');
        const ln = this.needle.firstChild, col = v >= 6.5 ? '#FF3EA5' : v >= 5.5 ? '#FFB547' : '#2BD67B';
        if (ln && ln.getAttribute('stroke') !== col) { ln.setAttribute('stroke', col); ln.style.color = col; }
      }
      if (this.rpm) this.rpm.textContent = String(Math.round(this.rev / 10) * 10);
      const tk = Math.floor(this.bucket.t);
      if (tk !== this.state.tokens) this.setState({ tokens: tk });
      if (this.rev > 0 || this.bucket.t < 5) this.labRaf = requestAnimationFrame(f); else this.labRaf = 0;
    };
    this.labRaf = requestAnimationFrame(f);
  }
  // Mini terminal.
  runCmd(raw) {
    const cmd = raw.trim().toLowerCase();
    let out = [line('visitor@mrg:~$ ' + raw, T.cmd)];
    if (cmd) { this.hist.push(raw); this.hIdx = this.hist.length; }
    if (!cmd) { }
    else if (cmd === 'resume' || cmd === 'cv') { out.push(line('opening Megh_Gajjar_Resume.pdf …', T.ok)); window.open('Megh_Gajjar-resume.pdf', '_blank', 'noopener'); }
    else if (cmd === 'clear') { this.setState({ term: [], termIn: '' }); return; }
    else if (cmd === 'help') out = out.concat(HELP);
    else if (cmd === 'drive') { out.push(line('starting engine… look at the bottom of the screen.', T.ok)); this.setState({ driving: true }); clearTimeout(this.driveT); this.driveT = setTimeout(() => this.setState({ driving: false }), 2700); }
    else if (cmd.indexOf('sudo') === 0) out.push(cmd.indexOf('hire') >= 0 ? line('[sudo] access granted. Forwarding your offer to mgajjar@binghamton.edu …', T.ok) : line('nice try. this incident will be reported (to nobody).', T.err));
    else if (cmd === 'rm -rf /' || cmd === 'rm -rf') out.push(line('blocked by the rate limiter. 429.', T.err));
    else if (OUT[cmd]) out = out.concat(OUT[cmd]);
    else out.push(line('command not found: ' + cmd + '. try “help”.', T.err));
    this.setState({ term: this.state.term.concat(out).slice(-60), termIn: '' });
  }
  // Theme switch: the new theme spreads from the ignition button as an uneven splash.
  splashFrames(x, y) {
    const W = window.innerWidth, H = window.innerHeight;
    const R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y));
    const N = 72, a1 = Math.random() * 6.28, a2 = Math.random() * 6.28, a3 = Math.random() * 6.28;
    const spikes = Array.from({ length: 8 }, () => ({ c: Math.random() * 6.28, h: 0.25 + Math.random() * 0.35 }));
    const n = [];
    for (let i = 0; i < N; i++) {
      const th = (i / N) * Math.PI * 2;
      let v = 0.45 + 0.16 * Math.sin(3 * th + a1) + 0.1 * Math.sin(5 * th + a2) + 0.06 * Math.sin(11 * th + a3);
      spikes.forEach((sp) => { let d = Math.abs(th - sp.c); d = Math.min(d, 6.283 - d); v += sp.h * Math.exp(-(d * d) / 0.006); });
      n.push(Math.max(0, v));
    }
    const frames = [];
    for (let f = 0; f <= 18; f++) {
      const t = f / 18, e = 1 - Math.pow(1 - t, 3.2);
      const pts = n.map((v, i) => {
        const th = (i / N) * Math.PI * 2, r = R * 1.08 * e * (1 + 0.75 * v * (1 - 0.6 * t));
        return (x + Math.cos(th) * r).toFixed(1) + 'px ' + (y + Math.sin(th) * r).toFixed(1) + 'px';
      });
      frames.push('polygon(' + pts.join(',') + ')');
    }
    return frames;
  }
  toggleTheme(e) {
    const next = !this.state.dark, flips = this.state.flips + 1;
    const apply = () => new Promise((res) => this.setState({ dark: next, flips: flips }, res));
    if (document.startViewTransition && !this.reduce) {
      const x = e.clientX || window.innerWidth - 40, y = e.clientY || 40;
      const frames = this.splashFrames(x, y);
      const t = document.startViewTransition(apply);
      t.ready.then(() => {
        document.documentElement.animate({ clipPath: frames }, { duration: 900, easing: 'linear', pseudoElement: '::view-transition-new(root)' });
      }).catch(() => {});
    } else apply();
  }
  renderVals() {
    const st = this.state, ch = this.churn();
    const v = {
      rootRef: (el) => { this.root = el; },
      netRef: (el) => { this.netEl = el; },
      pillRef: (el) => { this.pillEl = el; },
      isoRef: (el) => { this.iso = el; },
      vizRef: (el) => { this.viz = el; },
      inputRef: (el) => { this.input = el; },
      speedArcRef: (el) => { this.speedArc = el; },
      speedNeedleRef: (el) => { this.speedNeedle = el; },
      pinRef: (el) => { this.pinSec = el; },
      stageRef: (el) => { this.stage = el; },
      trackRef: (el) => { this.track = el; },
      needleRef: (el) => { this.needle = el; },
      rpmRef: (el) => { this.rpm = el; },
      tlRef: (el) => { this.tl = el; },
      tlFillRef: (el) => { this.tlFill = el; },
      skillsRef: (el) => { this.skillsEl = el; },
      termRef: (el) => { this.termEl = el; },
      termInRef: (el) => { this.termInput = el; },
      cursorRef: (el) => { this.cursor = el; },
      roadRef: (el) => { this.road = el; },
      carRef: (el) => { this.car = el; },
      carLabelRef: (el) => { this.carLabel = el; },
      trailRef: (el) => { this.trail = el; },
      blobClass: 'blobs mx-' + (st.active || 'top'),
      parkClass: 'park' + (st.active ? '' : ' on'),
      rootClass: 'pf' + (this.props.palette === 'cream' ? ' cream' : '') + (st.dark ? ' dark' : '') + (st.loading ? ' loading' : '') + (st.moved ? ' moved' : '') + (st.preview ? ' preview' : ''),
      headClass: 'hdr' + (st.shrunk ? ' shrunk' : ''),
      go: (e) => {
        const id = (e.currentTarget.getAttribute('href') || '').slice(1);
        const el = this.root && this.root.querySelector('#' + id);
        if (el) { e.preventDefault(); el.scrollIntoView({ behavior: this.reduce ? 'auto' : 'smooth', block: 'start' }); }
      },
      searchClass: 'srch' + (st.searchOpen ? ' open' : ''),
      searchOpenStr: st.searchOpen ? 'true' : 'false',
      query: st.query,
      toggleSearch: () => { const o = !this.state.searchOpen; this.setState(o ? { searchOpen: true } : { searchOpen: false, query: '' }, () => { if (o && this.input) this.input.focus(); }); },
      onQuery: (e) => this.setState({ query: e.target.value }),
      onSearchKey: (e) => { if (e.key === 'Escape') this.setState({ searchOpen: false, query: '' }); },
      darkStr: st.dark ? 'true' : 'false',
      ignClass: st.flips ? (st.flips % 2 ? 'sqA' : 'sqB') : '',
      ignGlow: st.dark ? '0 0 0 2px #2DE2E6, 0 0 16px #2DE2E6' : '0 0 0 2px rgba(255,255,255,.15)',
      ignColor: st.dark ? '#2DE2E6' : '#C9CCD3',
      toggleTheme: (e) => this.toggleTheme(e),
      pinClass: (st.pinOff ? 'nopin' : '') + (st.narrow ? ' swipe' : ''),
      onTrackScroll: () => {
        if (!this.state.narrow || !this.track) return;
        const tr = this.track, mid = tr.scrollLeft + tr.clientWidth / 2;
        let best = 0, bd = Infinity;
        this.pcards.forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
        if (best !== this.state.idx) this.setState({ idx: best });
      },
      menuClass: 'mpanel' + (st.menuOpen ? ' open' : ''),
      menuOpenStr: st.menuOpen ? 'true' : 'false',
      openMenu: () => this.setState({ menuOpen: true }),
      closeMenu: () => this.setState({ menuOpen: false }),
      goM: (e) => {
        e.preventDefault();
        const id = (e.currentTarget.getAttribute('href') || '').slice(1);
        this.setState({ menuOpen: false });
        setTimeout(() => { const el = this.root && this.root.querySelector('#' + id); if (el) el.scrollIntoView({ behavior: this.reduce ? 'auto' : 'smooth', block: 'start' }); }, 80);
      },
      onMSearchKey: (e) => { if (e.key === 'Enter' || e.key === 'Escape') this.setState({ menuOpen: false }); },
      dots: PROJ.map((nm, i) => ({ label: 'Show ' + nm, pick: () => this.pickCard(i), style: i === st.idx ? 'width: 28px; background: var(--accent); box-shadow: 0 0 10px var(--accent)' : 'width: 8px; background: var(--line)' })),
      labClass: st.limited ? 'limited' : '',
      sendReq: () => this.sendReq(),
      burst: () => this.burst(),
      resetBucket: () => this.resetBucket(),
      labTabs: [['gateway', 'Gateway'], ['churn', 'Churn'], ['recovery', 'Recovery'], ['docs', 'Docs']].map((t) => ({ label: t[1], sel: st.labTab === t[0] ? 'true' : 'false', cls: 'ltab' + (st.labTab === t[0] ? ' on' : ''), pick: () => this.setState({ labTab: t[0] }) })),
      tabGateway: st.labTab === 'gateway', tabChurn: st.labTab === 'churn', tabRecovery: st.labTab === 'recovery', tabDocs: st.labTab === 'docs',
      chTenure: st.chTenure, chBill: st.chBill, chContract: st.chContract,
      onChTenure: (e) => this.setState({ chTenure: +e.target.value }),
      onChBill: (e) => this.setState({ chBill: +e.target.value }),
      onChContract: (e) => this.setState({ chContract: e.target.value }),
      chRisk: ch.pct, chTier: ch.tier, chTierStyle: ch.tierStyle, chReason: ch.reason, chWidth: ch.pct + '%',
      rcText: st.rcText, onRcText: (e) => this.setState({ rcText: e.target.value, rcDeleted: st.rcDeleted && !e.target.value }),
      rcStatus: st.rcDeleted ? 'deleted' : (st.rcVersions.length && this.blobs[st.rcVersions[st.rcVersions.length - 1].full] === st.rcText ? 'saved as v' + st.rcVersions.length : 'unsaved changes'),
      rcSave: () => this.rcSave(), rcDelete: () => this.rcDelete(), rcRestore: () => this.rcRestore(),
      rcSel: st.rcSel, onRcSel: (e) => this.setState({ rcSel: e.target.value }),
      rcOptions: st.rcVersions.map((x) => ({ value: String(x.n), label: 'v' + x.n })),
      rcVersions: st.rcVersions, rcMsg: st.rcMsg,
      rcMsgStyle: st.rcMsgKind === 'ok' ? 'color: #3DFFA2' : st.rcMsgKind === 'warn' ? 'color: #FF8CC8' : 'color: var(--cbSoft)',
      docSrc: st.docSrc, onDocSrc: (e) => this.setState({ docSrc: e.target.value }), docGen: () => this.docGen(), docOut: st.docOut,
      pips: [0, 1, 2, 3, 4].map((i) => ({ style: i < st.tokens ? 'background: #2DE2E6; box-shadow: 0 0 10px #2DE2E6' : 'background: color-mix(in srgb, var(--cbInk) 18%, transparent)' })),
      log: st.log, noLog: st.log.length === 0,
      onSkillOver: (e) => { if (e.pointerType === 'touch') return; const t = e.target && e.target.closest ? e.target.closest('[data-uses],[data-proj]') : null; if (t !== this.hoverEl) { this.hoverEl = t; this.linkSkills(t); } },
      onSkillLeave: (e) => { if (e && e.pointerType === 'touch') return; this.hoverEl = null; this.linkSkills(null); },
      onSkillTap: (e) => {
        if (e.pointerType === 'mouse') return;
        const t = e.target && e.target.closest ? e.target.closest('[data-uses],[data-proj]') : null;
        const next = t && t !== this.hoverEl ? t : null;
        this.hoverEl = next; this.linkSkills(next);
      },
      linkPathRef: (el) => { this.linkPath = el; },
      termLines: st.term, termIn: st.termIn,
      onTermInput: (e) => this.setState({ termIn: e.target.value }),
      onTermKey: (e) => {
        if (e.key === 'Enter') { e.preventDefault(); this.runCmd(this.state.termIn); }
        else if (e.key === 'ArrowUp' && this.hist.length) { e.preventDefault(); this.hIdx = Math.max(0, this.hIdx - 1); this.setState({ termIn: this.hist[this.hIdx] }); }
        else if (e.key === 'ArrowDown' && this.hist.length) { e.preventDefault(); this.hIdx = Math.min(this.hist.length, this.hIdx + 1); this.setState({ termIn: this.hist[this.hIdx] || '' }); }
      },
      focusTerm: () => { if (this.termInput) this.termInput.focus({ preventScroll: true }); },
      driving: st.driving
    };
    NAV.forEach((id) => {
      v['ref_' + id] = (el) => { this.links[id] = el; };
      v['nav_' + id] = 'navl' + (st.active === id ? ' on' : '');
    });
    return v;
  }
}

function template(v) {
  return html`<div ref=${v.rootRef} class=${v.rootClass} style="font-family: Inter, system-ui, sans-serif; color: var(--ink); background: var(--bg); min-height: 100vh; overflow-x: clip; position: relative; transition: background-color .3s">
<div aria-hidden="true" class=${v.blobClass}><span class="blob b1"></span><span class="blob b2"></span><span class="blob b3"></span></div>
<canvas aria-hidden="true" class="net" ref=${v.netRef}></canvas>
<header class=${v.headClass} style="position: sticky; top: 0; z-index: 50">
<div style="max-width: 1120px; margin: 0 auto; display: flex; flex-wrap: wrap; gap: 12px 18px; justify-content: space-between; align-items: center">
<a href="#top" onClick=${v.go} style="display: flex; align-items: center; gap: 12px; text-decoration: none" aria-label="Megh Gajjar, back to top"><svg width="78" height="40" viewBox="0 0 78 40" aria-hidden="true" style="flex: none; filter: drop-shadow(0 2px 3px rgba(0,0,0,.35))"><defs><linearGradient id="chr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"></stop><stop offset=".3" stop-color="#D2D6DC"></stop><stop offset=".5" stop-color="#7E8591"></stop><stop offset=".55" stop-color="#EEF0F3"></stop><stop offset=".8" stop-color="#ABB1BB"></stop><stop offset="1" stop-color="#F6F7F9"></stop></linearGradient><linearGradient id="chrIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#23252D"></stop><stop offset="1" stop-color="#0A0B0F"></stop></linearGradient></defs><path d="M9 3 H69 L76 20 L69 37 H9 L2 20 Z" fill="url(#chr)" stroke="#5E646E" stroke-width=".8"></path><path d="M11.5 6.5 H66.5 L72 20 L66.5 33.5 H11.5 L6 20 Z" fill="url(#chrIn)"></path><text x="39" y="25" text-anchor="middle" font-family="Unbounded, sans-serif" font-weight="700" font-size="13" letter-spacing="1.5" fill="url(#chr)">MRG</text><path d="M24 29 H54" stroke="#FF3EA5" stroke-width="1.4" stroke-linecap="round"></path></svg><span class="nm" style="font-family: 'Unbounded', sans-serif; font-weight: 600">Megh Gajjar</span><span class=${v.parkClass} title="Park: top of page" style="font: 700 11px 'JetBrains Mono', monospace; padding: 3px 7px; border-radius: 6px; border: 1px solid var(--line); transition: background .3s, color .3s, box-shadow .3s">P</span></a>
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 10px">
<nav aria-label="Sections" class="dsk" style="position: relative; display: flex; flex-wrap: wrap; padding: 4px; border-radius: 999px; background: color-mix(in srgb, var(--chip) 80%, transparent); border: 1px solid var(--line)">
<span aria-hidden="true" class="pill" ref=${v.pillRef} style="position: absolute; top: 0; left: 0; height: 40px; width: 0; opacity: 0; border-radius: 999px; box-sizing: border-box"></span>
<a href="#projects" ref=${v.ref_projects} onClick=${v.go} class=${v.nav_projects} style="position: relative; z-index: 1; display: inline-flex; align-items: center; min-height: 40px; padding: 0 14px; border-radius: 999px; font-size: 14px; font-weight: 500; text-decoration: none"><span class="gear">1</span>Projects</a>
<a href="#lab" ref=${v.ref_lab} onClick=${v.go} class=${v.nav_lab} style="position: relative; z-index: 1; display: inline-flex; align-items: center; min-height: 40px; padding: 0 14px; border-radius: 999px; font-size: 14px; font-weight: 500; text-decoration: none"><span class="gear">2</span>Lab</a>
<a href="#experience" ref=${v.ref_experience} onClick=${v.go} class=${v.nav_experience} style="position: relative; z-index: 1; display: inline-flex; align-items: center; min-height: 40px; padding: 0 14px; border-radius: 999px; font-size: 14px; font-weight: 500; text-decoration: none"><span class="gear">3</span>Experience</a>
<a href="#skills" ref=${v.ref_skills} onClick=${v.go} class=${v.nav_skills} style="position: relative; z-index: 1; display: inline-flex; align-items: center; min-height: 40px; padding: 0 14px; border-radius: 999px; font-size: 14px; font-weight: 500; text-decoration: none"><span class="gear">4</span>Skills</a>
<a href="#contact" ref=${v.ref_contact} onClick=${v.go} class=${v.nav_contact} style="position: relative; z-index: 1; display: inline-flex; align-items: center; min-height: 40px; padding: 0 14px; border-radius: 999px; font-size: 14px; font-weight: 500; text-decoration: none"><span class="gear">5</span>Contact</a>
</nav>
<svg class="dsk" width="46" height="46" viewBox="0 0 46 46" role="img" aria-label="Scroll progress" style="flex: none"><circle cx="23" cy="23" r="21" fill="var(--surfaceA)" stroke="var(--line)"></circle><circle cx="23" cy="23" r="16" fill="none" stroke="var(--line)" stroke-width="3" stroke-dasharray="75.4 100.5" transform="rotate(135 23 23)" stroke-linecap="round"></circle><circle ref=${v.speedArcRef} cx="23" cy="23" r="16" fill="none" stroke="var(--accent)" stroke-width="3" stroke-dasharray="0 100.5" transform="rotate(135 23 23)" stroke-linecap="round"></circle><g ref=${v.speedNeedleRef} transform="rotate(-135 23 23)"><line x1="23" y1="23" x2="23" y2="11" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"></line></g><circle cx="23" cy="23" r="3" fill="var(--accent2)"></circle></svg>
<div class="dsk ${v.searchClass}" style="display: flex; align-items: center; height: 46px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA); overflow: hidden; transition: border-color .3s">
<button type="button" class="knob" aria-label="Search projects and skills" aria-expanded=${v.searchOpenStr} onClick=${v.toggleSearch} style="width: 44px; height: 44px"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg></button>
<label for="pf-search" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0)">Search projects and skills</label>
<input id="pf-search" ref=${v.inputRef} type="search" placeholder="Try “Redis”" value=${v.query} onInput=${v.onQuery} onKeyDown=${v.onSearchKey} />
</div>
<button type="button" role="switch" aria-checked=${v.darkStr} aria-label="Night drive mode (dark theme)" onClick=${v.toggleTheme} class="knob" style="width: 52px; height: 52px">
<span class=${v.ignClass} style="display: flex; width: 38px; height: 38px; border-radius: 50%; align-items: center; justify-content: center; background: radial-gradient(circle at 50% 35%, #2A2C36, #0B0C10); box-shadow: inset 0 2px 4px rgba(0,0,0,.6), ${v.ignGlow}; color: ${v.ignColor}; transition: box-shadow .4s, color .4s">
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 3v8"></path><path d="M6.3 6.8a8 8 0 1 0 11.4 0"></path></svg>
</span>
</button>
<button type="button" class="knob mbtn" aria-label="Open menu" aria-expanded=${v.menuOpenStr} onClick=${v.openMenu}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"></path></svg></button>
</div>
</div>
</header>
<div class=${v.menuClass} role="dialog" aria-modal="true" aria-label="Menu">
<div style="display: flex; align-items: center; justify-content: space-between"><svg width="78" height="40" viewBox="0 0 78 40" aria-hidden="true" style="flex: none; filter: drop-shadow(0 2px 3px rgba(0,0,0,.35))"><defs><linearGradient id="chr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"></stop><stop offset=".3" stop-color="#D2D6DC"></stop><stop offset=".5" stop-color="#7E8591"></stop><stop offset=".55" stop-color="#EEF0F3"></stop><stop offset=".8" stop-color="#ABB1BB"></stop><stop offset="1" stop-color="#F6F7F9"></stop></linearGradient><linearGradient id="chrIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#23252D"></stop><stop offset="1" stop-color="#0A0B0F"></stop></linearGradient></defs><path d="M9 3 H69 L76 20 L69 37 H9 L2 20 Z" fill="url(#chr)" stroke="#5E646E" stroke-width=".8"></path><path d="M11.5 6.5 H66.5 L72 20 L66.5 33.5 H11.5 L6 20 Z" fill="url(#chrIn)"></path><text x="39" y="25" text-anchor="middle" font-family="Unbounded, sans-serif" font-weight="700" font-size="13" letter-spacing="1.5" fill="url(#chr)">MRG</text><path d="M24 29 H54" stroke="#FF3EA5" stroke-width="1.4" stroke-linecap="round"></path></svg><button type="button" class="knob" aria-label="Close menu" onClick=${v.closeMenu}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg></button></div>
<label for="pf-msearch" style="font: 700 12px 'JetBrains Mono', monospace; color: #B7B4C8; margin-top: 8px">search projects & skills</label>
<input id="pf-msearch" type="search" placeholder="Try “Redis”" value=${v.query} onInput=${v.onQuery} onKeyDown=${v.onMSearchKey} style="height: 48px; padding: 0 16px; border-radius: 14px; border: 1px solid rgba(255,255,255,.18); background: rgba(255,255,255,.06); color: #F1EFF7; font: 500 16px Inter, sans-serif" />
<nav aria-label="Sections (menu)" style="display: flex; flex-direction: column; gap: 10px; margin-top: 8px">
<a href="#top" onClick=${v.goM} style="display: flex; align-items: center; gap: 16px; min-height: 56px; padding: 0 18px; border-radius: 16px; border: 1px solid rgba(255,255,255,.1); background: rgba(255,255,255,.04); font-family: 'Unbounded', sans-serif; font-size: 20px; font-weight: 600; color: #F1EFF7; text-decoration: none"><span style="font: 700 13px 'JetBrains Mono', monospace; color: #FF70BC; width: 22px">P</span>Top</a>
<a href="#projects" onClick=${v.goM} style="display: flex; align-items: center; gap: 16px; min-height: 56px; padding: 0 18px; border-radius: 16px; border: 1px solid rgba(255,255,255,.1); background: rgba(255,255,255,.04); font-family: 'Unbounded', sans-serif; font-size: 20px; font-weight: 600; color: #F1EFF7; text-decoration: none"><span style="font: 700 13px 'JetBrains Mono', monospace; color: #FF70BC; width: 22px">1</span>Projects</a>
<a href="#lab" onClick=${v.goM} style="display: flex; align-items: center; gap: 16px; min-height: 56px; padding: 0 18px; border-radius: 16px; border: 1px solid rgba(255,255,255,.1); background: rgba(255,255,255,.04); font-family: 'Unbounded', sans-serif; font-size: 20px; font-weight: 600; color: #F1EFF7; text-decoration: none"><span style="font: 700 13px 'JetBrains Mono', monospace; color: #FF70BC; width: 22px">2</span>Lab</a>
<a href="#experience" onClick=${v.goM} style="display: flex; align-items: center; gap: 16px; min-height: 56px; padding: 0 18px; border-radius: 16px; border: 1px solid rgba(255,255,255,.1); background: rgba(255,255,255,.04); font-family: 'Unbounded', sans-serif; font-size: 20px; font-weight: 600; color: #F1EFF7; text-decoration: none"><span style="font: 700 13px 'JetBrains Mono', monospace; color: #FF70BC; width: 22px">3</span>Experience</a>
<a href="#skills" onClick=${v.goM} style="display: flex; align-items: center; gap: 16px; min-height: 56px; padding: 0 18px; border-radius: 16px; border: 1px solid rgba(255,255,255,.1); background: rgba(255,255,255,.04); font-family: 'Unbounded', sans-serif; font-size: 20px; font-weight: 600; color: #F1EFF7; text-decoration: none"><span style="font: 700 13px 'JetBrains Mono', monospace; color: #FF70BC; width: 22px">4</span>Skills</a>
<a href="#contact" onClick=${v.goM} style="display: flex; align-items: center; gap: 16px; min-height: 56px; padding: 0 18px; border-radius: 16px; border: 1px solid rgba(255,255,255,.1); background: rgba(255,255,255,.04); font-family: 'Unbounded', sans-serif; font-size: 20px; font-weight: 600; color: #F1EFF7; text-decoration: none"><span style="font: 700 13px 'JetBrains Mono', monospace; color: #FF70BC; width: 22px">5</span>Contact</a>
</nav>
<a href="Megh_Gajjar-resume.pdf" target="_blank" rel="noopener" download="Megh_Gajjar_Resume.pdf" class="chrome neon" style="margin-top: 8px">Download résumé (PDF)</a>
</div>
<main style="position: relative; z-index: 1">
<section id="top" style="max-width: 1120px; margin: 0 auto; padding: clamp(28px, 6vw, 64px) clamp(18px, 4vw, 32px) clamp(56px, 8vw, 96px); display: flex; flex-wrap: wrap; gap: clamp(32px, 6vw, 64px); align-items: center">
<div style="flex: 999 1 520px; min-width: 0; display: flex; flex-direction: column; gap: 22px; position: relative">
<span style="display: inline-flex; align-items: center; gap: 10px; width: fit-content; padding: 7px 14px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA); font-size: 13px; font-weight: 600"><span class="pulse"></span>Available for new-grad roles</span>
<p style="margin: 0; font-size: 13px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: var(--accentText)">Software engineer · Binghamton, NY</p>
<h1 data-decode="1" style="margin: 0; font-size: clamp(30px, 2.6vw + 18px, 46px); line-height: 1.14; letter-spacing: -0.02em; max-width: 680px">I build systems that stay fast, correct and reliable as they grow.</h1>
<p style="margin: 0; font-size: 18px; line-height: 1.65; color: var(--muted); max-width: 600px">I design and build software end to end, from APIs and data pipelines to the interfaces people use. The part I enjoy most is making it hold up: handling load, failures and conflicting edits without losing data. I’m finishing an M.S. in Computer Science at Binghamton University and looking for new-grad software engineering roles.</p>
<div style="display: flex; flex-wrap: wrap; gap: 16px 20px; margin-top: 6px">
<a href="#projects" onClick=${v.go} data-magnet="1" class="chrome neon"><span class="mg">See my work</span></a>
<a href="https://github.com/meghgajjar" data-magnet="1" class="chrome"><span class="mg">GitHub</span></a>
<a href="https://linkedin.com/in/meghgajjar" data-magnet="1" class="chrome"><span class="mg">LinkedIn</span></a>
<a href="Megh_Gajjar-resume.pdf" target="_blank" rel="noopener" download="Megh_Gajjar_Resume.pdf" data-magnet="1" class="chrome"><span class="mg">Résumé</span></a>
</div>
</div>
<div class="stackviz" ref=${v.vizRef} style="flex: 1 1 340px; max-width: 460px; height: 500px; position: relative">
<div class="scene" style="position: absolute; inset: 0; perspective: 1600px">
<div style="position: absolute; left: 34%; top: 50%; width: 0; height: 0; transform-style: preserve-3d">
<div class="iso" ref=${v.isoRef} style="position: absolute; left: 0; top: 0; width: 0; height: 0">
<div data-plate="0" style="position: absolute; left: 50%; top: 50%; width: 170px; height: 170px; margin: -85px 0 0 -85px; transform: translateZ(calc(var(--g) * -2))">
<div style="position: absolute; inset: 0; border-radius: 16px; background: color-mix(in srgb, var(--accent) 40%, var(--bg)); transform: translateZ(-10px)"></div>
<div style="position: absolute; inset: 0; box-sizing: border-box; border-radius: 16px; background: var(--surfaceA); border: 1.5px solid color-mix(in srgb, var(--accent2) 70%, transparent); box-shadow: 0 0 28px -8px var(--accent2); padding: 20px; display: flex; flex-direction: column; justify-content: center; gap: 12px"><div style="flex:1;display:flex;align-items:center;justify-content:center"><span style="width:96px;height:96px;border-radius:50%;border:2px solid var(--accent2);box-shadow:0 0 14px -2px var(--accent2);display:flex;align-items:center;justify-content:center"><span style="width:56px;height:56px;border-radius:50%;border:2px solid var(--line);display:flex;align-items:center;justify-content:center"><span style="width:16px;height:16px;border-radius:50%;background:var(--accent);box-shadow:0 0 10px var(--accent)"></span></span></span></div></div>
</div>
<div data-plate="1" style="position: absolute; left: 50%; top: 50%; width: 170px; height: 170px; margin: -85px 0 0 -85px; transform: translateZ(calc(var(--g) * -1))">
<div style="position: absolute; inset: 0; border-radius: 16px; background: color-mix(in srgb, var(--accent) 40%, var(--bg)); transform: translateZ(-10px)"></div>
<div style="position: absolute; inset: 0; box-sizing: border-box; border-radius: 16px; background: var(--surfaceA); border: 1.5px solid color-mix(in srgb, var(--accent2) 70%, transparent); box-shadow: 0 0 28px -8px var(--accent2); padding: 20px; display: flex; flex-direction: column; justify-content: center; gap: 12px"><div style="display:flex;align-items:center;gap:8px"><span style="flex:1;height:10px;border-radius:4px;background:var(--chip);display:block;overflow:hidden"><span style="display:block;height:100%;width:78%;border-radius:4px;background:linear-gradient(90deg,var(--accent2),var(--accent))"></span></span></div><div style="display:flex;align-items:center;gap:8px"><span style="flex:1;height:10px;border-radius:4px;background:var(--chip);display:block;overflow:hidden"><span style="display:block;height:100%;width:56%;border-radius:4px;background:linear-gradient(90deg,var(--accent2),var(--accent))"></span></span></div><div style="display:flex;align-items:center;gap:8px"><span style="flex:1;height:10px;border-radius:4px;background:var(--chip);display:block;overflow:hidden"><span style="display:block;height:100%;width:68%;border-radius:4px;background:linear-gradient(90deg,var(--accent2),var(--accent))"></span></span></div></div>
</div>
<div data-plate="2" style="position: absolute; left: 50%; top: 50%; width: 170px; height: 170px; margin: -85px 0 0 -85px; transform: translateZ(calc(var(--g) * 0))">
<div style="position: absolute; inset: 0; border-radius: 16px; background: color-mix(in srgb, var(--accent) 40%, var(--bg)); transform: translateZ(-10px)"></div>
<div style="position: absolute; inset: 0; box-sizing: border-box; border-radius: 16px; background: var(--surfaceA); border: 1.5px solid color-mix(in srgb, var(--accent2) 70%, transparent); box-shadow: 0 0 28px -8px var(--accent2); padding: 20px; display: flex; flex-direction: column; justify-content: center; gap: 12px"><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;flex:1"><span style="border-radius:6px;background:var(--chip);"></span><span style="border-radius:6px;background:var(--accent);box-shadow:0 0 10px var(--accent)"></span><span style="border-radius:6px;background:var(--chip);"></span><span style="border-radius:6px;background:var(--chip);"></span><span style="border-radius:6px;background:var(--chip);"></span><span style="border-radius:6px;background:var(--accent);box-shadow:0 0 10px var(--accent)"></span></div></div>
</div>
<div data-plate="3" style="position: absolute; left: 50%; top: 50%; width: 170px; height: 170px; margin: -85px 0 0 -85px; transform: translateZ(calc(var(--g) * 1))">
<div style="position: absolute; inset: 0; border-radius: 16px; background: color-mix(in srgb, var(--accent) 40%, var(--bg)); transform: translateZ(-10px)"></div>
<div style="position: absolute; inset: 0; box-sizing: border-box; border-radius: 16px; background: var(--surfaceA); border: 1.5px solid color-mix(in srgb, var(--accent2) 70%, transparent); box-shadow: 0 0 28px -8px var(--accent2); padding: 20px; display: flex; flex-direction: column; justify-content: center; gap: 12px"><div style="display:flex;align-items:center;gap:8px"><span style="flex:1;height:10px;border-radius:4px;background:var(--chip);display:block;overflow:hidden"></span><span class="led" style="width:8px;height:8px;border-radius:50%;background:var(--ok);box-shadow:0 0 6px var(--ok);animation-delay:0.0s"></span></div><div style="display:flex;align-items:center;gap:8px"><span style="flex:1;height:10px;border-radius:4px;background:var(--chip);display:block;overflow:hidden"></span><span class="led" style="width:8px;height:8px;border-radius:50%;background:var(--ok);box-shadow:0 0 6px var(--ok);animation-delay:0.5s"></span></div><div style="display:flex;align-items:center;gap:8px"><span style="flex:1;height:10px;border-radius:4px;background:var(--chip);display:block;overflow:hidden"></span><span class="led" style="width:8px;height:8px;border-radius:50%;background:var(--ok);box-shadow:0 0 6px var(--ok);animation-delay:1.0s"></span></div></div>
</div>
<div data-plate="4" style="position: absolute; left: 50%; top: 50%; width: 170px; height: 170px; margin: -85px 0 0 -85px; transform: translateZ(calc(var(--g) * 2))">
<div style="position: absolute; inset: 0; border-radius: 16px; background: color-mix(in srgb, var(--accent) 40%, var(--bg)); transform: translateZ(-10px)"></div>
<div style="position: absolute; inset: 0; box-sizing: border-box; border-radius: 16px; background: var(--surfaceA); border: 1.5px solid color-mix(in srgb, var(--accent2) 70%, transparent); box-shadow: 0 0 28px -8px var(--accent2); padding: 20px; display: flex; flex-direction: column; justify-content: center; gap: 12px"><div style="display:flex;gap:6px"><span style="width:9px;height:9px;border-radius:50%;background:#FF3EA5"></span><span style="width:9px;height:9px;border-radius:50%;background:#FFC7A8"></span><span style="width:9px;height:9px;border-radius:50%;background:#2DE2E6"></span></div><div style="flex:1;border-radius:8px;background:linear-gradient(135deg,#C9B8FF,#FFC7A8);display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;padding:8px"><span style="border-radius:4px;background:rgba(255,255,255,.7)"></span><span style="border-radius:4px;background:#FF3EA5"></span></div></div>
</div>
</div>
</div>
</div>
<div data-label="4" style="position: absolute; left: 60%; top: 0; max-width: 40%; display: flex; align-items: center; gap: 10px; opacity: 0; pointer-events: none">
<span style="flex: none; width: 22px; height: 1.5px; background: var(--accent2); box-shadow: 0 0 6px var(--accent2)"></span>
<div style="display: flex; flex-direction: column; gap: 1px"><span class="slnum" style="font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--accentText)">01</span><span class="slname" style="font-size: 15px; font-weight: 600"><span class="slnum2" style="display: none; font-family: 'JetBrains Mono', monospace; font-size: 10px; font-weight: 400; color: var(--accentText); margin-right: 5px">01</span>Client</span><span class="slsub" style="font-size: 13px; color: var(--soft)">React · TypeScript</span></div>
</div>
<div data-label="3" style="position: absolute; left: 60%; top: 0; max-width: 40%; display: flex; align-items: center; gap: 10px; opacity: 0; pointer-events: none">
<span style="flex: none; width: 22px; height: 1.5px; background: var(--accent2); box-shadow: 0 0 6px var(--accent2)"></span>
<div style="display: flex; flex-direction: column; gap: 1px"><span class="slnum" style="font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--accentText)">02</span><span class="slname" style="font-size: 15px; font-weight: 600"><span class="slnum2" style="display: none; font-family: 'JetBrains Mono', monospace; font-size: 10px; font-weight: 400; color: var(--accentText); margin-right: 5px">02</span>API gateway</span><span class="slsub" style="font-size: 13px; color: var(--soft)">Express · rate limiting</span></div>
</div>
<div data-label="2" style="position: absolute; left: 60%; top: 0; max-width: 40%; display: flex; align-items: center; gap: 10px; opacity: 0; pointer-events: none">
<span style="flex: none; width: 22px; height: 1.5px; background: var(--accent2); box-shadow: 0 0 6px var(--accent2)"></span>
<div style="display: flex; flex-direction: column; gap: 1px"><span class="slnum" style="font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--accentText)">03</span><span class="slname" style="font-size: 15px; font-weight: 600"><span class="slnum2" style="display: none; font-family: 'JetBrains Mono', monospace; font-size: 10px; font-weight: 400; color: var(--accentText); margin-right: 5px">03</span>Cache</span><span class="slsub" style="font-size: 13px; color: var(--soft)">Redis · Lua</span></div>
</div>
<div data-label="1" style="position: absolute; left: 60%; top: 0; max-width: 40%; display: flex; align-items: center; gap: 10px; opacity: 0; pointer-events: none">
<span style="flex: none; width: 22px; height: 1.5px; background: var(--accent2); box-shadow: 0 0 6px var(--accent2)"></span>
<div style="display: flex; flex-direction: column; gap: 1px"><span class="slnum" style="font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--accentText)">04</span><span class="slname" style="font-size: 15px; font-weight: 600"><span class="slnum2" style="display: none; font-family: 'JetBrains Mono', monospace; font-size: 10px; font-weight: 400; color: var(--accentText); margin-right: 5px">04</span>Workers</span><span class="slsub" style="font-size: 13px; color: var(--soft)">Celery · background jobs</span></div>
</div>
<div data-label="0" style="position: absolute; left: 60%; top: 0; max-width: 40%; display: flex; align-items: center; gap: 10px; opacity: 0; pointer-events: none">
<span style="flex: none; width: 22px; height: 1.5px; background: var(--accent2); box-shadow: 0 0 6px var(--accent2)"></span>
<div style="display: flex; flex-direction: column; gap: 1px"><span class="slnum" style="font-family: 'JetBrains Mono', monospace; font-size: 11px; color: var(--accentText)">05</span><span class="slname" style="font-size: 15px; font-weight: 600"><span class="slnum2" style="display: none; font-family: 'JetBrains Mono', monospace; font-size: 10px; font-weight: 400; color: var(--accentText); margin-right: 5px">05</span>Storage</span><span class="slsub" style="font-size: 13px; color: var(--soft)">PostgreSQL · SQLite · MinIO</span></div>
</div>
<p style="position: absolute; left: 0; right: 0; bottom: -10px; margin: 0; text-align: center; font-family: 'Caveat', cursive; font-weight: 600; font-size: 22px; color: var(--doodle)">my backend stack, pulled apart</p>
</div>
</section>
<section class="carbon cb-blue" style="border-top: 1px solid var(--line); border-bottom: 1px solid var(--line)">
<svg width="0" height="0" aria-hidden="true" style="position: absolute"><defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2DE2E6"></stop><stop offset=".55" stop-color="#C9B8FF"></stop><stop offset="1" stop-color="#FF3EA5"></stop></linearGradient></defs></svg>
<div style="max-width: 1120px; margin: 0 auto; padding: 36px clamp(18px, 4vw, 32px); display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 28px">
<div data-skel="1" style="display: flex; align-items: center; gap: 16px; border-radius: 12px">
<svg width="92" height="56" viewBox="0 0 100 58" aria-hidden="true" style="flex: none"><defs><linearGradient id="gg0_82" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="90" y2="0"><stop offset="0" stop-color="#2DE2E6"></stop><stop offset=".55" stop-color="#C9B8FF"></stop><stop offset="1" stop-color="#FF3EA5"></stop></linearGradient></defs><path d="M10 52 A40 40 0 0 1 90 52" fill="none" stroke="color-mix(in srgb, var(--cbInk) 18%, transparent)" stroke-width="7" stroke-linecap="round"></path><path data-gauge="0.82" d="M10 52 A40 40 0 0 1 90 52" fill="none" stroke="url(#gg0_82)" stroke-width="7" stroke-linecap="round" style="stroke-dasharray: 125.7; stroke-dashoffset: 125.7; transition: stroke-dashoffset 1.6s cubic-bezier(.2,.7,.3,1)"></path></svg>
<div style="display: flex; flex-direction: column; gap: 4px; min-width: 0"><span data-count="118" data-dec="0" style="font-family: 'Unbounded', sans-serif; font-size: 30px; font-weight: 600">118</span><span style="font-size: 13px; line-height: 1.4; color: var(--cbSoft)">Backend tests on the retention platform</span></div>
</div>
<div data-skel="1" style="display: flex; align-items: center; gap: 16px; border-radius: 12px">
<svg width="92" height="56" viewBox="0 0 100 58" aria-hidden="true" style="flex: none"><defs><linearGradient id="gg0_9" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="90" y2="0"><stop offset="0" stop-color="#2DE2E6"></stop><stop offset=".55" stop-color="#C9B8FF"></stop><stop offset="1" stop-color="#FF3EA5"></stop></linearGradient></defs><path d="M10 52 A40 40 0 0 1 90 52" fill="none" stroke="color-mix(in srgb, var(--cbInk) 18%, transparent)" stroke-width="7" stroke-linecap="round"></path><path data-gauge="0.9" d="M10 52 A40 40 0 0 1 90 52" fill="none" stroke="url(#gg0_9)" stroke-width="7" stroke-linecap="round" style="stroke-dasharray: 125.7; stroke-dashoffset: 125.7; transition: stroke-dashoffset 1.6s cubic-bezier(.2,.7,.3,1)"></path></svg>
<div style="display: flex; flex-direction: column; gap: 4px; min-width: 0"><span data-count="10000" data-dec="0" style="font-family: 'Unbounded', sans-serif; font-size: 30px; font-weight: 600">10,000</span><span style="font-size: 13px; line-height: 1.4; color: var(--cbSoft)">CSV rows per background scoring batch</span></div>
</div>
<div data-skel="1" style="display: flex; align-items: center; gap: 16px; border-radius: 12px">
<svg width="92" height="56" viewBox="0 0 100 58" aria-hidden="true" style="flex: none"><defs><linearGradient id="gg0_84" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="90" y2="0"><stop offset="0" stop-color="#2DE2E6"></stop><stop offset=".55" stop-color="#C9B8FF"></stop><stop offset="1" stop-color="#FF3EA5"></stop></linearGradient></defs><path d="M10 52 A40 40 0 0 1 90 52" fill="none" stroke="color-mix(in srgb, var(--cbInk) 18%, transparent)" stroke-width="7" stroke-linecap="round"></path><path data-gauge="0.84" d="M10 52 A40 40 0 0 1 90 52" fill="none" stroke="url(#gg0_84)" stroke-width="7" stroke-linecap="round" style="stroke-dasharray: 125.7; stroke-dashoffset: 125.7; transition: stroke-dashoffset 1.6s cubic-bezier(.2,.7,.3,1)"></path></svg>
<div style="display: flex; flex-direction: column; gap: 4px; min-width: 0"><span data-count="0.84" data-dec="2" style="font-family: 'Unbounded', sans-serif; font-size: 30px; font-weight: 600">0.84</span><span style="font-size: 13px; line-height: 1.4; color: var(--cbSoft)">ROC-AUC on held-out churn data</span></div>
</div>
<div data-skel="1" style="display: flex; align-items: center; gap: 16px; border-radius: 12px">
<svg width="92" height="56" viewBox="0 0 100 58" aria-hidden="true" style="flex: none"><defs><linearGradient id="gg0_6" gradientUnits="userSpaceOnUse" x1="10" y1="0" x2="90" y2="0"><stop offset="0" stop-color="#2DE2E6"></stop><stop offset=".55" stop-color="#C9B8FF"></stop><stop offset="1" stop-color="#FF3EA5"></stop></linearGradient></defs><path d="M10 52 A40 40 0 0 1 90 52" fill="none" stroke="color-mix(in srgb, var(--cbInk) 18%, transparent)" stroke-width="7" stroke-linecap="round"></path><path data-gauge="0.6" d="M10 52 A40 40 0 0 1 90 52" fill="none" stroke="url(#gg0_6)" stroke-width="7" stroke-linecap="round" style="stroke-dasharray: 125.7; stroke-dashoffset: 125.7; transition: stroke-dashoffset 1.6s cubic-bezier(.2,.7,.3,1)"></path></svg>
<div style="display: flex; flex-direction: column; gap: 4px; min-width: 0"><span data-count="4" data-dec="0" style="font-family: 'Unbounded', sans-serif; font-size: 30px; font-weight: 600">4</span><span style="font-size: 13px; line-height: 1.4; color: var(--cbSoft)">Full projects, code on GitHub</span></div>
</div>
</div>
</section>
<section id="projects" ref=${v.pinRef} class="band ${v.pinClass}" style="position: relative">
<div ref=${v.stageRef} class="stage2" style="position: sticky; top: 0; overflow: hidden; display: flex; flex-direction: column; justify-content: center; gap: 30px; padding: 92px 0 32px; box-sizing: border-box">
<div style="max-width: 1120px; width: 100%; margin: 0 auto; padding: 0 clamp(18px, 4vw, 32px); box-sizing: border-box; display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: flex-end">
<div style="display: flex; flex-direction: column; gap: 10px">
<h2 data-decode="1" style="margin: 0; font-size: clamp(27px, 1.8vw + 16px, 38px); letter-spacing: -0.02em">Selected projects</h2>
<p style="margin: 0; font-size: 16px; color: var(--soft); max-width: 440px">Four projects, each built around a way systems fail. Every claim matches the code, and each one has a full write-up on its own page.</p>
</div>
<div style="display: flex; align-items: center; gap: 4px">
${v.dots.map((d) => html`
<button type="button" aria-label=${d.label} onClick=${d.pick} style="width: 32px; height: 44px; border: 0; background: transparent; cursor: pointer; display: flex; align-items: center; justify-content: center"><span style="display: block; height: 8px; border-radius: 999px; transition: width .4s, background .4s, box-shadow .4s; ${d.style}"></span></button>
`)}
</div>
</div>
<div ref=${v.trackRef} onScroll=${v.onTrackScroll} class="track" style="display: flex; gap: 40px; padding: 30px max(32px, calc((100% - 1056px) / 2)) 10px; will-change: transform">
<article class="spot" data-find="1" data-card="0" data-skel="1" style="--t1: #C9B8FF; --t2: #B8F2E0; position: relative; flex: none; width: min(500px, 84vw); box-sizing: border-box; border-radius: 22px; padding: 32px; display: flex; flex-direction: column; gap: 14px">
<span class="stk" style="--stk: #B8F2E0; --r: 6deg; right: -14px; top: -18px">118 tests ✓</span><div class="viz" aria-hidden="true"><svg viewBox="0 0 420 130" width="100%" height="100%" aria-hidden="true"><text x="34" y="40" font-family="JetBrains Mono, monospace" font-size="12" fill="var(--soft)">ROC-AUC</text><text x="32" y="92" font-family="JetBrains Mono, monospace" font-size="46" font-weight="700" fill="var(--ink)">0.84</text><rect class="bar" x="200" y="104" width="9" height="8" rx="2" fill="var(--accent2)" opacity="0.35" style="animation-delay:0.00s"></rect><rect class="bar" x="215" y="94" width="9" height="18" rx="2" fill="var(--accent2)" opacity="0.39" style="animation-delay:0.05s"></rect><rect class="bar" x="230" y="82" width="9" height="30" rx="2" fill="var(--accent2)" opacity="0.44" style="animation-delay:0.10s"></rect><rect class="bar" x="245" y="90" width="9" height="22" rx="2" fill="var(--accent2)" opacity="0.48" style="animation-delay:0.15s"></rect><rect class="bar" x="260" y="78" width="9" height="34" rx="2" fill="var(--accent2)" opacity="0.53" style="animation-delay:0.20s"></rect><rect class="bar" x="275" y="68" width="9" height="44" rx="2" fill="var(--accent2)" opacity="0.57" style="animation-delay:0.25s"></rect><rect class="bar" x="290" y="74" width="9" height="38" rx="2" fill="var(--accent2)" opacity="0.62" style="animation-delay:0.30s"></rect><rect class="bar" x="305" y="60" width="9" height="52" rx="2" fill="var(--accent2)" opacity="0.67" style="animation-delay:0.35s"></rect><rect class="bar" x="320" y="52" width="9" height="60" rx="2" fill="var(--accent2)" opacity="0.71" style="animation-delay:0.40s"></rect><rect class="bar" x="335" y="62" width="9" height="50" rx="2" fill="var(--accent2)" opacity="0.75" style="animation-delay:0.45s"></rect><rect class="bar" x="350" y="44" width="9" height="68" rx="2" fill="var(--accent2)" opacity="0.80" style="animation-delay:0.50s"></rect><rect class="bar" x="365" y="34" width="9" height="78" rx="2" fill="var(--accent2)" opacity="0.84" style="animation-delay:0.55s"></rect><rect class="bar" x="380" y="40" width="9" height="72" rx="2" fill="var(--accent2)" opacity="0.89" style="animation-delay:0.60s"></rect><rect class="bar" x="395" y="22" width="9" height="90" rx="2" fill="var(--accent2)" opacity="0.93" style="animation-delay:0.65s"></rect></svg></div>
<p style="margin: 0; font-family: 'JetBrains Mono', monospace; font-size: 12px; font-weight: 700; color: var(--accentText); text-transform: uppercase; letter-spacing: 0.06em">01 · Full-stack · Jan – Nov 2026</p>
<h3 style="margin: 0; font-size: 22px; line-height: 1.25">Customer Retention Platform</h3>
<p style="margin: 0; font-size: 16px; line-height: 1.6; color: var(--muted)">Scores up to 10,000 customers in a background job. Interrupted batches resume without repeating finished rows, and version checks stop two analysts overwriting each other.</p>
<div style="display: flex; flex-wrap: wrap; gap: 8px; font-family: 'JetBrains Mono', monospace; font-size: 12px"><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">React</span><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">TypeScript</span><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">FastAPI</span><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">PostgreSQL</span><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">Celery</span><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">Redis</span></div>
<div style="display: flex; flex-wrap: wrap; gap: 10px 20px; align-items: center; margin-top: 6px"><a href="customer-retention-platform.html" class="chrome neon" style="min-height: 44px; padding: 0 20px; font-size: 14px">Read the case study →</a><a href="https://github.com/meghgajjar/customer-retention-platform" style="font-weight: 600; font-size: 15px">View code</a></div>
</article>
<article class="spot" data-find="1" data-card="1" data-skel="1" style="--t1: #FFC7A8; --t2: #C9B8FF; position: relative; flex: none; width: min(500px, 84vw); box-sizing: border-box; border-radius: 22px; padding: 32px; display: flex; flex-direction: column; gap: 14px">
<div class="doodle hidesm" style="right: 8px; top: -58px">my favourite bug fix: the cache purge race<svg width="40" height="34" viewBox="0 0 40 34" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true" style="display: block; margin: 2px 0 0 60%"><path d="M4 3 C 18 6, 26 14, 28 28"></path><path d="M21 22 l7 7 l5 -9"></path></svg></div><div class="viz" aria-hidden="true"><svg viewBox="0 0 420 130" width="100%" height="100%" aria-hidden="true" font-family="JetBrains Mono, monospace" font-size="13"><circle cx="40" cy="65" r="14" fill="none" stroke="var(--accent2)" stroke-width="1.6"></circle><path class="flow" d="M54 65 H95 L130 33 H160 M95 65 L130 97 H160" fill="none" stroke="var(--accent2)" stroke-width="1.4"></path><rect x="160" y="18" width="84" height="30" rx="6" fill="var(--surfaceA)" stroke="var(--accent2)" stroke-width="1.4"></rect><text x="202" y="38" text-anchor="middle" fill="var(--ink)">API A</text><rect x="160" y="82" width="84" height="30" rx="6" fill="var(--surfaceA)" stroke="var(--accent2)" stroke-width="1.4"></rect><text x="202" y="102" text-anchor="middle" fill="var(--ink)">API B</text><path class="flow" d="M244 33 H270 L305 65 H322 M244 97 H270 L305 65" fill="none" stroke="var(--accent2)" stroke-width="1.4"></path><ellipse cx="362" cy="65" rx="40" ry="20" fill="var(--surfaceA)" stroke="var(--accent)" stroke-width="1.6"></ellipse><text x="362" y="70" text-anchor="middle" fill="var(--ink)">Redis</text><circle class="pkt" cx="305" cy="65" r="4" fill="var(--accent)"></circle></svg></div>
<p style="margin: 0; font-family: 'JetBrains Mono', monospace; font-size: 12px; font-weight: 700; color: var(--accentText); text-transform: uppercase; letter-spacing: 0.06em">02 · Backend · API gateway</p>
<h3 style="margin: 0; font-size: 22px; line-height: 1.25">RateShield</h3>
<p style="margin: 0; font-size: 16px; line-height: 1.6; color: var(--muted)">One API key, two gateway replicas, one shared quota. A Redis Lua script keeps the count consistent wherever a request lands, and a purge can’t be undone by a slow response.</p>
<div style="display: flex; flex-wrap: wrap; gap: 8px; font-family: 'JetBrains Mono', monospace; font-size: 12px"><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">Node.js</span><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">Express</span><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">Redis</span><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">Lua</span><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">React</span><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">Docker</span><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">k6</span></div>
<div style="display: flex; flex-wrap: wrap; gap: 10px 20px; align-items: center; margin-top: 6px"><a href="rateshield.html" class="chrome neon" style="min-height: 44px; padding: 0 20px; font-size: 14px">Read the case study →</a><a href="https://github.com/meghgajjar/rateshield" style="font-weight: 600; font-size: 15px">View code</a></div>
</article>
<article class="spot" data-find="1" data-card="2" data-skel="1" style="--t1: #B8F2E0; --t2: #FFC7A8; position: relative; flex: none; width: min(500px, 84vw); box-sizing: border-box; border-radius: 22px; padding: 32px; display: flex; flex-direction: column; gap: 14px">
<div class="viz" aria-hidden="true"><svg viewBox="0 0 420 130" width="100%" height="100%" aria-hidden="true" font-family="JetBrains Mono, monospace" font-size="14"><g transform="translate(40 18)"><rect width="66" height="88" rx="9" fill="var(--surfaceA)" stroke="var(--soft)" stroke-width="1.2"></rect><path d="M14 20 H52 M14 30 H46 M14 40 H40" stroke="var(--soft)" stroke-width="1.6" stroke-linecap="round"></path><text x="33" y="72" text-anchor="middle" fill="var(--ink)">v1</text></g><g transform="translate(177 18)"><rect width="66" height="88" rx="9" fill="var(--surfaceA)" stroke="var(--accent2)" stroke-width="1.8"></rect><path d="M14 20 H52 M14 30 H46 M14 40 H40" stroke="var(--soft)" stroke-width="1.6" stroke-linecap="round"></path><text x="33" y="72" text-anchor="middle" fill="var(--accent2)">v2</text></g><g transform="translate(314 18)"><rect width="66" height="88" rx="9" fill="var(--surfaceA)" stroke="var(--soft)" stroke-width="1.2"></rect><path d="M14 20 H52 M14 30 H46 M14 40 H40" stroke="var(--soft)" stroke-width="1.6" stroke-linecap="round"></path><text x="33" y="72" text-anchor="middle" fill="var(--ink)">v3</text></g><path class="flow" d="M106 62 H177 M243 62 H314" stroke="var(--accent2)" stroke-width="1.4" fill="none"></path></svg></div>
<p style="margin: 0; font-family: 'JetBrains Mono', monospace; font-size: 12px; font-weight: 700; color: var(--accentText); text-transform: uppercase; letter-spacing: 0.06em">03 · Systems · Aug – Dec 2026</p>
<h3 style="margin: 0; font-size: 22px; line-height: 1.25">Smart File Backup System</h3>
<p style="margin: 0; font-size: 16px; line-height: 1.6; color: var(--muted)">Keeps every version of every file, stores identical files once, and restores an earlier version without overwriting current work.</p>
<div style="display: flex; flex-wrap: wrap; gap: 8px; font-family: 'JetBrains Mono', monospace; font-size: 12px"><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">Python</span><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">SQLite</span><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">MinIO</span><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">GitHub Actions</span></div>
<div style="display: flex; flex-wrap: wrap; gap: 10px 20px; align-items: center; margin-top: 6px"><a href="smart-file-backup.html" class="chrome neon" style="min-height: 44px; padding: 0 20px; font-size: 14px">Read the case study →</a><a href="https://github.com/meghgajjar/smart-file-backup" style="font-weight: 600; font-size: 15px">View code</a></div>
</article>
<article class="spot" data-find="1" data-card="3" data-skel="1" style="--t1: #C9B8FF; --t2: #FFC7A8; position: relative; flex: none; width: min(500px, 84vw); box-sizing: border-box; border-radius: 22px; padding: 32px; display: flex; flex-direction: column; gap: 14px">
<span class="stk" style="--stk: #FFC7A8; --r: -7deg; right: -12px; top: -16px">runs 100% local</span><div class="viz" aria-hidden="true"><svg viewBox="0 0 420 130" width="100%" height="100%" aria-hidden="true" font-family="JetBrains Mono, monospace" font-size="13"><text x="70" y="24" fill="var(--doodle)" xml:space="preserve">/**</text><text x="70" y="43" fill="var(--doodle)" xml:space="preserve"> * Calculate the total price.</text><text x="70" y="62" fill="var(--doodle)" xml:space="preserve"> * @param {number} price</text><text x="70" y="81" fill="var(--doodle)" xml:space="preserve"> * @param {number} [quantity=1]</text><text x="70" y="100" fill="var(--doodle)" xml:space="preserve"> */</text><text x="70" y="119" fill="var(--ink)" xml:space="preserve">function total(price, quantity = 1)</text><rect class="caret" x="340" y="105" width="7" height="14" fill="var(--accent)"></rect></svg></div>
<p style="margin: 0; font-family: 'JetBrains Mono', monospace; font-size: 12px; font-weight: 700; color: var(--accentText); text-transform: uppercase; letter-spacing: 0.06em">04 · Developer tools · AI</p>
<h3 style="margin: 0; font-size: 22px; line-height: 1.25">AutoDoc</h3>
<p style="margin: 0; font-size: 16px; line-height: 1.6; color: var(--muted)">Writes JSDoc with a local model. The TypeScript parser supplies parameter names and defaults, so the model only writes descriptions.</p>
<div style="display: flex; flex-wrap: wrap; gap: 8px; font-family: 'JetBrains Mono', monospace; font-size: 12px"><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">TypeScript</span><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">ts-morph</span><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">Ollama</span><span style="padding: 5px 10px; border-radius: 6px; background: var(--chip)">npm</span></div>
<div style="display: flex; flex-wrap: wrap; gap: 10px 20px; align-items: center; margin-top: 6px"><a href="autodoc.html" class="chrome neon" style="min-height: 44px; padding: 0 20px; font-size: 14px">Read the case study →</a><a href="https://github.com/meghgajjar/autodoc" style="font-weight: 600; font-size: 15px">View code</a></div>
</article>
</div>
</div>
</section>
<section id="lab" style="max-width: 1120px; margin: 0 auto; padding: clamp(64px, 9vw, 96px) clamp(18px, 4vw, 32px) 0; display: flex; flex-direction: column; gap: 24px">
<div style="display: flex; flex-direction: column; gap: 10px">
<p style="margin: 0; font: 700 12px 'JetBrains Mono', monospace; letter-spacing: .1em; text-transform: uppercase; color: var(--accentText)">Interactive lab</p>
<h2 data-decode="1" style="margin: 0; font-size: clamp(27px, 1.8vw + 16px, 38px); letter-spacing: -0.02em">Under the hood</h2>
<p style="margin: 0; font-size: 16px; line-height: 1.6; color: var(--soft); max-width: 640px">Small browser simulations of the ideas behind each project. Nothing you type leaves this tab.</p>
</div>
<div role="tablist" aria-label="Lab demos" style="display: flex; flex-wrap: wrap; gap: 10px">
${v.labTabs.map((t) => html`<button type="button" role="tab" aria-selected=${t.sel} onClick=${t.pick} class=${t.cls}>${t.label}</button>`)}
</div>
${v.tabGateway ? html`
<div data-skel="1" class="carbon cb-purple glowedge labp ${v.labClass}" style="position: relative; border-radius: 28px; padding: clamp(20px, 4vw, 36px); display: grid; grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr)); gap: 36px; align-items: center; transition: box-shadow .3s">
<div style="display: flex; flex-direction: column; align-items: center; gap: 14px">
<svg viewBox="0 0 240 214" role="img" aria-label="Tachometer showing request rate" style="width: 100%; max-width: 340px; color: var(--cbInk)">
<path d="M52.8 187.2 A95 95 0 1 1 187.2 187.2" fill="none" stroke="color-mix(in srgb, var(--cbInk) 22%, transparent)" stroke-width="6"></path>
<path d="M52.8 187.2 A95 95 0 0 1 193.4 59.7" fill="none" stroke="#2BD67B" stroke-width="5" opacity=".85"></path>
<path d="M214.5 110.7 A95 95 0 0 1 187.2 187.2" fill="none" stroke="#FF3EA5" stroke-width="8" style="filter: drop-shadow(0 0 6px #FF3EA5)"></path>
<line x1="52.8" y1="187.2" x2="60.6" y2="179.4" stroke="currentColor" stroke-width="2"></line><text x="70.5" y="173.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" fill="currentColor">0</text><line x1="26.8" y1="138.5" x2="37.6" y2="136.4" stroke="currentColor" stroke-width="2"></line><text x="51.3" y="137.7" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" fill="currentColor">1</text><line x1="32.2" y1="83.6" x2="42.4" y2="87.9" stroke="currentColor" stroke-width="2"></line><text x="55.3" y="97.2" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" fill="currentColor">2</text><line x1="67.2" y1="41.0" x2="73.3" y2="50.2" stroke="currentColor" stroke-width="2"></line><text x="81.1" y="65.8" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" fill="currentColor">3</text><line x1="120.0" y1="25.0" x2="120.0" y2="36.0" stroke="currentColor" stroke-width="2"></line><text x="120.0" y="54.0" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" fill="currentColor">4</text><line x1="172.8" y1="41.0" x2="166.7" y2="50.2" stroke="currentColor" stroke-width="2"></line><text x="158.9" y="65.8" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" fill="currentColor">5</text><line x1="207.8" y1="83.6" x2="197.6" y2="87.9" stroke="currentColor" stroke-width="2"></line><text x="184.7" y="97.2" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" fill="currentColor">6</text><line x1="213.2" y1="138.5" x2="202.4" y2="136.4" stroke="currentColor" stroke-width="2"></line><text x="188.7" y="137.7" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" fill="currentColor">7</text><line x1="187.2" y1="187.2" x2="179.4" y2="179.4" stroke="currentColor" stroke-width="2"></line><text x="169.5" y="173.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" fill="currentColor">8</text>
<g ref=${v.needleRef} transform="rotate(-135 120 120)"><line x1="120" y1="128" x2="120" y2="36" stroke="#2BD67B" stroke-width="3.5" stroke-linecap="round" style="filter: drop-shadow(0 0 5px currentColor)"></line></g>
<circle cx="120" cy="120" r="11" fill="url(#chr)" stroke="#5E646E"></circle>
<text ref=${v.rpmRef} x="120" y="166" text-anchor="middle" font-family="Unbounded, sans-serif" font-size="20" font-weight="600" fill="currentColor">0</text>
<text x="120" y="184" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" fill="currentColor">rpm</text>
</svg>
<div style="display: flex; align-items: center; gap: 10px"><span style="font-family: 'JetBrains Mono', monospace; font-size: 12px; color: var(--cbSoft)">tokens</span>
${v.pips.map((p) => html`<span style="width: 18px; height: 18px; border-radius: 5px; transition: background .25s, box-shadow .25s; ${p.style}"></span>`)}
</div>
</div>
<div style="display: flex; flex-direction: column; gap: 18px; min-width: 0; position: relative">
<div class="doodle" style="position: relative; transform: rotate(-3deg); color: var(--cbInk)">go on, spam it ↓</div>
<p style="margin: 0; font-size: 15px; line-height: 1.6; color: var(--cbSoft)">RateShield’s token bucket: bursts of 5 requests, one refill every 0.8 seconds.</p>
<div style="display: flex; flex-wrap: wrap; gap: 12px 16px; align-items: center"><button type="button" data-magnet="1" class="chrome neon" onClick=${v.sendReq} style="min-height: 56px; padding: 0 32px; font-size: 16px"><span class="mg">Send request</span></button><button type="button" class="chrome" onClick=${v.burst} style="min-height: 48px; padding: 0 20px; font-size: 14px">Burst ×10</button><button type="button" class="chrome" onClick=${v.resetBucket} style="min-height: 48px; padding: 0 20px; font-size: 14px">Reset</button></div>
<div style="display: flex; flex-direction: column; gap: 8px; min-height: 206px" aria-live="polite">
<span style="font-family: 'JetBrains Mono', monospace; font-size: 12px; color: var(--cbSoft)">responses</span>
${v.noLog ? html`<span style="font-size: 14px; color: var(--cbSoft)">No requests yet.</span>` : null}
${v.log.map((l) => html`<div style="display: flex; align-items: center; gap: 10px; font-family: 'JetBrains Mono', monospace; font-size: 13px"><span style="padding: 3px 8px; border-radius: 6px; font-weight: 700; ${l.codeStyle}">${l.code}</span><span style="color: var(--cbInk); overflow: hidden; text-overflow: ellipsis; white-space: nowrap">${l.text}</span></div>`)}
</div>
</div>
</div>

` : null}
${v.tabChurn ? html`
<div class="carbon cb-blue glowedge" style="border-radius: 28px; padding: clamp(20px, 4vw, 36px); display: grid; grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr)); gap: 36px; align-items: center">
<div style="display: flex; flex-direction: column; gap: 20px">
<h3 style="margin: 0; font-size: 20px; color: var(--cbInk)">Customer Retention Platform</h3>
<div style="display: flex; flex-direction: column; gap: 8px"><div style="display: flex; justify-content: space-between; font-size: 15px"><label for="ch-ten" style="font-weight: 600">Tenure</label><span style="font-family: 'JetBrains Mono', monospace">${v.chTenure} months</span></div><input id="ch-ten" type="range" min="0" max="72" step="1" value=${v.chTenure} onInput=${v.onChTenure} style="accent-color: #2DE2E6" /></div>
<div style="display: flex; flex-direction: column; gap: 8px"><div style="display: flex; justify-content: space-between; font-size: 15px"><label for="ch-bill" style="font-weight: 600">Monthly bill</label><span style="font-family: 'JetBrains Mono', monospace">\$${v.chBill}</span></div><input id="ch-bill" type="range" min="20" max="120" step="1" value=${v.chBill} onInput=${v.onChBill} style="accent-color: #2DE2E6" /></div>
<div style="display: flex; flex-direction: column; gap: 8px"><label for="ch-con" style="font-size: 15px; font-weight: 600">Contract</label><select id="ch-con" value=${v.chContract} onInput=${v.onChContract} style="height: 44px; padding: 0 12px; border-radius: 12px; border: 1px solid rgba(255,255,255,.25); background: rgba(0,0,0,.25); color: var(--cbInk); font: 500 15px Inter, sans-serif"><option value="monthly">Month to month</option><option value="one">One year</option><option value="two">Two year</option></select></div>
<p style="margin: 0; font-size: 13px; line-height: 1.55; color: var(--cbSoft)">Illustrative formula with sample inputs. The real model is a logistic regression trained on 7,043 customers, with 0.84 ROC-AUC on held-out data.</p>
</div>
<div style="display: flex; flex-direction: column; gap: 14px" aria-live="polite">
<span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--cbSoft)">churn risk</span>
<div style="display: flex; align-items: baseline; gap: 14px"><span style="font-family: 'Unbounded', sans-serif; font-size: 56px; font-weight: 600; color: var(--cbInk)">${v.chRisk}%</span><span style="padding: 4px 12px; border-radius: 999px; font: 700 13px 'JetBrains Mono', monospace; ${v.chTierStyle}">${v.chTier}</span></div>
<div style="height: 12px; border-radius: 999px; background: rgba(255,255,255,.15); overflow: hidden"><div style="height: 100%; border-radius: 999px; background: linear-gradient(90deg, #3DFFA2, #FFC7A8, #FF3EA5); transition: width .4s; width: ${v.chWidth}"></div></div>
<p style="margin: 0; font-size: 15px; line-height: 1.6; color: var(--cbInk)">Biggest factor: ${v.chReason}</p>
</div>
</div>
` : null}
${v.tabRecovery ? html`
<div class="carbon glowedge" style="border-radius: 28px; padding: clamp(20px, 4vw, 36px); display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); gap: 32px">
<div style="display: flex; flex-direction: column; gap: 14px; min-width: 0">
<h3 style="margin: 0; font-size: 20px; color: var(--cbInk)">Smart File Backup System</h3>
<div style="display: flex; justify-content: space-between; align-items: baseline; gap: 12px"><label for="rc-text" style="font: 700 14px 'JetBrains Mono', monospace">notes.txt</label><span style="font: 500 12px 'JetBrains Mono', monospace; color: var(--cbSoft)">${v.rcStatus}</span></div>
<textarea id="rc-text" rows="3" value=${v.rcText} onInput=${v.onRcText} placeholder="(file deleted, type to create it again)" style="resize: vertical; padding: 12px 14px; border-radius: 14px; border: 1px solid rgba(255,255,255,.25); background: rgba(0,0,0,.25); color: var(--cbInk); font: 500 15px Inter, sans-serif"></textarea>
<div style="display: flex; flex-wrap: wrap; gap: 10px; align-items: center">
<button type="button" class="chrome neon" onClick=${v.rcSave} style="min-height: 46px; padding: 0 20px; font-size: 14px">Save version</button>
<button type="button" class="chrome" onClick=${v.rcDelete} style="min-height: 46px; padding: 0 20px; font-size: 14px">Delete file</button>
<label for="rc-sel" style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0)">Version to restore</label>
<select id="rc-sel" value=${v.rcSel} onInput=${v.onRcSel} style="height: 46px; padding: 0 10px; border-radius: 12px; border: 1px solid rgba(255,255,255,.25); background: rgba(0,0,0,.25); color: var(--cbInk); font: 600 14px 'JetBrains Mono', monospace">${v.rcOptions.map((o) => html`<option value=${o.value}>${o.label}</option>`)}</select>
<button type="button" class="chrome" onClick=${v.rcRestore} style="min-height: 46px; padding: 0 20px; font-size: 14px">Restore</button>
</div>
<p aria-live="polite" style="margin: 0; font-size: 14px; line-height: 1.55; ${v.rcMsgStyle}">${v.rcMsg}</p>
</div>
<div style="display: flex; flex-direction: column; gap: 8px; min-width: 0">
<span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--cbSoft)">version history</span>
${v.rcVersions.map((r) => html`<div style="display: flex; gap: 12px; align-items: baseline; padding: 10px 12px; border-radius: 12px; background: rgba(255,255,255,.06); font-family: 'JetBrains Mono', monospace; font-size: 13px"><span style="font-weight: 700; color: #2DE2E6">v${r.n}</span><span style="color: var(--cbSoft)">${r.hash}</span><span style="color: var(--cbInk); min-width: 0">${r.note}</span></div>`)}
<p style="margin: 4px 0 0; font-size: 13px; line-height: 1.55; color: var(--cbSoft)">Each version is stored by its SHA-256 hash, so identical contents are stored once. Restores check the hash and never overwrite an existing file.</p>
</div>
</div>
` : null}
${v.tabDocs ? html`
<div class="carbon cb-purple glowedge" style="border-radius: 28px; padding: clamp(20px, 4vw, 36px); display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); gap: 32px">
<div style="display: flex; flex-direction: column; gap: 14px; min-width: 0">
<h3 style="margin: 0; font-size: 20px; color: var(--cbInk)">AutoDoc</h3>
<label for="doc-src" style="font: 700 12px 'JetBrains Mono', monospace; color: var(--cbSoft)">your function</label>
<textarea id="doc-src" rows="4" value=${v.docSrc} onInput=${v.onDocSrc} spellcheck="false" style="resize: vertical; padding: 12px 14px; border-radius: 14px; border: 1px solid rgba(255,255,255,.25); background: rgba(0,0,0,.3); color: var(--cbInk); font: 500 14px 'JetBrains Mono', monospace"></textarea>
<button type="button" class="chrome neon" onClick=${v.docGen} style="align-self: flex-start; min-height: 48px; padding: 0 22px; font-size: 14px">Generate JSDoc</button>
<p style="margin: 0; font-size: 13px; line-height: 1.55; color: var(--cbSoft)">No AI service is called here: this preview builds the comment from the parsed signature only. The real AutoDoc reads the signature with ts-morph and has a local Ollama model write the descriptions.</p>
</div>
<div style="display: flex; flex-direction: column; gap: 8px; min-width: 0">
<span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--cbSoft)">output</span>
<pre aria-live="polite" style="margin: 0; min-height: 180px; padding: 16px 18px; border-radius: 14px; background: rgba(0,0,0,.35); color: #B8F2E0; font: 500 13px/1.7 'JetBrains Mono', monospace; white-space: pre-wrap; word-break: break-word">${v.docOut}</pre>
</div>
</div>
` : null}
</section>
<section id="experience" class="band" style="max-width: 1120px; margin: clamp(64px, 9vw, 104px) auto 0; padding: clamp(56px, 8vw, 88px) clamp(18px, 4vw, 32px); display: flex; flex-wrap: wrap; gap: 56px">
<div style="flex: 999 1 520px; min-width: 0; display: flex; flex-direction: column; gap: 32px">
<h2 data-decode="1" style="margin: 0; font-size: clamp(27px, 1.8vw + 16px, 38px); letter-spacing: -0.02em">Experience</h2>
<div ref=${v.tlRef} style="position: relative; padding-left: 40px; display: flex; flex-direction: column; gap: 36px">
<span aria-hidden="true" style="position: absolute; left: 11px; top: 8px; bottom: 8px; width: 2px; background: var(--line)"></span>
<span aria-hidden="true" ref=${v.tlFillRef} style="position: absolute; left: 11px; top: 8px; width: 2px; height: 0; background: linear-gradient(var(--accent2), var(--accent)); box-shadow: 0 0 10px var(--accent2)"></span>
<div style="position: relative; display: flex; flex-direction: column; gap: 6px">
<span class="tl-dot" aria-hidden="true"></span>
<div style="display: flex; flex-wrap: wrap; gap: 8px; justify-content: space-between; align-items: baseline"><h3 style="margin: 0; font-size: 19px">Binghamton University</h3><span style="font-family: 'JetBrains Mono', monospace; font-size: 13px; color: var(--soft)">Jan 2026 – Dec 2026</span></div>
<p style="margin: 0; font-size: 15px; font-weight: 500; color: var(--muted)">Graduate Independent Study & Master’s Project, Software Engineering (faculty-supervised)</p>
<p style="margin: 0; font-size: 15px; line-height: 1.6; color: var(--muted)">Built the Smart File Backup System and the Customer Retention Platform.</p>
</div>
<div style="position: relative; display: flex; flex-direction: column; gap: 6px">
<span class="tl-dot" aria-hidden="true"></span>
<div style="display: flex; flex-wrap: wrap; gap: 8px; justify-content: space-between; align-items: baseline"><h3 style="margin: 0; font-size: 19px">Edunet Foundation</h3><span style="font-family: 'JetBrains Mono', monospace; font-size: 13px; color: var(--soft)">Jan 2024 – Mar 2024</span></div>
<p style="margin: 0; font-size: 15px; font-weight: 500; color: var(--muted)">Intern, SAP India Code Unnati program</p>
<p style="margin: 0; font-size: 15px; line-height: 1.6; color: var(--muted)">Built a user-based collaborative-filtering movie recommender in R on MovieLens data (105K ratings, 668 users), plus OpenCV face and object detection pipelines.</p>
</div>
<div style="position: relative; display: flex; flex-direction: column; gap: 6px">
<span class="tl-dot" aria-hidden="true"></span>
<div style="display: flex; flex-wrap: wrap; gap: 8px; justify-content: space-between; align-items: baseline"><h3 style="margin: 0; font-size: 19px">Silver Oak University</h3><span style="font-family: 'JetBrains Mono', monospace; font-size: 13px; color: var(--soft)">Jun 2023 – Jul 2023</span></div>
<p style="margin: 0; font-size: 15px; font-weight: 500; color: var(--muted)">Internship Trainee, Centre for Continuing Education</p>
<p style="margin: 0; font-size: 15px; line-height: 1.6; color: var(--muted)">Studied core data science methods in R and applied them hands-on, building and evaluating a spam-filter classification model.</p>
</div>
<div style="position: relative; display: flex; flex-direction: column; gap: 6px">
<span class="tl-dot" aria-hidden="true"></span>
<div style="display: flex; flex-wrap: wrap; gap: 8px; justify-content: space-between; align-items: baseline"><h3 style="margin: 0; font-size: 19px">Maxgen Technologies</h3><span style="font-family: 'JetBrains Mono', monospace; font-size: 13px; color: var(--soft)">Jun 2022 – Jul 2022</span></div>
<p style="margin: 0; font-size: 15px; font-weight: 500; color: var(--muted)">Summer Intern</p>
<p style="margin: 0; font-size: 15px; line-height: 1.6; color: var(--muted)">Worked through the everyday tasks of a junior Python developer, writing and debugging code to professional standards.</p>
</div>
</div>
</div>
<div style="flex: 1 1 320px; min-width: 0; display: flex; flex-direction: column; gap: 24px">
<h2 data-decode="1" style="margin: 0; font-size: clamp(27px, 1.8vw + 16px, 38px); letter-spacing: -0.02em">Education</h2>
<div data-skel="1" class="spot" style="border-radius: 18px; padding: 24px; display: flex; flex-direction: column; gap: 6px">
<h3 style="margin: 0; font-size: 17px">M.S. Computer Science</h3>
<p style="margin: 0; font-size: 15px; color: var(--muted)">Binghamton University, SUNY</p>
<p style="margin: 0; font-family: 'JetBrains Mono', monospace; font-size: 13px; color: var(--soft)">Expected Dec 2026 · GPA 3.4/4.0</p>
</div>
<div data-skel="1" class="spot" style="border-radius: 18px; padding: 24px; display: flex; flex-direction: column; gap: 6px">
<h3 style="margin: 0; font-size: 17px">B.Tech. Computer Engineering</h3>
<p style="margin: 0; font-size: 15px; color: var(--muted)">Silver Oak University, Ahmedabad</p>
<p style="margin: 0; font-family: 'JetBrains Mono', monospace; font-size: 13px; color: var(--soft)">May 2024 · GPA 3.57/4.0</p>
</div>
</div>
</section>
<section id="skills" style="max-width: 1120px; margin: 0 auto; padding: clamp(64px, 9vw, 104px) clamp(18px, 4vw, 32px) 0; display: flex; flex-direction: column; gap: 28px">
<div style="display: flex; flex-direction: column; gap: 10px">
<h2 data-decode="1" style="margin: 0; font-size: clamp(27px, 1.8vw + 16px, 38px); letter-spacing: -0.02em">Skill set</h2>
<p style="margin: 0; font-size: 16px; color: var(--soft)">Point at or tap a skill to see which projects use it, or a project to see its stack.</p>
</div>
<div ref=${v.skillsRef} onPointerOver=${v.onSkillOver} onPointerLeave=${v.onSkillLeave} onClick=${v.onSkillTap} style="position: relative; display: flex; flex-direction: column; gap: 64px">
<svg aria-hidden="true" style="position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; z-index: 0"><path ref=${v.linkPathRef} d="" fill="none" stroke="var(--accent2)" stroke-width="2" style="filter: drop-shadow(0 0 4px var(--accent2))"></path></svg>
<div style="position: relative; z-index: 1; display: flex; flex-wrap: wrap; gap: 12px"><span data-proj="0" style="padding: 8px 16px; border-radius: 10px; font-family: 'JetBrains Mono', monospace; font-size: 13px; font-weight: 700; border: 1px solid color-mix(in srgb, var(--accent2) 60%, var(--line)); background: var(--surfaceA); box-shadow: 0 0 14px -6px var(--accent2)">01 Retention Platform</span><span data-proj="1" style="padding: 8px 16px; border-radius: 10px; font-family: 'JetBrains Mono', monospace; font-size: 13px; font-weight: 700; border: 1px solid color-mix(in srgb, var(--accent2) 60%, var(--line)); background: var(--surfaceA); box-shadow: 0 0 14px -6px var(--accent2)">02 RateShield</span><span data-proj="2" style="padding: 8px 16px; border-radius: 10px; font-family: 'JetBrains Mono', monospace; font-size: 13px; font-weight: 700; border: 1px solid color-mix(in srgb, var(--accent2) 60%, var(--line)); background: var(--surfaceA); box-shadow: 0 0 14px -6px var(--accent2)">03 File Backup</span><span data-proj="3" style="padding: 8px 16px; border-radius: 10px; font-family: 'JetBrains Mono', monospace; font-size: 13px; font-weight: 700; border: 1px solid color-mix(in srgb, var(--accent2) 60%, var(--line)); background: var(--surfaceA); box-shadow: 0 0 14px -6px var(--accent2)">04 AutoDoc</span></div>
<div style="position: relative; z-index: 1; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); gap: 36px 44px">
<div data-skel="1" style="display: flex; flex-direction: column; gap: 14px; border-radius: 12px">
<h3 style="margin: 0; font-size: 15px">Languages</h3>
<div style="display: flex; flex-wrap: wrap; gap: 10px; font-size: 14px; font-weight: 500"><span class="chip" data-find="1" data-uses="0,2" style="padding: 8px 16px; border-radius: 999px; background: var(--accentSoft); color: var(--accentInk)">Python</span><span class="chip" data-find="1" data-uses="0,3" style="padding: 8px 16px; border-radius: 999px; background: var(--accentSoft); color: var(--accentInk)">TypeScript</span><span class="chip" data-find="1" data-uses="1" style="padding: 8px 16px; border-radius: 999px; background: var(--accentSoft); color: var(--accentInk)">JavaScript</span><span class="chip" data-find="1" data-uses="0,2" style="padding: 8px 16px; border-radius: 999px; background: var(--accentSoft); color: var(--accentInk)">SQL</span></div>
</div>
<div data-skel="1" style="display: flex; flex-direction: column; gap: 14px; border-radius: 12px">
<h3 style="margin: 0; font-size: 15px">Backend</h3>
<div style="display: flex; flex-wrap: wrap; gap: 10px; font-size: 14px; font-weight: 500"><span class="chip" data-find="1" data-uses="0" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">FastAPI</span><span class="chip" data-find="1" data-uses="1" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">Node.js</span><span class="chip" data-find="1" data-uses="1" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">Express</span><span class="chip" data-find="1" data-uses="0" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">Celery</span><span class="chip" data-find="1" data-uses="0" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">SQLAlchemy</span><span class="chip" data-find="1" data-uses="0,1" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">REST APIs</span></div>
</div>
<div data-skel="1" style="display: flex; flex-direction: column; gap: 14px; border-radius: 12px">
<h3 style="margin: 0; font-size: 15px">Data & infrastructure</h3>
<div style="display: flex; flex-wrap: wrap; gap: 10px; font-size: 14px; font-weight: 500"><span class="chip" data-find="1" data-uses="0" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">PostgreSQL</span><span class="chip" data-find="1" data-uses="0,1" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">Redis</span><span class="chip" data-find="1" data-uses="2" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">SQLite</span><span class="chip" data-find="1" data-uses="2" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">MinIO</span><span class="chip" data-find="1" data-uses="0" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">Alembic</span><span class="chip" data-find="1" data-uses="1" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">Docker</span><span class="chip" data-find="1" data-uses="2" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">GitHub Actions</span></div>
</div>
<div data-skel="1" style="display: flex; flex-direction: column; gap: 14px; border-radius: 12px">
<h3 style="margin: 0; font-size: 15px">Frontend, testing & tools</h3>
<div style="display: flex; flex-wrap: wrap; gap: 10px; font-size: 14px; font-weight: 500"><span class="chip" data-find="1" data-uses="0,1" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">React</span><span class="chip" data-find="1" data-uses="0,2" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">pytest</span><span class="chip" data-find="1" data-uses="1" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">k6</span><span class="chip" data-find="1" data-uses="0,1,2,3" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">Git</span><span class="chip" data-find="1" data-uses="0" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">scikit-learn</span><span class="chip" data-find="1" data-uses="3" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">ts-morph</span><span class="chip" data-find="1" data-uses="3" style="padding: 8px 16px; border-radius: 999px; border: 1px solid var(--line); background: var(--surfaceA)">Ollama</span></div>
</div>
</div>
</div>
</section>
<section id="contact" style="max-width: 1120px; margin: 0 auto; padding: clamp(64px, 9vw, 104px) clamp(18px, 4vw, 32px) 72px; display: flex; flex-direction: column; gap: 28px">
<div style="position: relative">
<span class="stk" style="--stk: #B8F2E0; --r: 5deg; right: 36px; top: -18px">open to work</span>
<div class="carbon glowedge" style="border-radius: 28px; overflow: hidden">
<div class="carbon cb-red" aria-hidden="true" style="height: 10px; box-shadow: 0 0 18px -2px #FF3EA5"></div>
<div style="padding: clamp(24px, 5vw, 48px); display: flex; flex-wrap: wrap; gap: 32px; justify-content: space-between; align-items: center">
<div style="flex: 999 1 420px; min-width: 0; display: flex; flex-direction: column; gap: 12px">
<h2 data-decode="1" style="margin: 0; font-size: clamp(27px, 1.8vw + 16px, 38px); letter-spacing: -0.02em; color: var(--cbInk)">Let’s talk.</h2>
<p style="margin: 0; font-size: 17px; line-height: 1.6; color: var(--cbSoft)">Open to new-grad software engineering roles starting early 2027.</p>
</div>
<div style="display: flex; flex-wrap: wrap; gap: 16px 20px">
<a href="mailto:mgajjar@binghamton.edu" data-magnet="1" class="chrome neon"><span class="mg">mgajjar@binghamton.edu</span></a>
<a href="https://linkedin.com/in/meghgajjar" data-magnet="1" class="chrome"><span class="mg">LinkedIn</span></a>
<a href="https://github.com/meghgajjar" data-magnet="1" class="chrome"><span class="mg">GitHub</span></a>
<a href="Megh_Gajjar-resume.pdf" target="_blank" rel="noopener" download="Megh_Gajjar_Resume.pdf" data-magnet="1" class="chrome"><span class="mg">Résumé (PDF)</span></a>
</div>
</div>
</div>
</div>
<div ref=${v.termRef} onClick=${v.focusTerm} class="carbon term" style="border-radius: 18px; border: 1px solid #2B2D3B; font-family: 'JetBrains Mono', monospace; font-size: 14px; line-height: 1.6; max-height: 320px; overflow-y: auto">
<div style="display: flex; align-items: center; gap: 8px; padding: 10px 16px; border-bottom: 1px solid rgba(255,255,255,.08); position: sticky; top: 0; background: #111217"><span style="width: 11px; height: 11px; border-radius: 50%; background: #FF3EA5"></span><span style="width: 11px; height: 11px; border-radius: 50%; background: #FFC7A8"></span><span style="width: 11px; height: 11px; border-radius: 50%; background: #2DE2E6"></span><span style="margin-left: 8px; font-size: 12px; color: #9D9AAF">mrg — terminal</span></div>
<div style="padding: 14px 18px 18px; display: flex; flex-direction: column; gap: 2px">
${v.termLines.map((t) => html`<div style="white-space: pre-wrap; word-break: break-word; ${t.style}">${t.text}</div>`)}
<div style="display: flex; align-items: center; gap: 8px"><label for="term-in" style="color: #2DE2E6; white-space: nowrap">visitor@mrg:~$</label><input id="term-in" ref=${v.termInRef} type="text" autocomplete="off" spellcheck="false" value=${v.termIn} onInput=${v.onTermInput} onKeyDown=${v.onTermKey} style="flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: #E9E7F2; font: inherit; caret-color: #FF3EA5" /></div>
</div>
</div>
<p style="margin: 8px 0 0; font-size: 14px; color: var(--soft)">© 2026 Megh Gajjar · built with late-night playlists and too many browser tabs</p>
</section>
</main>
<div aria-hidden="true" class="lights"></div>
<div aria-hidden="true" class="grain"></div>
<div aria-hidden="true" class="road" ref=${v.roadRef}></div>
<div aria-hidden="true" class="carv" ref=${v.carRef}><div class="trail" ref=${v.trailRef}></div><svg width="28" height="44" viewBox="0 0 28 44" aria-hidden="true"><rect x="3" y="2" width="22" height="40" rx="9" fill="var(--surface)" stroke="var(--accent2)" stroke-width="1.6"></rect><rect x="6.5" y="11" width="15" height="9" rx="3" fill="color-mix(in srgb, var(--accent2) 35%, var(--chip))"></rect><rect x="6.5" y="25" width="15" height="7" rx="3" fill="var(--chip)"></rect><rect x="5" y="3" width="6" height="3" rx="1.5" fill="#FF3EA5" style="filter: drop-shadow(0 0 4px #FF3EA5)"></rect><rect x="17" y="3" width="6" height="3" rx="1.5" fill="#FF3EA5" style="filter: drop-shadow(0 0 4px #FF3EA5)"></rect><rect x="5" y="38" width="6" height="3" rx="1.5" fill="#FFF2C6" style="filter: drop-shadow(0 0 5px #FFE9A8)"></rect><rect x="17" y="38" width="6" height="3" rx="1.5" fill="#FFF2C6" style="filter: drop-shadow(0 0 5px #FFE9A8)"></rect></svg><span ref=${v.carLabelRef} style="position: absolute; left: 36px; top: 12px; padding: 2px 7px; border-radius: 5px; background: var(--surfaceA); border: 1px solid var(--line); font-family: 'JetBrains Mono', monospace; font-size: 11px; white-space: nowrap; color: var(--ink)">client</span></div>
<div aria-hidden="true" class="cur" ref=${v.cursorRef}><svg class="sw" width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="var(--accent2)" stroke-width="2.2" stroke-linecap="round" style="filter: drop-shadow(0 0 3px var(--accent2))"><circle cx="14" cy="14" r="11.5"></circle><circle cx="14" cy="15" r="3"></circle><path d="M3.5 12.5 Q14 9.5 24.5 12.5"></path><path d="M14 18 V25.5"></path></svg><span class="vw">View</span></div>
${v.driving ? html`<div aria-hidden="true" style="position: fixed; left: 0; bottom: 24px; z-index: 80; pointer-events: none; animation: drive 2.6s cubic-bezier(.5,0,.4,1) forwards"><svg width="150" height="60" viewBox="0 0 150 60" aria-hidden="true" style="filter: drop-shadow(0 0 8px #2DE2E6)"><path d="M8 40 L14 28 Q20 22 34 21 L56 10 Q64 7 82 8 L104 10 Q114 12 122 21 L138 25 Q146 27 146 35 L146 40 Z" fill="#161823" stroke="#2DE2E6" stroke-width="2"></path><path d="M60 13 L80 11 L80 21 L48 21 Z" fill="#C9B8FF" opacity=".8"></path><path d="M84 11 L102 12 Q110 14 114 21 L84 21 Z" fill="#C9B8FF" opacity=".8"></path><circle cx="38" cy="42" r="10" fill="#0D0E14" stroke="#FF3EA5" stroke-width="2.5"></circle><circle cx="116" cy="42" r="10" fill="#0D0E14" stroke="#FF3EA5" stroke-width="2.5"></circle><rect x="139" y="28" width="6" height="4" rx="2" fill="#FFF2C6"></rect><rect x="9" y="30" width="5" height="4" rx="2" fill="#FF3EA5"></rect></svg></div>` : null}
</div>`;
}
export { Component };
export function mount() { const el = document.getElementById('app'); hydrate(h(Component, {}), el); }
