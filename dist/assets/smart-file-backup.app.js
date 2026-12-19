import { h, Component as PreactComponent, hydrate } from './vendor/preact.module.js';
import htm from './vendor/htm.module.js';
const html = htm.bind(h);
class DCLogic extends PreactComponent { render() { return template(this.renderVals()); } }
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*/<>';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
class Component extends DCLogic {
  constructor(props) {
    super(props);
    this.state = { dark: props.startDark === true, flips: 0, shrunk: false, loading: true };
    this.reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  componentDidMount() {
    this.onScroll = () => { const s = (window.scrollY || 0) > 40; if (s !== this.state.shrunk) this.setState({ shrunk: s }); };
    this.onMove = (e) => this.handleMove(e);
    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('pointermove', this.onMove, { passive: true });
    this.loadT = setTimeout(() => this.setState({ loading: false }), 900);
    const root = this.root;
    if (!root) return;
    this.cards = Array.from(root.querySelectorAll('.spot'));
    this.magnets = Array.from(root.querySelectorAll('[data-magnet]'));
    const rv = Array.from(root.querySelectorAll('[data-rv],[data-decode]'));
    if (!('IntersectionObserver' in window) || this.reduce) { rv.forEach((el) => el.classList.add('in')); return; }
    this.io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (!en.isIntersecting) return;
      if (en.target.dataset.decode) this.decode(en.target); else en.target.classList.add('in');
      this.io.unobserve(en.target);
    }), { threshold: 0.12 });
    rv.forEach((el) => this.io.observe(el));
  }
  componentWillUnmount() {
    window.removeEventListener('scroll', this.onScroll);
    window.removeEventListener('pointermove', this.onMove);
    clearTimeout(this.loadT);
    if (this.io) this.io.disconnect();
    this.dead = true;
  }
  handleMove(e) {
    if (e.pointerType === 'touch' || !this.root) return;
    const x = e.clientX, y = e.clientY;
    this.root.style.setProperty('--sx', (10 + 60 * x / window.innerWidth).toFixed(1));
    (this.cards || []).forEach((el) => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', (x - r.left) + 'px'); el.style.setProperty('--my', (y - r.top) + 'px'); });
    if (this.reduce) return;
    (this.magnets || []).forEach((el) => {
      const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
      const m = el.querySelector('.mg');
      if (Math.hypot(dx, dy) < 30) { el.style.transform = 'translate(' + clamp((x - cx) * 0.2, -8, 8).toFixed(1) + 'px,' + clamp((y - cy) * 0.25, -6, 6).toFixed(1) + 'px)'; if (m) m.style.transform = 'translate(' + clamp((x - cx) * 0.1, -5, 5).toFixed(1) + 'px,0)'; }
      else { el.style.transform = ''; if (m) m.style.transform = ''; }
    });
  }
  decode(el) {
    el.classList.add('in');
    const final = el.dataset.final || el.textContent;
    el.dataset.final = final;
    const dur = Math.min(1100, 400 + final.length * 16), t0 = performance.now();
    const step = (t) => {
      if (this.dead) return;
      const k = Math.min(1, (t - t0) / dur), n = Math.floor(k * final.length);
      let s = final.slice(0, n);
      for (let i = n; i < final.length; i++) s += final[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
      el.textContent = k >= 1 ? final : s;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  splashFrames(x, y) {
    const W = window.innerWidth, H = window.innerHeight, R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y));
    const N = 72, a1 = Math.random() * 6.28, a2 = Math.random() * 6.28;
    const spikes = Array.from({ length: 8 }, () => ({ c: Math.random() * 6.28, h: 0.25 + Math.random() * 0.35 }));
    const n = [];
    for (let i = 0; i < N; i++) {
      const th = (i / N) * Math.PI * 2;
      let v = 0.45 + 0.16 * Math.sin(3 * th + a1) + 0.1 * Math.sin(5 * th + a2);
      spikes.forEach((sp) => { let d = Math.abs(th - sp.c); d = Math.min(d, 6.283 - d); v += sp.h * Math.exp(-(d * d) / 0.006); });
      n.push(Math.max(0, v));
    }
    const frames = [];
    for (let f = 0; f <= 18; f++) {
      const t = f / 18, e = 1 - Math.pow(1 - t, 3.2);
      frames.push('polygon(' + n.map((v, i) => { const th = (i / N) * Math.PI * 2, r = R * 1.08 * e * (1 + 0.75 * v * (1 - 0.6 * t)); return (x + Math.cos(th) * r).toFixed(1) + 'px ' + (y + Math.sin(th) * r).toFixed(1) + 'px'; }).join(',') + ')');
    }
    return frames;
  }
  toggleTheme(e) {
    const next = !this.state.dark, flips = this.state.flips + 1;
    const apply = () => new Promise((res) => this.setState({ dark: next, flips: flips }, res));
    if (document.startViewTransition && !this.reduce) {
      const x = e.clientX || window.innerWidth - 40, y = e.clientY || 40, frames = this.splashFrames(x, y);
      document.startViewTransition(apply).ready.then(() => {
        document.documentElement.animate({ clipPath: frames }, { duration: 900, easing: 'linear', pseudoElement: '::view-transition-new(root)' });
      }).catch(() => {});
    } else apply();
  }
  renderVals() {
    const st = this.state;
    return {
      rootRef: (el) => { this.root = el; },
      rootClass: 'pf preview' + (st.dark ? ' dark' : '') + (st.loading ? ' loading' : ''),
      headClass: 'hdr' + (st.shrunk ? ' shrunk' : ''),
      darkStr: st.dark ? 'true' : 'false',
      ignClass: st.flips ? (st.flips % 2 ? 'sqA' : 'sqB') : '',
      ignGlow: st.dark ? '0 0 0 2px #2DE2E6, 0 0 16px #2DE2E6' : '0 0 0 2px rgba(255,255,255,.15)',
      ignColor: st.dark ? '#2DE2E6' : '#C9CCD3',
      toggleTheme: (e) => this.toggleTheme(e)
    };
  }
}

function template(v) {
  return html`<div ref=${v.rootRef} class=${v.rootClass} style="font-family: Inter, system-ui, sans-serif; color: var(--ink); background: var(--bg); min-height: 100vh; overflow-x: clip; position: relative; transition: background-color .3s">
<div aria-hidden="true" class="blobs"><span class="blob b1"></span><span class="blob b2"></span><span class="blob b3"></span></div>
<header class=${v.headClass} style="position: sticky; top: 0; z-index: 50">
<div style="max-width: 1120px; margin: 0 auto; display: flex; flex-wrap: wrap; gap: 12px; justify-content: space-between; align-items: center">
<a href="index.html" style="display: flex; align-items: center; gap: 12px; text-decoration: none" aria-label="Megh Gajjar, back to the portfolio"><svg width="78" height="40" viewBox="0 0 78 40" aria-hidden="true" style="flex: none; filter: drop-shadow(0 2px 3px rgba(0,0,0,.35))"><defs><linearGradient id="chr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"></stop><stop offset=".3" stop-color="#D2D6DC"></stop><stop offset=".5" stop-color="#7E8591"></stop><stop offset=".55" stop-color="#EEF0F3"></stop><stop offset=".8" stop-color="#ABB1BB"></stop><stop offset="1" stop-color="#F6F7F9"></stop></linearGradient><linearGradient id="chrIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#23252D"></stop><stop offset="1" stop-color="#0A0B0F"></stop></linearGradient></defs><path d="M9 3 H69 L76 20 L69 37 H9 L2 20 Z" fill="url(#chr)" stroke="#5E646E" stroke-width=".8"></path><path d="M11.5 6.5 H66.5 L72 20 L66.5 33.5 H11.5 L6 20 Z" fill="url(#chrIn)"></path><text x="39" y="25" text-anchor="middle" font-family="Unbounded, sans-serif" font-weight="700" font-size="13" letter-spacing="1.5" fill="url(#chr)">MRG</text><path d="M24 29 H54" stroke="#FF3EA5" stroke-width="1.4" stroke-linecap="round"></path></svg><span class="nm" style="font-family: 'Unbounded', sans-serif; font-weight: 600">Megh Gajjar</span></a>
<div style="display: flex; align-items: center; gap: 12px">
<a href="index.html" data-magnet="1" class="chrome" style="min-height: 44px; padding: 0 20px; font-size: 14px"><span class="mg">← All projects</span></a>
<button type="button" role="switch" aria-checked=${v.darkStr} aria-label="Night drive mode (dark theme)" onClick=${v.toggleTheme} class="knob" style="width: 52px; height: 52px"><span class=${v.ignClass} style="display: flex; width: 38px; height: 38px; border-radius: 50%; align-items: center; justify-content: center; background: radial-gradient(circle at 50% 35%, #2A2C36, #0B0C10); box-shadow: inset 0 2px 4px rgba(0,0,0,.6), ${v.ignGlow}; color: ${v.ignColor}; transition: box-shadow .4s, color .4s"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 3v8"></path><path d="M6.3 6.8a8 8 0 1 0 11.4 0"></path></svg></span></button>
</div>
</div>
</header>
<main class="band" style="position: relative; z-index: 1; max-width: 1120px; margin: 0 auto; padding: clamp(28px, 6vw, 64px) clamp(18px, 4vw, 32px) 72px; display: flex; flex-direction: column; gap: clamp(56px, 8vw, 88px)">
<section style="display: flex; flex-direction: column; gap: 22px">
<p style="margin: 0; font: 700 13px 'JetBrains Mono', monospace; letter-spacing: .08em; text-transform: uppercase; color: var(--accentText)">Case study 03 · Systems · Aug – Dec 2026</p>
<h1 data-decode="1" style="margin: 0; font-size: clamp(32px, 3vw + 16px, 56px); line-height: 1.08; letter-spacing: -0.02em">Smart File Backup System</h1>
<p style="margin: 0; font-size: clamp(17px, .5vw + 15px, 20px); line-height: 1.65; color: var(--muted); max-width: 780px">A command-line tool that watches a folder and keeps every version of every file, storing each unique file only once. Restores are checked byte for byte, and nothing is overwritten by accident.</p>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 18px 28px; padding: 20px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line)"><div style="display: flex; flex-direction: column; gap: 4px; min-width: 0"><span style="font: 700 11px 'JetBrains Mono', monospace; letter-spacing: .08em; text-transform: uppercase; color: var(--soft)">Role</span><span style="font-size: 15px; font-weight: 500">Solo, faculty-supervised master’s project</span></div><div style="display: flex; flex-direction: column; gap: 4px; min-width: 0"><span style="font: 700 11px 'JetBrains Mono', monospace; letter-spacing: .08em; text-transform: uppercase; color: var(--soft)">Timeline</span><span style="font-size: 15px; font-weight: 500">Aug – Dec 2026</span></div><div style="display: flex; flex-direction: column; gap: 4px; min-width: 0"><span style="font: 700 11px 'JetBrains Mono', monospace; letter-spacing: .08em; text-transform: uppercase; color: var(--soft)">Stack</span><span style="font-size: 15px; font-weight: 500">Python · SQLite · MinIO · GitHub Actions</span></div><div style="display: flex; align-items: center"><a href="https://github.com/meghgajjar/smart-file-backup" data-magnet="1" class="chrome neon"><span class="mg">View the code</span></a></div></div>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 14px"><div class="spot" data-skel="1" style="--t1: #B8F2E0; --t2: #FFC7A8; border-radius: 18px; padding: 20px; display: flex; flex-direction: column; gap: 6px"><span style="font-family: 'Unbounded', sans-serif; font-size: 22px; font-weight: 600">SHA-256</span><span style="font-size: 14px; line-height: 1.5; color: var(--muted)">Identical files are stored once</span></div><div class="spot" data-skel="1" style="--t1: #B8F2E0; --t2: #FFC7A8; border-radius: 18px; padding: 20px; display: flex; flex-direction: column; gap: 6px"><span style="font-family: 'Unbounded', sans-serif; font-size: 22px; font-weight: 600">Startup scan</span><span style="font-size: 14px; line-height: 1.5; color: var(--muted)">Catches changes made while the tool was off</span></div><div class="spot" data-skel="1" style="--t1: #B8F2E0; --t2: #FFC7A8; border-radius: 18px; padding: 20px; display: flex; flex-direction: column; gap: 6px"><span style="font-family: 'Unbounded', sans-serif; font-size: 22px; font-weight: 600">Verified</span><span style="font-size: 14px; line-height: 1.5; color: var(--muted)">Every restore is checked against its hash</span></div><div class="spot" data-skel="1" style="--t1: #B8F2E0; --t2: #FFC7A8; border-radius: 18px; padding: 20px; display: flex; flex-direction: column; gap: 6px"><span style="font-family: 'Unbounded', sans-serif; font-size: 22px; font-weight: 600">5 tests</span><span style="font-size: 14px; line-height: 1.5; color: var(--muted)">Run in CI against a real MinIO server</span></div></div>
</section>
<section data-rv="1" style="display: flex; flex-direction: column; gap: 22px">
<h2 class="cs-h2"><span>01</span>Why I built it</h2>
<p class="cs-p">Backups look simple until something goes wrong: the storage is down, the tool was off while files changed, or a restore quietly writes bad data.</p><p class="cs-p">I wanted a small tool where each of those cases has a clear, tested answer.</p>
</section>

<section data-rv="1" style="display: flex; flex-direction: column; gap: 22px">
<h2 class="cs-h2"><span>02</span>How I planned it</h2>
<p class="cs-p">My process is the same for every project: write a task list, group it into milestones sized to whatever else I have on that week, do the urgent items first, and set a deadline for finishing. Here, the milestones were:</p>
<ol style="margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr)); gap: 12px"><li class="spot" style="--t1: #B8F2E0; --t2: #FFC7A8; border-radius: 16px; padding: 16px 18px; display: flex; gap: 12px; align-items: flex-start"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accentText); padding-top: 2px">M1</span><span style="font-size: 15px; line-height: 1.5">Watch a folder and record versions in SQLite</span></li><li class="spot" style="--t1: #B8F2E0; --t2: #FFC7A8; border-radius: 16px; padding: 16px 18px; display: flex; gap: 12px; align-items: flex-start"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accentText); padding-top: 2px">M2</span><span style="font-size: 15px; line-height: 1.5">Store file contents in MinIO, keyed by hash</span></li><li class="spot" style="--t1: #B8F2E0; --t2: #FFC7A8; border-radius: 16px; padding: 16px 18px; display: flex; gap: 12px; align-items: flex-start"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accentText); padding-top: 2px">M3</span><span style="font-size: 15px; line-height: 1.5">Safe restore with hash checks and overwrite protection</span></li><li class="spot" style="--t1: #B8F2E0; --t2: #FFC7A8; border-radius: 16px; padding: 16px 18px; display: flex; gap: 12px; align-items: flex-start"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accentText); padding-top: 2px">M4</span><span style="font-size: 15px; line-height: 1.5">Failure handling, startup scan and CI</span></li></ol>
</section>

<section data-rv="1" style="display: flex; flex-direction: column; gap: 22px">
<h2 class="cs-h2"><span>03</span>Architecture</h2>
<div role="img" aria-label="Architecture of Smart File Backup System: Watched folder then Watcher + startup scan then SHA-256; MinIO then SQLite then Restore" class="carbon glowedge" style="border-radius: 24px; padding: clamp(18px, 3vw, 28px); display: flex; flex-direction: column; gap: 18px">
<div class="archrow" style="display: flex; align-items: stretch; gap: 12px"><div class="spot" style="--t1: #B8F2E0; --t2: #FFC7A8; flex: 1 1 0; min-width: 0; border-radius: 16px; padding: 16px 18px; display: flex; flex-direction: column; gap: 4px"><span style="font-weight: 700; font-size: 15px">Watched folder</span><span style="font: 500 12px 'JetBrains Mono', monospace; color: var(--soft)">edits, new files, deletions</span></div><span class="arrow" aria-hidden="true">→</span><div class="spot" style="--t1: #B8F2E0; --t2: #FFC7A8; flex: 1 1 0; min-width: 0; border-radius: 16px; padding: 16px 18px; display: flex; flex-direction: column; gap: 4px"><span style="font-weight: 700; font-size: 15px">Watcher + startup scan</span><span style="font: 500 12px 'JetBrains Mono', monospace; color: var(--soft)">notices every change</span></div><span class="arrow" aria-hidden="true">→</span><div class="spot" style="--t1: #B8F2E0; --t2: #FFC7A8; flex: 1 1 0; min-width: 0; border-radius: 16px; padding: 16px 18px; display: flex; flex-direction: column; gap: 4px"><span style="font-weight: 700; font-size: 15px">SHA-256</span><span style="font: 500 12px 'JetBrains Mono', monospace; color: var(--soft)">hash of the file contents</span></div></div>
<div class="archrow" style="display: flex; align-items: stretch; gap: 12px"><div class="spot" style="--t1: #B8F2E0; --t2: #FFC7A8; flex: 1 1 0; min-width: 0; border-radius: 16px; padding: 16px 18px; display: flex; flex-direction: column; gap: 4px"><span style="font-weight: 700; font-size: 15px">MinIO</span><span style="font: 500 12px 'JetBrains Mono', monospace; color: var(--soft)">one object per unique hash</span></div><span class="arrow" aria-hidden="true">→</span><div class="spot" style="--t1: #B8F2E0; --t2: #FFC7A8; flex: 1 1 0; min-width: 0; border-radius: 16px; padding: 16px 18px; display: flex; flex-direction: column; gap: 4px"><span style="font-weight: 700; font-size: 15px">SQLite</span><span style="font: 500 12px 'JetBrains Mono', monospace; color: var(--soft)">version history</span></div><span class="arrow" aria-hidden="true">→</span><div class="spot" style="--t1: #B8F2E0; --t2: #FFC7A8; flex: 1 1 0; min-width: 0; border-radius: 16px; padding: 16px 18px; display: flex; flex-direction: column; gap: 4px"><span style="font-weight: 700; font-size: 15px">Restore</span><span style="font: 500 12px 'JetBrains Mono', monospace; color: var(--soft)">fetch, verify, never overwrite</span></div></div>
</div>
<p class="cs-p">A change is hashed first. If MinIO has never seen that hash, the contents are uploaded. Only after the upload succeeds is a new version recorded in SQLite.</p>
</section>

<section data-rv="1" style="display: flex; flex-direction: column; gap: 22px">
<h2 class="cs-h2"><span>04</span>Key decisions and trade-offs</h2>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); gap: 16px"><div class="spot" data-skel="1" style="--t1: #B8F2E0; --t2: #FFC7A8; border-radius: 20px; padding: 24px; display: flex; flex-direction: column; gap: 12px">
<span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accentText)">DECISION 1</span>
<h3 style="margin: 0; font-size: 18px; line-height: 1.35">Store contents by their hash</h3>
<p style="margin: 0; font-size: 15px; line-height: 1.65; color: var(--muted)"><strong style="color: var(--ink)">Why:</strong> Identical files are stored once, however many times they appear. The same hash doubles as an integrity check when restoring.</p>
<p style="margin: 0; font-size: 15px; line-height: 1.65; color: var(--muted)"><strong style="color: var(--ink)">Trade-off:</strong> Every file has to be read in full and hashed before it is uploaded.</p>
</div><div class="spot" data-skel="1" style="--t1: #B8F2E0; --t2: #FFC7A8; border-radius: 20px; padding: 24px; display: flex; flex-direction: column; gap: 12px">
<span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accentText)">DECISION 2</span>
<h3 style="margin: 0; font-size: 18px; line-height: 1.35">Record a version only after the upload succeeds</h3>
<p style="margin: 0; font-size: 15px; line-height: 1.65; color: var(--muted)"><strong style="color: var(--ink)">Why:</strong> A failed upload never leaves a version that points at missing data.</p>
<p style="margin: 0; font-size: 15px; line-height: 1.65; color: var(--muted)"><strong style="color: var(--ink)">Trade-off:</strong> Until a retry succeeds, that change exists only on disk.</p>
</div><div class="spot" data-skel="1" style="--t1: #B8F2E0; --t2: #FFC7A8; border-radius: 20px; padding: 24px; display: flex; flex-direction: column; gap: 12px">
<span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accentText)">DECISION 3</span>
<h3 style="margin: 0; font-size: 18px; line-height: 1.35">Refuse to overwrite on restore</h3>
<p style="margin: 0; font-size: 15px; line-height: 1.65; color: var(--muted)"><strong style="color: var(--ink)">Why:</strong> Restoring onto a path that already has a file stops instead of replacing it.</p>
<p style="margin: 0; font-size: 15px; line-height: 1.65; color: var(--muted)"><strong style="color: var(--ink)">Trade-off:</strong> The user has to choose a new path or move the existing file first.</p>
</div></div>
</section>

<section data-rv="1" style="display: flex; flex-direction: column; gap: 22px">
<h2 class="cs-h2"><span>05</span>The tricky part</h2>
<div class="carbon cb-purple glowedge" style="border-radius: 24px; padding: clamp(22px, 4vw, 36px); display: flex; flex-direction: column; gap: 14px">
<h3 style="margin: 0; font-size: 20px; color: var(--cbInk)">Changes made while the tool was off</h3>
<p style="margin: 0; font-size: 16px; line-height: 1.75; color: var(--cbInk)">A file watcher only sees events while it is running. Anything edited, added or deleted while it was stopped would otherwise be missed.</p><p style="margin: 0; font-size: 16px; line-height: 1.75; color: var(--cbInk)">On startup, the tool scans the folder and compares it with the latest recorded versions, then backs up whatever is new, changed or gone.</p><p style="margin: 0; font-size: 16px; line-height: 1.75; color: var(--cbInk)">Failed uploads are retried while the watcher is running, and the startup scan picks up anything that was still pending when it stopped.</p>
</div>
</section>

<section data-rv="1" style="display: flex; flex-direction: column; gap: 22px">
<h2 class="cs-h2"><span>06</span>How I tested it</h2>
<ul style="margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 10px; font-size: 16px; line-height: 1.7; color: var(--muted); max-width: 760px"><li>5 unit and integration tests cover deduplication, restore, overwrite protection and upload failures.</li><li>GitHub Actions starts a real MinIO server and runs the tests on every push, so storage behaviour is tested against the real thing rather than a mock.</li></ul>
</section>

<section data-rv="1" style="display: flex; flex-direction: column; gap: 22px">
<h2 class="cs-h2"><span>07</span>Stack and tools</h2>
<div style="display: flex; flex-direction: column; border-radius: 20px; overflow: hidden; border: 1px solid var(--line)"><div style="display: flex; flex-wrap: wrap; gap: 6px 24px; padding: 14px 20px; background: var(--surfaceA)"><span style="flex: 0 0 200px; font: 700 14px 'JetBrains Mono', monospace">Python</span><span style="flex: 1 1 260px; font-size: 15px; color: var(--muted)">The CLI, watcher and startup scan</span></div><div style="display: flex; flex-wrap: wrap; gap: 6px 24px; padding: 14px 20px; background: color-mix(in srgb, var(--chip) 70%, transparent)"><span style="flex: 0 0 200px; font: 700 14px 'JetBrains Mono', monospace">SQLite</span><span style="flex: 1 1 260px; font-size: 15px; color: var(--muted)">Version history and metadata</span></div><div style="display: flex; flex-wrap: wrap; gap: 6px 24px; padding: 14px 20px; background: var(--surfaceA)"><span style="flex: 0 0 200px; font: 700 14px 'JetBrains Mono', monospace">MinIO</span><span style="flex: 1 1 260px; font-size: 15px; color: var(--muted)">Object storage for file contents, with an S3-compatible API</span></div><div style="display: flex; flex-wrap: wrap; gap: 6px 24px; padding: 14px 20px; background: color-mix(in srgb, var(--chip) 70%, transparent)"><span style="flex: 0 0 200px; font: 700 14px 'JetBrains Mono', monospace">SHA-256</span><span style="flex: 1 1 260px; font-size: 15px; color: var(--muted)">Content addressing and restore checks</span></div><div style="display: flex; flex-wrap: wrap; gap: 6px 24px; padding: 14px 20px; background: var(--surfaceA)"><span style="flex: 0 0 200px; font: 700 14px 'JetBrains Mono', monospace">GitHub Actions</span><span style="flex: 1 1 260px; font-size: 15px; color: var(--muted)">Runs the tests against MinIO on every push</span></div></div>
</section>

<section data-rv="1" style="display: flex; flex-direction: column; gap: 22px">
<h2 class="cs-h2"><span>08</span>What I learned</h2>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 14px"><div style="border-top: 2px solid var(--accent2); padding-top: 14px; font-size: 16px; line-height: 1.65">The order of writes is a design decision: data first, then the record that points to it.</div><div style="border-top: 2px solid var(--accent2); padding-top: 14px; font-size: 16px; line-height: 1.65">Testing against real dependencies catches problems that mocks hide.</div><div style="border-top: 2px solid var(--accent2); padding-top: 14px; font-size: 16px; line-height: 1.65">It helps to define what “safe” means before writing code.</div></div>
</section>

<section data-rv="1" style="display: flex; flex-direction: column; gap: 22px">
<h2 class="cs-h2"><span>09</span>What’s next</h2>
<ul style="margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px"><li style="display: flex; gap: 12px; align-items: baseline; font-size: 16px; line-height: 1.6"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accent2)">→</span>Support AWS S3 as a storage option, since MinIO uses the same API</li><li style="display: flex; gap: 12px; align-items: baseline; font-size: 16px; line-height: 1.6"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accent2)">→</span>Package the tool so it is easy to install</li><li style="display: flex; gap: 12px; align-items: baseline; font-size: 16px; line-height: 1.6"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accent2)">→</span>Feature ideas: pruning old versions and restoring a whole folder as it was at a point in time</li></ul>
</section>

<nav aria-label="More case studies" style="display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; padding-top: 28px; border-top: 1px solid var(--line)">
<a href="customer-retention-platform.html" style="text-decoration: none; display: flex; flex-direction: column; gap: 4px"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--soft)">← PREVIOUS</span><span style="font-family: 'Unbounded', sans-serif; font-weight: 600; font-size: 17px">Customer Retention Platform</span></a>
<a href="autodoc.html" style="text-decoration: none; display: flex; flex-direction: column; gap: 4px; text-align: right"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--soft)">NEXT →</span><span style="font-family: 'Unbounded', sans-serif; font-weight: 600; font-size: 17px">AutoDoc</span></a>
</nav>
</main>
<div aria-hidden="true" class="grain"></div>
</div>`;
}
export { Component };
export function mount() { const el = document.getElementById('app'); hydrate(h(Component, {}), el); }
