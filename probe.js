// Diagnostic only: asks the sandbox which payment methods a session gets per billing country.
// It decodes payment_session_token, which the API treats as opaque. The app never does this.
import { createSession } from './session.js';

for (const country of ['ES', 'PT', 'FR']) {
  const session = await createSession({ country, basket: 'pantry', amount: 2500 });
  const payload = session.payment_session_token?.split(':')[1];
  if (!payload) throw new Error(`No decodable token. Response keys: ${Object.keys(session)}`);
  const { payment_methods } = JSON.parse(Buffer.from(payload, 'base64'));
  const summary = payment_methods.map((m) => m.type + (m.card_schemes ? ` (${m.card_schemes.join(', ')})` : ''));
  console.log(country, '->', summary.join(' | '));
}
