import { useEffect, useRef, type MouseEventHandler } from 'react';
import { ShoppingBag } from 'lucide-react';
import { soles } from '../../data/menu';

export function FloatingCartButton({ count, total, hasQuotes, open, onClick }: {
  count: number; total: number | null; hasQuotes: boolean; open: boolean; onClick: MouseEventHandler<HTMLButtonElement>;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const previousCount = useRef(count);

  useEffect(() => {
    const increased = count > previousCount.current;
    previousCount.current = count;
    if (!increased || open || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const pulse = button.current?.animate(
      [{ scale: '1' }, { scale: '1.055', offset: 0.4 }, { scale: '1' }],
      { duration: 320, easing: 'ease-out' },
    );
    return () => pulse?.cancel();
  }, [count, open]);

  const price = total === null ? 'Por consultar' : soles(total);
  const summary = [total !== null ? price : '', hasQuotes ? 'productos por consultar' : ''].filter(Boolean).join(', ');

  return (
    <button
      ref={button}
      className="floating-cart"
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label={count === 0 ? 'Mi pedido' : `Mi pedido, ${count} ${count === 1 ? 'producto' : 'productos'}${summary ? `, ${summary}` : ''}`}
      onClick={onClick}
    >
      <span className="floating-icon"><ShoppingBag size={19} aria-hidden="true" /></span>
      <span>Mi pedido</span>
      <span className="floating-count" aria-hidden="true">{count}</span>
      {count > 0 && <span className="floating-total">{price}</span>}
    </button>
  );
}
