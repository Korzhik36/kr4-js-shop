const filterForm = document.getElementById('filters-form');
const grid = document.getElementById('catalog-grid');
const cards = Array.from(grid.children);
const minimum = document.getElementById('price-from');
const maximum = document.getElementById('price-to');
const results = document.getElementById('catalog-results');
const emptyState = document.getElementById('catalog-empty');
const search = document.getElementById('catalog-search');
const sort = document.getElementById('catalog-sort');
const favoritesView = document.getElementById('favorites-view');
const favoritesKey = 'garage7:favorites:v1';
const collator = new Intl.Collator('ru', { numeric: true });
let filters = { categories: [], from: 0, to: Infinity };
let showFavorites = false;
let favorites = readFavorites();

function readFavorites() {
  try {
    const values = JSON.parse(localStorage.getItem(favoritesKey));
    return new Set(Array.isArray(values) ? values.filter((id) => typeof id === 'string' && getProductById(id)) : []);
  } catch {
    return new Set();
  }
}

function saveFavorites() {
  try {
    localStorage.setItem(favoritesKey, JSON.stringify(Array.from(favorites)));
    return true;
  } catch {
    return false;
  }
}

function normalizeSearch(value) {
  return value.toLocaleLowerCase('ru-RU').replaceAll('ё', 'е').replace(/[^\p{L}\p{N}]/gu, '');
}

const searchIndex = new Map(cards.map((card) => {
  const id = card.dataset.productId;
  const product = getProductById(id);
  return [id, normalizeSearch(`${product.title} ${product.article} ${product.category}`)];
}));

function cardPrice(card) {
  const item = getProductById(card.dataset.productId);
  return calculateFinalPrice(item.price, item.discountPercent);
}

function matchesFilters(card, searchTerm) {
  const id = card.dataset.productId;
  const { category } = getProductById(id);
  const price = cardPrice(card);
  return (!showFavorites || favorites.has(id))
    && searchIndex.get(id).includes(searchTerm)
    && (filters.categories.length === 0 || filters.categories.includes(category))
    && price >= filters.from && price <= filters.to;
}

function renderCatalog() {
  const term = normalizeSearch(search.value);
  let count = 0;
  for (const card of cards) {
    const id = card.dataset.productId;
    card.hidden = !matchesFilters(card, term);
    card.querySelector('[data-favorite-id]').setAttribute('aria-pressed', String(favorites.has(id)));
    if (!card.hidden) count += 1;
  }
  results.textContent = `Найдено товаров: ${count}`;
  emptyState.hidden = count > 0;
  emptyState.textContent = showFavorites && favorites.size === 0
    ? 'В избранном пока пусто. Отключите фильтр «Избранное» и отметьте нужные запчасти.'
    : 'Подходящих товаров нет. Измените запрос или сбросьте фильтры.';
  favoritesView.setAttribute('aria-pressed', String(showFavorites));
  document.getElementById('favorites-count').textContent = String(favorites.size);
}

function sortCards() {
  const sorted = [...cards];
  if (sort.value === 'price-asc') sorted.sort((a, b) => cardPrice(a) - cardPrice(b));
  if (sort.value === 'price-desc') sorted.sort((a, b) => cardPrice(b) - cardPrice(a));
  if (sort.value === 'title') {
    sorted.sort((a, b) => collator.compare(getProductById(a.dataset.productId).title, getProductById(b.dataset.productId).title));
  }
  for (const card of sorted) grid.append(card);
}

function createToggle(label, title) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button button--secondary';
  button.textContent = label;
  button.setAttribute('aria-label', `${label} — ${title}`);
  button.setAttribute('aria-pressed', 'false');
  return button;
}

for (const card of cards) {
  const id = card.dataset.productId;
  const { title } = getProductById(id);
  const actions = card.querySelector('.button-row');
  const favorite = createToggle('В избранное', title);
  favorite.dataset.favoriteId = id;
  favorite.addEventListener('click', () => {
    const added = !favorites.delete(id);
    if (added) favorites.add(id);
    if (showFavorites && !added) favoritesView.focus();

    const stored = saveFavorites();
    const message = added ? `«${title}» в избранном.` : `«${title}» убран из избранного.`;
    actionStatus.textContent = stored ? message : `${message} Браузер сохраняет выбор до закрытия страницы.`;
    renderCatalog();
  });
  const compare = createToggle('К сравнению', title);
  compare.dataset.compareId = id;
  compare.addEventListener('click', () => toggleComparison(id));
  actions.append(favorite, compare);
}

favoritesView.addEventListener('click', () => {
  showFavorites = !showFavorites;
  renderCatalog();
});

window.addEventListener('storage', (event) => {
  if (event.key === favoritesKey || event.key === null) {
    if (showFavorites && grid.contains(document.activeElement)) favoritesView.focus();
    favorites = readFavorites();
    renderCatalog();
  }
});

search.addEventListener('input', renderCatalog);
sort.addEventListener('change', sortCards);

filterForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const from = minimum.value === '' ? 0 : minimum.valueAsNumber;
  const to = maximum.value === '' ? Infinity : maximum.valueAsNumber;
  if (from > to) {
    maximum.setCustomValidity('Верхняя граница должна быть не меньше нижней.');
    maximum.reportValidity();
    return;
  }

  filters = { categories: new FormData(filterForm).getAll('category'), from, to };
  renderCatalog();
});

filterForm.addEventListener('input', () => maximum.setCustomValidity(''));
filterForm.addEventListener('reset', () => {
  maximum.setCustomValidity('');
  filters = { categories: [], from: 0, to: Infinity };
  renderCatalog();
});

const panel = document.getElementById('filters-panel');
const desktop = matchMedia('(min-width: 64rem)');
const details = panel.querySelector('details');
details.open = desktop.matches;
desktop.addEventListener('change', (event) => {
  if (event.matches) details.open = true;
});
updateComparisonControls();
renderCatalog();
