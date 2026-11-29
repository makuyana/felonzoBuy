# FelonzoBuy

South African marketplace app. The Expo project is `mobile/`. Do not run commands from `mobile/mobile`.

## Windows Git Bash

From the repo root.

App, in Expo Go:

```bash
cd mobile
npm install
npx expo start -c
```

A phone cannot reach `localhost`. That name is the phone itself. Before `npx expo start -c`, point the app at your computer's LAN address (the same Wi-Fi as the phone):

```bash
export EXPO_PUBLIC_API_URL=http://192.168.1.20:3000
```

Replace `192.168.1.20` with the IPv4 address from `ipconfig`. The backend must be listening on port 3000, and Windows Firewall must allow it.

Backend, in a second Git Bash window, from the repo root:

```bash
cd backend
npm install
npm run dev
```

`backend/.env` is not committed. It needs `DATABASE_URL` and `JWT_SECRET`. The server listens on port 3000.
