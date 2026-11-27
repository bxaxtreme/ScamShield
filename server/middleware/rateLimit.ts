import type { NextFunction, Request, Response } from 'express';

const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 20;

const requestLog = new Map<string, number[]>();

export function rateLimitAnalyze(req: Request, res: Response, next: NextFunction): void {
  const clientKey =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    req.socket.remoteAddress ||
    'unknown';

  const now = Date.now();
  const timestamps = (requestLog.get(clientKey) ?? []).filter((t) => now - t < WINDOW_MS);

  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    res.status(429).json({
      error: 'Too many checks in a short time. Please wait one minute and try again.',
    });
    return;
  }

  timestamps.push(now);
  requestLog.set(clientKey, timestamps);
  next();
}

const ALLOWED_IMAGE_MIMES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB strict limit

export function validateImageUpload(
  base64Input: string,
  mimeType: string
): { valid: true; cleanBase64: string; normalizedMime: string } | { valid: false; error: string } {
  const normalizedMime = mimeType.toLowerCase().trim() === 'image/jpg' ? 'image/jpeg' : mimeType.toLowerCase().trim();

  if (!ALLOWED_IMAGE_MIMES.has(normalizedMime)) {
    return {
      valid: false,
      error: 'Only PNG, JPG, WebP, or GIF image screenshots are supported.',
    };
  }

  const cleanBase64 = base64Input.replace(/^data:image\/[a-zA-Z+]+;base64,/, '').trim();
  if (!cleanBase64 || !/^[A-Za-z0-9+/=]+$/.test(cleanBase64)) {
    return { valid: false, error: 'The uploaded image data appears corrupted or invalid.' };
  }

  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.byteLength === 0) {
    return { valid: false, error: 'The uploaded image file is empty.' };
  }
  if (buffer.byteLength > MAX_IMAGE_BYTES) {
    return {
      valid: false,
      error: 'Screenshot is larger than 5 MB. Please crop or choose a smaller image.',
    };
  }

  // Verify magic bytes match an image header
  const isPng = buffer.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  const isJpeg = buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  const isGif =
    buffer.subarray(0, 6).toString('ascii') === 'GIF87a' ||
    buffer.subarray(0, 6).toString('ascii') === 'GIF89a';
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (!isPng && !isJpeg && !isGif && !isWebp) {
    return {
      valid: false,
      error: 'File content is not a valid PNG, JPG, WebP, or GIF image.',
    };
  }

  return { valid: true, cleanBase64, normalizedMime };
}
