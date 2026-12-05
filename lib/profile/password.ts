import { PASSWORD_HINT, isValidPassword } from "@/lib/users/user-form";

// Changing your own password from Perfil (doc 05). Same rule as creating a
// user (lib/users/user-form.ts, the backend's CreateUserDto), and the new one
// must differ from the current one. The backend checks the current password.

export type ChangePasswordValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export type ChangePasswordErrors = Partial<Record<keyof ChangePasswordValues, string>>;

export const EMPTY_CHANGE_PASSWORD: ChangePasswordValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

export function validateChangePassword(values: ChangePasswordValues): ChangePasswordErrors {
  const errors: ChangePasswordErrors = {};

  if (!values.currentPassword) {
    errors.currentPassword = "Ingresá tu contraseña actual.";
  }

  if (!values.newPassword) {
    errors.newPassword = "Ingresá la contraseña nueva.";
  } else if (!isValidPassword(values.newPassword)) {
    errors.newPassword = PASSWORD_HINT;
  } else if (values.newPassword === values.currentPassword) {
    errors.newPassword = "La contraseña nueva tiene que ser distinta de la actual.";
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Repetí la contraseña nueva.";
  } else if (values.confirmPassword !== values.newPassword) {
    errors.confirmPassword = "Las contraseñas no coinciden.";
  }

  return errors;
}
