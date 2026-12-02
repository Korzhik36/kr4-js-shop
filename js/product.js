const requestedId = new URLSearchParams(location.search).get('id');
const currentProductId = getProductById(requestedId) ? requestedId : 'brake-disc';
const currentProduct = getProductById(currentProductId);
const currentPrice = formatPrice(calculateFinalPrice(currentProduct.price, currentProduct.discountPercent));

const productText = {
  'breadcrumb-product': currentProduct.title,
  'product-title': currentProduct.title,
  'product-eyebrow': `${currentProduct.category} · Артикул ${currentProduct.article}`,
  'product-description': currentProduct.description,
  'product-availability': getProductStatus(currentProduct),
  'product-price': currentPrice,
  'product-original-price': formatPrice(currentProduct.price),
  'spec-article': currentProduct.article,
  'spec-category': currentProduct.category,
  'spec-price': currentPrice,
  'spec-type': currentProduct.type,
  'spec-compatibility': currentProduct.compatibility,
};

for (const [id, value] of Object.entries(productText)) {
  document.getElementById(id).textContent = value;
}
document.title = `${currentProduct.title} — Гараж №7`;
document.getElementById('product-original-price').hidden = currentProduct.discountPercent === 0;

const imagePath = `images/products/${currentProductId}`;
const picture = document.createElement('picture');
const source = document.createElement('source');
source.type = 'image/webp';
source.srcset = [320, 480, 720].map((width) => `${imagePath}-${width}.webp ${width}w`).join(', ');
source.sizes = '(min-width: 1264px) 588px, (min-width: 1024px) calc((100vw - 5.5rem) / 2), (min-width: 768px) calc(100vw - 3rem), calc(100vw - 2rem)';
const productImage = document.createElement('img');
productImage.className = 'product-intro__image';
productImage.width = 480;
productImage.height = 360;
productImage.alt = currentProduct.alt;
productImage.setAttribute('fetchpriority', 'high');
picture.append(source, productImage);
document.getElementById('product-visual').replaceChildren(picture);
productImage.src = `${imagePath}-480.jpg`;

const orderLink = document.getElementById('product-order-link');
if (currentProduct.isAvailable) {
  orderLink.href = `order.html?product=${currentProductId}`;
} else {
  orderLink.href = 'order.html?product=consultation';
  orderLink.textContent = 'Уточнить наличие';
}
