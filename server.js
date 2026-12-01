import express from 'express';
import { createSession, ORIGIN } from './session.js';

const { CKO_PUBLIC_KEY, CKO_PREFIX } = process.env;
if (!CKO_PUBLIC_KEY) throw new Error('Set CKO_PUBLIC_KEY in .env');

const COUNTRIES = ['ES', 'PT', 'FR'];
const AMOUNT = 2500; // set on the server: the browser never sends a price

const app = express();
app.use(express.json());
app.use(express.static('public'));

app.get('/api/config', (_req, res) => {
  res.json({ publicKey: CKO_PUBLIC_KEY, baseUrlPrefix: CKO_PREFIX });
});

app.post('/api/session', async (req, res) => {
  const country = req.body?.country;
  if (!COUNTRIES.includes(country)) return res.status(400).json({ error: 'Unknown country' });
  try {
    res.json(await createSession({ country, amount: AMOUNT }));
  } catch (err) {
    console.error(err.message);
    res.status(502).json({ error: 'Could not create payment session' });
  }
});

app.listen(new URL(ORIGIN).port, () => console.log(`Mesa y Masa demo on ${ORIGIN}`));
