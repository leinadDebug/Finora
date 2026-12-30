![Finora: money, made calm](docs/readme/hero.jpg)

<p align="center">
  <b>A calm money app for iOS and Android.</b><br>
  Send, save and see where it goes, then keep a little for yourself.
</p>

<p align="center">
  <a href="#run-it"><b>Try the demo</b></a> &nbsp;·&nbsp;
  <a href="#everything-inside">Features</a> &nbsp;·&nbsp;
  <a href="#under-the-hood">For developers</a>
</p>

> **Finora is a prototype.** All money is simulated: no bank rails, no real card numbers.

## Keep your own jara

In a Nigerian market, *jara* is the little extra a seller puts on top after you have paid.
Most money apps help you pay everyone else. Finora reminds you to give some to yourself.

## Send money without second-guessing

![Choosing a person, checking the details and seeing the money sent](docs/readme/send.jpg)

You see the recipient, the bank, the fee and your balance afterwards **before** anything moves.
A retry after a dropped connection does not pay twice.

## See it, save it, steer it

![Savings goals, spending insights and card controls](docs/readme/save.jpg)

- **Goals and round-ups:** spare change from card purchases goes toward what you want.
- **Insights:** this month against last, with budgets that show what is left.
- **Cards:** freeze, set limits and check card spending in a tap.

## Light or dark

![Activity, a group trip and insights in dark mode](docs/readme/dark.jpg)

## Everything inside

| | |
|---|---|
| **Pay and get paid** | Send, request, add money, payment links, gifts, QR code |
| **Share costs** | Groups, receipt splitting, money pools |
| **Stay on top** | Activity search and export, insights, budgets, bills, subscriptions, scheduled payments, statements |
| **Grow** | Savings goals, round-ups, investing, rewards and referrals |
| **Move money around** | Wallet, linked banks, cash out, cheque deposit, currency conversion, sending abroad |
| **Borrow** | Short loan, pay-over-time |
| **Stay safe** | Passcode, biometric lock, card controls, identity check |
| **Make it yours** | Light and dark themes, card colours, help |

