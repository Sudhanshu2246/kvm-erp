import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { env } from '../config/env.js';
import { UPLOAD_LIMITS } from '../config/constants.js';
import { ApiError } from '../utils/ApiError.js';

const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const DOC_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const SPREADSHEET_MIME_TYPES = new Set([
  'text/csv',
  'application/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

function ensureUploadSubdir(subdir) {
  const dir = path.resolve(process.cwd(), env.uploadDir, subdir);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function createDiskStorage(subdir) {
  return multer.diskStorage({
    destination(_req, _file, cb) {
      cb(null, ensureUploadSubdir(subdir));
    },
    filename(_req, file, cb) {
      const ext = path.extname(file.originalname).toLowerCase();
      const base = path
        .basename(file.originalname, ext)
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 40);
      cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}-${base}${ext}`);
    },
  });
}

export const uploadPhoto = (subdir = 'photos') =>
  multer({
    storage: createDiskStorage(subdir),
    limits: { fileSize: UPLOAD_LIMITS.IMAGE_MAX_BYTES },
    fileFilter(_req, file, cb) {
      if (!IMAGE_MIME_TYPES.has(file.mimetype)) {
        return cb(
          new ApiError(400, 'Only JPEG, PNG, or WebP images up to 2 MB are allowed')
        );
      }
      return cb(null, true);
    },
  });

export const uploadDocument = (subdir = 'documents') =>
  multer({
    storage: createDiskStorage(subdir),
    limits: { fileSize: UPLOAD_LIMITS.DOC_MAX_BYTES },
    fileFilter(_req, file, cb) {
      if (!DOC_MIME_TYPES.has(file.mimetype)) {
        return cb(
          new ApiError(
            400,
            'Only PDF, Word documents, or images up to 5 MB are allowed'
          )
        );
      }
      return cb(null, true);
    },
  });

export const uploadSpreadsheet = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: UPLOAD_LIMITS.DOC_MAX_BYTES },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    if (
      !SPREADSHEET_MIME_TYPES.has(file.mimetype) &&
      ext !== '.csv' &&
      ext !== '.xlsx'
    ) {
      return cb(new ApiError(400, 'Only CSV or Excel (.xlsx) files are allowed'));
    }
    return cb(null, true);
  },
});
