// Creates Checkout.com payment sessions. Used by probe.js now and by the server from step 2.
const { CKO_SECRET_KEY, CKO_PREFIX, CKO_PROCESSING_CHANNEL_ID, PUBLIC_URL } = process.env;
if (!CKO_SECRET_KEY || !CKO_PREFIX || !CKO_PROCESSING_CHANNEL_ID) {
  throw new Error('Set CKO_SECRET_KEY, CKO_PREFIX and CKO_PROCESSING_CHANNEL_ID in .env');
}

// Where customers reach the shop. Checkout.com sends them back here after 3DS or Multibanco.
export const ORIGIN = (PUBLIC_URL ?? 'http://localhost:3000').replace(/\/$/, '');

// country is 'ES' | 'PT' | 'FR'; amount is in minor units (2500 = 25.00 EUR).
export function sessionBody({ country, basket, amount }) {
  // Redirecting flows (3DS, Multibanco) come back to the shop with the same country and basket selected.
  const back = (status) => `${ORIGIN}/?${new URLSearchParams({ status, country, basket })}`;
  return {
    amount,
    currency: 'EUR',
    reference: `MYM-${country}-${Date.now()}`,
    display_name: 'Mesa y Masa',
    processing_channel_id: CKO_PROCESSING_CHANNEL_ID,
    billing: { address: { country } },
    // Strong customer authentication for EEA cards. Under 30 EUR the shop skips 3DS and asks the issuer for the PSD2
    // low-value exemption at authorization; if the issuer refuses, allow_upgrade retries the payment with 3DS.
    '3ds': amount < 3000 ? { enabled: false, exemption: 'low_value', allow_upgrade: true } : { enabled: true },
    success_url: back('succeeded'),
    failure_url: back('failed'),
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
