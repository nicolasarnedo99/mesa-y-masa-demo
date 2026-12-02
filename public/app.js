/* global CheckoutWebComponents */
const message = document.getElementById('message');
const countryPicker = document.getElementById('country');
const basketPicker = document.getElementById('basket');
const again = document.getElementById('again');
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

// Flow leaves the filled-in form on screen after a payment, so the shop replaces it with its own confirmation.
function confirmOrder(paymentId) {
  flow?.unmount();
  flow = undefined;
  show(`Thank you, your order is confirmed. Payment ID: ${paymentId}`, true);
  again.hidden = false;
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
    const sessionRes = await fetch('api/session', {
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
      // Cartes Bancaires is the French domestic scheme, so the shop only offers it to customers in France.
      componentOptions: {
        flow: {
          acceptedCardSchemes: ['visa', 'mastercard', 'american_express', ...(country === 'FR' ? ['cartes_bancaires'] : [])],
        },
      },
      paymentSession,
      onPaymentCompleted: (_component, payment) => confirmOrder(payment.id),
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
  again.hidden = true;
  show('', true);
  load();
}

async function init() {
  config = await fetch('api/config').then((res) => res.json());
  for (const [id, basket] of Object.entries(config.baskets)) {
    const input = document.createElement('input');
    Object.assign(input, { type: 'radio', name: 'basket', value: id, checked: !basketPicker.querySelector('input') });
    const label = element('label', ` ${basket.name}`);
    label.prepend(input);
    basketPicker.append(label);
  }
  countryPicker.addEventListener('change', onPick);
  basketPicker.addEventListener('change', onPick);

  again.addEventListener('click', () => {
    history.replaceState(null, '', location.pathname);
    onPick();
  });

  // Methods that redirect (3DS, Multibanco) return here with ?status=...&cko-payment-id=...
  const params = new URLSearchParams(location.search);
  for (const input of document.querySelectorAll('.picker input')) {
    if (input.value === params.get(input.name)) input.checked = true;
  }
  if (params.get('status') === 'succeeded') {
    renderBasket(basketPicker.querySelector(':checked').value);
    return confirmOrder(params.get('cko-payment-id'));
  }
  if (params.get('status') === 'failed') show('Payment failed. Try again.', false);

  load();
}

init().catch((err) => show(`Could not load the shop: ${err.message}`, false));
