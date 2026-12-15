import { atom, computed } from 'nanostores';
import { additionals as availableExtras, orderName, productsById } from '../data/menu';

export type SelectedOptions = Record<string, string[]>;
export type SelectedOption = {
  groupId: string;
  groupLabel: string;
  optionId: string;
  label: string;
  priceDelta: number | null;
};
export type OrderMeta = {
  customerName: string;
  mode: 'delivery' | 'recojo';
  address: string;
  reference: string;
  paymentMethod: 'yape' | 'efectivo';
};
export type CartItem = {
  lineId: string;
  productId: string;
  name: string;
  basePrice: number | null;
  unitPrice: number | null;
  quantity: number;
  selections: SelectedOption[];
  note: string;
};
type CartDraft = Omit<CartItem, 'lineId'>;
type CartInput = Pick<CartItem, 'productId' | 'quantity'> & {
  selectedOptions?: SelectedOptions;
  note?: string;
};
type DrawerState =
  | { mode: 'cart'; trigger: HTMLElement | null }
  | { mode: 'product'; productId: string; trigger: HTMLElement }
  | { mode: 'edit'; lineId: string; trigger: HTMLElement | null }
  | null;

export const extrasGroupId = 'adicionales';
const storageKey = 'esquina_cart_v3';
const previousStorageKey = 'esquina_cart_v2';
const legacyStorageKey = 'esquina_cart_v1';
const emptyMeta: OrderMeta = {
  customerName: '', mode: 'delivery', address: '', reference: '', paymentMethod: 'yape',
};

export const $cartItems = atom<CartItem[]>([]);
export const $orderMeta = atom<OrderMeta>(emptyMeta);
export const $drawerState = atom<DrawerState>(null);
export const $total = computed($cartItems, (items) => {
  const prices = items.flatMap(({ unitPrice, quantity }) => unitPrice === null ? [] : [Math.round(unitPrice * 100) * quantity]);
  return prices.length ? prices.reduce((total, price) => total + price, 0) / 100 : null;
});
export function hasQuotedPrice(item: CartItem) {
  return item.unitPrice === null || item.selections.some(({ priceDelta }) => priceDelta === null);
}

export const $hasQuotes = computed($cartItems, (items) => items.some(hasQuotedPrice));
export const $count = computed($cartItems, (items) => items.reduce((count, { quantity }) => count + quantity, 0));

