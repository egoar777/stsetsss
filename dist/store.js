const cartStorageKey = 'stsetsss-cart-v1';

function readCart() {
  const cart = [];
  try {
    const entries = JSON.parse(localStorage.getItem(cartStorageKey));
    if (!Array.isArray(entries)) return cart;
    for (const item of entries) {
      if (
        !item ||
        !Object.hasOwn(window.storeProducts, item.product) ||
        !Number.isSafeInteger(item.quantity) ||
        item.quantity < 1
      )
        continue;
      const product = window.storeProducts[item.product];
      const options = product.originalOption.startsWith('Модель:')
        ? ['iPhone 16', 'iPhone 17', 'iPhone 18']
        : ['XS', 'S', 'M', 'L'];
      if (!options.includes(item.option)) continue;
      const existing = cart.find((entry) => entry.product === item.product && entry.option === item.option);
      if (existing) existing.quantity += Math.min(99 - existing.quantity, item.quantity);
      else cart.push({ product: item.product, option: item.option, quantity: Math.min(99, item.quantity) });
    }
  } catch {}
  return cart;
}

function saveCart(items) {
  try {
    localStorage.setItem(cartStorageKey, JSON.stringify(items));
    return true;
  } catch {
    return false;
  }
}

function scaleDesktop() {
  document.documentElement.style.setProperty('--page-zoom', document.documentElement.clientWidth / 1440);
}
scaleDesktop();
window.addEventListener('resize', scaleDesktop);

const shopHeader = document.querySelector('.shop-header');
const shopAnnouncement = document.querySelector('.shop-announcement');
if (shopHeader && shopAnnouncement) {
  function updateHeader() {
    shopHeader.classList.toggle('is-sticky', shopAnnouncement.getBoundingClientRect().bottom <= 0);
  }

  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });
  window.addEventListener('resize', updateHeader);
  window.addEventListener('pageshow', updateHeader);
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let sectionScrollFrame;

function cancelSectionScroll() {
  cancelAnimationFrame(sectionScrollFrame);
  sectionScrollFrame = undefined;
}

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (
    !link ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    reducedMotion.matches
  )
    return;

  const hash = link.hash;
  const target = document.getElementById(hash.slice(1));
  if (!target) return;

  event.preventDefault();
  cancelSectionScroll();
  if (location.hash !== hash) history.pushState(null, '', hash);
  if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
  target.focus({ preventScroll: true });

  const start = window.scrollY;
  const maxScroll = document.scrollingElement.scrollHeight - document.scrollingElement.clientHeight;
  const scrollPadding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const end = Math.max(0, Math.min(maxScroll, target.getBoundingClientRect().top + start - scrollPadding));
  const distance = end - start;
  if (Math.abs(distance) < 1) return;

  const duration = Math.min(1100, 550 + Math.abs(distance) * 0.3);
  const startedAt = performance.now();
  function animateScroll(now) {
    const progress = Math.min(1, (now - startedAt) / duration);
    const eased = progress ** 3 * (progress * (6 * progress - 15) + 10);
    window.scrollTo({ top: start + distance * eased, behavior: 'instant' });
    sectionScrollFrame = progress < 1 ? requestAnimationFrame(animateScroll) : undefined;
  }
  sectionScrollFrame = requestAnimationFrame(animateScroll);
});

for (const eventName of ['wheel', 'touchstart', 'keydown', 'popstate', 'pagehide']) {
  window.addEventListener(eventName, cancelSectionScroll, { passive: true });
}

const notice = document.querySelector('.notice');
function showNotice(title, message) {
  notice.querySelector('h2').textContent = title;
  notice.querySelector('p').textContent = message;
  notice.showModal();
}

