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
<p style="margin: 0; font: 700 13px 'JetBrains Mono', monospace; letter-spacing: .08em; text-transform: uppercase; color: var(--accentText)">Case study 04 · Developer tools · AI</p>
<h1 data-decode="1" style="margin: 0; font-size: clamp(32px, 3vw + 16px, 56px); line-height: 1.08; letter-spacing: -0.02em">AutoDoc</h1>
<p style="margin: 0; font-size: clamp(17px, .5vw + 15px, 20px); line-height: 1.65; color: var(--muted); max-width: 780px">A command-line tool that reads a JavaScript or TypeScript codebase, finds every class, function and method, and writes JSDoc comments for them using a language model running on your own machine.</p>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 18px 28px; padding: 20px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line)"><div style="display: flex; flex-direction: column; gap: 4px; min-width: 0"><span style="font: 700 11px 'JetBrains Mono', monospace; letter-spacing: .08em; text-transform: uppercase; color: var(--soft)">Role</span><span style="font-size: 15px; font-weight: 500">Solo project</span></div><div style="display: flex; flex-direction: column; gap: 4px; min-width: 0"><span style="font: 700 11px 'JetBrains Mono', monospace; letter-spacing: .08em; text-transform: uppercase; color: var(--soft)">Focus</span><span style="font-size: 15px; font-weight: 500">Code analysis and reliable model output</span></div><div style="display: flex; flex-direction: column; gap: 4px; min-width: 0"><span style="font: 700 11px 'JetBrains Mono', monospace; letter-spacing: .08em; text-transform: uppercase; color: var(--soft)">Stack</span><span style="font-size: 15px; font-weight: 500">TypeScript · ts-morph · Ollama · npm</span></div><div style="display: flex; align-items: center"><a href="https://github.com/meghgajjar/autodoc" data-magnet="1" class="chrome neon"><span class="mg">View the code</span></a></div></div>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 14px"><div class="spot" data-skel="1" style="--t1: #C9B8FF; --t2: #FFC7A8; border-radius: 18px; padding: 20px; display: flex; flex-direction: column; gap: 6px"><span style="font-family: 'Unbounded', sans-serif; font-size: 22px; font-weight: 600">Local</span><span style="font-size: 14px; line-height: 1.5; color: var(--muted)">Runs on Ollama: no API keys, code stays on your machine</span></div><div class="spot" data-skel="1" style="--t1: #C9B8FF; --t2: #FFC7A8; border-radius: 18px; padding: 20px; display: flex; flex-direction: column; gap: 6px"><span style="font-family: 'Unbounded', sans-serif; font-size: 22px; font-weight: 600">Parser facts</span><span style="font-size: 14px; line-height: 1.5; color: var(--muted)">Names and defaults come from the code, not the model</span></div><div class="spot" data-skel="1" style="--t1: #C9B8FF; --t2: #FFC7A8; border-radius: 18px; padding: 20px; display: flex; flex-direction: column; gap: 6px"><span style="font-family: 'Unbounded', sans-serif; font-size: 22px; font-weight: 600">JSON schema</span><span style="font-size: 14px; line-height: 1.5; color: var(--muted)">Every model answer is validated</span></div><div class="spot" data-skel="1" style="--t1: #C9B8FF; --t2: #FFC7A8; border-radius: 18px; padding: 20px; display: flex; flex-direction: column; gap: 6px"><span style="font-family: 'Unbounded', sans-serif; font-size: 22px; font-weight: 600">Incremental</span><span style="font-size: 14px; line-height: 1.5; color: var(--muted)">Only edited symbols are regenerated</span></div></div>
</section>
<section data-rv="1" style="display: flex; flex-direction: column; gap: 22px">
<h2 class="cs-h2"><span>01</span>Why I built it</h2>
<p class="cs-p">Documentation goes stale because writing it is slow. Language models can draft it, but they also invent parameters that do not exist.</p><p class="cs-p">I wanted to see how far a small local model can be trusted if the code itself supplies the facts.</p>
</section>

