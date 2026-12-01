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

After you pull, run migrate again. It is safe to repeat. It adds listing photos, saved items, orders, item or service columns, and `avatar_url` on users.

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
