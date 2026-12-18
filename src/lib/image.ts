const MAX_EDGE = 1280;
const QUALITY = 0.82;

/** Scale an image source down and encode it as a JPEG data URL (keeps uploads small). */
export function toJpegDataUrl(source: CanvasImageSource, width: number, height: number, mirror = false): string {
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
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
  return canvas.toDataURL('image/jpeg', QUALITY);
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
