import { BLUEPRINT_LIMITS } from '../types/heirloom';

const MAX_DIMENSION = 900;
const TARGET_MAX_BYTES = 220000;

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Unable to read the selected image file.'));
    };
    img.src = objectUrl;
  });
}

export async function compressImageToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPEG, PNG, or WebP).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image file must be smaller than 15 MB.');
  }

  const img = await loadImageFromFile(file);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is unavailable in this browser.');
  }

  let scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
  let quality = 0.8;
  let dataUrl = '';

  for (let attempt = 0; attempt < 5; attempt++) {
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = '#F2EEE7';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    dataUrl = canvas.toDataURL('image/jpeg', quality);
    if (dataUrl.length <= TARGET_MAX_BYTES) {
      break;
    }
    quality = Math.max(0.45, quality - 0.12);
    scale = scale * 0.82;
  }

  if (dataUrl.length > BLUEPRINT_LIMITS.IMAGE_URL_MAX) {
    throw new Error('Compressed image still exceeds size limit. Please select a smaller photograph.');
  }

  return dataUrl;
}
