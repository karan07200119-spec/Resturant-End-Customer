import { useState } from 'react';
import { Download } from 'lucide-react';
import { formatCurrency } from '../utils/format';
import { downloadBillPdf } from '../utils/billPdf';
import { useToast } from '../context/ToastContext';

// A GST tax invoice, as the guest sees it. Used on the bill screen and the final receipt.
export default function BillView({ bill }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const download = async () => {
    setBusy(true);
    try { await downloadBillPdf(bill); } catch { toast.show('Could not create the PDF. Please try again.', { type: 'error' }); } finally { setBusy(false); }
  };
  return (
    <>
      <div className="invoice">
        <div className="invoice__head">
          <strong>{bill.seller?.name}</strong>
          {bill.seller?.address && <span>{bill.seller.address}</span>}
          {bill.seller?.gstin && <span>GSTIN {bill.seller.gstin}</span>}
          <span>Invoice {bill.invoiceNo || bill.billNo}{bill.table ? ` · Table ${bill.table}` : ''}</span>
        </div>
        <ul className="invoice__lines">
          {bill.lines.map((l, i) => (
            <li key={i}><span>{l.qty}× {l.name}</span><span>{formatCurrency(l.amount ?? l.price * l.qty)}</span></li>
          ))}
        </ul>
        <div className="bill__row"><span>Subtotal</span><span>{formatCurrency(bill.subtotal)}</span></div>
        {bill.offer?.amount > 0 && <div className="bill__row"><span>Offer: {bill.offer.name}{bill.offer.detail && <small className="offer-on">{bill.offer.detail}</small>}</span><span>− {formatCurrency(bill.offer.amount)}</span></div>}
        {bill.discount?.amount > 0 && <div className="bill__row"><span>Discount</span><span>− {formatCurrency(bill.discount.amount)}</span></div>}
        {bill.cgst > 0 && <div className="bill__row"><span>CGST ({bill.taxRate / 2}%)</span><span>{formatCurrency(bill.cgst)}</span></div>}
        {bill.sgst > 0 && <div className="bill__row"><span>SGST ({bill.taxRate / 2}%)</span><span>{formatCurrency(bill.sgst)}</span></div>}
        {bill.roundOff !== 0 && <div className="bill__row"><span>Round off</span><span>{formatCurrency(bill.roundOff)}</span></div>}
        <div className="bill__row bill__row--total"><span>Total</span><span>{formatCurrency(bill.total)}</span></div>
        {bill.payments?.filter((p) => p.status !== 'refunded').map((p) => (
          <div className="bill__row" key={p.id}><span>Paid · {p.mode}</span><span>{formatCurrency(p.amount)}</span></div>
        ))}
        {bill.status === 'open' && bill.due > 0 && <div className="bill__row bill__row--total"><span>Amount due</span><span>{formatCurrency(bill.due)}</span></div>}
      </div>
      <button type="button" className="dlbtn" onClick={download} disabled={busy}><Download size={18} /> {busy ? 'Preparing…' : 'Download bill (PDF)'}</button>
    </>
  );
}
