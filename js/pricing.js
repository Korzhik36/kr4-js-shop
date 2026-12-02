const rubleFormatter = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

function formatPrice(price) {
  return rubleFormatter.format(price);
}

function calculateDiscount(price, discountPercent) {
  return Math.round(price * discountPercent) / 100;
}

function calculateFinalPrice(price, discountPercent) {
  return Math.round((price - calculateDiscount(price, discountPercent)) * 100) / 100;
}

function getProductStatus(product) {
  if (!product.isAvailable) return 'Нет в наличии';
  if (product.discountPercent > 0 && product.isAvailable === true) return 'В наличии со скидкой';
  return 'В наличии';
}

function createProductSummary(product) {
  const total = calculateFinalPrice(product.price, product.discountPercent);
  return `${product.title} — ${formatPrice(total)}. ${getProductStatus(product)}.`;
}

function getProductById(id) {
  return Object.hasOwn(products, id) ? products[id] : undefined;
}
