import { needsConfiguration, orderName, productsById } from '../data/menu';
import { addToCart, initializeCart, openConfigurator } from '../stores/cartStore';

const catalog = document.querySelector<HTMLElement>('[data-menu-catalog]')!;
const search = document.querySelector<HTMLInputElement>('[data-menu-search]')!;
const sections = [...catalog.querySelectorAll<HTMLElement>('[data-menu-section]')];
const categoryBar = document.querySelector<HTMLElement>('[data-category-bar]')!;
const nav = document.querySelector<HTMLElement>('#categories')!;
const links = [...nav.querySelectorAll<HTMLAnchorElement>('[data-category-link]')];
const next = document.querySelector<HTMLButtonElement>('[data-category-next]')!;
const feedback = document.querySelector<HTMLElement>('#cart-feedback')!;

initializeCart();
search.disabled = false;
catalog.querySelectorAll<HTMLButtonElement>('[data-product-id]').forEach((button) => {
  const product = productsById.get(button.dataset.productId ?? '');
  button.disabled = product?.available === false;
});

let feedbackTimer: number | undefined;
catalog.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest<HTMLButtonElement>('[data-product-id]');
  if (!button) return;
  const product = productsById.get(button.dataset.productId ?? '');
  if (!product) return;
  if (needsConfiguration(product)) {
    openConfigurator(product.id, button);
  } else if (addToCart({ productId: product.id, quantity: 1 })) {
    feedback.textContent = '';
    window.clearTimeout(feedbackTimer);
    feedbackTimer = window.setTimeout(() => {
      feedback.textContent = `${orderName(product)} agregado al pedido.`;
    }, 50);
    button.animate?.([{ transform: 'scale(.9)' }, { transform: 'scale(1)' }], {
      duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160,
    });
  }
});

const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

function updateNext() {
  const lastPosition = nav.scrollWidth - nav.clientWidth;
  next.hidden = lastPosition < 3;
  const atEnd = nav.scrollLeft >= lastPosition - 2;
  next.dataset.direction = atEnd ? 'back' : 'next';
  next.setAttribute('aria-label', atEnd ? 'Volver a las primeras categorías' : 'Ver más categorías');
}

function setActive(active: string) {
  const current = links.find((link) => link.dataset.categoryLink === active);
  if (!current || current.hasAttribute('aria-current')) return;
  links.forEach((link) => link.removeAttribute('aria-current'));
  current.setAttribute('aria-current', 'location');
  const left = current.offsetLeft;
  const right = left + current.offsetWidth;
  if (left < nav.scrollLeft || right > nav.scrollLeft + nav.clientWidth) {
    nav.scrollLeft = left - 12;
  }
}

function updateActive() {
  const visible = sections.filter((section) => !section.hidden);
  if (!visible.length) return;
  const targetLine = categoryBar.getBoundingClientRect().bottom + 38;
  let active = visible[0]!.id;
  for (const section of visible) {
    if (section.getBoundingClientRect().top > targetLine) break;
    active = section.id;
  }
  setActive(active);
}

function filterCatalog() {
  const terms = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
  let resultCount = 0;
  for (const section of sections) {
    let categoryCount = 0;
    const categoryName = section.dataset.categoryName ?? '';
    for (const group of section.querySelectorAll<HTMLElement>('[data-menu-group]')) {
      let groupCount = 0;
      for (const card of group.querySelectorAll<HTMLElement>('[data-product-card]')) {
        const haystack = normalize(`${categoryName} ${card.dataset.search ?? ''}`);
        card.hidden = !terms.every((term) => haystack.includes(term));
        if (!card.hidden) groupCount += 1;
      }
      group.hidden = groupCount === 0;
      categoryCount += groupCount;
    }
    section.hidden = categoryCount === 0;
    const link = links.find((entry) => entry.dataset.categoryLink === section.id);
    if (link) link.hidden = section.hidden;
    resultCount += categoryCount;
  }
  catalog.querySelector<HTMLElement>('[data-empty-results]')!.hidden = resultCount > 0;
  catalog.querySelector<HTMLElement>('[data-search-status]')!.textContent = terms.length
    ? `${resultCount} ${resultCount === 1 ? 'plato encontrado' : 'platos encontrados'}`
    : '';
  categoryBar.hidden = resultCount === 0;
  updateNext();
  updateActive();
}

search.addEventListener('input', filterCatalog);
catalog.querySelector('[data-clear-search]')?.addEventListener('click', () => {
  search.value = '';
  filterCatalog();
  search.focus();
});

nav.addEventListener('scroll', updateNext, { passive: true });
new ResizeObserver(updateNext).observe(nav);
next.addEventListener('click', () => {
  nav.scrollBy({
    left: nav.clientWidth * (next.dataset.direction === 'back' ? -0.7 : 0.7),
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  });
});
let pendingFrame = false;
window.addEventListener('scroll', () => {
  if (pendingFrame || categoryBar.hidden) return;
  pendingFrame = true;
  requestAnimationFrame(() => {
    updateActive();
    pendingFrame = false;
  });
}, { passive: true });

filterCatalog();
