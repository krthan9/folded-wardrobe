/**
 * Resizes and compresses a user-selected camera or gallery image file into a
 * compact JPEG data URL suitable for storing directly in Firestore documents
 * (stays comfortably below the 1 MB document limit).
 */
export async function compressImageFile(file, maxDimension = 640, quality = 0.72) {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file.');
  }

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode the selected image.'));
    el.src = dataUrl;
  });

  let { width, height } = img;
  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Image processing is not supported on this device.');
  }
  ctx.drawImage(img, 0, 0, width, height);

  let compressed = canvas.toDataURL('image/jpeg', quality);
  if (compressed.length > 350000) {
    compressed = canvas.toDataURL('image/jpeg', 0.52);
  }
  if (compressed.length > 380000) {
    const smaller = document.createElement('canvas');
    smaller.width = Math.round(width * 0.7);
    smaller.height = Math.round(height * 0.7);
    const sCtx = smaller.getContext('2d');
    sCtx?.drawImage(canvas, 0, 0, smaller.width, smaller.height);
    compressed = smaller.toDataURL('image/jpeg', 0.5);
  }
  if (compressed.length > 395000) {
    throw new Error('This image is too large. Please try a simpler or cropped photo.');
  }
  return compressed;
}

export function toMillis(value) {
  if (!value) return null;
  if (value instanceof Date) return value.getTime();
  if (typeof value?.toMillis === 'function') return value.toMillis();
  if (typeof value?.seconds === 'number') return value.seconds * 1000;
  if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value).getTime();
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function formatLastWorn(value) {
  const ms = toMillis(value);
  if (!ms) return 'Never worn';
  const diffDays = Math.floor((Date.now() - ms) / 86400000);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  if (diffDays < 365) return `${Math.floor(diffDays / 30)}mo ago`;
  return `${Math.floor(diffDays / 365)}y ago`;
}

export function formatTripDates(startDate, endDate) {
  if (!startDate && !endDate) return '';
  const fmt = (iso) => {
    const parsed = new Date(`${iso}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return iso;
    return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };
  if (startDate && endDate) return `${fmt(startDate)} – ${fmt(endDate)}`;
  return startDate ? `From ${fmt(startDate)}` : `Until ${fmt(endDate)}`;
}
