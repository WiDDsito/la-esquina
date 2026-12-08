import type { MouseEventHandler } from 'react';
import { ShoppingBag } from 'lucide-react';
import { soles } from '../../data/menu';

export function FloatingCartButton({ count, total, open, onClick }: {
  count: number; total: number; open: boolean; onClick: MouseEventHandler<HTMLButtonElement>;
}) {
  return (
    <button
      className="floating-cart"
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label={count === 0 ? 'Mi pedido' : `Mi pedido, ${count} ${count === 1 ? 'producto' : 'productos'}, ${soles(total)}`}
      onClick={onClick}
    >
      <span className="floating-icon"><ShoppingBag size={19} aria-hidden="true" /></span>
      <span>Mi pedido</span>
      <span className="floating-count" aria-hidden="true">{count}</span>
      {count > 0 && <span className="floating-total">{soles(total)}</span>}
    </button>
  );
}
