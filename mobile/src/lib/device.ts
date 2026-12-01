import * as SecureStore from 'expo-secure-store';

export async function deviceId(): Promise<string> {
  const existing = await SecureStore.getItemAsync('device_id');
  if (existing) return existing;
  const created = `d${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  await SecureStore.setItemAsync('device_id', created);
  return created;
}
