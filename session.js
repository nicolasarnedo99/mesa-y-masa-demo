// Creates Checkout.com payment sessions. Used by probe.js now and by the server from step 2.
const { CKO_SECRET_KEY, CKO_PREFIX, CKO_PROCESSING_CHANNEL_ID } = process.env;
if (!CKO_SECRET_KEY || !CKO_PREFIX || !CKO_PROCESSING_CHANNEL_ID) {
  throw new Error('Set CKO_SECRET_KEY, CKO_PREFIX and CKO_PROCESSING_CHANNEL_ID in .env');
}

export const ORIGIN = 'http://localhost:3000';

// country is 'ES' | 'PT' | 'FR'; amount is in minor units (2500 = 25.00 EUR).
export function sessionBody({ country, amount }) {
  return {
    amount,
    currency: 'EUR',
    reference: `MYM-${country}-${Date.now()}`,
    display_name: 'Mesa y Masa',
    processing_channel_id: CKO_PROCESSING_CHANNEL_ID,
    billing: { address: { country } },
    success_url: `${ORIGIN}/?status=succeeded`,
    failure_url: `${ORIGIN}/?status=failed`,
  };
}

export async function createSession(order) {
  const res = await fetch(`https://${CKO_PREFIX}.api.sandbox.checkout.com/payment-sessions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${CKO_SECRET_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(sessionBody(order)),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`payment-sessions ${res.status}: ${JSON.stringify(data)}`);
  return data;
}
