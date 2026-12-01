// Keep the original link in the grid so mouse and keyboard navigation stay stable.
const projectCards = document.querySelectorAll('.project-deck .project-card');
const desktop = matchMedia('(hover: hover) and (pointer: fine)');
let stage;
let source;
let timer;

function closePreview() {
  clearTimeout(timer);
  stage?.remove();
  stage = null;
  source = null;
}

function showPreview(card) {
  if (!desktop.matches || source === card) return;
  closePreview();
  source = card;
  stage = document.createElement('div');
  stage.className = 'card-stage';
  const preview = card.cloneNode(true);
  preview.tabIndex = -1;
  stage.append(preview);
  document.body.append(stage);
}

for (const card of projectCards) {
  card.addEventListener('pointerenter', () => {
    if (!desktop.matches || stage) return;
    timer = setTimeout(() => showPreview(card), 140);
  });
  card.addEventListener('pointerleave', () => clearTimeout(timer));
  card.addEventListener('focus', () => {
    if (card.matches(':focus-visible')) showPreview(card);
  });
  card.addEventListener('blur', closePreview);
}

document.addEventListener('pointermove', event => {
  if (!stage || source.matches(':focus-visible')) return;
  // Allow travel from the original tile to the centered preview.
  const tile = source.getBoundingClientRect();
  const panel = stage.firstElementChild.getBoundingClientRect();
  if (event.clientX < Math.min(tile.left, panel.left) ||
      event.clientX > Math.max(tile.right, panel.right) ||
      event.clientY < Math.min(tile.top, panel.top) ||
      event.clientY > Math.max(tile.bottom, panel.bottom)) closePreview();
});

document.addEventListener('pointerdown', event => {
  if (stage && !stage.contains(event.target) && !source.contains(event.target)) closePreview();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closePreview();
});
window.addEventListener('scroll', closePreview, { passive: true });
window.addEventListener('resize', closePreview);
window.addEventListener('pagehide', closePreview);
desktop.addEventListener('change', closePreview);