const carousel = document.querySelector('.hero-carousel');
if (carousel) {
  const swipeArea = carousel.querySelector('.slides');
  const photos = Array.from(swipeArea.querySelectorAll('.slide'));
  const status = carousel.querySelector('.slider-status');
  const carouselMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let activeIndex = 0;
  let moving = false;
  let touchStart;

  async function moveSlide(direction) {
    if (moving || photos.length < 2) return;
    const previous = photos[activeIndex];
    activeIndex = (activeIndex + direction + photos.length) % photos.length;
    const next = photos[activeIndex];
    previous.inert = true;
    next.inert = false;
    status.textContent = `Фото ${activeIndex + 1} из ${photos.length}`;
    if (carouselMotion.matches) return;

    moving = true;
    previous.classList.add('animating');
    const options = { duration: 350, easing: 'cubic-bezier(.65, 0, .35, 1)' };
    const leave = previous.animate(
      [{ transform: 'translateX(0)' }, { transform: `translateX(${-direction * 100}%)` }],
      options,
    );
    const enter = next.animate(
      [{ transform: `translateX(${direction * 100}%)` }, { transform: 'translateX(0)' }],
      options,
    );
    await Promise.allSettled([leave.finished, enter.finished]);
    previous.classList.remove('animating');
    moving = false;
  }

  carousel.addEventListener('click', (event) => {
    const control = event.target.closest('[data-slide]');
    if (control) moveSlide(Number(control.dataset.slide));
  });

  carousel.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    moveSlide(event.key === 'ArrowLeft' ? -1 : 1);
  });

  swipeArea.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    touchStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });

  swipeArea.addEventListener('pointerup', (event) => {
    if (event.pointerId !== touchStart?.id) return;
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    touchStart = undefined;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      moveSlide(dx < 0 ? 1 : -1);
    }
  });

  swipeArea.addEventListener('pointercancel', (event) => {
    if (event.pointerId === touchStart?.id) touchStart = undefined;
  });
}

const optButtons = Array.from(document.querySelectorAll('[data-option]'));
const selectedLabel = document.querySelector('.selected-option');
for (const button of optButtons) {
  button.addEventListener('click', () => {
    for (const current of optButtons) {
      current.setAttribute('aria-pressed', String(button === current));
    }
    selectedLabel.textContent = button.dataset.option;
  });
}
const addToCart = document.querySelector('[data-add]');
if (addToCart) {
  addToCart.addEventListener('click', () => {
    const product = addToCart.dataset.add;
    const option = document.querySelector('[data-option][aria-pressed="true"]').dataset.option;
    const items = readCart();
    const existing = items.find((item) => item.product === product && item.option === option);
    if (existing?.quantity === 99) {
      showNotice('Корзина', 'В корзине уже 99 единиц этого варианта.');
      return;
    }
    if (existing) existing.quantity += 1;
    else items.push({ product, option, quantity: 1 });
    if (saveCart(items)) window.location.href = 'cart.html';
    else showNotice('Корзина', 'Разрешите браузеру сохранять данные сайта, чтобы добавить товар.');
  });
}

