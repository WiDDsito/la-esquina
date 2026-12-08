import { useState, type SubmitEvent } from 'react';
import { additionals, orderName, soles, type Product } from '../../data/menu';
import { addToCart, type SelectedOptions } from '../../stores/cartStore';
import { QuantityControl } from './QuantityControl';

export function ProductConfigurator({ product, onAdded }: { product: Product; onAdded: () => void }) {
  const [selected, setSelected] = useState<SelectedOptions>({});
  const [extras, setExtras] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState('');
  const groups = product.optionGroups ?? [];
  const missing = groups.filter((group) => group.required && !selected[group.id]?.length);
  const optionsPrice = groups.reduce((sum, group) => sum + group.choices.reduce(
    (groupSum, choice) => groupSum + (selected[group.id]?.includes(choice.id) ? choice.priceDelta : 0), 0,
  ), 0);
  const additionalPrice = additionals.reduce((sum, extra) => sum + (extras.includes(extra.id) ? extra.price : 0), 0);
  const total = (product.price + optionsPrice + additionalPrice) * quantity;

  function updateChoice(groupId: string, choiceId: string, type: 'single' | 'multiple' | 'toggle', checked: boolean) {
    setSelected((state) => {
      const previous = state[groupId] ?? [];
      const choices = type === 'single' ? [choiceId]
        : checked ? [...previous, choiceId] : previous.filter((id) => id !== choiceId);
      return { ...state, [groupId]: choices };
    });
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (missing.length > 0) return;
    if (addToCart({ productId: product.id, quantity, selectedOptions: selected, additionals: extras, note })) onAdded();
  }

  return (
    <form onSubmit={submit} className="drawer-form">
      {groups.map((group) => (
        <fieldset key={group.id} className="option-group">
          <legend>{group.label} {group.type !== 'toggle' && <small>{group.required ? 'Obligatorio' : 'Opcional'}</small>}</legend>
          {group.choices.map((choice) => (
            <label className="option-row" key={choice.id}>
              <input
                type={group.type === 'single' ? 'radio' : 'checkbox'}
                name={group.id}
                required={group.type === 'single' && group.required}
                checked={selected[group.id]?.includes(choice.id) ?? false}
                onChange={(event) => updateChoice(group.id, choice.id, group.type, event.currentTarget.checked)}
              />
              <span>{group.type === 'toggle' ? 'Sí, añadir' : choice.label}</span>
              {choice.priceDelta > 0 && <span className="price">+ {soles(choice.priceDelta)}</span>}
            </label>
          ))}
        </fieldset>
      ))}
      {product.allowAdditionals && (
        <fieldset className="option-group">
          <legend>Adicionales <small>Opcional</small></legend>
          <div className="extras-grid">
            {additionals.map((extra) => (
              <label className="option-row" key={extra.id}>
                <input
                  type="checkbox"
                  checked={extras.includes(extra.id)}
                  onChange={(event) => setExtras(event.target.checked ? [...extras, extra.id] : extras.filter((id) => id !== extra.id))}
                />
                <span>{extra.name}</span><span className="price">+ {soles(extra.price)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <label className="form-field">Nota para este plato <small>Opcional</small>
        <input type="text" maxLength={160} placeholder="Ej. Crema aparte" value={note} onChange={(event) => setNote(event.target.value)} />
      </label>
      <div className="drawer-action">
        <QuantityControl name={orderName(product)} quantity={quantity} onChange={(delta) => setQuantity(quantity + delta)} />
        <button className="button button-primary" type="submit" disabled={missing.length > 0}>
          Agregar <span>{soles(total)}</span>
        </button>
      </div>
    </form>
  );
}
