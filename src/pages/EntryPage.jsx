import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MapPin, ShieldCheck, QrCode } from 'lucide-react';
import { getInfo, verifyVisit } from '../services/customerService';
import { useSession } from '../context/SessionContext';
import { brand } from '../config/brand';
import { apiError } from '../utils/apiResponse';
import { humanize, firstName } from '../utils/format';
import { imgUrl } from '../utils/img';
import { tap } from '../utils/haptics';
import Banners from '../components/Banners';
import Button from '../components/Button';
import useRestaurantManifest from '../hooks/useRestaurantManifest';

const LENGTH = 6;

// First screen after scanning the QR: a Visit ID entry made for one thumb.
export default function EntryPage() {
  const { slug, outlet } = useParams();
  const navigate = useNavigate();
  const { start } = useSession();
  const s = slug.toLowerCase();
  const o = outlet.toLowerCase();
  const [info, setInfo] = useState(null);
  const [invalid, setInvalid] = useState(false);
  const [digits, setDigits] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(0);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef(null);
  const lock = useRef(false);

  useEffect(() => {
    let alive = true;
    getInfo(s, o).then((d) => alive && setInfo(d)).catch((e) => {
      const notFound = e.response?.status === 404 && !/^Route not found/i.test(e.response.data?.message || '');
      if (alive && notFound) setInvalid(true);
    });
    return () => { alive = false; };
  }, [s, o]);

  useEffect(() => { if (!invalid) inputRef.current?.focus(); }, [invalid]);

  const verify = async (value) => {
    if (lock.current) return;
    lock.current = true;
    setLoading(true);
    setError('');
    try {
      const data = await verifyVisit({ restaurantSlug: s, outletCode: o, visitId: `V-${value}` });
      tap(15);
      start(data, s, o);
      navigate(`/${s}/${o}/menu`, { replace: true });
    } catch (e) {
      setError(apiError(e, 'Could not verify your Visit ID. Please try again.'));
      setDigits('');
      setShake((n) => n + 1);
      inputRef.current?.focus();
    } finally {
      lock.current = false;
      setLoading(false);
    }
  };

  const onChange = (e) => {
    const v = e.target.value.replace(/\D/g, '').slice(0, LENGTH); // also accepts a pasted "V-482913"
    setDigits(v);
    setError('');
    if (v.length === LENGTH) verify(v);
  };

  const name = info?.restaurant?.name || humanize(slug);
  const place = info?.outlet ? [info.outlet.name, info.outlet.city].filter(Boolean).join(' · ') : humanize(outlet);
  const cover = info?.outlet?.images?.[0];
  const logo = info?.restaurant?.logo;
    useRestaurantManifest({ name, slug: s, outlet: o, logo });

  return (
    <div className="entry">
      <Banners />
      <div className="entry__hero" style={cover ? { backgroundImage: `url(${imgUrl(cover, 900)})` } : undefined}>
        <div className="entry__heroInner">
          <div className="entry__logo">{logo ? <img src={imgUrl(logo, 200)} alt="" /> : <span>{firstName(name).slice(0, 1)}</span>}</div>
          <p className="entry__welcome">Welcome to</p>
          <h1>{name}</h1>
          <p className="entry__place"><MapPin size={14} /> {place}</p>
        </div>
      </div>

      <div className="entry__card">
        {invalid ? (
          <div className="entry__invalid">
            <div className="empty__icon"><QrCode size={30} /></div>
            <h2>This QR code is not valid</h2>
            <p>It may be out of date. Please ask a member of staff for help.</p>
          </div>
        ) : (
          <>
            <h2>Enter your Visit ID</h2>
            <p className="entry__sub">Ask our host for the 6-digit code for your table.</p>

            <label key={shake} className={`otp ${shake ? 'shake' : ''}`} onClick={() => inputRef.current?.focus()}>
              <span className="otp__prefix">V-</span>
              <span className="otp__boxes" aria-hidden="true">
                {Array.from({ length: LENGTH }, (_, i) => (
                  <span key={i} className={`otp__box ${focused && i === Math.min(digits.length, LENGTH - 1) ? 'is-active' : ''} ${digits[i] ? 'is-filled' : ''} ${error ? 'is-error' : ''}`}>{digits[i] || ''}</span>
                ))}
              </span>
              <input
                ref={inputRef}
                className="otp__input"
                value={digits}
                onChange={onChange}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={LENGTH + 3}
                aria-label="Visit ID, 6 digits"
                disabled={loading}
              />
            </label>

            {error && <p className="entry__error" role="alert">{error}</p>}
            <Button size="lg" block loading={loading} disabled={digits.length < LENGTH} onClick={() => verify(digits)}>Continue</Button>
            <p className="entry__safe"><ShieldCheck size={14} /> No sign-up needed. Your Visit ID only works for this table.</p>
          </>
        )}
        <p className="powered">Powered by {brand.poweredBy}</p>
      </div>
    </div>
  );
}