const rows = document.querySelector('#cart-rows');
if (rows) {
  let items = readCart();
  const cartMain = document.getElementById('cart');

  function renderCart() {
    let total = 0;
    const lines = document.createDocumentFragment();
    for (const [index, item] of items.entries()) {
      const product = window.storeProducts[item.product];
      const template = document.getElementById(`cart-${item.product}`);
      const row = template.content.firstElementChild.cloneNode(true);
      const lineTotal = product.price * item.quantity;
      total += lineTotal;
      row.dataset.row = index;
      row.querySelector('[data-count]').textContent = item.quantity;
      row.querySelector('[data-item-total]').textContent = `$${lineTotal}`;
      row.querySelector('[data-cart-option]').textContent = item.option.startsWith('iPhone')
        ? `Модель: ${item.option}`
        : product.originalOption.replace(/^Размер: [^ /]+/, `Размер: ${item.option}`);
      row.querySelector('[data-quantity="1"]').disabled = item.quantity >= 99;
      if (item.quantity === 1) {
        row.querySelector('[data-quantity="-1"]').setAttribute('aria-label', 'Удалить товар');
      }
      lines.append(row);
    }
    rows.replaceChildren(lines);
    const empty = items.length === 0;
    document.getElementById('cart-empty').hidden = !empty;
    cartMain.querySelector('.shop-cart-columns').hidden = empty;
    cartMain.querySelector('.order-summary').hidden = empty;
    for (const price of document.querySelectorAll('[data-cart-total]')) price.textContent = `$${total}`;
  }

  rows.addEventListener('click', (event) => {
    const button = event.target.closest('[data-quantity]');
    if (!button) return;
    const index = Number(button.closest('[data-row]').dataset.row);
    const change = Number(button.dataset.quantity);
    const updated = readCart();
    const item = items[index];
    const currentIndex = updated.findIndex(
      (entry) => entry.product === item.product && entry.option === item.option,
    );
    if (currentIndex === -1) {
      items = updated;
      renderCart();
      document.querySelector('.cart-continue').focus({ preventScroll: true });
      return;
    }
    updated[currentIndex].quantity = Math.min(99, updated[currentIndex].quantity + change);
    if (updated[currentIndex].quantity === 0) updated.splice(currentIndex, 1);
    if (!saveCart(updated)) {
      showNotice(
        'Корзина',
        'Не удалось сохранить изменения. Проверьте настройки хранения данных в браузере.',
      );
      return;
    }
    items = updated;
    renderCart();
    const row = rows.querySelector(`[data-row="${Math.min(currentIndex, items.length - 1)}"]`);
    const focusTarget =
      row?.querySelector(`[data-quantity="${change}"]:enabled`) ??
      row?.querySelector('[data-quantity]:enabled') ??
      document.querySelector('.cart-continue');
    focusTarget.focus({ preventScroll: true });
  });
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    items = readCart();
    renderCart();
  });
  window.addEventListener('storage', (event) => {
    if (event.key !== cartStorageKey && event.key !== null) return;
    items = readCart();
    renderCart();
  });
  document.querySelector('[data-checkout]').addEventListener('click', () => {
    showNotice('Оформление заказа', 'Это демонстрационная корзина. Приём заказов и оплата не подключены.');
  });
  renderCart();
}

document.getElementById('newsletter-form')?.addEventListener('submit', (event) => {
  event.preventDefault();
  showNotice('Рассылка stsetsss', 'Подписка пока недоступна. Ваш адрес не был отправлен.');
});

document.querySelector('.custom-cta')?.addEventListener('click', () => {
  showNotice('Индивидуальный дизайн', 'Приём заявок на индивидуальный дизайн пока недоступен.');
});

const scrollStorageKey = 'stsetsss-reload-scroll';
window.addEventListener('pagehide', () => {
  try {
    sessionStorage.setItem(
      scrollStorageKey,
      JSON.stringify({
        url: location.href,
        x: window.scrollX,
        y: window.scrollY,
      }),
    );
  } catch {}
});

if (performance.getEntriesByType('navigation')[0]?.type === 'reload') {
  try {
    const position = JSON.parse(sessionStorage.getItem(scrollStorageKey));
    if (position?.url === location.href && Number.isFinite(position.x) && Number.isFinite(position.y)) {
      history.scrollRestoration = 'manual';
      window.scrollTo({ left: position.x, top: position.y, behavior: 'instant' });
      window.addEventListener(
        'pageshow',
        () => {
          history.scrollRestoration = 'auto';
        },
        { once: true },
      );
    }
  } catch {}
}

const catalogSeeAll = document.querySelector('.catalog-see-all');
if (catalogSeeAll) {
  const catalog = catalogSeeAll.closest('main');
  const grid = document.getElementById(catalogSeeAll.getAttribute('aria-controls'));
  catalog.setAttribute('data-catalog-preview', '');
  catalogSeeAll.addEventListener('click', () => {
    catalog.removeAttribute('data-catalog-preview');
    grid.children[2].focus();
  });
}
