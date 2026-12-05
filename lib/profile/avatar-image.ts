// The profile photo is prepared in the browser before it is uploaded: a
// centered square, scaled to 256 px, as WebP (JPEG where the browser can't
// encode WebP). The backend has no image library, so what reaches it is
// already small (doc 05); it still checks the type, size and file signature.

export const AVATAR_OUTPUT_SIZE = 256;

export const AVATAR_ACCEPTED_TYPES: readonly string[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

/** The photo as chosen, before resizing. What is uploaded is a few KB. */
export const AVATAR_MAX_INPUT_BYTES = 10 * 1024 * 1024;

/** Why a chosen file can't be used, or null when it can. */
export function validateAvatarFile(file: { type: string; size: number }): string | null {
  if (!AVATAR_ACCEPTED_TYPES.includes(file.type)) {
    return "Elegí una foto JPG, PNG o WebP.";
  }
  if (file.size > AVATAR_MAX_INPUT_BYTES) {
    return "La foto pesa más de 10 MB. Elegí una más liviana.";
  }
  return null;
}

/** The largest centered square of an image: what the round avatar shows. */
export function centerSquareCrop(
  width: number,
  height: number
): { sx: number; sy: number; size: number } {
  if (!(width > 0) || !(height > 0)) {
    throw new Error("La imagen no tiene tamaño.");
  }
  const size = Math.min(width, height);
  return {
    sx: Math.floor((width - size) / 2),
    sy: Math.floor((height - size) / 2),
    size,
  };
}

/** The file name sent with the upload, from the encoded type. */
export function avatarFileName(blob: Blob): string {
  return blob.type === "image/webp" ? "avatar.webp" : "avatar.jpg";
}

type DecodedImage = {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
};

async function decodeImage(file: Blob): Promise<DecodedImage> {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      release: () => bitmap.close(),
    };
  }

  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Browser only. The photo ready to upload: square, 256 px, WebP or JPEG. */
export async function resizeAvatar(file: Blob): Promise<Blob> {
  let decoded: DecodedImage;
  try {
    decoded = await decodeImage(file);
  } catch {
    throw new Error("No pudimos leer la foto. Probá con otra.");
  }

  try {
    const { sx, sy, size } = centerSquareCrop(decoded.width, decoded.height);
    const canvas = document.createElement("canvas");
    canvas.width = AVATAR_OUTPUT_SIZE;
    canvas.height = AVATAR_OUTPUT_SIZE;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No pudimos preparar la foto.");

    // White under transparent PNGs, so the JPEG fallback isn't black there.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, AVATAR_OUTPUT_SIZE, AVATAR_OUTPUT_SIZE);
    context.imageSmoothingQuality = "high";
    context.drawImage(
      decoded.source,
      sx,
      sy,
      size,
      size,
      0,
      0,
      AVATAR_OUTPUT_SIZE,
      AVATAR_OUTPUT_SIZE
    );

    // A browser that can't encode WebP silently returns a PNG instead.
    const webp = await canvasToBlob(canvas, "image/webp", 0.86);
    if (webp?.type === "image/webp") return webp;
    const jpeg = await canvasToBlob(canvas, "image/jpeg", 0.88);
    if (jpeg) return jpeg;
    throw new Error("No pudimos preparar la foto.");
  } finally {
    decoded.release();
  }
}
