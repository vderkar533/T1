const path = require('path');
const fs = require('fs');
const multer = require('multer');
const env = require('../config/env');

const ticketUploadDir = path.join(process.cwd(), 'uploads', 'tickets');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdir(ticketUploadDir, { recursive: true }, (err) => cb(err, ticketUploadDir));
  },
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: env.uploadMaxMb * 1024 * 1024 }
});

module.exports = upload;
