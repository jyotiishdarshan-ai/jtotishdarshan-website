import { MAX_SAVED_IMAGE_BYTES } from "@/lib/upload-rules";

const MAX_SIDE = 2400;
const MIN_SIDE = 320;
const QUALITIES = [0.86, 0.76, 0.66];

const encode = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

function isTransparent(canvas: HTMLCanvasElement) {
  const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return true;
  return false;
}

/**
 * Converts a picture in the browser so that it takes less than 500 KB. Files already below that are returned untouched.
 * Quality is lowered first, then the dimensions. Throws when the browser cannot open the picture.
 */
export async function shrinkImage(file: Blob): Promise<Blob> {
  if (file.size <= MAX_SAVED_IMAGE_BYTES) return file;
  const src = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = src;
    await image.decode();
    // An SVG without its own size reports 0
    const width = image.naturalWidth || 1600;
    const height = image.naturalHeight || 1600;
    const canvas = document.createElement("canvas");
    let type = "";
    for (let side = Math.min(MAX_SIDE, Math.max(width, height)); side >= Math.min(MIN_SIDE, width, height); side *= 0.8) {
      const scale = side / Math.max(width, height);
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
      if (!type) {
        // Safari cannot write WebP and returns a PNG instead. JPEG has no transparency, so see-through pictures stay PNG there.
        const webp = (await encode(canvas, "image/webp", QUALITIES[0]))?.type === "image/webp";
        type = webp ? "image/webp" : isTransparent(canvas) ? "image/png" : "image/jpeg";
      }
      for (const quality of type === "image/png" ? [1] : QUALITIES) {
        const blob = await encode(canvas, type, quality);
        if (blob && blob.size <= MAX_SAVED_IMAGE_BYTES) return blob;
      }
    }
    throw new Error("still too large");
  } catch {
    throw new Error("This image could not be made smaller than 500 KB. Try another image.");
  } finally {
    URL.revokeObjectURL(src);
  }
}
