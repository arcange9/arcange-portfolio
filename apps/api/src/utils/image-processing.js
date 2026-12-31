import sharp from 'sharp';

export const MAX_IMAGE_UPLOAD_BYTES = 20 * 1024 * 1024;
export const MAX_IMAGE_PIXELS = 50_000_000;

// SVG is deliberately excluded from user uploads because it can contain active
// content and external references. Supported raster formats are re-encoded as
// WebP before they reach public storage.
const SUPPORTED_FORMATS = new Set(['jpeg', 'png', 'webp', 'gif', 'avif', 'heif', 'tiff']);

export async function normalizeUploadedImage(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 1) {
    throw Object.assign(new Error('The uploaded file is empty.'), { status: 400 });
  }
  if (buffer.length > MAX_IMAGE_UPLOAD_BYTES) {
    throw Object.assign(new Error('Images must be 20 MB or smaller.'), { status: 413 });
  }

  let metadata;
  try {
    metadata = await sharp(buffer, {
      failOn: 'warning',
      limitInputPixels: MAX_IMAGE_PIXELS
    }).metadata();
  } catch {
    throw Object.assign(new Error('This file is not a supported or valid image. Try JPEG, PNG, WebP, GIF, AVIF, HEIF/HEIC or TIFF.'), { status: 415 });
  }

  if (!SUPPORTED_FORMATS.has(metadata.format)) {
    throw Object.assign(new Error('Unsupported image format. Use JPEG, PNG, WebP, GIF, AVIF, HEIF/HEIC or TIFF. SVG and non-image files are not accepted.'), { status: 415 });
  }
  if (!metadata.width || !metadata.height || metadata.width * metadata.height > MAX_IMAGE_PIXELS) {
    throw Object.assign(new Error('Image dimensions are invalid or exceed the 50-megapixel processing limit.'), { status: 413 });
  }

  const animated = ['gif', 'webp'].includes(metadata.format) && (metadata.pages || 1) > 1;
  const inputOptions = {
    failOn: 'warning',
    limitInputPixels: MAX_IMAGE_PIXELS,
    ...(animated ? { animated: true } : {})
  };

  async function encode(quality) {
    const pipeline = sharp(buffer, inputOptions)
      .rotate()
      .resize({
        width: 4096,
        height: 4096,
        fit: 'inside',
        withoutEnlargement: true
      });
    const options = { quality, effort: 4, smartSubsample: true };
    if (animated) {
      options.loop = metadata.loop ?? 0;
      if (Array.isArray(metadata.delay) && metadata.delay.length) options.delay = metadata.delay;
    }
    return pipeline.webp(options).toBuffer();
  }

  let normalized;
  try {
    normalized = await encode(84);
    if (normalized.length > MAX_IMAGE_UPLOAD_BYTES) normalized = await encode(72);
  } catch {
    throw Object.assign(new Error('The image could not be decoded or converted. Try exporting it as JPEG, PNG or WebP.'), { status: 415 });
  }

  if (normalized.length > MAX_IMAGE_UPLOAD_BYTES) {
    throw Object.assign(new Error('The converted image is still larger than 20 MB. Resize the original image and try again.'), { status: 413 });
  }

  return {
    buffer: normalized,
    mimeType: 'image/webp',
    originalFormat: metadata.format === 'heif' && metadata.compression === 'hevc'
      ? 'heic'
      : metadata.format,
    originalSize: buffer.length,
    size: normalized.length,
    width: metadata.width,
    height: metadata.height,
    animated
  };
}
