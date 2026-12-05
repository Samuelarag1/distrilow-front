import { describe, expect, it } from "vitest";
import {
  formatMemberSince,
  normalizeProfile,
  profileToFormValues,
  toUpdateMyProfileRequest,
  validateProfileForm,
} from "./profile";

// GET/PATCH /users/me and the photo routes answer with the same shape (doc 05).
describe("lo que devuelve el backend", () => {
  it("se lee con sus sucursales, el color incluido", () => {
    const profile = normalizeProfile({
      id: "u1",
      email: "ana@x.com",
      role: "cashier",
      name: " Ana Gómez ",
      phone: "",
      avatarUrl: "https://storage.test/avatars/u1/a.webp?token=firmado",
      createdAt: "2026-03-12T13:00:00.000Z",
      branches: [{ id: "b1", name: "Alberdi", color: "TEAL", isDefault: true }],
      password: "nunca debería venir",
    });

    expect(profile).toEqual({
      id: "u1",
      email: "ana@x.com",
      role: "cashier",
      name: "Ana Gómez",
      phone: null,
      avatarUrl: "https://storage.test/avatars/u1/a.webp?token=firmado",
      createdAt: "2026-03-12T13:00:00.000Z",
      branches: [{ id: "b1", name: "Alberdi", color: "TEAL", isDefault: true }],
    });
  });

  it("una respuesta rara no rompe la pantalla", () => {
    expect(normalizeProfile(null)).toMatchObject({ name: null, avatarUrl: null, branches: [] });
  });
});

describe("el formulario de datos personales", () => {
  const profile = normalizeProfile({ id: "u1", email: "a@x.com", role: "admin", name: "Ana", phone: null });

  it("abre con lo guardado, vacío donde no hay nada", () => {
    expect(profileToFormValues(profile)).toEqual({ name: "Ana", phone: "" });
  });

  it("envía recortado; vacío va como null para borrarlo", () => {
    expect(toUpdateMyProfileRequest({ name: "  Ana Gómez ", phone: "   " })).toEqual({
      name: "Ana Gómez",
      phone: null,
    });
  });

  it("los mismos límites que el backend", () => {
    expect(validateProfileForm({ name: "x".repeat(100), phone: "1".repeat(50) })).toEqual({});
    expect(Object.keys(validateProfileForm({ name: "x".repeat(101), phone: "1".repeat(51) })).sort()).toEqual([
      "name",
      "phone",
    ]);
  });
});

describe("la fecha de alta", () => {
  it("en castellano, en hora argentina", () => {
    expect(formatMemberSince("2026-03-12T13:00:00.000Z")).toBe("12 de marzo de 2026");
    // 01:00 UTC on the 1st is still the last day of February in Argentina.
    expect(formatMemberSince("2026-03-01T01:00:00.000Z")).toBe("28 de febrero de 2026");
  });

  it("sin fecha o ilegible: nada", () => {
    expect(formatMemberSince("")).toBeNull();
    expect(formatMemberSince("no es una fecha")).toBeNull();
  });
});
