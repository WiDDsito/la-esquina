import { useStore } from '@nanostores/react';
import { useEffect, useState } from 'react';
import { $count, $drawerState, $hasQuotes, $total, initializeCart } from '../../stores/cartStore';
import { FloatingCartButton } from './FloatingCartButton';
import { OrderDrawer } from './OrderDrawer';
import '../../styles/cart.css';

export default function CartIsland() {
  const [mounted, setMounted] = useState(false);
  const count = useStore($count);
  const total = useStore($total);
  const hasQuotes = useStore($hasQuotes);
  const drawer = useStore($drawerState);

  useEffect(() => {
    initializeCart();
    setMounted(true);
  }, []);

  return (
    <>
      <FloatingCartButton count={mounted ? count : 0} total={total} hasQuotes={hasQuotes} open={mounted && drawer !== null} onClick={(event) => $drawerState.set({ mode: 'cart', trigger: event.currentTarget })} />
      {mounted && <OrderDrawer />}
    </>
  );
}
