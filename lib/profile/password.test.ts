import { describe, expect, it } from "vitest";
import { EMPTY_CHANGE_PASSWORD, validateChangePassword } from "./password";

const valid = {
  currentPassword: "clave-vieja-1",
  newPassword: "clave-nueva-2",
  confirmPassword: "clave-nueva-2",
};

// Same rule as creating a user, and the backend checks it again (doc 05).
describe("cambiar la contraseña propia", () => {
  it("vacío: pide los tres campos", () => {
    expect(Object.keys(validateChangePassword(EMPTY_CHANGE_PASSWORD)).sort()).toEqual([
      "confirmPassword",
      "currentPassword",
      "newPassword",
    ]);
  });

  it("completo y correcto: sin errores", () => {
    expect(validateChangePassword(valid)).toEqual({});
  });

  it("la nueva sigue la regla del alta: 8 caracteres, una letra y un número", () => {
    expect(validateChangePassword({ ...valid, newPassword: "corta1", confirmPassword: "corta1" }).newPassword).toBeDefined();
    expect(validateChangePassword({ ...valid, newPassword: "sinnumeros", confirmPassword: "sinnumeros" }).newPassword).toBeDefined();
  });

  it("la nueva tiene que ser distinta de la actual", () => {
    const errors = validateChangePassword({
      currentPassword: valid.newPassword,
      newPassword: valid.newPassword,
      confirmPassword: valid.newPassword,
    });
    expect(errors.newPassword).toMatch(/distinta/);
  });

  it("repetirla mal da error en la confirmación", () => {
    expect(validateChangePassword({ ...valid, confirmPassword: "otra-cosa-3" }).confirmPassword).toMatch(
      /no coinciden/
    );
  });
});