Camera, bank, market and tap-to-pay features are stand-ins. See [what is simulated](#what-is-simulated).

---

## Under the hood

Expo (React Native) app plus an Express API with JSON persistence.

## Run it

You need Node.js 20+. Local iOS builds need a Mac with Xcode; local Android builds need Android Studio.
Cloud builds (below) need neither, on any computer.

```bash
# Terminal 1: API on http://localhost:4000/api/v1
cd server
npm install
npm run dev

# Terminal 2: app
cd mobile
npm install
npx expo run:ios       # Mac only
npx expo run:android   # Windows, Mac or Linux, with an emulator or USB phone
```

`npm start` also works with Expo Go, but only a version that supports SDK 58.
The app finds the API on the same machine that runs Expo, so a phone on the same Wi-Fi needs no setup.
To override, set `EXPO_PUBLIC_API_URL` (see `mobile/.env.example`).

**Demo login:** tap **Use demo account** (`demo@finora.app` / `FinoraDemo2026!`).
Demo data is generated on first start, dated relative to that day.
To start over: Profile → Settings (gear) → Account and budget → Reset demo data, or stop the API and run `npm run seed`.

## Android APK in the cloud (no Android Studio)

1. Start the API on your computer (`npm run dev` in `server/`).
2. Find your computer's network address (`ipconfig` on Windows, `ifconfig` on Mac/Linux) and put it in
   `mobile/eas.json` under `preview.env.EXPO_PUBLIC_API_URL`. The `192.168.1.20` there is a placeholder.
3. Build:

   ```bash
   cd mobile
   npm install -g eas-cli
   eas login                                    # free Expo account
   eas build -p android --profile preview
   ```

   On the first run, accept creating the project and a new Android keystore. If it asks about git, let it
   initialise one.
4. Open the build link on your phone, download the APK and install it. Keep the phone on the same Wi-Fi as
   the API, and allow Node.js through your computer's firewall if asked.

The address is baked into the APK: rebuild if it changes.

**iOS in the cloud:** `eas build -p ios` also works from any computer, but installing on a real iPhone needs a
paid Apple Developer account.

## What is simulated

- **Camera:** QR scanning, ID, selfie, cheque and receipt capture do not use it.
- **Banks:** linking never asks for a bank password or code. Manual verification uses fixed 32 and 45 kobo deposits.
- **Markets and FX:** share prices, charts and exchange rates are invented (`server/src/services/market.ts`).
- **NFC:** tap to pay records a test card purchase.
- **Ask:** rule-based answers from your own figures. No AI model and no network calls beyond the local API.
- **Saved only:** payments abroad, login alerts, two-step verification, get paid early and some notification
  switches are stored but change no behaviour. Auto-invest and scheduled payments do not run in the background.

## Motion

The Motion library is for web pages and cannot run in React Native. Its default spring and easing values are
ported to Reanimated in `mobile/src/constants/motion.ts`. Turn on Reduce motion (or the device setting) to calm it.

## Checks

```bash
cd server && npm test && npm run typecheck
cd mobile && npm run typecheck
```

## Layout

```
server/src
  config/ routes/ controllers/ services/ repositories/ middleware/ validators/ utils/ types/
server/test            26 unit and integration tests
mobile/app/(app)       signed-in screens (Expo Router); (tabs)/ holds the four tabs
mobile/src
  components/{ui,dashboard,payments,transactions,cards,charts}
  api/ stores/ hooks/ types/ utils/ constants/
```

## How money stays consistent

- Amounts are integer kobo everywhere.
- Balances change only in `services/ledger.ts`, inside one repository transaction with the history entry.
- Writes are queued, applied to a copy, then saved by temp file + fsync + rename. A failure changes nothing.
- Transfers, deposits, requests and card purchases need an `Idempotency-Key`. The app stores the key until
  the outcome is known, so retrying after a timeout or app kill does not pay twice.
- The app never updates a balance optimistically, and never queues payments while offline.

## API (`/api/v1`)

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/login` `register` `logout` `logout-others` `password` |
| Accounts | `GET /accounts`, `GET/PATCH /accounts/me`, `PATCH /accounts/me/preferences`, `PUT /accounts/budget`, `POST /accounts/reset-demo` |
| Transactions | `GET /transactions` (`q`, `direction`, `category`, `cardId`, `from`, `to`, `min`, `max`, `sort`, `offset`, `limit`), `GET /transactions/:id` |
| Money | `POST /transfers`, `POST /deposits` |
| Beneficiaries | `GET/POST /beneficiaries`, `PATCH/DELETE /beneficiaries/:id` |
| Requests | `GET/POST /payment-requests`, `POST /payment-requests/:id/simulate-payment`, `/cancel` |
| Cards | `GET/POST /cards`, `PATCH /cards/:id`, `POST /cards/:id/purchases` |
| Analytics | `GET /analytics/spending?month=YYYY-MM` |
| Notifications | `GET /notifications`, `POST /notifications/:id/read`, `/read-all` |
| Features | `GET /hub`, `POST /hub/:operation` (operations that move money need an `Idempotency-Key`) |

## Design notes

- Type is Faculty Glyphic, which matches the reference lettering. It has no ₦ glyph, so the symbol uses the
  system font. For SF Pro throughout, set `FONT` to `undefined` in `mobile/src/constants/theme.ts`.
- Portraits are original illustrations drawn in code. Banks and stocks use neutral icons, not real logos.
- Text size follows the device setting. There are no alternate app icons.

## Limits of a prototype

- One API process per data file. Use a real database before running more than one.
- Local HTTP only, and Android is configured to allow it. Before real use, serve the API over TLS and remove
  `usesCleartextTraffic` from `app.json`.
- The offline cache in AsyncStorage is not encrypted (the session token is, in SecureStore). It is cleared on logout.
- Notifications are an in-app inbox, not push.
- The API rate limit is in memory and resets on restart.
