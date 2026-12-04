const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const pool = require('./db');
const { storePrivate, readPrivate: readRemote } = require('./storage');

const privateDir = path.join(__dirname, 'private');
fs.mkdirSync(privateDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: privateDir,
    filename: (_req, file, callback) => {
      const ext = file.mimetype === 'image/png' ? '.png' : '.jpg';
      callback(null, `${crypto.randomBytes(16).toString('hex')}${ext}`);
    },
  }),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!/^image\/(jpeg|jpg|png|webp)$/.test(file.mimetype)) {
      callback(new Error('Images only'));
      return;
    }
    callback(null, true);
  },
});

function isPrivatePath(value) {
  return typeof value === 'string' && /^private\/[a-zA-Z0-9._-]+$/.test(value);
}

function savePrivate(req, res) {
  upload.single('photo')(req, res, async (err) => {
    if (err || !req.file) {
      return res.status(400).json({ error: 'Could not save that file' });
    }
    const stored = `private/${req.file.filename}`;
    const kind = String(req.query.kind || 'document').slice(0, 40);
    try {
      const remote = await storePrivate(req.file.path, req.file.filename, req.file.mimetype);
      if (remote === false) {
        return res.status(502).json({ error: 'Could not store that file' });
      }
      await pool.query(
        `INSERT INTO verification_files (user_id, path, kind) VALUES ($1, $2, $3)`,
        [req.user.id, stored, kind]
      );
      res.status(201).json({ path: stored });
    } catch (error) {
      console.error('savePrivate failed:', error.code || 'error');
      res.status(500).json({ error: 'Could not record that file' });
    }
  });
}

async function readPrivate(req, res) {
  const name = path.basename(String(req.params.name || ''));
  if (!name) return res.status(400).json({ error: 'Missing file' });
  try {
    const owned = await pool.query(
      `SELECT 1 FROM verification_files WHERE user_id = $1 AND path = $2`,
      [req.user.id, `private/${name}`]
    );
    if (!owned.rows.length) return res.status(404).json({ error: 'File not found' });
    res.set('Cache-Control', 'private, no-store');
    const remote = await readRemote(name);
    if (remote) return res.type(path.extname(name) || 'jpg').send(remote);
    res.sendFile(path.join(privateDir, name));
  } catch (err) {
    console.error('readPrivate failed:', err.code || 'error');
    res.status(500).json({ error: 'Could not open that file' });
  }
}

module.exports = { savePrivate, readPrivate, isPrivatePath };