<section data-rv="1" style="display: flex; flex-direction: column; gap: 22px">
<h2 class="cs-h2"><span>02</span>How I planned it</h2>
<p class="cs-p">My process is the same for every project: write a task list, group it into milestones sized to whatever else I have on that week, do the urgent items first, and set a deadline for finishing. Here, the milestones were:</p>
<ol style="margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr)); gap: 12px"><li class="spot" style="--t1: #C9B8FF; --t2: #FFC7A8; border-radius: 16px; padding: 16px 18px; display: flex; gap: 12px; align-items: flex-start"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accentText); padding-top: 2px">M1</span><span style="font-size: 15px; line-height: 1.5">Extract signatures with ts-morph</span></li><li class="spot" style="--t1: #C9B8FF; --t2: #FFC7A8; border-radius: 16px; padding: 16px 18px; display: flex; gap: 12px; align-items: flex-start"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accentText); padding-top: 2px">M2</span><span style="font-size: 15px; line-height: 1.5">Generate descriptions with a local Ollama model</span></li><li class="spot" style="--t1: #C9B8FF; --t2: #FFC7A8; border-radius: 16px; padding: 16px 18px; display: flex; gap: 12px; align-items: flex-start"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accentText); padding-top: 2px">M3</span><span style="font-size: 15px; line-height: 1.5">Constrain and validate the model’s output</span></li><li class="spot" style="--t1: #C9B8FF; --t2: #FFC7A8; border-radius: 16px; padding: 16px 18px; display: flex; gap: 12px; align-items: flex-start"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accentText); padding-top: 2px">M4</span><span style="font-size: 15px; line-height: 1.5">Incremental runs and a Markdown reference</span></li></ol>
</section>

<section data-rv="1" style="display: flex; flex-direction: column; gap: 22px">
<h2 class="cs-h2"><span>03</span>Architecture</h2>
<div role="img" aria-label="Architecture of AutoDoc: Source files then ts-morph then Ollama; Validator then Cache then Output" class="carbon glowedge" style="border-radius: 24px; padding: clamp(18px, 3vw, 28px); display: flex; flex-direction: column; gap: 18px">
<div class="archrow" style="display: flex; align-items: stretch; gap: 12px"><div class="spot" style="--t1: #C9B8FF; --t2: #FFC7A8; flex: 1 1 0; min-width: 0; border-radius: 16px; padding: 16px 18px; display: flex; flex-direction: column; gap: 4px"><span style="font-weight: 700; font-size: 15px">Source files</span><span style="font: 500 12px 'JetBrains Mono', monospace; color: var(--soft)">JavaScript and TypeScript</span></div><span class="arrow" aria-hidden="true">→</span><div class="spot" style="--t1: #C9B8FF; --t2: #FFC7A8; flex: 1 1 0; min-width: 0; border-radius: 16px; padding: 16px 18px; display: flex; flex-direction: column; gap: 4px"><span style="font-weight: 700; font-size: 15px">ts-morph</span><span style="font: 500 12px 'JetBrains Mono', monospace; color: var(--soft)">signatures, parameters, defaults</span></div><span class="arrow" aria-hidden="true">→</span><div class="spot" style="--t1: #C9B8FF; --t2: #FFC7A8; flex: 1 1 0; min-width: 0; border-radius: 16px; padding: 16px 18px; display: flex; flex-direction: column; gap: 4px"><span style="font-weight: 700; font-size: 15px">Ollama</span><span style="font: 500 12px 'JetBrains Mono', monospace; color: var(--soft)">local model, JSON output</span></div></div>
<div class="archrow" style="display: flex; align-items: stretch; gap: 12px"><div class="spot" style="--t1: #C9B8FF; --t2: #FFC7A8; flex: 1 1 0; min-width: 0; border-radius: 16px; padding: 16px 18px; display: flex; flex-direction: column; gap: 4px"><span style="font-weight: 700; font-size: 15px">Validator</span><span style="font: 500 12px 'JetBrains Mono', monospace; color: var(--soft)">retries failures one by one</span></div><span class="arrow" aria-hidden="true">→</span><div class="spot" style="--t1: #C9B8FF; --t2: #FFC7A8; flex: 1 1 0; min-width: 0; border-radius: 16px; padding: 16px 18px; display: flex; flex-direction: column; gap: 4px"><span style="font-weight: 700; font-size: 15px">Cache</span><span style="font: 500 12px 'JetBrains Mono', monospace; color: var(--soft)">SHA-256 per symbol</span></div><span class="arrow" aria-hidden="true">→</span><div class="spot" style="--t1: #C9B8FF; --t2: #FFC7A8; flex: 1 1 0; min-width: 0; border-radius: 16px; padding: 16px 18px; display: flex; flex-direction: column; gap: 4px"><span style="font-weight: 700; font-size: 15px">Output</span><span style="font: 500 12px 'JetBrains Mono', monospace; color: var(--soft)">JSDoc and DOCS.md</span></div></div>
</div>
<p class="cs-p">The parser decides what each comment must contain. The model only writes the descriptions, and its answers are checked against a JSON schema before anything is written.</p>
</section>

