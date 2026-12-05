import { QrCode } from 'lucide-react';
import EmptyState from '../components/EmptyState';

export default function NotFoundPage() {
  return (
    <div className="screen-center">
      <EmptyState icon={QrCode} title="Page not found" text="Please scan the QR code on your table to start." />
    </div>
  );
}
