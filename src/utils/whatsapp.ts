import { business } from '../data/business';
import { orderName, selectedOptionLabels, soles, type Product } from '../data/menu';
import { hasQuotedPrice, type CartItem, type OrderMeta, type SelectedOption, type SelectedOptions } from '../stores/cartStore';

export function formatSelection({ label, priceDelta }: SelectedOption) {
  if (priceDelta === null) return `${label} (precio a consultar)`;
  if (priceDelta === 0) return label;
  const sign = priceDelta > 0 ? '+' : '−';
  return `${label} (${sign}${soles(Math.abs(priceDelta))})`;
}

export function makePriceInquiryUrl(product: Product, quantity: number, selected: SelectedOptions, note: string) {
  const options = selectedOptionLabels(product, selected);
  const lines = [`¡Hola, ${business.name}! Quisiera consultar el precio de ${quantity} × ${orderName(product)}.`];
  if (options.length) lines.push(`Opciones: ${options.join(', ')}`);
  if (note.trim()) lines.push(`Nota: ${note.trim()}`);
  return `${business.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function makeWhatsAppUrl(items: CartItem[], meta: OrderMeta, total: number | null) {
  const lines = [
    `¡Hola, ${business.name}! Quiero hacer un pedido.`, '',
    `Nombre: ${meta.customerName.trim()}`,
    `Modalidad: ${meta.mode === 'delivery' ? 'Delivery a domicilio' : 'Recojo en local'}`,
  ];
  if (meta.mode === 'delivery') {
    lines.push(`Dirección: ${meta.address.trim()}`);
    if (meta.reference.trim()) lines.push(`Referencia: ${meta.reference.trim()}`);
  }
  lines.push(`Pago: ${meta.paymentMethod === 'yape' ? 'Yape' : 'Efectivo'}`, '', 'Pedido:');

  for (const [index, item] of items.entries()) {
    const price = item.unitPrice === null ? 'Precio a consultar' : soles(item.unitPrice * item.quantity);
    lines.push(`${index + 1}) ${item.quantity} × ${item.name} — ${price}`);
    if (item.selections.length) lines.push(`   • ${item.selections.map(formatSelection).join(', ')}`);
    if (item.note) lines.push(`   • Nota: ${item.note}`);
    if (!item.selections.length && !item.note && item.unitPrice !== null) lines.push('   • Sin extras');
  }

  const hasQuotes = items.some(hasQuotedPrice);
  if (total !== null) {
    const label = hasQuotes ? 'Subtotal referencial (sin productos por consultar)' : 'Total de productos';
    lines.push('', `${label}: ${soles(total)}`);
  } else if (hasQuotes) {
    lines.push('', 'Por favor, confírmenme el precio de los productos por consultar.');
  }
  if (meta.mode === 'delivery') lines.push('Por favor, confírmenme el costo del delivery.');
  return `${business.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
}
