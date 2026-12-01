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

export function mediaUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('file:') || url.startsWith('content:') || url.startsWith('ph:') || url.startsWith('assets-library:')) {
    return url;
  }
  if (url.startsWith('http://') || url.startsWith('https://')) {
    try {
      const parsed = new URL(url);
      if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
        return `${API_URL}${parsed.pathname}`;
      }
    } catch {
      return url;
    }
    return url;
  }
  const path = url.startsWith('/') ? url : `/${url}`;
  return `${API_URL}${path}`;
}

export function authHeaders(token: string | null, json = true): Record<string, string> {
  const headers: Record<string, string> = {};
  if (json) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}
