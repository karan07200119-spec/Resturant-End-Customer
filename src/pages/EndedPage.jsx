import { PartyPopper, Hourglass, HeartHandshake } from 'lucide-react';
import { useSession } from '../context/SessionContext';
import { brand } from '../config/brand';
import { useEffect, useState } from 'react';
import Button from '../components/Button';
import BillView from '../components/BillView';
import FeedbackForm from '../components/FeedbackForm';
import { getMyBill } from '../services/customerService';
import { formatCurrency } from '../utils/format';

const COPY = {
  paid: { icon: PartyPopper, title: 'Payment received', text: 'Thank you for dining with us. We hope to see you again soon!' },
  closed: { icon: HeartHandshake, title: 'Thanks for visiting', text: 'Your table session has ended. We hope you enjoyed your meal.' },
  expired: { icon: Hourglass, title: 'Your session has expired', text: 'For your security the session ended. Ask the host for a new Visit ID if you would like to order again.' },
};

export default function EndedPage() {
  const { ended, dismissEnded } = useSession();
  const copy = COPY[ended.reason] || COPY.closed;
  const Icon = copy.icon;
  const [bill, setBill] = useState(null);
  useEffect(() => {
    if (ended.reason === 'expired') return;
    getMyBill().then((d) => setBill(d.bill && d.bill.status === 'paid' ? d.bill : null)).catch(() => {});
  }, [ended.reason]);
  return (
    <div className="ended">
      <div className="ended__icon"><Icon size={40} /></div>
      <h1>{copy.title}</h1>
      <p>{copy.text}</p>
      {ended.reason === 'paid' && ended.billNo && (
        <div className="ended__bill"><span>Bill {ended.billNo}</span>{ended.total != null && <strong>{formatCurrency(ended.total)}</strong>}</div>
      )}
      {bill && <BillView bill={bill} />}
      {ended.reason !== 'expired' && <FeedbackForm reviewUrl={ended.reviewUrl} />}
      <p className="muted">{ended.restaurant?.name}{ended.table ? ` · Table ${ended.table}` : ''}</p>
      <Button size="lg" variant="soft" onClick={dismissEnded}>Start a new visit</Button>
      <p className="powered">Powered by {brand.poweredBy}</p>
    </div>
  );
}
