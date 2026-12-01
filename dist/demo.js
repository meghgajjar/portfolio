const demo = document.querySelector('[data-demo]');
const replicaButtons = [...demo.querySelectorAll('[data-replica]')];
const tokens = [...demo.querySelectorAll('.bucket span')];
const quota = demo.querySelector('.quota');
const outcome = demo.querySelector('.outcome');
const reset = demo.querySelector('.reset');
const capacity = tokens.length;
let remaining = capacity;

function renderBucket() {
  tokens.forEach((token, index) => {
    token.classList.toggle('spent', index >= remaining);
  });
  quota.textContent = `${remaining} / ${capacity} tokens remaining`;
}

for (const button of replicaButtons) {
  button.disabled = false;
  button.addEventListener('click', () => {
    const allowed = remaining > 0;
    if (allowed) {
      remaining -= 1;
      renderBucket();
    }

    const result = allowed ? '200 OK' : '429 Too Many Requests';
    outcome.textContent = `Replica ${button.dataset.replica} · ${result}`;
    outcome.classList.toggle('throttled', !allowed);
  });
}

reset.disabled = false;
reset.addEventListener('click', () => {
  remaining = capacity;
  renderBucket();
  outcome.textContent = 'Bucket reset. Ready for requests.';
  outcome.classList.remove('throttled');
});
