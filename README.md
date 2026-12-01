# FelonzoBuy

South African marketplace app. The Expo project is `mobile/`. Do not run commands from `mobile/mobile`.

## Windows Git Bash

From the repo root. The phone and the PC must be on the same Wi-Fi, and Windows Firewall must allow port 3000.

Backend:

```bash
cd backend
npm install
cp .env.example .env
npm run migrate
npm run db:check
npm start
```

Put your real `DATABASE_URL` and `JWT_SECRET` in `backend/.env`. `npm run db:check` prints whether the database connected and whether the tables exist. It does not print the URL.

After you pull, run migrate again. It is safe to repeat. It adds listing photos, saved items, orders, item or service columns, `avatar_url`, one chat thread per pair of people, offers, escrow orders, views, notifications, verification, and the settings columns.

## Recommended order

Home and Browse can sort by a score from `backend/ranking.js`:

- Recency decays over about three days (up to 40).
- A photo adds 15.
- Views add 0.25 each, capped.
- Each save adds 3. Each message or offer adds 2.
- A verified seller adds 10. Seller rating adds 2 points per star.
- Listings under 36 hours old get 12. Listings older than 21 days lose 18.

Recently listed stays as its own sort, newest first. The owner’s own opens do not count as views, and the same person or device counts once per day.

## Identity check

The live selfie is required after the identity document. `backend/faceMatch.js` is the provider slot. Test mode stores the document and the liveness frames privately and leaves the check pending review. The ID badge appears only when the document is approved and the face match is passed.

Providers to plug in later, including ones that can work for South Africa: Smile ID, VerifyNow, Onfido, and AWS Rekognition. A Department of Home Affairs or HANIS lookup has to go through a provider licensed for that data.

Selfies and identity documents are not served from public `/uploads`. They are kept while the account is open and while a dispute or the law requires, then deleted. POPIA consent is stored with the submission. Bank account numbers are stored for a future bank-verification API and only the last four digits are returned. Card numbers are rejected.

```bash
cd backend
npm install
npm run migrate
```

App, in Expo Go. The phone and the PC must stay on the same Wi-Fi, and Windows Firewall must allow port 3000. Create `mobile/.env` with your computer's LAN address from `ipconfig`. `localhost` is the phone itself.

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.20:3000
```

```bash
cd mobile
npm install
npx expo start -c
```
