import { atom, computed } from 'nanostores';
import { productsById } from '../data/menu';

export type SelectedOptions = Record<string, string[]>;
export type OrderMeta = {
  customerName: string;
  mode: 'delivery' | 'recojo';
  address: string;
  reference: string;
  paymentMethod: 'yape' | 'efectivo';
};
export type CartItem = {
  cartItemId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  selectedOptions: SelectedOptions;
  additionals: string[];
  note: string;
};
type CartInput = Pick<CartItem, 'productId' | 'quantity'> & Partial<Pick<CartItem, 'selectedOptions' | 'additionals' | 'note'>>;
type DrawerState =
  | { mode: 'cart'; trigger: HTMLElement | null }
  | { mode: 'product'; productId: string; trigger: HTMLElement }
  | null;

const cartKey = 'esquina_cart_v1';
const emptyMeta: OrderMeta = {
  customerName: '', mode: 'delivery', address: '', reference: '', paymentMethod: 'yape',
};

export const $cartItems = atom<CartItem[]>([]);
export const $orderMeta = atom<OrderMeta>(emptyMeta);
export const $drawerState = atom<DrawerState>(null);
export const $total = computed($cartItems, (items) =>
  items.reduce((total, item) => total + Math.round(item.unitPrice * 100) * item.quantity, 0) / 100,
);
export const $count = computed($cartItems, (items) => items.reduce((count, { quantity }) => count + quantity, 0));

function makeCartItem({ productId, quantity, selectedOptions = {}, additionals = [], note = '' }: CartInput): CartItem | null {
  const product = productsById.get(productId);
  if (!product || product.available === false || !Number.isSafeInteger(quantity) || quantity < 1) return null;
  const options: SelectedOptions = {};
  let unitCents = Math.round(product.price * 100);
  for (const group of product.optionGroups ?? []) {
    const selected = selectedOptions[group.id];
    const choices = group.choices.filter((choice) => Array.isArray(selected) && selected.includes(choice.id));
    if ((group.required && !choices.length) || (group.type !== 'multiple' && choices.length > 1)) return null;
    if (choices.length) options[group.id] = choices.map(({ id }) => id);
    unitCents += choices.reduce((sum, choice) => sum + Math.round(choice.priceDelta * 100), 0);
  }
  const extraIds = product.allowAdditionals && Array.isArray(additionals)
    ? [...new Set(additionals)].filter((id) => productsById.get(id)?.categoryId === 'adicionales').sort()
    : [];
  for (const id of extraIds) unitCents += Math.round(productsById.get(id)!.price * 100);
  const cleanNote = typeof note === 'string' ? note.trim().slice(0, 160) : '';
  return {
    cartItemId: JSON.stringify([productId, options, extraIds, cleanNote]),
    productId, quantity, unitPrice: unitCents / 100, selectedOptions: options,
    additionals: extraIds, note: cleanNote,
  };
}

function parseCart(raw: string | null): CartItem[] {
  try {
    const items: unknown = JSON.parse(raw ?? '[]');
    if (!Array.isArray(items)) return [];
    return items.flatMap((item) => {
      if (!item || typeof item !== 'object') return [];
      const normalized = makeCartItem({ ...item, selectedOptions: item.selectedOptions ?? {} });
      return normalized ? [normalized] : [];
    });
  } catch {
    return [];
  }
}

let initialized = false;
export function initializeCart() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  try { $cartItems.set(parseCart(window.localStorage.getItem(cartKey))); } catch {}

  let receivingUpdate = false;
  $cartItems.listen((items) => {
    if (receivingUpdate) return;
    try { window.localStorage.setItem(cartKey, JSON.stringify(items)); } catch {}
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== cartKey && event.key !== null) return;
    receivingUpdate = true;
    $cartItems.set(parseCart(event.newValue));
    receivingUpdate = false;
  });
}

export function addToCart(input: CartInput) {
  initializeCart();
  const item = makeCartItem(input);
  if (!item) return false;
  const items = $cartItems.get();
  const existing = items.find((entry) => entry.cartItemId === item.cartItemId);
  $cartItems.set(existing
    ? items.map((entry) => entry === existing ? { ...entry, quantity: entry.quantity + item.quantity } : entry)
    : [...items, item]);
  return true;
}

export function changeCartQuantity(cartItemId: string, change: number) {
  $cartItems.set($cartItems.get().flatMap((item) => {
    if (item.cartItemId !== cartItemId) return [item];
    const quantity = item.quantity + change;
    return quantity > 0 ? [{ ...item, quantity }] : [];
  }));
}

export function clearCart() {
  $cartItems.set([]);
  $orderMeta.set(emptyMeta);
}

export function openConfigurator(productId: string, trigger: HTMLElement) {
  $drawerState.set({ mode: 'product', productId, trigger });
}
