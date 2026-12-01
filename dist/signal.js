// A family of flowing curves gathers at two narrow crossings.
const field = document.querySelector('.signal');
const control = document.querySelector('.motion-control');
const pen = field.getContext('2d');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
let moving = !preference.matches;
let visible = true;
let frame = 0;
let phase = 0;
let previousTime = 0;
let width = 0;
let height = 0;

function draw() {
  pen.clearRect(0, 0, width, height);
  const rows = 44;
  const amplitude = Math.min(height * .29, width * .34);
  for (let row = 0; row < rows; row++) {
    const band = row / (rows - 1);
    pen.beginPath();
    for (let step = 0; step <= 120; step++) {
      const x = step / 120;
      const wave = Math.sin(x * 7.6 + band * 3.8 + phase);
      const fold = Math.cos(x * 4.5 - band * 1.9 - phase * .4);
      const y = height * .5 + amplitude * (wave * .62 + fold * .45 + (band - .5) * .8);
      if (step === 0) pen.moveTo(0, y);
      else pen.lineTo(x * width, y);
    }
    pen.lineWidth = row % 8 === 0 ? 1.8 : .9;
    pen.strokeStyle = 'hsla(' + (166 + band * 45) + ', 75%, ' + (73 - band * 10) + '%, ' + (.65 + band * .27) + ')';
    pen.stroke();
  }
}

function tick(now) {
  if (previousTime) phase += Math.min(now - previousTime, 64) * .00020;
  previousTime = now;
  draw();
  frame = requestAnimationFrame(tick);
}

function update() {
  cancelAnimationFrame(frame);
  previousTime = 0;
  control.textContent = moving ? 'Pause animation' : 'Play animation';
  if (moving && visible && !document.hidden) frame = requestAnimationFrame(tick);
}

if (pen) {
  control.hidden = false;
  new ResizeObserver(() => {
    width = field.clientWidth;
    height = field.clientHeight;
    const scale = Math.min(devicePixelRatio || 1, 2);
    field.width = Math.round(width * scale);
    field.height = Math.round(height * scale);
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  }).observe(field);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(field);
  control.addEventListener('click', () => {
    moving = !moving;
    update();
  });
  preference.addEventListener('change', () => {
    moving = !preference.matches;
    update();
  });
  document.addEventListener('visibilitychange', update);
  update();
}
