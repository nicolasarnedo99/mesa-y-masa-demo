import express from 'express';
import { createSession, ORIGIN } from './session.js';

const { CKO_PUBLIC_KEY, CKO_PREFIX } = process.env;
if (!CKO_PUBLIC_KEY) throw new Error('Set CKO_PUBLIC_KEY in .env');

const COUNTRIES = ['ES', 'PT', 'FR'];
// Prices live on the server: the browser sends a basket id, never an amount. Prices in cents.
const BASKETS = {
  pantry: { name: 'Pizza night pantry', items: [['Tipo 00 flour, 5 kg', 1400], ['San Marzano tomatoes, 6 tins', 1100]] },
  oven: { name: 'Wood-fired pizza oven', items: [['Forno 12 wood-fired pizza oven', 90000]] },
};

const app = express();
app.use(express.json());
app.use(express.static('public'));

app.get('/api/config', (_req, res) => {
  res.json({ publicKey: CKO_PUBLIC_KEY, baseUrlPrefix: CKO_PREFIX, baskets: BASKETS });
});

app.post('/api/session', async (req, res) => {
  const { country, basket } = req.body ?? {};
  if (!COUNTRIES.includes(country) || !Object.hasOwn(BASKETS, basket)) {
    return res.status(400).json({ error: 'Unknown country or basket' });
  }
  const amount = BASKETS[basket].items.reduce((sum, [, price]) => sum + price, 0);
  try {
    res.json(await createSession({ country, basket, amount }));
  } catch (err) {
    console.error(err.message);
    res.status(502).json({ error: 'Could not create payment session' });
  }
});

// Express 5 hands a failed start (port already in use) to this callback instead of throwing.
app.listen(process.env.PORT ?? 3000, (err) => {
  if (err) throw err;
  console.log(`Mesa y Masa demo on ${ORIGIN}`);
});