<section data-rv="1" style="display: flex; flex-direction: column; gap: 22px">
<h2 class="cs-h2"><span>04</span>Key decisions and trade-offs</h2>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); gap: 16px"><div class="spot" data-skel="1" style="--t1: #C9B8FF; --t2: #FFC7A8; border-radius: 20px; padding: 24px; display: flex; flex-direction: column; gap: 12px">
<span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accentText)">DECISION 1</span>
<h3 style="margin: 0; font-size: 18px; line-height: 1.35">Facts from the parser, prose from the model</h3>
<p style="margin: 0; font-size: 15px; line-height: 1.65; color: var(--muted)"><strong style="color: var(--ink)">Why:</strong> Parameter names and default values are taken from the parsed code, so the model cannot invent or rename them.</p>
<p style="margin: 0; font-size: 15px; line-height: 1.65; color: var(--muted)"><strong style="color: var(--ink)">Trade-off:</strong> The tool only documents what ts-morph can read, so unusual patterns may be skipped.</p>
</div><div class="spot" data-skel="1" style="--t1: #C9B8FF; --t2: #FFC7A8; border-radius: 20px; padding: 24px; display: flex; flex-direction: column; gap: 12px">
<span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accentText)">DECISION 2</span>
<h3 style="margin: 0; font-size: 18px; line-height: 1.35">A local model over a hosted one</h3>
<p style="margin: 0; font-size: 15px; line-height: 1.65; color: var(--muted)"><strong style="color: var(--ink)">Why:</strong> Code never leaves the machine, and runs cost nothing per call.</p>
<p style="margin: 0; font-size: 15px; line-height: 1.65; color: var(--muted)"><strong style="color: var(--ink)">Trade-off:</strong> A small model writes plainer descriptions, and generation is slower on modest hardware.</p>
</div><div class="spot" data-skel="1" style="--t1: #C9B8FF; --t2: #FFC7A8; border-radius: 20px; padding: 24px; display: flex; flex-direction: column; gap: 12px">
<span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accentText)">DECISION 3</span>
<h3 style="margin: 0; font-size: 18px; line-height: 1.35">Batch first, then retry one at a time</h3>
<p style="margin: 0; font-size: 15px; line-height: 1.65; color: var(--muted)"><strong style="color: var(--ink)">Why:</strong> Sending several symbols per request means fewer model calls. If a batched answer fails validation, only the failing symbols are retried, one by one.</p>
<p style="margin: 0; font-size: 15px; line-height: 1.65; color: var(--muted)"><strong style="color: var(--ink)">Trade-off:</strong> More code paths to handle, and a bad batch costs a second round of calls.</p>
</div></div>
</section>

<section data-rv="1" style="display: flex; flex-direction: column; gap: 22px">
<h2 class="cs-h2"><span>05</span>The tricky part</h2>
<div class="carbon cb-purple glowedge" style="border-radius: 24px; padding: clamp(22px, 4vw, 36px); display: flex; flex-direction: column; gap: 14px">
<h3 style="margin: 0; font-size: 20px; color: var(--cbInk)">Only regenerate what changed</h3>
<p style="margin: 0; font-size: 16px; line-height: 1.75; color: var(--cbInk)">Rerunning the model over a whole codebase after a one-line edit is slow and changes comments nobody touched.</p><p style="margin: 0; font-size: 16px; line-height: 1.75; color: var(--cbInk)">Each symbol gets its own SHA-256 cache key. On the next run, unchanged symbols reuse their existing docs, and only edited ones go back to the model.</p>
</div>
</section>

<section data-rv="1" style="display: flex; flex-direction: column; gap: 22px">
<h2 class="cs-h2"><span>06</span>How I tested it</h2>
<ul style="margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 10px; font-size: 16px; line-height: 1.7; color: var(--muted); max-width: 760px"><li>Checked by hand on the sample project in the repository (examples/pricing.ts).</li><li>There is no automated test suite yet. Adding one, along with a benchmark on a larger codebase, is next.</li></ul>
</section>

