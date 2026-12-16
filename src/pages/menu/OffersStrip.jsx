import { useEffect, useState } from 'react';
import { BadgePercent } from 'lucide-react';
import { getOffers } from '../../services/customerService';
import { useRealtime } from '../../context/RealtimeContext';
import { formatCurrency } from '../../utils/format';

// Running offers, shown as a slim scrolling row above the dishes. Hidden when there are none.
export default function OffersStrip() {
  const [offers, setOffers] = useState([]);
  const { reconnects } = useRealtime();
  useEffect(() => { getOffers().then((d) => setOffers(d.offers || [])).catch(() => {}); }, [reconnects]);
  if (!offers.length) return null;
  return (
    <section className="offers">
      <div className="offers__row">
        {offers.map((o) => (
          <div className="offer" key={o.id}>
            <BadgePercent size={20} />
            <div>
              <strong>{o.name}</strong>
              <span>{o.description || (o.kind === 'percent' ? `${o.value}% off` : `${formatCurrency(o.value)} off`)}{o.appliesTo ? ` · on ${o.appliesTo}` : ''}{o.minBill ? ` · above ${formatCurrency(o.minBill)}` : ''}</span>
              {o.code && <em>Use code {o.code} at billing</em>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
