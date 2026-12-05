import { Minus, Plus } from 'lucide-react';

export function QtyStepper({ qty, onAdd, onDec, size = 'md', min = 0, max = 20 }) {
  return (
    <div className={`qty qty--${size}`}>
      <button type="button" onClick={onDec} disabled={qty <= min} aria-label="Remove one"><Minus size={size === 'lg' ? 20 : 16} /></button>
      <span aria-live="polite">{qty}</span>
      <button type="button" onClick={onAdd} disabled={qty >= max} aria-label="Add one"><Plus size={size === 'lg' ? 20 : 16} /></button>
    </div>
  );
}

// "ADD" turns into a stepper once the item is in the cart.
export function AddControl({ qty, onAdd, onDec }) {
  if (qty > 0) return <QtyStepper qty={qty} onAdd={onAdd} onDec={onDec} size="sm" />;
  return <button type="button" className="add-btn" onClick={onAdd}>ADD</button>;
}