<section data-rv="1" style="display: flex; flex-direction: column; gap: 22px">
<h2 class="cs-h2"><span>07</span>Stack and tools</h2>
<div style="display: flex; flex-direction: column; border-radius: 20px; overflow: hidden; border: 1px solid var(--line)"><div style="display: flex; flex-wrap: wrap; gap: 6px 24px; padding: 14px 20px; background: var(--surfaceA)"><span style="flex: 0 0 200px; font: 700 14px 'JetBrains Mono', monospace">TypeScript</span><span style="flex: 1 1 260px; font-size: 15px; color: var(--muted)">The CLI</span></div><div style="display: flex; flex-wrap: wrap; gap: 6px 24px; padding: 14px 20px; background: color-mix(in srgb, var(--chip) 70%, transparent)"><span style="flex: 0 0 200px; font: 700 14px 'JetBrains Mono', monospace">ts-morph</span><span style="flex: 1 1 260px; font-size: 15px; color: var(--muted)">Reads classes, functions, methods and their signatures</span></div><div style="display: flex; flex-wrap: wrap; gap: 6px 24px; padding: 14px 20px; background: var(--surfaceA)"><span style="flex: 0 0 200px; font: 700 14px 'JetBrains Mono', monospace">Ollama</span><span style="flex: 1 1 260px; font-size: 15px; color: var(--muted)">Runs the model locally (qwen2.5-coder:3b)</span></div><div style="display: flex; flex-wrap: wrap; gap: 6px 24px; padding: 14px 20px; background: color-mix(in srgb, var(--chip) 70%, transparent)"><span style="flex: 0 0 200px; font: 700 14px 'JetBrains Mono', monospace">JSON schema</span><span style="flex: 1 1 260px; font-size: 15px; color: var(--muted)">Validates every model response</span></div><div style="display: flex; flex-wrap: wrap; gap: 6px 24px; padding: 14px 20px; background: var(--surfaceA)"><span style="flex: 0 0 200px; font: 700 14px 'JetBrains Mono', monospace">npm</span><span style="flex: 1 1 260px; font-size: 15px; color: var(--muted)">Packaging and scripts</span></div></div>
</section>

<section data-rv="1" style="display: flex; flex-direction: column; gap: 22px">
<h2 class="cs-h2"><span>08</span>What I learned</h2>
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr)); gap: 14px"><div style="border-top: 2px solid var(--accent2); padding-top: 14px; font-size: 16px; line-height: 1.65">Structure is the best way to make a model reliable: give it less to decide.</div><div style="border-top: 2px solid var(--accent2); padding-top: 14px; font-size: 16px; line-height: 1.65">Caching by content, not by file, keeps reruns fast and quiet.</div><div style="border-top: 2px solid var(--accent2); padding-top: 14px; font-size: 16px; line-height: 1.65">A small local model is good enough when the task is narrow and the facts are supplied.</div></div>
</section>

<section data-rv="1" style="display: flex; flex-direction: column; gap: 22px">
<h2 class="cs-h2"><span>09</span>What’s next</h2>
<ul style="margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px"><li style="display: flex; gap: 12px; align-items: baseline; font-size: 16px; line-height: 1.6"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accent2)">→</span>Benchmark on a large real-world codebase</li><li style="display: flex; gap: 12px; align-items: baseline; font-size: 16px; line-height: 1.6"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accent2)">→</span>Add automated tests and CI</li><li style="display: flex; gap: 12px; align-items: baseline; font-size: 16px; line-height: 1.6"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accent2)">→</span>Publish to npm</li><li style="display: flex; gap: 12px; align-items: baseline; font-size: 16px; line-height: 1.6"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--accent2)">→</span>Feature idea: an editor extension that documents a function as you write it</li></ul>
</section>

<nav aria-label="More case studies" style="display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; padding-top: 28px; border-top: 1px solid var(--line)">
<a href="smart-file-backup.html" style="text-decoration: none; display: flex; flex-direction: column; gap: 4px"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--soft)">← PREVIOUS</span><span style="font-family: 'Unbounded', sans-serif; font-weight: 600; font-size: 17px">Smart File Backup System</span></a>
<a href="rateshield.html" style="text-decoration: none; display: flex; flex-direction: column; gap: 4px; text-align: right"><span style="font: 700 12px 'JetBrains Mono', monospace; color: var(--soft)">NEXT →</span><span style="font-family: 'Unbounded', sans-serif; font-weight: 600; font-size: 17px">RateShield</span></a>
</nav>
</main>
<div aria-hidden="true" class="grain"></div>
</div>`;
}
export { Component };
export function mount() { const el = document.getElementById('app'); hydrate(h(Component, {}), el); }
