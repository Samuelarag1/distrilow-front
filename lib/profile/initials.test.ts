import { describe, expect, it } from "vitest";
import { userInitials } from "./initials";

// Without a photo the avatar shows initials drawn by the app, instead of an
// external image service that received each user's email (doc 05).
describe("iniciales del avatar", () => {
  it("con nombre y apellido: la primera y la última palabra", () => {
    expect(userInitials("Ana María Gómez", "ana@x.com")).toBe("AG");
    expect(userInitials("  bruno   díaz ", null)).toBe("BD");
  });

  it("con una sola palabra: sus dos primeras letras", () => {
    expect(userInitials("Ana", "otro@x.com")).toBe("AN");
  });

  it("sin nombre: el comienzo del email, sin signos", () => {
    expect(userInitials(null, "cajero.1@negocio.com")).toBe("CA");
    expect(userInitials("", "_x@negocio.com")).toBe("X");
  });

  it("sin nada: un signo de pregunta, nunca vacío", () => {
    expect(userInitials(null, null)).toBe("?");
  });
});
