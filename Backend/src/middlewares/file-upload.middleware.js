import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { AppError } from '../utils/app-error.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PRODUCT_UPLOADS_DIR = path.resolve(__dirname, '../../uploads/products');

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_IMAGE_FILES = 10;

const allowedExtensions = new Set(['.xlsx', '.csv']);
const allowedMimeTypes = new Set([
  'text/csv',
  'application/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/octet-stream'
]);

const allowedImageExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);
const allowedImageMimeTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif'
]);

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (request, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.has(extension) || !allowedMimeTypes.has(file.mimetype)) {
      return callback(new AppError(400, 'Chỉ chấp nhận file .xlsx hoặc .csv hợp lệ'));
    }
    callback(null, true);
  }
});

const productImageStorage = multer.diskStorage({
  destination: (request, file, callback) => {
    fs.mkdirSync(PRODUCT_UPLOADS_DIR, { recursive: true });
    callback(null, PRODUCT_UPLOADS_DIR);
  },
  filename: (request, file, callback) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const safeExt = allowedImageExtensions.has(ext) ? ext : '.jpg';
    callback(null, `prod-${Date.now()}-${randomUUID().slice(0, 8)}${safeExt}`);
  }
});

const productImageUpload = multer({
  storage: productImageStorage,
  limits: { fileSize: MAX_IMAGE_SIZE, files: MAX_IMAGE_FILES },
  fileFilter: (request, file, callback) => {
    const extension = path.extname(file.originalname || '').toLowerCase();
    if (!allowedImageExtensions.has(extension) || !allowedImageMimeTypes.has(file.mimetype)) {
      return callback(new AppError(400, 'Chỉ chấp nhận file ảnh định dạng .jpg, .jpeg, .png, .webp hoặc .gif'));
    }
    callback(null, true);
  }
});

export const uploadSingleFile = (fieldName = 'file') => (request, response, next) => {
  upload.single(fieldName)(request, response, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return next(new AppError(413, 'File vượt quá giới hạn 10 MB'));
    }
    if (error instanceof AppError) return next(error);
    next(new AppError(400, error.message || 'File upload không hợp lệ'));
  });
};

export const uploadProductImages = (fieldName = 'images') => (request, response, next) => {
  productImageUpload.array(fieldName, MAX_IMAGE_FILES)(request, response, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return next(new AppError(413, 'Mỗi ảnh không được vượt quá 5 MB'));
      }
      if (error.code === 'LIMIT_FILE_COUNT' || error.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(new AppError(400, `Chỉ được tải lên tối đa ${MAX_IMAGE_FILES} ảnh mỗi lần`));
      }
    }
    if (error instanceof AppError) return next(error);
    next(new AppError(400, error.message || 'Tải ảnh sản phẩm thất bại'));
  });
};
