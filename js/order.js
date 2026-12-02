const checkout = document.getElementById('checkout-form');
const chosenProduct = document.getElementById('customer-product');
const checkoutStatus = document.getElementById('checkout-message');
const phone = document.getElementById('customer-phone');
const checkoutName = document.getElementById('customer-name');
const productParameter = new URLSearchParams(location.search).get('product');

const selectedOption = Array.from(chosenProduct.options).find((option) => {
  const item = getProductById(option.value);
  return !option.disabled && (option.value === productParameter || item?.title === productParameter);
});
if (selectedOption) chosenProduct.value = selectedOption.value;

function validateContactFields() {
  const digits = phone.value.replace(/\D/g, '');
  const validPhone = /^[+\d()\s-]+$/.test(phone.value) && digits.length >= 10 && digits.length <= 15;
  phone.setCustomValidity(phone.value && !validPhone ? 'Укажите номер телефона из 10–15 цифр.' : '');
  checkoutName.setCustomValidity(checkoutName.value && checkoutName.value.trim().length < 2 ? 'Введите имя длиной не менее двух символов.' : '');
}

checkout.addEventListener('input', () => {
  validateContactFields();
  checkoutStatus.textContent = '';
});

checkout.addEventListener('submit', (event) => {
  event.preventDefault();
  validateContactFields();
  if (!checkout.reportValidity()) return;

  const item = getProductById(chosenProduct.value);
  if (item?.isAvailable) {
    const subtotal = calculateFinalPrice(item.price, item.discountPercent) * quantity.valueAsNumber;
    const shipping = delivery.value === 'courier' && subtotal < freeDeliveryThreshold ? deliveryFee : 0;
    window.dispatchEvent(new CustomEvent('g7:order', { detail: { items: [{ id: chosenProduct.value, qty: quantity.valueAsNumber }], shipping, kind: 'Заявка' } }));
  } else {
    window.dispatchEvent(new CustomEvent('g7:order', { detail: { items: [], shipping: 0, kind: 'Консультация' } }));
  }
  const selection = chosenProduct.selectedOptions[0].textContent;
  checkoutStatus.textContent = `Учебная заявка «${selection}» подтверждена в браузере.`;
});

checkout.querySelector('[type="submit"]').disabled = false;

const calculator = document.getElementById('order-calculator');
const quantity = document.getElementById('order-quantity');
const delivery = document.getElementById('order-delivery');
const subtotalOutput = document.getElementById('order-subtotal');
const deliveryOutput = document.getElementById('order-delivery-price');
const totalOutput = document.getElementById('order-total');
const deliveryFee = 350;
const freeDeliveryThreshold = 5000;

function calculateOrder() {
  const item = getProductById(chosenProduct.value);
  const canOrder = item?.isAvailable === true;
  calculator.hidden = !canOrder;
  quantity.disabled = !canOrder;
  delivery.disabled = !canOrder;
  if (!canOrder) return;

  if (!quantity.validity.valid) {
    subtotalOutput.textContent = '—';
    deliveryOutput.textContent = '—';
    totalOutput.value = '—';
    return;
  }

  const unitPrice = calculateFinalPrice(item.price, item.discountPercent);
  const subtotal = Math.round(unitPrice * quantity.valueAsNumber * 100) / 100;
  const shipping = delivery.value === 'courier' && subtotal < freeDeliveryThreshold ? deliveryFee : 0;
  subtotalOutput.textContent = formatPrice(subtotal);
  deliveryOutput.textContent = shipping === 0 ? 'Бесплатно' : formatPrice(shipping);
  totalOutput.value = formatPrice(subtotal + shipping);
}

chosenProduct.addEventListener('change', calculateOrder);
quantity.addEventListener('input', calculateOrder);
delivery.addEventListener('change', calculateOrder);
calculateOrder();
