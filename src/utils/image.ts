/**
 * Contact photos are stored inline as data URLs inside the same localStorage blob as the
 * rest of the config, and the whole origin only gets ~5MB. A raw phone photo is 2-5MB
 * before base64 adds another third, so storing the original file blows the quota and every
 * later write fails. Downscaling to a 256px JPEG lands around 15-25KB per contact, which
 * is plenty for the card avatars (rendered at most 144px).
 */
const MAX_EDGE_PX = 256;
const JPEG_QUALITY = 0.7;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('That file could not be read as an image.'));
    img.src = src;
  });
}

/**
 * Downscale an image file to a small JPEG data URL, preserving aspect ratio.
 * Throws with a caregiver-readable message on failure.
 */
export async function compressImageFile(
  file: File,
  maxEdge: number = MAX_EDGE_PX,
  quality: number = JPEG_QUALITY
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPEG, PNG, HEIC or WebP).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);

    // naturalWidth/Height already account for EXIF orientation in current browsers,
    // which matters because photos taken on phones are routinely rotated.
    const longestEdge = Math.max(img.naturalWidth, img.naturalHeight);
    if (!longestEdge) throw new Error('That image appears to be empty.');

    const scale = Math.min(1, maxEdge / longestEdge);
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot process images.');

    // Flatten onto white so transparent PNGs don't turn black once encoded as JPEG.
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
