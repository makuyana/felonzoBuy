const fs = require('fs');

function root() {
  return String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
}

function publicConfigured() {
  return Boolean(root() && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.SUPABASE_STORAGE_BUCKET);
}

function privateConfigured() {
  const bucket = process.env.SUPABASE_PRIVATE_BUCKET;
  if (!root() || !process.env.SUPABASE_SERVICE_ROLE_KEY || !bucket) return false;
  if (bucket === process.env.SUPABASE_STORAGE_BUCKET) return false;
  return true;
}

function authHeaders(contentType) {
  const headers = {
    Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
    apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };
  if (contentType) headers['Content-Type'] = contentType;
  return headers;
}

function safeName(filename) {
  const name = String(filename || '');
  if (!/^[a-zA-Z0-9._-]+$/.test(name)) return '';
  return name;
}

function publicPrefix() {
  if (!publicConfigured()) return '';
  return `${root()}/storage/v1/object/public/${process.env.SUPABASE_STORAGE_BUCKET}/listings/`;
}

function isStoredImageUrl(value) {
  if (typeof value !== 'string' || value.length > 500) return false;
  if (value.includes('..') || value.includes('\\') || value.includes('\0')) return false;
  if (value.startsWith('/uploads/')) {
    const name = value.slice('/uploads/'.length);
    return name.length > 0 && !name.includes('/');
  }
  const prefix = publicPrefix();
  if (!prefix || !value.startsWith(prefix)) return false;
  const name = value.slice(prefix.length);
  return name.length > 0 && !name.includes('/') && !name.includes('?');
}

async function put(bucket, objectPath, filePath, contentType) {
  const response = await fetch(`${root()}/storage/v1/object/${encodeURIComponent(bucket)}/${objectPath}`, {
    method: 'POST',
    headers: { ...authHeaders(contentType), 'x-upsert': 'true' },
    body: fs.readFileSync(filePath),
  });
  if (!response.ok) {
    console.error('storage upload failed:', response.status);
    return false;
  }
  return true;
}

async function storePublic(filePath, filename, contentType) {
  if (!publicConfigured()) return null;
  const name = safeName(filename);
  if (!name) return false;
  const ok = await put(process.env.SUPABASE_STORAGE_BUCKET, `listings/${name}`, filePath, contentType);
  if (!ok) return false;
  return `${publicPrefix()}${name}`;
}

async function storePrivate(filePath, filename, contentType) {
  const bucket = process.env.SUPABASE_PRIVATE_BUCKET;
  if (bucket && bucket === process.env.SUPABASE_STORAGE_BUCKET) return false;
  if (!privateConfigured()) return null;
  const name = safeName(filename);
  if (!name) return false;
  const ok = await put(process.env.SUPABASE_PRIVATE_BUCKET, name, filePath, contentType);
  return ok ? `private/${name}` : false;
}

async function readPrivate(filename) {
  if (!privateConfigured()) return null;
  const name = safeName(filename);
  if (!name) return null;
  const bucket = process.env.SUPABASE_PRIVATE_BUCKET;
  const response = await fetch(`${root()}/storage/v1/object/${encodeURIComponent(bucket)}/${name}`, {
    headers: authHeaders(),
  });
  if (!response.ok) return null;
  return Buffer.from(await response.arrayBuffer());
}

module.exports = {
  configured: publicConfigured,
  privateConfigured,
  storePublic,
  storePrivate,
  readPrivate,
  isStoredImageUrl,
};
