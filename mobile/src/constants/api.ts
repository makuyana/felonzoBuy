/**
 * Origin of the FelonzoBuy API.
 *
 * A phone running Expo Go cannot use localhost: that address is the phone
 * itself. Set EXPO_PUBLIC_API_URL to your computer's LAN address, for example
 * http://192.168.1.20:3000, then restart Metro with `npx expo start -c`.
 * The fallback is only useful for web and for a simulator on the same machine.
 */
const configured = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/$/, '');

export const API_URL = configured || 'http://localhost:3000';
