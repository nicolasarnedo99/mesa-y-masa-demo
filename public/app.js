/* global CheckoutWebComponents */
const message = document.getElementById('message');
const countryPicker = document.getElementById('country');
const basketPicker = document.getElementById('basket');
const euros = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' });

// Mesa y Masa's colours on Checkout.com's form. Card fields keep system fonts (web fonts are not supported there).
const appearance = {
  colorAction: '#b93a26',
  colorOutline: '#e0a79c',
  colorBorder: '#e3d8c5',
  colorFormBorder: '#cfc2ab',
  colorPrimary: '#2b2118',
  borderRadius: ['6px', '6px'],
};

let config;
let flow;

function show(text, ok) {
  message.textContent = text;
  message.className = ok ? 'ok' : 'error';
}

function element(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}

function renderBasket(id) {
  const rows = config.baskets[id].items.map(([name, price]) => {
    const row = document.createElement('li');
    row.append(element('span', name), element('span', euros.format(price / 100)));
    return row;
  });
  document.getElementById('items').replaceChildren(...rows);
  const total = config.baskets[id].items.reduce((sum, [, price]) => sum + price, 0);
  document.getElementById('total').textContent = euros.format(total / 100);
}

async function mountFlow(country, basket) {
  countryPicker.disabled = basketPicker.disabled = true; // one session at a time, so two mounts never overlap
  try {
    flow?.unmount();
    const sessionRes = await fetch('/api/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country, basket }),
    });
    const paymentSession = await sessionRes.json();
    if (!sessionRes.ok) throw new Error(paymentSession.error);

    const checkout = await CheckoutWebComponents({
      publicKey: config.publicKey,
      baseUrlPrefix: config.baseUrlPrefix,
      environment: 'sandbox',
      locale: 'en-GB',
      appearance,
      paymentSession,
      onPaymentCompleted: (_component, payment) => show(`Payment complete. Payment ID: ${payment.id}`, true),
      onError: (_component, error) => show(`Payment problem: ${error.message}`, false),
    });
    flow = checkout.create('flow');
    flow.mount('#flow-container');
  } finally {
    countryPicker.disabled = basketPicker.disabled = false;
  }
}

function load() {
  const country = countryPicker.querySelector(':checked').value;
  const basket = basketPicker.querySelector(':checked').value;
  renderBasket(basket);
  mountFlow(country, basket).catch((err) => show(`Could not load payment form: ${err.message}`, false));
}

function onPick() {
  show('', true);
  load();
}

async function init() {
  config = await fetch('/api/config').then((res) => res.json());
  for (const [id, basket] of Object.entries(config.baskets)) {
    const input = document.createElement('input');
    Object.assign(input, { type: 'radio', name: 'basket', value: id, checked: !basketPicker.querySelector('input') });
    const label = element('label', ` ${basket.name}`);
    label.prepend(input);
    basketPicker.append(label);
  }
  countryPicker.addEventListener('change', onPick);
  basketPicker.addEventListener('change', onPick);

  // Methods that redirect (3DS, Multibanco) return here with ?status=...&cko-payment-id=...
  const params = new URLSearchParams(location.search);
  if (params.get('status') === 'succeeded') show(`Payment complete. Payment ID: ${params.get('cko-payment-id')}`, true);
  if (params.get('status') === 'failed') show('Payment failed. Try again.', false);

  load();
}

init().catch((err) => show(`Could not load the shop: ${err.message}`, false));
