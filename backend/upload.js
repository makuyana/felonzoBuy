const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { storePublic } = require('./storage');

const uploadDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_req, file, callback) => {
    const ext = file.mimetype === 'image/png' ? '.png' : file.mimetype === 'image/webp' ? '.webp' : '.jpg';
    callback(null, `${crypto.randomBytes(16).toString('hex')}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!/^image\/(jpeg|jpg|png|webp)$/.test(file.mimetype)) {
      callback(new Error('Images only'));
      return;
    }
    callback(null, true);
  },
});

async function makeSizes(filePath) {
  const sharp = require('sharp');
  const tmp = `${filePath}.tmp`;
  await sharp(filePath)
    .rotate()
    .resize(1280, 1280, { fit: 'inside', withoutEnlargement: true })
    .toFile(tmp);
  fs.renameSync(tmp, filePath);
  const thumb = filePath.replace(/(\.[^.]+)$/, '_thumb$1');
  await sharp(filePath)
    .resize(480, 480, { fit: 'inside', withoutEnlargement: true })
    .toFile(thumb);
}

function savePhoto(req, res) {
  upload.single('photo')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: 'Could not save that photo' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'Choose a photo' });
    }
    try {
      await makeSizes(req.file.path);
    } catch (error) {
      console.error('resize failed:', error.code || 'error');
    }
    let url = `/uploads/${req.file.filename}`;
    try {
      const remote = await storePublic(req.file.path, req.file.filename, req.file.mimetype);
      if (remote === false) {
        return res.status(502).json({ error: 'Could not store that photo' });
      }
      if (remote) url = remote;
    } catch (error) {
      console.error('public storage failed:', error.code || 'error');
      return res.status(502).json({ error: 'Could not store that photo' });
    }
    res.status(201).json({ url });
  });
}

module.exports = { uploadDir, savePhoto };
