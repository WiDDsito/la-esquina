import { needsConfiguration, orderName, productsById } from '../data/menu';
import { addToCart, initializeCart, openConfigurator } from '../stores/cartStore';

const catalog = document.querySelector<HTMLElement>('[data-menu-catalog]')!;
const search = document.querySelector<HTMLInputElement>('[data-menu-search]')!;
const nav = document.querySelector<HTMLElement>('#categories')!;
const links = [...nav.querySelectorAll<HTMLAnchorElement>('[data-category-link]')];
const next = document.querySelector<HTMLButtonElement>('[data-category-next]')!;
const feedback = document.querySelector<HTMLElement>('#cart-feedback')!;
const resultStatus = catalog.querySelector<HTMLElement>('[data-search-status]')!;
const emptyResults = catalog.querySelector<HTMLElement>('[data-empty-results]')!;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const all = 'todo';
const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
const sections = [...catalog.querySelectorAll<HTMLElement>('[data-menu-section]')].map((element) => ({
  element,
  groups: [...element.querySelectorAll<HTMLElement>('[data-menu-group]')].map((group) => ({
    element: group,
    cards: [...group.querySelectorAll<HTMLElement>('[data-product-card]')].map((card) => ({
      element: card,
      text: normalize(`${element.dataset.categoryName ?? ''} ${card.dataset.search ?? ''}`),
    })),
  })),
}));
const defaultCategory = sections[0]?.element.id ?? all;

function categoryFromHash() {
  const hash = window.location.hash.slice(1);
  if (hash === 'todo') return all;
  if (hash === 'carta') return defaultCategory;
  return sections.find(({ element }) => element.id === hash)?.element.id;
}

let activeCategory = categoryFromHash() ?? defaultCategory;

initializeCart();
search.disabled = false;
catalog.querySelectorAll<HTMLButtonElement>('[data-product-id]').forEach((button) => {
  const product = productsById.get(button.dataset.productId ?? '');
  button.disabled = !product || product.available === false;
});

let feedbackTimer: number | undefined;
const confirmationTimers = new WeakMap<HTMLButtonElement, number>();
catalog.addEventListener('click', (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest<HTMLButtonElement>('[data-product-id]');
  if (!button) return;
  const product = productsById.get(button.dataset.productId ?? '');
  if (!product) return;
  if (needsConfiguration(product)) {
    openConfigurator(product.id, button);
  } else if (addToCart({ productId: product.id, quantity: 1 })) {
    button.classList.add('is-added');
    window.clearTimeout(confirmationTimers.get(button));
    confirmationTimers.set(button, window.setTimeout(() => button.classList.remove('is-added'), 850));

    feedback.textContent = '';
    window.clearTimeout(feedbackTimer);
    feedbackTimer = window.setTimeout(() => {
      feedback.textContent = `${orderName(product)} agregado al pedido.`;
    }, 50);
  }
});

const reveal = 'IntersectionObserver' in window
  ? new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.08, rootMargin: '0px 0px -32px 0px' })
  : undefined;

function setVisibility(element: HTMLElement, visible: boolean, replay = false) {
  const becameVisible = element.hidden && visible;
  element.hidden = !visible;
  if (becameVisible || replay) {
    element.classList.remove('is-visible');
    reveal?.unobserve(element);
  }
  if (visible && !reducedMotion.matches && !element.classList.contains('is-visible')) {
    reveal?.observe(element);
  }
}

function updateNext() {
  const lastPosition = nav.scrollWidth - nav.clientWidth;
  next.hidden = lastPosition < 3;
  const atEnd = nav.scrollLeft >= lastPosition - 2;
  next.dataset.direction = atEnd ? 'back' : 'next';
  next.setAttribute('aria-label', atEnd ? 'Ver las categorías anteriores' : 'Ver más categorías');
}

function setActive(active: string) {
  const current = links.find((link) => link.dataset.categoryLink === active);
  if (!current || current.hasAttribute('aria-current')) return;
  links.forEach((link) => link.removeAttribute('aria-current'));
  current.setAttribute('aria-current', 'location');

  const left = current.offsetLeft;
  const right = left + current.offsetWidth;
  if (left < nav.scrollLeft || right > nav.scrollLeft + nav.clientWidth - next.offsetWidth) {
    nav.scrollLeft = left - 12;
  }
}

function filterCatalog(replay = false) {
  const terms = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
  const searching = terms.length > 0;
  let resultCount = 0;

  for (const section of sections) {
    const included = searching || activeCategory === all || activeCategory === section.element.id;
    let categoryCount = 0;
    for (const group of section.groups) {
      let groupCount = 0;
      for (const card of group.cards) {
        const visible = included && terms.every((term) => card.text.includes(term));
        if (visible) {
          card.element.style.setProperty('--reveal-delay', `${Math.min(groupCount, 4) * 30}ms`);
          groupCount += 1;
        }
        setVisibility(card.element, visible, replay);
      }
      group.element.hidden = groupCount === 0;
      categoryCount += groupCount;
    }
    setVisibility(section.element, categoryCount > 0, replay);
    resultCount += categoryCount;
  }

  emptyResults.hidden = resultCount > 0;
  resultStatus.textContent = searching
    ? `${resultCount} ${resultCount === 1 ? 'plato encontrado' : 'platos encontrados'}`
    : '';
  // La búsqueda no cambia la categoría guardada. Al borrarla se vuelve a esa vista.
  setActive(searching ? all : activeCategory);
}

search.addEventListener('input', () => filterCatalog(search.value === ''));
catalog.querySelector('[data-clear-search]')?.addEventListener('click', () => {
  search.value = '';
  filterCatalog(true);
  search.focus();
});

nav.addEventListener('click', (event) => {
  if (!(event.target instanceof Element) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest<HTMLAnchorElement>('[data-category-link]');
  if (!link?.dataset.categoryLink) return;
  event.preventDefault();

  const category = link.dataset.categoryLink;
  const changed = category !== activeCategory || Boolean(search.value);
  activeCategory = category;
  search.value = '';
  if (window.location.hash !== link.hash) history.pushState(null, '', link.hash);
  filterCatalog(changed);
  document.getElementById(link.hash.slice(1))?.scrollIntoView({ behavior: 'instant', block: 'start' });
});

window.addEventListener('hashchange', () => {
  const category = categoryFromHash() ?? (window.location.hash ? undefined : defaultCategory);
  if (!category) return;
  activeCategory = category;
  search.value = '';
  filterCatalog(true);
});

nav.addEventListener('scroll', updateNext, { passive: true });
new ResizeObserver(updateNext).observe(nav);
next.addEventListener('click', () => {
  nav.scrollBy({
    left: nav.clientWidth * (next.dataset.direction === 'back' ? -0.7 : 0.7),
    behavior: reducedMotion.matches ? 'instant' : 'smooth',
  });
});

filterCatalog();
