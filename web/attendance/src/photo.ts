// The API takes JPEG, PNG or WebP up to 5 MB. Phone photos are often larger, so every photo is
// redrawn as a JPEG of at most 1280px on its long side, which lands around 100-300 KB.
const MAX_SIDE = 1280;
const QUALITY = 0.85;

function drawToJpeg(source: CanvasImageSource, width: number, height: number): Promise<Blob> {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.reject(new Error('Could not process the photo'));
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not process the photo'))), 'image/jpeg', QUALITY),
  );
}

export function captureFrame(video: HTMLVideoElement) {
  return drawToJpeg(video, video.videoWidth, video.videoHeight);
}

export async function compressFile(file: Blob) {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file');
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    // e.g. HEIC on a browser that cannot decode it
    throw new Error('This image format is not supported. Use a JPEG or PNG photo.');
  }
  try {
    return await drawToJpeg(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}
