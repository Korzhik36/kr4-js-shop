const comparison = new Set();
const comparisonLimit = 3;
const comparisonDialog = document.getElementById('compare-dialog');
const comparisonTable = document.getElementById('compare-table');
const compareOpen = document.getElementById('compare-open');
const compareClear = document.getElementById('compare-clear');
const actionStatus = document.getElementById('catalog-action-status');

function createHeader(text, scope) {
  const header = document.createElement('th');
  header.scope = scope;
  header.textContent = text;
  return header;
}

function renderComparison() {
  const selection = Array.from(comparison, getProductById);
  const headings = document.createElement('tr');
  headings.append(createHeader('Характеристика', 'col'));
  for (const item of selection) {
    headings.append(createHeader(item.title, 'col'));
  }
  comparisonTable.tHead.replaceChildren(headings);

  const rows = [
    ['Артикул', (item) => item.article],
    ['Категория', (item) => item.category],
    ['Итоговая цена', (item) => formatPrice(calculateFinalPrice(item.price, item.discountPercent))],
    ['Наличие', getProductStatus],
    ['Тип детали', (item) => item.type],
    ['Совместимость', (item) => item.compatibility],
  ];
  comparisonTable.tBodies[0].replaceChildren(...rows.map(([title, value]) => {
    const row = document.createElement('tr');
    row.append(createHeader(title, 'row'));
    for (const item of selection) {
      row.insertCell().textContent = value(item);
    }
    return row;
  }));
}

function updateComparisonControls() {
  document.getElementById('compare-count').textContent = `${comparison.size} из ${comparisonLimit}`;
  compareOpen.disabled = comparison.size < 2;
  compareClear.hidden = comparison.size === 0;
  document.querySelectorAll('[data-compare-id]').forEach((button) => {
    button.setAttribute('aria-pressed', String(comparison.has(button.dataset.compareId)));
  });
}

function toggleComparison(id) {
  const name = getProductById(id).title;

  if (comparison.delete(id)) {
    actionStatus.textContent = `«${name}» убран из сравнения.`;
  } else if (comparison.size < comparisonLimit) {
    comparison.add(id);
    actionStatus.textContent = `«${name}» добавлен к сравнению.`;
  } else {
    actionStatus.textContent = 'Можно сравнить до трёх товаров. Снимите отметку с одного из выбранных.';
  }
  updateComparisonControls();
}

compareOpen.addEventListener('click', () => {
  renderComparison();
  comparisonDialog.showModal();
});

comparisonDialog.addEventListener('close', () => compareOpen.focus());

compareClear.addEventListener('click', () => {
  comparison.clear();
  document.getElementById('catalog-search').focus();
  updateComparisonControls();
  actionStatus.textContent = 'Список для сравнения очищен.';
});
