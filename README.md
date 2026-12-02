# Mesa y Masa checkout demo

A small shop page for a fictional brand, Mesa y Masa, with Checkout.com's Flow component embedded in it. It creates real payments in a Checkout.com sandbox account. It is a demo, not production code.

## Run it

You need Node.js 20.6 or newer and a Checkout.com sandbox account.

```
npm install
cp .env.example .env
```

Fill in `.env`: `CKO_SECRET_KEY` (scope `payment-sessions`), `CKO_PUBLIC_KEY` (scopes `payment-sessions:pay` and `vault:tokenization`), and your account's `CKO_PREFIX` and `CKO_PROCESSING_CHANNEL_ID`.

```
npm start
```

Then open http://localhost:3000. `npm run probe` prints the payment methods the sandbox offers for Spain, Portugal and France without opening a browser.

To host it somewhere else, set `PUBLIC_URL` to the shop's public address and `PORT` to the port to listen on. The page uses relative paths, so it also works under a sub-path.

## How it works

`POST /api/session` in `server.js` receives a country and a basket id, looks up the price on the server, and asks Checkout.com for a payment session (`session.js`). `public/app.js` hands that session to Flow and mounts it in the page.

The only thing that changes between Spain, Portugal and France is `billing.address.country` in the session request. Baskets of 30 EUR or more ask for 3D Secure; smaller ones ask for the low-value exemption instead, with an automatic upgrade to 3D Secure if the bank refuses.

## Test data

| Method | What to enter |
| --- | --- |
| Card (Visa) | `4242 4242 4242 4242`, expiry `12/30`, code `100` |
| 3D Secure challenge | appears on baskets of 30 EUR or more; the simulator password is `Checkout1!` |
| MB WAY (Portugal) | phone `12345678` |
| Multibanco (Portugal) | any name, then Approve on the test page |
| Co-badged French card | `5137 2100 0000 0018`, expiry `12/30`, code `100` |
