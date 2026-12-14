import { useEffect, useRef } from 'react';
import { useStore } from '@nanostores/react';
import { ShoppingBag, X } from 'lucide-react';
import { Drawer } from 'vaul';
import { orderName, productsById, soles } from '../../data/menu';
import { $cartItems, $drawerState, $hasQuotes, $total, changeCartQuantity, removeCartItem } from '../../stores/cartStore';
import { formatSelection } from '../../utils/whatsapp';
import { ProductConfigurator } from './ProductConfigurator';
import { CheckoutForm } from './CheckoutForm';
import { QuantityControl } from './QuantityControl';

export function OrderDrawer() {
  const state = useStore($drawerState);
  const items = useStore($cartItems);
  const total = useStore($total);
  const hasQuotes = useStore($hasQuotes);
  const editing = state?.mode === 'edit' ? items.find(({ lineId }) => lineId === state.lineId) : undefined;
  const productId = state?.mode === 'product' ? state.productId : editing?.productId;
  const product = productId ? productsById.get(productId) : undefined;
  const origin = useRef<HTMLElement | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!state || !closeButton.current) return;
    origin.current = state.trigger;
    closeButton.current.focus();
  }, [state]);

  const close = () => $drawerState.set(null);
  const returnToCart = () => $drawerState.set({ mode: 'cart', trigger: state?.trigger ?? null });

  return (
    <Drawer.Root open={state !== null} onOpenChange={(open) => { if (!open) close(); }} autoFocus={false} handleOnly>
      <Drawer.Portal>
        <Drawer.Overlay className="drawer-overlay" />
        <Drawer.Content className="drawer-content" onCloseAutoFocus={(event) => {
          event.preventDefault();
          origin.current?.focus();
          origin.current = null;
        }}>
          <Drawer.Handle className="drawer-handle" />
          <header className="drawer-header">
            <div>
              <Drawer.Title>{product ? orderName(product) : 'Mi pedido'}</Drawer.Title>
              <Drawer.Description>{product ? (product.description ?? (product.price === null ? 'Elige tus opciones para consultar el precio.' : 'Elige cómo quieres tu plato.')) : 'Revisa tus platos y prepara tu pedido.'}</Drawer.Description>
            </div>
            <Drawer.Close ref={closeButton} className="icon-button" aria-label="Cerrar pedido"><X size={22} aria-hidden="true" /></Drawer.Close>
          </header>
          <div className="drawer-body">
            {product ? (
              <>
                {editing && <button type="button" className="button button-outline cart-back" onClick={returnToCart}>Volver a mi pedido</button>}
                <ProductConfigurator key={editing?.lineId ?? product.id} product={product} item={editing} onSaved={returnToCart} />
              </>
            ) : (
              items.length > 0 ? (
                <>
                  <ul className="cart-list" role="list">
                    {items.map((item, index) => {
                      const options = item.selections.map(formatSelection);
                      const description = [`fila ${index + 1}`, item.name, ...options, item.note].filter(Boolean).join(', ');
                      const editable = productsById.has(item.productId) && productsById.get(item.productId)?.available !== false;
                      return (
                        <li key={item.lineId} className="cart-item">
                          <div>
                            <div className="cart-item-heading">
                              <strong>{item.name}</strong>
                              <span className="price">{item.unitPrice === null ? 'Precio a consultar' : soles(item.unitPrice * item.quantity)}</span>
                            </div>
                            {options.length > 0 && <p>{options.join(' · ')}</p>}
                            {item.note && <p>Nota: {item.note}</p>}
                          </div>
                          <QuantityControl name={description} quantity={item.quantity} minimum={0} onChange={(delta) => {
                            if (delta < 0 && item.quantity === 1) closeButton.current?.focus();
                            changeCartQuantity(item.lineId, delta);
                          }} />
                          <div className="cart-item-actions">
                            {editable && <button type="button" aria-label={`Editar ${description}`} onClick={() =>
                              $drawerState.set({ mode: 'edit', lineId: item.lineId, trigger: state?.trigger ?? null })
                            }>Editar</button>}
                            <button type="button" aria-label={`Eliminar ${description}`} onClick={() => {
                              closeButton.current?.focus();
                              removeCartItem(item.lineId);
                            }}>Eliminar</button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                  <div className="cart-summary">
                    {total !== null && (
                      <p className="cart-total"><strong>{hasQuotes ? 'Subtotal referencial' : 'Total de productos'}</strong><span className="price">{soles(total)}</span></p>
                    )}
                    {hasQuotes && <p className="cart-quotes">{total !== null ? '+ productos por consultar' : 'Productos por consultar'}</p>}
                  </div>
                  <CheckoutForm />
                </>
              ) : (
                <div className="empty-cart">
                  <ShoppingBag size={32} aria-hidden="true" />
                  <p>Tu pedido está vacío.</p>
                  <Drawer.Close className="button button-outline">Volver a la carta</Drawer.Close>
                </div>
              )
            )}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
