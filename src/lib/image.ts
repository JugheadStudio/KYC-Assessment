const MAX_EDGE = 1280;
const QUALITY = 0.82;
/** The server accepts at most 800,000 characters per photo; stay under it with room to spare. */
const MAX_DATA_URL_LENGTH = 700_000;

/** Scale an image source down and encode it as a JPEG data URL (keeps uploads small). */
export function toJpegDataUrl(source: CanvasImageSource, width: number, height: number, mirror = false): string {
  // Try the normal size first, then shrink until the photo is small enough to upload.
  let edge = MAX_EDGE;
  let quality = QUALITY;
  let dataUrl = encodeJpeg(source, width, height, mirror, edge, quality);
  while (dataUrl.length > MAX_DATA_URL_LENGTH && edge > 480) {
    edge = Math.round(edge * 0.8);
    quality = Math.max(0.6, quality - 0.05);
    dataUrl = encodeJpeg(source, width, height, mirror, edge, quality);
  }
  return dataUrl;
}

function encodeJpeg(source: CanvasImageSource, width: number, height: number, mirror: boolean, maxEdge: number, quality: number): string {
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const canvasContext = canvas.getContext('2d');
  if (!canvasContext) throw new Error('Canvas is not available');
  if (mirror) {
    canvasContext.translate(canvas.width, 0);
    canvasContext.scale(-1, 1);
  }
  canvasContext.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

export async function fileToJpegDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file');
  const bitmap = await createImageBitmap(file);
  try {
    return toJpegDataUrl(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}
