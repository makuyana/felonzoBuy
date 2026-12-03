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

## Launching the demo

The phone build talks to `EXPO_PUBLIC_API_URL`. For a local Expo Go session that is your computer's LAN address. For the installable APK, set it to the Render URL before you build.

### 1. Backend on Render

Create a Render web service from this repo, or use `render.yaml`. Root directory is `backend`. Build is `npm install`. Start is `npm start`. Health check is `/health`.

Set these in the Render dashboard. Do not commit the values.

- `NODE_ENV` = `production`
- `DATABASE_URL` = your Supabase connection string (Session pooler is fine)
- `JWT_SECRET` = a long random string. The server refuses to start in production without it.
- `CORS_ORIGIN` = optional. Leave empty to allow the app.
- `SUPABASE_URL` = your project URL
- `SUPABASE_SERVICE_ROLE_KEY` = the service role key. This is a secret.
- `SUPABASE_STORAGE_BUCKET` = a bucket name, for example `felonzobuy`

Render's disk is wiped on each deploy. With those three Supabase variables set, listing photos go to public Storage and identity files go to a `private/` prefix in the same bucket. The private files are still only returned to the signed-in owner. Without the variables, files stay on local disk, which is fine on your PC and not fine on Render.

Create the Storage bucket in Supabase and mark it public if you want listing photos to load from the public object URL. Keep the `private/` prefix out of any public listing policy if the bucket is public; the app never publishes those paths.

From your PC, against the same database:

```bash
cd backend
npm install
npm run migrate
npm run seed
```

`npm run seed` adds two demo accounts if they are not already there. Password for both is `DemoPass1`.

- `thabo.demo@felonzo.test`
- `lerato.demo@felonzo.test`

Listings are titled `Demo · ...`.

### 2. Android APK

In `mobile/eas.json`, replace `https://YOUR-SERVICE.onrender.com` with your Render URL, and fill `EXPO_PUBLIC_FEEDBACK_EMAIL` and `EXPO_PUBLIC_FEEDBACK_WHATSAPP` (digits only, country code, no plus) if you want Settings → Send feedback to open.

```bash
cd mobile
npm install
npx eas-cli login
npx eas-cli build -p android --profile preview
```

EAS prints a link to the APK. Share that. The app name is FelonzoBuy, version 0.1.0, package `com.felonzo.buy`.

### 3. Expo Go fallback

Skip the APK. Put the Render URL, or your LAN IP, in `mobile/.env`:

```bash
EXPO_PUBLIC_API_URL=https://YOUR-SERVICE.onrender.com
EXPO_PUBLIC_FEEDBACK_EMAIL=you@example.com
EXPO_PUBLIC_FEEDBACK_WHATSAPP=27820000000
```

```bash
cd mobile
npx expo start -c
```

The first launch shows three short screens. Settings is labelled Demo and has Send feedback. Checkout says Demo and does not take a card.
