import { ClipboardCheck, ChefHat, BellRing, UtensilsCrossed, Check } from 'lucide-react';
import { ORDER_STEPS, ORDER_STEP_INDEX } from '../config/brand';

const ICONS = [ClipboardCheck, ChefHat, BellRing, UtensilsCrossed];

// Received → Preparing → Ready → Served, with a progress line that fills as the order moves.
export default function StatusTimeline({ status }) {
  const idx = ORDER_STEP_INDEX[status] ?? 0;
  return (
    <ol className="timeline" style={{ '--p': idx / (ORDER_STEPS.length - 1) }} aria-label={`Order status: ${ORDER_STEPS[idx]}`}>
      {ORDER_STEPS.map((label, i) => {
        const Icon = ICONS[i];
        const done = i < idx || (i === idx && status === 'served');
        return (
          <li key={label} className={`timeline__step ${done ? 'is-done' : ''} ${i === idx && !done ? 'is-current' : ''}`}>
            <span className="timeline__dot">{done ? <Check size={16} /> : <Icon size={16} />}</span>
            <span className="timeline__label">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
