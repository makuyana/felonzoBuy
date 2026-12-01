const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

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

function savePhoto(req, res) {
  upload.single('photo')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: 'Could not save that photo' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'Choose a photo' });
    }
    res.status(201).json({ url: `/uploads/${req.file.filename}` });
  });
}

module.exports = { uploadDir, savePhoto };
