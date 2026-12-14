import { needsConfiguration, orderName, productsById } from '../data/menu';
import { addToCart, initializeCart, openConfigurator } from '../stores/cartStore';

const catalog = document.querySelector<HTMLElement>('[data-menu-catalog]')!;
const search = document.querySelector<HTMLInputElement>('[data-menu-search]')!;
const bar = document.querySelector<HTMLElement>('[data-category-bar]')!;
const lineLinks = [...bar.querySelectorAll<HTMLAnchorElement>('[data-menu-line-link]')];
const nav = document.querySelector<HTMLElement>('#categories')!;
const links = [...nav.querySelectorAll<HTMLAnchorElement>('[data-category-link]')];
const next = document.querySelector<HTMLButtonElement>('[data-category-next]')!;
const feedback = document.querySelector<HTMLElement>('#cart-feedback')!;
const resultStatus = catalog.querySelector<HTMLElement>('[data-search-status]')!;
const emptyResults = catalog.querySelector<HTMLElement>('[data-empty-results]')!;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const all = 'todo';
const normalize = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
const lines = [...catalog.querySelectorAll<HTMLElement>('[data-menu-line]')];
const sections = [...catalog.querySelectorAll<HTMLElement>('[data-menu-section]')].map((element) => ({
  element,
  line: element.closest<HTMLElement>('[data-menu-line]')!.id,
  groups: [...element.querySelectorAll<HTMLElement>('[data-menu-group]')].map((group) => ({
    element: group,
    cards: [...group.querySelectorAll<HTMLElement>('[data-product-card]')].map((card) => ({
      element: card,
      text: normalize(`${element.dataset.categoryName ?? ''} ${card.dataset.search ?? ''}`),
    })),
  })),
}));
const defaultLine = lines[0].id;

function selectionFromHash() {
  const hash = window.location.hash.slice(1);
  const section = sections.find(({ element }) => element.id === hash);
  if (section) return { line: section.line, category: section.element.id };
  const line = lines.find(({ id }) => id === hash);
  if (line || ['', 'todo', 'carta'].includes(hash)) {
    return { line: line?.id ?? defaultLine, category: all };
  }
}

let selection = selectionFromHash() ?? { line: defaultLine, category: all };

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

function updateNavigation(searching: boolean) {
  for (const link of lineLinks) {
    if (!searching && link.dataset.menuLineLink === selection.line) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }

  for (const link of links) {
    link.hidden = Boolean(link.dataset.line && link.dataset.line !== selection.line);
    if (link.dataset.categoryLink === all) link.href = `#${selection.line}`;
    if (!searching && link.dataset.categoryLink === selection.category) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  updateNext();

  const current = links.find((link) => link.hasAttribute('aria-current'));
  if (!current) return;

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

  const visibleLines = new Set<string>();
  for (const section of sections) {
    const included = searching || (section.line === selection.line &&
      (selection.category === all || selection.category === section.element.id));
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
    if (categoryCount > 0) visibleLines.add(section.line);
    resultCount += categoryCount;
  }

  for (const line of lines) line.hidden = !visibleLines.has(line.id);

  emptyResults.hidden = resultCount > 0;
  resultStatus.textContent = searching
    ? `${resultCount} ${resultCount === 1 ? 'plato encontrado' : 'platos encontrados'}`
    : '';
  // La búsqueda no cambia la categoría guardada. Al borrarla se vuelve a esa vista.
  updateNavigation(searching);
}

search.addEventListener('input', () => filterCatalog(search.value === ''));
catalog.querySelector('[data-clear-search]')?.addEventListener('click', () => {
  search.value = '';
  filterCatalog(true);
  search.focus();
});

bar.addEventListener('click', (event) => {
  if (!(event.target instanceof Element) || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest<HTMLAnchorElement>('[data-category-link], [data-menu-line-link]');
  if (!link) return;
  event.preventDefault();

  const changed = window.location.hash !== link.hash || Boolean(search.value);
  if (window.location.hash !== link.hash) history.pushState(null, '', link.hash);
  selection = selectionFromHash() ?? selection;
  search.value = '';
  filterCatalog(changed);
  document.getElementById(link.hash.slice(1))?.scrollIntoView({ behavior: 'instant', block: 'start' });
});

window.addEventListener('hashchange', () => {
  const nextSelection = selectionFromHash();
  if (!nextSelection) return;
  selection = nextSelection;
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
