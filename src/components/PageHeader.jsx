import { ChevronLeft } from 'lucide-react';

export default function PageHeader({ title, subtitle, onBack, right }) {
  return (
    <header className="phead">
      {onBack && <button type="button" className="phead__back" onClick={onBack} aria-label="Back"><ChevronLeft size={22} /></button>}
      <div className="phead__title"><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      {right}
    </header>
  );
}
