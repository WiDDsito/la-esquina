import { Minus, Plus } from 'lucide-react';

interface Props {
  name: string;
  quantity: number;
  onChange: (delta: number) => void;
  minimum?: number;
}

export function QuantityControl({ name, quantity, onChange, minimum = 1 }: Props) {
  return (
    <div className="quantity-control" role="group" aria-label={`Cantidad de ${name}`}>
      <button type="button" aria-label={`Quitar una unidad de ${name}`} disabled={quantity <= minimum} onClick={() => onChange(-1)}><Minus size={16} aria-hidden="true" /></button>
      <span aria-live="polite">{quantity}</span>
      <button type="button" aria-label={`Añadir una unidad de ${name}`} onClick={() => onChange(1)}><Plus size={16} aria-hidden="true" /></button>
    </div>
  );
}
