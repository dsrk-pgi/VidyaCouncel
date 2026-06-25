import multer from 'multer';
import path from 'path';
import fs from 'fs';

const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

function createStorage(subfolder = '') {
  return multer.diskStorage({
    destination(req, _file, cb) {
      const candidateId = req.params.id || req.user.id;
      const dir = path.join(UPLOAD_DIR, candidateId, subfolder);
      fs.mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename(_req, file, cb) {
      const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
      cb(null, `${Date.now()}-${safeName}`);
    },
  });
}

function createUpload(subfolder = '') {
  return multer({
    storage: createStorage(subfolder),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter(_req, file, cb) {
      const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
      if (allowed.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('Only PDF, JPG, and PNG files are allowed'));
      }
    },
  });
}

export const documentUpload = createUpload('');
export const cnetDocumentUpload = createUpload('cnet');
export { UPLOAD_DIR };
