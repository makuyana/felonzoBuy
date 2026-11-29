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

Put your real `DATABASE_URL` and `JWT_SECRET` in `backend/.env`. `npm run db:check` prints whether the database connected and whether the users, listings, conversations, messages and reviews tables exist. It does not print the URL. `npm run migrate` is safe to run again.

App, in Expo Go. Create `mobile/.env` with your computer's LAN address from `ipconfig`:

```bash
EXPO_PUBLIC_API_URL=http://192.168.1.20:3000
```

`localhost` is the phone itself, so Expo Go cannot use it to reach the PC.

```bash
cd mobile
npm install
npx expo start -c
```
