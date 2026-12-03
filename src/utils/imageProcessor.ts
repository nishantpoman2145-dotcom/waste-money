import { SCHEMA_LIMITS } from '../types/marketplace';

export async function compressImageToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPEG, PNG, or WebP).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read the selected image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not decode the selected image.'));
    image.src = rawDataUrl;
  });

  const maxDimension = 960;
  let targetWidth = img.width;
  let targetHeight = img.height;

  if (targetWidth > maxDimension || targetHeight > maxDimension) {
    if (targetWidth >= targetHeight) {
      targetHeight = Math.round((targetHeight / targetWidth) * maxDimension);
      targetWidth = maxDimension;
    } else {
      targetWidth = Math.round((targetWidth / targetHeight) * maxDimension);
      targetHeight = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing canvas is unavailable.');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  let quality = 0.82;
  let compressed = canvas.toDataURL('image/jpeg', quality);

  while (compressed.length > 380000 && quality > 0.35) {
    quality -= 0.1;
    compressed = canvas.toDataURL('image/jpeg', quality);
  }

  if (
    compressed.length < SCHEMA_LIMITS.PHOTO_MIN ||
    compressed.length > SCHEMA_LIMITS.PHOTO_MAX ||
    !SCHEMA_LIMITS.PHOTO_PATTERN.test(compressed)
  ) {
    throw new Error('Photo is too large after compression. Please select a smaller photo.');
  }

  return compressed;
}
