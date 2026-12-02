const quickOrderDialog = document.getElementById('order-dialog');
const quickOrderForm = document.getElementById('quick-form');
const quickOrderStatus = document.getElementById('quick-status');

let quickOrderTrigger = null;

document.querySelectorAll('[data-quick-order]').forEach((button) => {
  button.hidden = false;
  button.addEventListener('click', () => {
    quickOrderTrigger = button;
    const product = getProductById(button.dataset.quickOrder);
    document.getElementById('quick-product').textContent = product.title;
    quickOrderStatus.textContent = '';
    quickOrderDialog.showModal();
  });
});

quickOrderDialog.querySelector('[data-close-order]').addEventListener('click', () => {
  quickOrderDialog.close();
});

quickOrderDialog.addEventListener('close', () => {
  quickOrderForm.reset();
  quickOrderTrigger?.focus();
});

quickOrderForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const product = getProductById(quickOrderTrigger.dataset.quickOrder);
  window.dispatchEvent(new CustomEvent('g7:order', { detail: { items: [{ id: quickOrderTrigger.dataset.quickOrder, qty: 1 }], shipping: 0, kind: 'Быстрая заявка' } }));
  quickOrderDialog.close();
  quickOrderStatus.textContent = `Учебная заявка на товар «${product.title}» подтверждена в браузере.`;
});

const demoOutput = document.querySelector('.product-output');
const demoMessage = document.querySelector('.js-message');

if (demoOutput && demoMessage) {
  const demoProduct = getProductById('brake-disc');
  const { price, discountPercent } = demoProduct;
  const summary = createProductSummary(demoProduct);

  console.group('Практика №15. Расчёт цены товара');
  console.table(demoProduct);
  console.log('Форматирование цены:', formatPrice(price));
  console.log('Размер скидки:', formatPrice(calculateDiscount(price, discountPercent)));
  console.log('Итоговая цена:', formatPrice(calculateFinalPrice(price, discountPercent)));
  console.log('Статус:', getProductStatus(demoProduct));
  console.log('Краткое описание:', summary);
  console.groupEnd();

  demoOutput.textContent = summary;
  demoMessage.textContent = `Скидка ${discountPercent}% от ${formatPrice(price)}.`;
}
