// Builds the bill as a PDF on the guest's phone (no server call) and downloads it.
// The built-in PDF font has no rupee sign, so amounts are written as "Rs.".
const money = (n) => `Rs. ${(Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const W = 100; // receipt width in mm
const M = 6;

function render(doc, bill) {
  let y = 10;
  const center = (t, size = 10, bold = false) => { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); doc.text(String(t), W / 2, y, { align: 'center', maxWidth: W - 2 * M }); y += size * 0.5; };
  const row = (l, r, bold = false) => { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(9); const t = doc.splitTextToSize(String(l), W - 2 * M - 30); doc.text(t, M, y); doc.text(String(r), W - M, y, { align: 'right' }); y += 4.6 * t.length + 0.6; };
  const line = () => { doc.setDrawColor(190); doc.setLineDashPattern([0.8, 0.8], 0); doc.line(M, y, W - M, y); y += 4.5; };

  center(bill.seller?.name || 'Restaurant', 13, true); y += 1;
  if (bill.seller?.outlet) center(bill.seller.outlet, 9);
  if (bill.seller?.address) { doc.setFontSize(8); doc.setFont('helvetica', 'normal'); const l = doc.splitTextToSize(bill.seller.address, W - 2 * M); doc.text(l, W / 2, y, { align: 'center' }); y += l.length * 3.6 + 0.5; }
  if (bill.seller?.phone) center(`Phone ${bill.seller.phone}`, 8);
  if (bill.seller?.gstin) center(`GSTIN ${bill.seller.gstin}`, 8);
  y += 2; line();

  doc.setFontSize(9); doc.setFont('helvetica', 'bold'); doc.text('TAX INVOICE', M, y);
  doc.setFont('helvetica', 'normal'); doc.text(`No. ${bill.invoiceNo || bill.billNo}`, W - M, y, { align: 'right' }); y += 5;
  const when = bill.generatedAt ? new Date(bill.generatedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '';
  row(`Table ${bill.table || '-'}${bill.customerName ? ` · ${bill.customerName}` : ''}`, when);
  line();

  bill.lines.forEach((l) => row(`${l.qty} x ${l.name}`, money(l.amount ?? l.price * l.qty)));
  line();
  row('Subtotal', money(bill.subtotal));
  if (bill.offer?.amount > 0) row(`Offer: ${bill.offer.name}${bill.offer.detail ? `\n${bill.offer.detail.replace(/₹/g, 'Rs ')}` : ''}`, `- ${money(bill.offer.amount)}`);
  if (bill.discount?.amount > 0) row('Discount', `- ${money(bill.discount.amount)}`);
  if (bill.cgst > 0) row(`CGST (${bill.taxRate / 2}%)`, money(bill.cgst));
  if (bill.sgst > 0) row(`SGST (${bill.taxRate / 2}%)`, money(bill.sgst));
  if (bill.roundOff) row('Round off', money(bill.roundOff));
  line();
  doc.setFontSize(11); doc.setFont('helvetica', 'bold'); doc.text('TOTAL', M, y); doc.text(money(bill.total), W - M, y, { align: 'right' }); y += 7;
  (bill.payments || []).filter((p) => p.status !== 'refunded').forEach((p) => row(`Paid · ${p.mode}`, money(p.amount)));
  if (bill.status === 'open' && bill.due > 0) row('Amount due', money(bill.due), true);
  y += 3; center('Thank you. Please visit again!', 9);
  return y + 8;
}

export async function downloadBillPdf(bill) {
  const { jsPDF } = await import('jspdf');
  const height = render(new jsPDF({ unit: 'mm', format: [W, 600] }), bill);   // measure
  const doc = new jsPDF({ unit: 'mm', format: [W, Math.max(height, 90)] });    // draw at the exact height
  render(doc, bill);
  doc.save(`Bill-${String(bill.invoiceNo || bill.billNo || 'invoice').replace(/\//g, '-')}.pdf`);
}
