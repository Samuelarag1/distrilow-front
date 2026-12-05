import { describe, expect, it } from "vitest";
import {
  AVATAR_MAX_INPUT_BYTES,
  avatarFileName,
  centerSquareCrop,
  validateAvatarFile,
} from "./avatar-image";

// The photo is prepared in the browser (the backend has no image library):
// only the parts that don't need a canvas are tested here (doc 05).
describe("foto de perfil: qué se acepta", () => {
  it("JPG, PNG o WebP de hasta 10 MB", () => {
    expect(validateAvatarFile({ type: "image/jpeg", size: 1_000 })).toBeNull();
    expect(validateAvatarFile({ type: "image/png", size: 1_000 })).toBeNull();
    expect(validateAvatarFile({ type: "image/webp", size: AVATAR_MAX_INPUT_BYTES })).toBeNull();
  });

  it("otros tipos o archivos más pesados no, con un mensaje que dice por qué", () => {
    expect(validateAvatarFile({ type: "image/svg+xml", size: 1_000 })).toMatch(/JPG, PNG o WebP/);
    expect(validateAvatarFile({ type: "application/pdf", size: 1_000 })).toMatch(/JPG, PNG o WebP/);
    expect(validateAvatarFile({ type: "image/jpeg", size: AVATAR_MAX_INPUT_BYTES + 1 })).toMatch(/10 MB/);
  });
});

describe("foto de perfil: el recorte", () => {
  it("toma el cuadrado más grande, centrado", () => {
    expect(centerSquareCrop(1200, 800)).toEqual({ sx: 200, sy: 0, size: 800 });
    expect(centerSquareCrop(800, 1200)).toEqual({ sx: 0, sy: 200, size: 800 });
    expect(centerSquareCrop(500, 500)).toEqual({ sx: 0, sy: 0, size: 500 });
  });

  it("una imagen sin tamaño no se puede recortar", () => {
    expect(() => centerSquareCrop(0, 100)).toThrow();
  });

  it("el nombre del archivo sigue al tipo que se generó", () => {
    expect(avatarFileName(new Blob([], { type: "image/webp" }))).toBe("avatar.webp");
    expect(avatarFileName(new Blob([], { type: "image/jpeg" }))).toBe("avatar.jpg");
  });
});
