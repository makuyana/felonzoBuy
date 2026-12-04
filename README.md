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

You need three accounts you create yourself: Supabase (database and file storage), Render (the API), and an Expo account (the Android APK). Do not commit the values. `backend/.env` and `mobile/.env` stay on your machine.

### 1. Supabase

Create a project.

In Storage, create two buckets:

- A public bucket for listing photos. Example name: `felonzobuy`.
- A private bucket for identity documents. Example name: `felonzobuy-private`. Leave this one private. Do not use the public bucket for it.

Copy these for the next step. The names are the env vars. The values stay in the dashboards.

- `DATABASE_URL` — Project Settings → Database → Connection string → URI, Session pooler. Use that on Render. The direct host is often IPv6-only and Render cannot reach it.
- `SUPABASE_URL` — Project Settings → Data API → Project URL.
- `SUPABASE_SERVICE_ROLE_KEY` — Project Settings → API keys → `service_role`. This bypasses row security. It is a secret.
- `SUPABASE_STORAGE_BUCKET` — the public bucket name.
- `SUPABASE_PRIVATE_BUCKET` — the private bucket name. It must be a different bucket.

### 2. Render

In the Render dashboard, New → Blueprint, and pick this repo. Render reads `render.yaml`.

That file creates a web service named `felonzobuy`. Root directory `backend`. Build command `npm install`. Start command `npm start`. Health check `/health`.

If you create the service by hand instead, use those same settings.

`render.yaml` sets `NODE_ENV` to `production` and lists the other variables with empty values. Fill them in the Render dashboard when it asks:

- `DATABASE_URL`
- `JWT_SECRET` — generate one locally with `openssl rand -base64 32`. Production exits on startup if this is missing, shorter than 24 characters, or still the example string from `.env.example`.
- `CORS_ORIGIN` — leave blank. The native app does not need it.
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SUPABASE_STORAGE_BUCKET`
- `SUPABASE_PRIVATE_BUCKET`

Deploy. Open `https://<your-service>.onrender.com/health`. A ready service returns `{"status":"ok","database":"connected"}`. A free instance sleeps when idle. The first request after sleep takes a minute.

Render's disk is wiped on every deploy. Listing photos go to the public bucket. Identity files go only to the private bucket and are returned only to the signed-in owner. If those variables are unset, files stay on local disk, which disappears on Render.

### 3. Migrate and seed

On your computer, point `backend/.env` at the same Supabase database. `cp .env.example .env`, then set `DATABASE_URL` and `JWT_SECRET`. `NODE_ENV` can stay `development` for this.

```bash
cd backend
npm install
npm run migrate
npm run seed
```

`npm run migrate` is safe to run again. `npm run seed` inserts the demo rows once. A second run prints `demo data already present` and does not add duplicates.

Password for both accounts is `DemoPass1`.

- `thabo.demo@felonzo.test`
- `lerato.demo@felonzo.test`

Listings are titled `Demo · ...`.

### 4. Android APK

`mobile/eas.json` profile `preview` builds an installable APK. `EXPO_PUBLIC_API_URL` is `https://felonzobuy.onrender.com`. If Render gave the service a different host, change that one value to the exact `https://` URL before you build.

```bash
cd mobile
npm install
npx eas-cli login
npx eas-cli build -p android --profile preview
```

The first build asks you to create an Expo project for this app. Accept it. The package is already `com.felonzo.buy`, the name is FelonzoBuy, and the version is 0.1.0.

Settings → Send feedback opens `EXPO_PUBLIC_FEEDBACK_URL` (a `mailto:` or `https://wa.me/` link). You can set `EXPO_PUBLIC_FEEDBACK_WHATSAPP` (digits, country code, no plus) or `EXPO_PUBLIC_FEEDBACK_EMAIL` instead. Put the value in `mobile/eas.json` under the preview env before this build, or in `mobile/.env` for Expo Go. If none is set, the button writes to `hello@felonzobuy.co.za`.

When the build finishes, EAS prints a link to the APK. Send that link to testers. They install it directly. Android will ask them to allow installs from the browser.

### 5. Expo Go fallback

Skip the APK. Create `mobile/.env` (do not commit it) with the Render URL:

```bash
EXPO_PUBLIC_API_URL=https://felonzobuy.onrender.com
```

```bash
cd mobile
npx expo start -c
```

Testers open Expo Go and scan the QR code. If they are not on your Wi-Fi, start Metro with `npx expo start --tunnel` instead. The API itself is on Render, so the phone does not need to reach your computer for data.
