import { business } from '../data/business';
import { orderName, productsById, soles } from '../data/menu';
import type { CartItem, OrderMeta } from '../stores/cartStore';

export function itemDetails(item: CartItem) {
  const product = productsById.get(item.productId);
  const options = (product?.optionGroups ?? []).flatMap((group) =>
    group.choices.filter(({ id }) => item.selectedOptions[group.id]?.includes(id)).map(({ label }) => label),
  );
  const extras = item.additionals.flatMap((id) => {
    const extra = productsById.get(id);
    return extra ? [extra.name] : [];
  });
  return { options, extras };
}

export function makeWhatsAppUrl(items: CartItem[], meta: OrderMeta, total: number) {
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

  for (const item of items) {
    const product = productsById.get(item.productId);
    if (!product) continue;
    const { options, extras } = itemDetails(item);
    lines.push(`• ${item.quantity} × ${orderName(product)} — ${soles(item.unitPrice * item.quantity)}`);
    if (options.length) lines.push(`  Opciones: ${options.join(', ')}`);
    if (extras.length) lines.push(`  Adicionales: ${extras.join(', ')}`);
    if (item.note) lines.push(`  Nota: ${item.note}`);
  }
  lines.push('', `Total de productos: ${soles(total)}`);
  if (meta.mode === 'delivery') lines.push('Por favor, confírmenme el costo del delivery.');
  return `${business.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`;
}
