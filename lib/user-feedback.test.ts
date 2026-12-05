import { describe, expect, it } from "vitest";
import { getUserFacingErrorMessage } from "./user-feedback";

describe("mensajes del login", () => {
  it("una cuenta desactivada se explica en castellano", () => {
    expect(getUserFacingErrorMessage(new Error("User is not active"))).toBe(
      "Tu usuario está desactivado. Pedile a un administrador que lo active."
    );
  });

  it("credenciales inválidas no dicen si el email existe", () => {
    expect(getUserFacingErrorMessage(new Error("Invalid Credentials"))).toBe(
      "Revisá tu email y tu contraseña, y volvé a intentar."
    );
  });
});

describe("mensajes al guardar un producto (revisión 2026-12-04)", () => {
  const fallback = "No pudimos guardar el producto.";

  it("el aviso del PLU ocupado llega tal cual: dice qué producto lo tiene", () => {
    const message =
      'El PLU 00123 ya lo tiene "Producto de prueba", que está inactivo. Buscalo con el filtro "Inactivos" y reactivalo en vez de crearlo de nuevo.';
    expect(getUserFacingErrorMessage(new Error(message), fallback)).toBe(message);
  });

  it('"Validation failed" no se muestra en inglés', () => {
    expect(
      getUserFacingErrorMessage(new Error("Validation failed"), fallback)
    ).toBe(fallback);
  });

  it('"Duplicate record" (backend anterior) se explica en castellano', () => {
    expect(
      getUserFacingErrorMessage(new Error("Duplicate record"), fallback)
    ).toBe(
      "Ya existe un registro con esos datos. Revisá la información y volvé a intentar."
    );
  });
});
