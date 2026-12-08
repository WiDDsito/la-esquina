import { useEffect, useRef } from 'react';
import { useStore } from '@nanostores/react';
import { ShoppingBag, X } from 'lucide-react';
import { Drawer } from 'vaul';
import { orderName, productsById, soles } from '../../data/menu';
import { $cartItems, $drawerState, $total, changeCartQuantity } from '../../stores/cartStore';
import { itemDetails } from '../../utils/whatsapp';
import { ProductConfigurator } from './ProductConfigurator';
import { CheckoutForm } from './CheckoutForm';
import { QuantityControl } from './QuantityControl';

export function OrderDrawer() {
  const state = useStore($drawerState);
  const items = useStore($cartItems);
  const total = useStore($total);
  const product = state?.mode === 'product' ? productsById.get(state.productId) : undefined;
  const origin = useRef<HTMLElement | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!state || !closeButton.current) return;
    origin.current = state.trigger;
    closeButton.current.focus();
  }, [state]);

  const close = () => $drawerState.set(null);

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
              <Drawer.Description>{product ? (product.description ?? 'Elige cómo quieres tu plato.') : 'Revisa tus platos y prepara tu pedido.'}</Drawer.Description>
            </div>
            <Drawer.Close ref={closeButton} className="icon-button" aria-label="Cerrar pedido"><X size={22} aria-hidden="true" /></Drawer.Close>
          </header>
          <div className="drawer-body">
            {product ? <ProductConfigurator key={product.id} product={product} onAdded={() => $drawerState.set({ mode: 'cart', trigger: state?.trigger ?? null })} /> : (
              items.length > 0 ? (
                <>
                  <ul className="cart-list" role="list">
                    {items.map((item) => {
                      const entry = productsById.get(item.productId)!;
                      const name = orderName(entry);
                      const { options, extras } = itemDetails(item);
                      return (
                        <li key={item.cartItemId} className="cart-item">
                          <div><strong>{name}</strong>
                            {options.length > 0 && <p>{options.join(' · ')}</p>}
                            {extras.length > 0 && <p>Adicionales · {extras.join(', ')}</p>}
                            {item.note && <p>Nota · {item.note}</p>}
                            <span className="price">{soles(item.unitPrice * item.quantity)}</span>
                          </div>
                          <QuantityControl name={name} quantity={item.quantity} minimum={0} onChange={(delta) => changeCartQuantity(item.cartItemId, delta)} />
                        </li>
                      );
                    })}
                  </ul>
                  <p className="cart-total"><strong>Total de productos</strong><span className="price">{soles(total)}</span></p>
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
