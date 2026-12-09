import { useState } from 'react';
import { Star, Send, CheckCircle2, ExternalLink } from 'lucide-react';
import { sendFeedback } from '../services/customerService';
import { useToast } from '../context/ToastContext';
import Button from './Button';
import { apiError } from '../utils/apiResponse';

const CATS = [['food', 'Food'], ['service', 'Service'], ['ambience', 'Ambience'], ['billing', 'Billing'], ['other', 'Other']];

// Rating + a few words. Goes to the manager's Feedback inbox; low ratings are flagged as complaints.
export default function FeedbackForm({ title = 'How was your visit?', compact = false, reviewUrl = '' }) {
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [category, setCategory] = useState('other');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [sent, setSent] = useState(0);

  const submit = async () => {
    if (!rating && !message.trim()) return toast.error('Please pick a rating or write a few words.');
    setBusy(true);
    try {
      await sendFeedback({ ...(rating && { rating }), category, message: message.trim() });
      setSent(rating);
      setDone(true);
    } catch (e) { toast.error(apiError(e)); } finally { setBusy(false); }
  };

  if (done) {
    return (
      <div className="stack-s">
        <div className="notice notice--ok"><CheckCircle2 size={16} /> Thank you. The restaurant team will read your feedback.</div>
        {reviewUrl && sent >= 4 && <a className="btn btn--primary btn--md btn--block" href={reviewUrl} target="_blank" rel="noopener noreferrer"><ExternalLink size={18} /> Share it on Google too</a>}
      </div>
    );
  }
  return (
    <section className={`fbform ${compact ? 'fbform--compact' : ''}`}>
      <h2>{title}</h2>
      <div className="fbform__stars" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setRating(n)} className={n <= rating ? 'on' : ''}>
            <Star size={30} fill={n <= rating ? 'currentColor' : 'none'} />
          </button>
        ))}
      </div>
      <div className="fbform__cats">
        {CATS.map(([v, l]) => <button key={v} type="button" className={`catchip ${category === v ? 'is-active' : ''}`} onClick={() => setCategory(v)}>{l}</button>)}
      </div>
      <textarea className="fbform__text" rows={3} maxLength={500} placeholder="Tell us what went well or what we can improve (optional)" value={message} onChange={(e) => setMessage(e.target.value)} />
      <Button block icon={Send} loading={busy} onClick={submit}>Send feedback</Button>
    </section>
  );
}
