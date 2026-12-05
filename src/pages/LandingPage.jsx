import { Navigate } from 'react-router-dom';
import { QrCode, Hash, UtensilsCrossed, Download, Share } from 'lucide-react';
import { brand } from '../config/brand';
import { lastPath, sessionStore } from '../utils/storage';
import { usePwa } from '../context/PwaContext';
import Banners from '../components/Banners';
import Button from '../components/Button';

const STEPS = [
  { icon: QrCode, title: 'Scan the QR code', text: 'Find it on your table and scan it with your phone camera.' },
  { icon: Hash, title: 'Enter your Visit ID', text: 'Our host will give you a 6-digit code for your group.' },
  { icon: UtensilsCrossed, title: 'Order and relax', text: 'Browse the menu, order and follow your food live.' },
];

export default function LandingPage() {
  const { canInstall, showIosHint, install, installed } = usePwa();
  const last = lastPath.read();
  const s = sessionStore.read();
  // an installed app reopens straight on the guest's table
  if (last && s && last.startsWith(`/${s.slug}/${s.outlet}`)) return <Navigate to={last} replace />;

  return (
    <div className="landing">
      <Banners />
      <div className="landing__hero">
        <img className="landing__logo" src={brand.logo} alt="" />
        <h1>Scan. Order.<br />Enjoy.</h1>
        <p>Order from your table, follow your food live and call for help, all from your phone.</p>
      </div>
      <div className="landing__card">
        <h2>How it works</h2>
        <ol className="steps">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="step">
              <span className="step__icon"><Icon size={22} /></span>
              <div><strong>{i + 1}. {title}</strong><p>{text}</p></div>
            </li>
          ))}
        </ol>
        {!installed && canInstall && <Button icon={Download} variant="soft" block onClick={install}>Add to home screen</Button>}
        {!installed && !canInstall && showIosHint && <p className="hint"><Share size={14} /> To keep this handy, tap Share, then &ldquo;Add to Home Screen&rdquo;.</p>}
        <p className="powered">Powered by {brand.poweredBy}</p>
      </div>
    </div>
  );
}
