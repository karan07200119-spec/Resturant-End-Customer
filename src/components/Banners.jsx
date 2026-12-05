import { WifiOff, RefreshCw } from 'lucide-react';
import useOnline from '../hooks/useOnline';
import { useRealtime } from '../context/RealtimeContext';
import { usePwa } from '../context/PwaContext';

// Offline, reconnecting and "new version" notices at the very top of the screen.
export default function Banners({ live = false }) {
  const online = useOnline();
  const { connected } = useRealtime();
  const { needRefresh, applyUpdate } = usePwa();
  return (
    <div className="banners">
      {!online && <div className="banner banner--off"><WifiOff size={15} /> You are offline. Ordering needs an internet connection.</div>}
      {online && live && !connected && <div className="banner banner--info"><RefreshCw size={15} className="spin" /> Reconnecting to live updates…</div>}
      {needRefresh && <button type="button" className="banner banner--update" onClick={applyUpdate}>A new version is ready. Tap to update.</button>}
    </div>
  );
}
