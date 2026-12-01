'use strict';

const fs = require('node:fs');
const path = require('node:path');

const MAX_INPUT_PIXELS = 50_000_000;

/**
 * Process an uploaded photo for storage.
 *
 * Without the optional "sharp" native module we store the uploaded buffer as-is,
 * stripping nothing but validating that it is a real image by its MIME type.
 * Dimensions are read from the JPEG/PNG header when possible; otherwise they
 * default to 0 and the image is still served correctly.
 */
async function processUpload(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error('The uploaded file is empty.');
  }

  const mime = detectMime(buffer);
  if (!mime) {
    throw new Error('That file does not appear to be a valid image.');
  }

  let width = 0;
  let height = 0;
  try {
    const dims = detectDimensions(buffer, mime);
    if (dims) {
      width = dims.width;
      height = dims.height;
    }
  } catch {
    /* dimensions are optional */
  }

  return {
    full: buffer,
    thumb: buffer,
    width,
    height,
    mime
  };
}

/**
 * Detect MIME type from magic bytes.
 */
function detectMime(buffer) {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'image/png';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return 'image/webp';
  }
  // GIF: GIF87a / GIF89a
  if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) {
    return 'image/gif';
  }
  return null;
}

/**
 * Attempt to read image dimensions from the file header.
 * Supports JPEG (SOF markers), PNG (IHDR), and WebP (VP8 chunk).
 */
function detectDimensions(buffer, mime) {
  if (mime === 'image/jpeg' && buffer.length > 4) {
    let i = 2;
    while (i < buffer.length - 8) {
      if (buffer[i] === 0xff && buffer[i + 1] >= 0xc0 && buffer[i + 1] <= 0xcf && buffer[i + 1] !== 0xc8 && buffer[i + 1] !== 0xcc) {
        const length = buffer.readUInt16BE(i + 2);
        if (i + 4 + length <= buffer.length) {
          // SOF0/SOF1/SOF2 layout: precision(1), height(2), width(2)
          const height = buffer.readUInt16BE(i + 5);
          const width = buffer.readUInt16BE(i + 7);
          if (width > 0 && height > 0) return { width, height };
        }
      }
      // Skip to next marker
      if (buffer[i] === 0xff && i + 2 < buffer.length && buffer[i + 1] !== 0xff) {
        const segLen = buffer.readUInt16BE(i + 2);
        i += 2 + segLen;
      } else {
        i += 1;
      }
    }
  } else if (mime === 'image/png' && buffer.length >= 24) {
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    if (width > 0 && height > 0) return { width, height };
  } else if (mime === 'image/webp' && buffer.length >= 30) {
    // WebP: RIFF size WEBP VP8 ... width/height at offset 26-29 for lossless, or parse VP8
    const fourcc = buffer.toString('ascii', 8, 12);
    if (fourcc === 'WEBP') {
      const width = buffer.readUInt16LE(26) & 0x3fff;
      const height = buffer.readUInt16LE(28) & 0x3fff;
      if (width > 0 && height > 0) return { width, height };
    }
  }
  return null;
}

module.exports = { processUpload };
