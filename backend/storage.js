const fs = require('fs');

function configured() {
  return Boolean(
    process.env.SUPABASE_URL &&
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    process.env.SUPABASE_STORAGE_BUCKET
  );
}

function root() {
  return process.env.SUPABASE_URL.replace(/\/$/, '');
}

function headers(contentType) {
  return {
    Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
    apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    'Content-Type': contentType || 'application/octet-stream',
    'x-upsert': 'true',
  };
}

async function put(objectPath, filePath, contentType) {
  const bucket = process.env.SUPABASE_STORAGE_BUCKET;
  const response = await fetch(`${root()}/storage/v1/object/${bucket}/${objectPath}`, {
    method: 'POST',
    headers: headers(contentType),
    body: fs.readFileSync(filePath),
  });
  if (!response.ok) {
    console.error('storage upload failed:', response.status);
    return false;
  }
  return true;
}

async function storePublic(filePath, filename, contentType) {
  if (!configured()) return null;
  const ok = await put(`listings/${filename}`, filePath, contentType);
  if (!ok) return null;
  return `${root()}/storage/v1/object/public/${process.env.SUPABASE_STORAGE_BUCKET}/listings/${filename}`;
}

async function storePrivate(filePath, filename, contentType) {
  if (!configured()) return null;
  const ok = await put(`private/${filename}`, filePath, contentType);
  return ok ? `private/${filename}` : null;
}

async function readPrivate(filename) {
  if (!configured()) return null;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET;
  const response = await fetch(`${root()}/storage/v1/object/${bucket}/private/${filename}`, {
    headers: {
      Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
      apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    },
  });
  if (!response.ok) return null;
  return Buffer.from(await response.arrayBuffer());
}

module.exports = { configured, storePublic, storePrivate, readPrivate };
