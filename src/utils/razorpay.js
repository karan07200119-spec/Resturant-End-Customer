// Razorpay's own window collects the card/UPI details, so they never touch our app or server.
let sdk;
const load = () => {
  if (window.Razorpay) return Promise.resolve();
  sdk ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = resolve;
    s.onerror = () => { sdk = null; s.remove(); reject(new Error('Could not load the payment window. Check your connection.')); };
    document.body.appendChild(s);
  });
  return sdk;
};

// Resolves with the payment proof, or null when the guest closes the window without paying.
export async function openCheckout(o, onFailure) {
  await load();
  return new Promise((resolve) => {
    const rzp = new window.Razorpay({
      key: o.keyId, order_id: o.orderId, amount: o.amount, currency: o.currency, name: o.name, description: o.description, prefill: o.prefill,
      theme: { color: '#111827' },
      modal: { ondismiss: () => resolve(null) },
      handler: resolve,
    });
    rzp.on('payment.failed', (r) => onFailure?.(r?.error?.description || 'Payment failed. You can try again.'));
    rzp.open();
  });
}

// The money may already be taken, so a lost connection is retried before giving up.
export async function confirmPayment(verify, proof) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await verify(proof);
    } catch (e) {
      const temporary = !e.response || e.response.status >= 500;
      if (!temporary || attempt === 3) throw Object.assign(e, { unconfirmed: temporary || e.response.status === 402 });
      await new Promise((r) => setTimeout(r, attempt * 1500));
    }
  }
}
