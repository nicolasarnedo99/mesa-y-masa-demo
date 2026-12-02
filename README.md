# Mesa y Masa checkout demo

A small shop page for the fictional brand Mesa y Masa with Checkout.com's Flow component embedded in it. It creates real payments in a Checkout.com sandbox account. Built for a live demo, not for production.

## Run it

You need Node.js 20.6 or newer and a Checkout.com sandbox account.

```
npm install
cp .env.example .env
```

Open `.env` and fill in `CKO_SECRET_KEY` (scope `payment-sessions`) and `CKO_PUBLIC_KEY` (scopes `payment-sessions:pay` and `vault:tokenization`). `CKO_PREFIX` and `CKO_PROCESSING_CHANNEL_ID` are specific to the sandbox account.

```
npm start
```

Then open http://localhost:3000. The page needs internet access: Flow loads from Checkout.com and every payment goes to the sandbox.

`npm run probe` prints the payment methods the sandbox offers for Spain, Portugal and France without opening a browser. Run it first if something looks wrong.

## How it works

`server.js` has one endpoint that matters. `POST /api/session` receives a country and a basket id, looks up the price on the server, and asks Checkout.com for a payment session (`session.js`). `public/app.js` hands that session to Flow and mounts it in the page. The only thing that changes between Spain, Portugal and France is `billing.address.country` in the session request.

## Test data

| Method | What to enter |
| --- | --- |
| Card (Visa) | `4242 4242 4242 4242`, expiry `12/30`, code `100` |
| Card with a 3DS challenge (Mastercard) | `5385 3083 6013 5181`, expiry `12/30`, code `100`, then password `Checkout1!` |
| MB WAY | phone `12345678` (the sandbox fills in `+777`) |
| Multibanco | any name, then Pay. The shop redirects to a test page titled "PPRO Mock Authenticator"; press Approve and it returns to the shop. |
| French co-badged card | `5137 2100 0000 0018`, expiry `12/30`, code `100`. Flow offers Cartes Bancaires or Mastercard. |
| French card, Cartes Bancaires only | `4010 0617 0000 0021`, expiry `12/30`, code `100` |

Baskets of 30 EUR or more ask for 3D Secure. Smaller baskets skip it and ask for the low-value exemption at authorization, with an automatic upgrade to 3D Secure if the bank refuses. In the sandbox the test card decides whether a challenge appears; the simulator password is `Checkout1!`.

## Demo script

1. Before the meeting: run `npm start`, open the shop in a clean Chrome profile, and open the sandbox dashboard at Payments, Processing, All payments in a second tab.
2. Show the page. It is Mesa y Masa's own page and colours; the payment form is part of it, not a redirect.
3. Type the Visa test card slowly. The number groups itself and the Visa mark appears. Nobody picked a card type.
4. Press Pay. The confirmation appears on the same page.
5. Switch "Deliver to" to Portugal. MB WAY and Multibanco appear. The page and the code are the same; the server sent a different billing country.
6. Pay with MB WAY using the test phone number. It completes on the page.
7. Mention Multibanco: the customer gets a payment reference on a hosted page and comes back to the shop. Show it only if asked.
8. Switch to France. The Cartes Bancaires mark joins the other three. Type the co-badged French test card. "Choose your preferred scheme" appears with the Cartes Bancaires and Mastercard marks. Cartes Bancaires is a card scheme, so it lives inside the card form rather than as a separate button.
9. Switch the basket to the pizza oven. The same form takes a 25 EUR and a 900 EUR payment.
10. Go to the dashboard tab. The payments made a minute ago are listed with their method and status.

## What was verified

Checked live against the sandbox on 1 December 2026:

- Sessions for Spain, Portugal and France return the expected methods; Portugal adds MB WAY and Multibanco.
- A Visa test card pays without leaving the page. Flow formats the number and detects the brand on its own.
- MB WAY with the test phone number is captured.
- Multibanco goes through the simulator, is captured, and returns to the shop.
- The French test card `4010 0617 0000 0021` is captured and shows as Cartes Bancaires in the dashboard.
- The first four payments appear under All payments with status Captured and response code 10000.
- Typing the co-badged card `5137 2100 0000 0018` makes Flow show "Choose your preferred scheme" with Cartes Bancaires preselected. The two `4010…` test cards show the Cartes Bancaires mark only.
- The 900 EUR basket pays with the Visa test card.
- The Mesa y Masa colours apply to the Flow form, and switching country or basket remounts it.
- The 25 EUR basket pays with the Visa test card and no challenge, using the low-value exemption at authorization.
- Spain and Portugal show the Visa, Mastercard and Amex marks; France adds Cartes Bancaires. In Spain the co-badged French card is treated as a plain Mastercard, with no scheme choice.
- With 3D Secure on, the Mastercard challenge card shows a challenge on the 900 EUR basket, and the co-badged French card `5137 2100 0000 0018` pays after the scheme choice. The first five results above were recorded before 3D Secure was switched on.
- Recorded run, 1 December, 20:18 to 20:24: after a payment the form is replaced by the order confirmation, and "Start a new order" brings back a fresh form.
- The 3DS challenge on the 900 EUR basket opens as an overlay on top of the shop page, and the customer returns to the confirmation with the oven still selected.
- MB WAY completes on the page, after about 45 to 60 seconds on "Approve payment on the MB WAY app".
- The co-badged French card pays the 25 EUR basket with no challenge; the dashboard shows authorization and capture only.
- A Multibanco payment that has been started but not yet paid shows as "Deferred Capture" in the dashboard.
- Multibanco end to end, 20:34 and 20:38: redirect to the test page, Approve, and back on the shop's confirmation with Portugal still selected.

Known limit of automated runs:

- Driven by hand, Multibanco returned to the shop on 1 December at about 23:54. Driven through a browser automation extension it returned twice (20:34, 20:38) and then failed three times (23:16, 23:19, 23:32): the browser stayed on a Checkout.com redirect address, although each payment was captured. The cause is unknown. Run the Multibanco step by hand.

Not verified:

- The automatic upgrade to 3D Secure when a bank refuses the exemption.
- Google Pay. The button is shown but nobody has paid with it.
- Browsers other than Chrome, and any network other than the one it was built on.
