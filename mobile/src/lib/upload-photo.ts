import { File, UploadType } from 'expo-file-system';
import { Platform } from 'react-native';

import { API_URL } from '@/constants/api';

export async function uploadPhoto(uri: string, token: string | null): Promise<string> {
  if (!token) {
    throw new Error('Sign in before adding a photo');
  }

  if (Platform.OS === 'web') {
    const source = await fetch(uri);
    const blob = await source.blob();
    const body = new FormData();
    body.append('photo', blob, 'photo.jpg');
    const response = await fetch(`${API_URL}/uploads`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || typeof data.url !== 'string') {
      throw new Error(typeof data.error === 'string' ? data.error : 'Could not upload a photo');
    }
    return data.url;
  }

  const file = new File(uri);
  const result = await file.upload(`${API_URL}/uploads`, {
    uploadType: UploadType.MULTIPART,
    fieldName: 'photo',
    mimeType: 'image/jpeg',
    headers: { Authorization: `Bearer ${token}` },
  });
  let data: { url?: string; error?: string } = {};
  try {
    data = JSON.parse(result.body || '{}');
  } catch {
    data = {};
  }
  if (result.status < 200 || result.status >= 300 || typeof data.url !== 'string') {
    throw new Error(typeof data.error === 'string' ? data.error : 'Could not upload a photo');
  }
  return data.url;
}

export async function uploadPrivate(uri: string, token: string, kind: string): Promise<string> {
  const endpoint = `${API_URL}/verification/files?kind=${encodeURIComponent(kind)}`;
  if (Platform.OS === 'web') {
    const source = await fetch(uri);
    const blob = await source.blob();
    const body = new FormData();
    body.append('photo', blob, 'photo.jpg');
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || typeof data.path !== 'string') {
      throw new Error(typeof data.error === 'string' ? data.error : 'Could not store that file');
    }
    return data.path;
  }
  const file = new File(uri);
  const result = await file.upload(endpoint, {
    uploadType: UploadType.MULTIPART,
    fieldName: 'photo',
    mimeType: 'image/jpeg',
    headers: { Authorization: `Bearer ${token}` },
  });
  let data: { path?: string; error?: string } = {};
  try {
    data = JSON.parse(result.body || '{}');
  } catch {
    data = {};
  }
  if (result.status < 200 || result.status >= 300 || typeof data.path !== 'string') {
    throw new Error(typeof data.error === 'string' ? data.error : 'Could not store that file');
  }
  return data.path;
}