function createLineId(usedIds: ReadonlySet<string>) {
  let lineId: string;
  do {
    lineId = globalThis.crypto?.randomUUID?.() ??
      `line_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  } while (usedIds.has(lineId));
  return lineId;
}

function makeSnapshot(item: Omit<CartDraft, 'unitPrice'>): CartDraft {
  const unitPrice = item.basePrice === null ? null : (
    Math.round(item.basePrice * 100) +
    item.selections.reduce((sum, { priceDelta }) => priceDelta === null ? sum : sum + Math.round(priceDelta * 100), 0)
  ) / 100;
  return { ...item, unitPrice };
}

export function makeCartDraft({ productId, quantity, selectedOptions = {}, note = '' }: CartInput): CartDraft | null {
  const product = productsById.get(productId);
  if (!product || product.available === false || !Number.isSafeInteger(quantity) || quantity < 1) return null;

  const selections: SelectedOption[] = [];
  for (const group of product.optionGroups ?? []) {
    const ids = selectedOptions[group.id];
    const choices = group.choices.filter(({ id }) => Array.isArray(ids) && ids.includes(id));
    if ((group.required && !choices.length) || (group.type !== 'multiple' && choices.length > 1)) return null;
    for (const choice of choices) {
      selections.push({
        groupId: group.id, groupLabel: group.label, optionId: choice.id,
        label: choice.label, priceDelta: choice.priceDelta,
      });
    }
  }

  const extraIds = selectedOptions[extrasGroupId];
  if (product.allowAdditionals && Array.isArray(extraIds)) {
    for (const extra of availableExtras) {
      if (!extraIds.includes(extra.id)) continue;
      selections.push({
        groupId: extrasGroupId, groupLabel: 'Adicionales', optionId: extra.id,
        label: extra.name, priceDelta: extra.price,
      });
    }
  }

  return makeSnapshot({
    productId, name: orderName(product), basePrice: product.price, quantity, selections,
    note: note.trim().slice(0, 160),
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPrice(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(Math.round(value * 100));
}

function isSelection(value: unknown): value is SelectedOption {
  return isRecord(value) && typeof value.groupId === 'string' && typeof value.groupLabel === 'string' &&
    typeof value.optionId === 'string' && typeof value.label === 'string' &&
    (value.priceDelta === null || isPrice(value.priceDelta));
}

function restoreItem(item: unknown, legacy: boolean): CartDraft | null {
  if (!isRecord(item) || typeof item.productId !== 'string' || typeof item.quantity !== 'number' ||
    !Number.isSafeInteger(item.quantity) || item.quantity < 1) return null;

  const { productId, quantity } = item;
  const note = typeof item.note === 'string' ? item.note.trim().slice(0, 160) : '';
  if (!legacy) {
    if (typeof item.name !== 'string' || (item.basePrice !== null && !isPrice(item.basePrice)) ||
      !Array.isArray(item.selections) || !item.selections.every(isSelection)) return null;
    const unique = new Map(item.selections.map((option) => [JSON.stringify([option.groupId, option.optionId]), option]));
    const selections = [...unique.values()].map((option) =>
      option.groupId === extrasGroupId && productsById.get(option.optionId)?.price === null
        ? { ...option, priceDelta: null }
        : option,
    );
    if (productId === 'enchiladas-clasica' && !selections.some(({ groupId }) => groupId === 'proteina')) {
      selections.unshift({
        groupId: 'proteina', groupLabel: 'Elige 1 proteína', optionId: 'deshilachado',
        label: 'Pollo deshilachado', priceDelta: 0,
      });
    }
    const basePrice = productsById.get(productId)?.price === null ? null : item.basePrice;
    return makeSnapshot({ productId, quantity, note, name: item.name, basePrice, selections });
  }

  const product = productsById.get(productId);
  if (!product) return null;
  const selectedOptions: SelectedOptions = {};
  if (isRecord(item.selectedOptions)) {
    for (const [groupId, ids] of Object.entries(item.selectedOptions)) {
      if (Array.isArray(ids)) selectedOptions[groupId] = ids.filter((id) => typeof id === 'string');
    }
  }
  if (Array.isArray(item.additionals)) {
    selectedOptions[extrasGroupId] = item.additionals.filter((id) => typeof id === 'string');
  }
  // Antes, los tequeños eran de queso y algunas parrillas no tenían selector.
  if (product.categoryId === 'tequenos') selectedOptions.relleno ??= ['queso'];
  if (productId === 'enchiladas-clasica') selectedOptions.proteina ??= ['deshilachado'];
  if ((product.categoryId === 'pollo-parrilla' || product.categoryId === 'parrillas-anticuchos') &&
    product.optionGroups?.some(({ id }) => id === 'papas')) {
    selectedOptions.papas ??= ['fritas'];
  }
  if (selectedOptions.acompanamiento?.includes('con') || selectedOptions.guarnicion?.includes('arroz')) {
    selectedOptions.arroz ??= ['arroz'];
  }
  return makeCartDraft({ productId, quantity, note, selectedOptions });
}

function parseCart(raw: string | null, legacy = false): CartItem[] {
  try {
    const items: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(items)) return [];
    const restored: CartItem[] = [];
    const usedIds = new Set<string>();
    for (const item of items) {
      const draft = restoreItem(item, legacy);
      if (!draft) continue;
      const savedId = isRecord(item) && typeof item.lineId === 'string' ? item.lineId : '';
      const lineId = savedId && !usedIds.has(savedId) ? savedId : createLineId(usedIds);
      usedIds.add(lineId);
      restored.push({ ...draft, lineId });
    }
    return restored;
  } catch {
    return [];
  }
}

function persistCart(items: readonly CartItem[]) {
  try { window.localStorage.setItem(storageKey, JSON.stringify(items)); } catch {}
}

let initialized = false;
export function initializeCart() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  try {
    const storage = window.localStorage;
    const stored = storage.getItem(storageKey);
    const previous = stored === null ? storage.getItem(previousStorageKey) : null;
    const legacy = stored === null && previous === null ? storage.getItem(legacyStorageKey) : null;
    const items = parseCart(stored ?? previous ?? legacy, legacy !== null);
    $cartItems.set(items);
    if (previous !== null || legacy !== null) persistCart(items);
  } catch {}

  let receivingUpdate = false;
  $cartItems.listen((items) => {
    if (!receivingUpdate) persistCart(items);
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== storageKey && event.key !== null) return;
    receivingUpdate = true;
    $cartItems.set(parseCart(event.newValue));
    receivingUpdate = false;
  });
}

export function addCartDrafts(drafts: readonly CartDraft[]) {
  if (drafts.length === 0) return [];
  initializeCart();
  const items = $cartItems.get();
  const usedIds = new Set(items.map(({ lineId }) => lineId));
  const added = drafts.map((draft) => {
    const lineId = createLineId(usedIds);
    usedIds.add(lineId);
    return { ...draft, lineId };
  });
  $cartItems.set([...items, ...added]);
  return added;
}

export function addToCart(input: CartInput) {
  const draft = makeCartDraft(input);
  if (!draft) return false;
  addCartDrafts([draft]);
  return true;
}

export function editCartItem(lineId: string, input: CartInput) {
  const items = $cartItems.get();
  const original = items.find((item) => item.lineId === lineId);
  if (!original || original.productId !== input.productId) return false;
  const draft = makeCartDraft(input);
  if (!draft) return false;
  $cartItems.set(items.map((item) => item === original ? { ...draft, lineId } : item));
  return true;
}

export function changeCartQuantity(lineId: string, change: number) {
  $cartItems.set($cartItems.get().flatMap((item) => {
    if (item.lineId !== lineId) return [item];
    const quantity = item.quantity + change;
    if (quantity <= 0) return [];
    return [Number.isSafeInteger(quantity) ? { ...item, quantity } : item];
  }));
}

export function removeCartItem(lineId: string) {
  $cartItems.set($cartItems.get().filter((item) => item.lineId !== lineId));
}

export function clearCart() {
  $cartItems.set([]);
  $orderMeta.set(emptyMeta);
}

export function openConfigurator(productId: string, trigger: HTMLElement) {
  $drawerState.set({ mode: 'product', productId, trigger });
}
