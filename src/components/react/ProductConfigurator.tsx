import { useEffect, useRef, useState, type SubmitEvent } from 'react';
import { additionals, orderName, soles, type Product } from '../../data/menu';
import { addCartDrafts, createLineId, editCartItem, extrasGroupId, makeCartDraft, type CartItem, type SelectedOptions } from '../../stores/cartStore';
import { formatSelection, makePriceInquiryUrl } from '../../utils/whatsapp';
import { QuantityControl } from './QuantityControl';

function optionsFrom(item?: CartItem) {
  const options: SelectedOptions = {};
  for (const { groupId, optionId } of item?.selections ?? []) (options[groupId] ??= []).push(optionId);
  return options;
}

export function ProductConfigurator({ product, item, onSaved }: {
  product: Product;
  item?: CartItem;
  onSaved: () => void;
}) {
  const [selected, setSelected] = useState<SelectedOptions>(() => optionsFrom(item));
  const [quantity, setQuantity] = useState(item?.quantity ?? 1);
  const [note, setNote] = useState(item?.note ?? '');
  const [saveError, setSaveError] = useState(false);
  const [addedSelections, setAddedSelections] = useState<CartItem[]>([]);
  const [editingLineId, setEditingLineId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const focusSelection = useRef<string | null>(null);
  const editingIndex = addedSelections.findIndex(({ lineId }) => lineId === editingLineId);
  const groups = product.optionGroups ?? [];
  const input = { productId: product.id, quantity, selectedOptions: selected, note };
  const draft = makeCartDraft(input);
  const total = draft?.unitPrice == null ? null : draft.unitPrice * quantity;

  useEffect(() => {
    if (focusSelection.current === null) return;
    document.getElementById(`draft-${focusSelection.current}`)?.focus();
    focusSelection.current = null;
  }, [addedSelections]);

  function updateChoice(groupId: string, choiceId: string, single: boolean, checked: boolean) {
    setSelected((state) => {
      const previous = state[groupId] ?? [];
      const choices = single ? [choiceId]
        : checked ? [...previous, choiceId] : previous.filter((id) => id !== choiceId);
      return { ...state, [groupId]: choices };
    });
  }

  function loadSelection(selection?: CartItem, focusField = true) {
    setSelected(optionsFrom(selection));
    setQuantity(selection?.quantity ?? 1);
    setNote(selection?.note ?? '');
    setEditingLineId(selection?.lineId ?? null);
    if (focusField) form.current?.querySelector('input')?.focus();
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;

    if (item) {
      if (editCartItem(item.lineId, input)) onSaved();
      else setSaveError(true);
      return;
    }

    if (editingLineId !== null) {
      focusSelection.current = editingLineId;
      setAddedSelections((current) => current.map((selection) =>
        selection.lineId === editingLineId ? { ...draft, lineId: editingLineId } : selection,
      ));
      setAnnouncement(`Selección ${editingIndex + 1} actualizada.`);
    } else {
      const lineId = createLineId(new Set(addedSelections.map((selection) => selection.lineId)));
      focusSelection.current = lineId;
      setAddedSelections((current) => [...current, { ...draft, lineId }]);
      setAnnouncement(`Selección ${addedSelections.length + 1} agregada.`);
    }
    loadSelection(undefined, false);
  }

  function removeSelection(lineId: string) {
    setAddedSelections((current) => current.filter((selection) => selection.lineId !== lineId));
    if (lineId === editingLineId) loadSelection();
    else form.current?.querySelector('input')?.focus();
    const index = addedSelections.findIndex((selection) => selection.lineId === lineId);
    setAnnouncement(`Selección ${index + 1} quitada.`);
  }

  function finalize() {
    if (addedSelections.length === 0 || editingLineId !== null) return;
    addCartDrafts(addedSelections);
    onSaved();
  }

  const quantityControl = (
    <QuantityControl name={orderName(product)} quantity={quantity}
      onChange={(delta) => setQuantity((current) => Number.isSafeInteger(current + delta) ? current + delta : current)} />
  );

  return (
    <form ref={form} onSubmit={submit} className="drawer-form">
      {editingIndex >= 0 && (
        <div className="selection-edit">
          <p>Editando selección #{editingIndex + 1}</p>
          <button type="button" onClick={() => loadSelection()}>Cancelar edición</button>
        </div>
      )}
      {groups.map((group) => (
        <fieldset key={group.id} className="option-group">
          <legend className={group.type === 'toggle' ? 'sr-only' : undefined}>
            {group.label} {group.type !== 'toggle' && <small>{group.required ? 'Obligatorio' : 'Opcional'}</small>}
          </legend>
          {group.choices.map((choice) => (
            <label className="option-row" key={choice.id}>
              <input
                type={group.type === 'single' ? 'radio' : 'checkbox'}
                name={group.id}
                required={group.type === 'single' && group.required}
                checked={selected[group.id]?.includes(choice.id) ?? false}
                onChange={(event) => updateChoice(group.id, choice.id, group.type === 'single', event.currentTarget.checked)}
              />
              <span>{choice.label}</span>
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
                  name={extrasGroupId}
                  checked={selected[extrasGroupId]?.includes(extra.id) ?? false}
                  onChange={(event) => updateChoice(extrasGroupId, extra.id, false, event.currentTarget.checked)}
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
      {product.price === null && (
        <button className="button button-outline" type="button" disabled={!draft} onClick={() =>
          window.open(makePriceInquiryUrl(product, quantity, selected, note), '_blank', 'noopener,noreferrer')
        }>Consultar por WhatsApp</button>
      )}
      {saveError && <p role="alert">No se pudo guardar esta línea. Revisa tu pedido e inténtalo de nuevo.</p>}
      {item ? (
        <div className="drawer-action">
          {quantityControl}
          <button className="button button-primary" type="submit" disabled={!draft}>
            Guardar cambios
            {total !== null && <span>{soles(total)}</span>}
          </button>
        </div>
      ) : (
        <>
          <div className="selection-quantity">
            {quantityControl}
            <span className="price">
              {total !== null ? soles(total) : product.price === null ? 'Precio a consultar' : ''}
            </span>
          </div>
          <p className="sr-only" role="status">{announcement}</p>
          {addedSelections.length > 0 && (
            <section className="added-selections" aria-labelledby="added-selections-title">
              <h3 id="added-selections-title">Selecciones agregadas ({addedSelections.length})</h3>
              <ol className="cart-list" role="list">
                {addedSelections.map((selection, index) => (
                  <li key={selection.lineId} id={`draft-${selection.lineId}`} className="cart-item" tabIndex={-1}>
                    <div>
                      <div className="cart-item-heading">
                        <strong>#{index + 1} · {selection.quantity} {selection.quantity === 1 ? 'unidad' : 'unidades'}</strong>
                        <span className="price">{selection.unitPrice === null ? 'Precio a consultar' : soles(selection.unitPrice * selection.quantity)}</span>
                      </div>
                      {selection.selections.length > 0 && <p>{selection.selections.map(formatSelection).join(' · ')}</p>}
                      {selection.note && <p>Nota: {selection.note}</p>}
                    </div>
                    <div className="cart-item-actions">
                      <button type="button" aria-label={`Editar selección ${index + 1}`} onClick={() => loadSelection(selection)}>Editar</button>
                      <button type="button" aria-label={`Quitar selección ${index + 1}`} onClick={() => removeSelection(selection.lineId)}>Quitar</button>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <div className="drawer-action selection-actions">
            <button className="button button-outline" type="submit" disabled={!draft}>
              {editingLineId === null ? 'Agregar selección' : 'Guardar selección'}
            </button>
            <button className="button button-primary" type="button" disabled={addedSelections.length === 0 || editingLineId !== null} onClick={finalize}>
              Finalizar pedido{addedSelections.length > 0 ? ` (${addedSelections.length})` : ''}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
