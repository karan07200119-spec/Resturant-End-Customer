import { useEffect, useState } from 'react';
import { BellRing, Sparkles, Receipt, Download, Share, CheckCircle2 } from 'lucide-react';
import { sendRequest, getMyRequests, escalate } from '../services/customerService';
import { useRealtime } from '../context/RealtimeContext';
import FeedbackForm from '../components/FeedbackForm';
import { useSession } from '../context/SessionContext';
import { useToast } from '../context/ToastContext';
import { usePwa } from '../context/PwaContext';
import PageHeader from '../components/PageHeader';
import Button from '../components/Button';
import { REQUESTS } from '../config/brand';
import { apiError } from '../utils/apiResponse';
import { flagStore } from '../utils/storage';
import { tap } from '../utils/haptics';

const ICONS = { call_waiter: BellRing, clean_table: Sparkles, request_bill: Receipt };
const COOLDOWN_MS = 90 * 1000;

export default function HelpPage() {
  const { session } = useSession();
  const toast = useToast();
  const { installed, canInstall, install, showIosHint } = usePwa();
  const sid = session.session.id;
  const [sentAt, setSentAt] = useState(() => Object.fromEntries(Object.keys(REQUESTS).map((t) => [t, flagStore.read(`help_${sid}_${t}`) || 0])));
  const [busy, setBusy] = useState('');
  const [now, setNow] = useState(Date.now());
  const { subscribe } = useRealtime();
  const [open, setOpen] = useState([]);
  const loadOpen = () => getMyRequests().then(setOpen).catch(() => {});
  useEffect(() => { loadOpen(); }, []);
  useEffect(() => {
    const offs = ['request:updated', 'request:escalated'].map((ev) => subscribe(ev, loadOpen));
    return () => offs.forEach((f) => f());
  }, [subscribe]);
  const tellManager = async (r) => {
    try { await escalate({ requestId: r.id }); toast.success('The manager has been told.'); loadOpen(); } catch (e) { toast.error(apiError(e)); }
  };
  const stuck = open.filter((r) => r.status === 'open' && now - new Date(r.createdAt).getTime() > 2 * 60 * 1000);

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  const send = async (type) => {
    setBusy(type);
    try {
      await sendRequest(type);
      const at = Date.now();
      flagStore.write(`help_${sid}_${type}`, at);
      setSentAt((s) => ({ ...s, [type]: at }));
      tap(20);
      toast.success(REQUESTS[type].done);
    } catch (e) {
      toast.error(apiError(e));
    } finally {
      setBusy('');
    }
  };

  return (
    <>
      <PageHeader title="Need something?" subtitle={`Table ${session.session.table}`} />
      <div className="helplist">
        {Object.entries(REQUESTS).map(([type, copy]) => {
          const Icon = ICONS[type];
          const left = Math.max(0, COOLDOWN_MS - (now - sentAt[type]));
          const waiting = left > 0;
          return (
            <div className={`help ${waiting ? 'is-sent' : ''}`} key={type}>
              <span className="help__icon">{waiting ? <CheckCircle2 size={24} /> : <Icon size={24} />}</span>
              <div className="help__text"><strong>{waiting ? copy.done : copy.title}</strong><span>{waiting ? `We are on it. You can ask again in ${Math.ceil(left / 1000)}s.` : copy.text}</span></div>
              <Button variant={waiting ? 'soft' : 'primary'} disabled={waiting} loading={busy === type} onClick={() => send(type)}>{waiting ? 'Sent' : 'Ask'}</Button>
            </div>
          );
        })}
      </div>

      {stuck.map((r) => (
        <div className="notice notice--danger" key={r.id} style={{ margin: '14px 16px 0' }}>
          <BellRing size={16} />
          <div style={{ flex: 1 }}>{r.escalated ? 'The manager has been told and will be with you shortly.' : `Still waiting for “${REQUESTS[r.type]?.title || 'your request'}”?`}
            {!r.escalated && <div style={{ marginTop: 8 }}><Button size="sm" variant="dark" onClick={() => tellManager(r)}>Tell the manager</Button></div>}
          </div>
        </div>
      ))}

      <div style={{ padding: '16px' }}><FeedbackForm title="Share a comment with the manager" compact /></div>

      {!installed && (canInstall || showIosHint) && (
        <div className="installcard">
          <Download size={22} />
          <div><strong>Keep this handy</strong><p>{canInstall ? 'Add the app to your home screen for one-tap access.' : <>Tap <Share size={13} /> Share, then &ldquo;Add to Home Screen&rdquo;.</>}</p></div>
          {canInstall && <Button size="sm" onClick={install}>Add</Button>}
        </div>
      )}
    </>
  );
}
