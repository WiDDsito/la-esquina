import { useStore } from '@nanostores/react';
import { useState, type SubmitEvent } from 'react';
import { ArrowUpRight, Bike, ShoppingBag } from 'lucide-react';
import { business } from '../../data/business';
import { $cartItems, $orderMeta, $total, clearCart, type OrderMeta } from '../../stores/cartStore';
import { makeWhatsAppUrl } from '../../utils/whatsapp';

export function CheckoutForm() {
  const items = useStore($cartItems);
  const meta = useStore($orderMeta);
  const total = useStore($total);
  const [prepared, setPrepared] = useState<typeof items | null>(null);

  function setField<K extends keyof OrderMeta>(key: K, value: OrderMeta[K]) {
    $orderMeta.set({ ...$orderMeta.get(), [key]: value });
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!items.length) return;
    const form = event.currentTarget;
    for (const field of ['customerName', ...(meta.mode === 'delivery' ? ['address'] : [])] as const) {
      const input = form.elements.namedItem(field) as HTMLInputElement;
      if (!input.value.trim()) {
        input.setCustomValidity('Completa este campo para continuar.');
        input.reportValidity();
        return;
      }
    }
    window.open(makeWhatsAppUrl(items, meta, total), '_blank', 'noopener,noreferrer');
    setPrepared(items);
  }

  return (
    <form onSubmit={submit} className="drawer-form checkout-form">
      <h3>Datos del pedido</h3>
      <fieldset className="checkout-options">
        <legend>Modalidad</legend>
        <div>
          <label><input type="radio" name="mode" value="delivery" checked={meta.mode === 'delivery'} onChange={() => setField('mode', 'delivery')} /><Bike size={17} aria-hidden="true" /> Delivery</label>
          <label><input type="radio" name="mode" value="recojo" checked={meta.mode === 'recojo'} onChange={() => setField('mode', 'recojo')} /><ShoppingBag size={17} aria-hidden="true" /> Recojo en local</label>
        </div>
      </fieldset>
      <label className="form-field">Nombre
        <input name="customerName" required maxLength={80} autoComplete="name" value={meta.customerName} onChange={(event) => {
          event.target.setCustomValidity('');
          setField('customerName', event.target.value);
        }} />
      </label>
      {meta.mode === 'delivery' ? (
        <>
          <label className="form-field">Dirección
            <input name="address" required maxLength={160} autoComplete="street-address" value={meta.address} onChange={(event) => {
              event.target.setCustomValidity('');
              setField('address', event.target.value);
            }} />
          </label>
          <label className="form-field">Referencia <small>Opcional</small>
            <input name="reference" maxLength={160} value={meta.reference} onChange={(event) => setField('reference', event.target.value)} />
          </label>
        </>
      ) : <p className="checkout-note">{business.street}, {business.neighborhood}</p>}
      <fieldset className="checkout-options">
        <legend>Medio de pago</legend>
        <div>
          <label><input type="radio" name="payment" value="yape" checked={meta.paymentMethod === 'yape'} onChange={() => setField('paymentMethod', 'yape')} /> Yape</label>
          <label><input type="radio" name="payment" value="efectivo" checked={meta.paymentMethod === 'efectivo'} onChange={() => setField('paymentMethod', 'efectivo')} /> Efectivo</label>
        </div>
      </fieldset>
      {meta.mode === 'delivery' && <p className="checkout-note">El local confirma el costo del delivery por WhatsApp.</p>}
      <button type="submit" className="button button-primary checkout-submit">
        Abrir pedido en WhatsApp <ArrowUpRight size={18} aria-hidden="true" />
      </button>
      {prepared === items && (
        <div className="checkout-sent">
          <p role="status">Envía el mensaje en WhatsApp. Si ya lo enviaste, puedes vaciar el pedido.</p>
          <button type="button" className="button button-outline" onClick={clearCart}>Vaciar pedido</button>
        </div>
      )}
    </form>
  );
}
