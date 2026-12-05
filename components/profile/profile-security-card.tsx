"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FormField, focusFirstError } from "@/components/common/form-field";
import type { ChangeMyPasswordRequest } from "@/lib/api-types";
import {
  EMPTY_CHANGE_PASSWORD,
  validateChangePassword,
  type ChangePasswordErrors,
  type ChangePasswordValues,
} from "@/lib/profile/password";
import { PASSWORD_HINT } from "@/lib/users/user-form";
import { getUserFacingErrorMessage } from "@/lib/user-feedback";

/**
 * Change your own password with the current one. This session stays open;
 * your other sessions close on their next refresh (backend, doc 05). A wrong
 * current password comes back as a 400 and is shown under that field.
 */
export function ProfileSecurityCard({
  onChangePassword,
}: {
  onChangePassword: (body: ChangeMyPasswordRequest) => Promise<void>;
}) {
  const [values, setValues] = useState<ChangePasswordValues>(EMPTY_CHANGE_PASSWORD);
  const [errors, setErrors] = useState<ChangePasswordErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const set = (field: keyof ChangePasswordValues, value: string) =>
    setValues((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const found = validateChangePassword(values);
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstError([
        ["password-current", found.currentPassword],
        ["password-new", found.newPassword],
        ["password-confirm", found.confirmPassword],
      ]);
      return;
    }

    setIsSaving(true);
    try {
      await onChangePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      setValues(EMPTY_CHANGE_PASSWORD);
      setErrors({});
    } catch (err) {
      const message = getUserFacingErrorMessage(
        err,
        "No pudimos cambiar la contraseña. Intentá de nuevo."
      );
      if (/contraseña actual/i.test(message)) {
        setErrors({ currentPassword: message });
        focusFirstError([["password-current", message]]);
      } else {
        setFormError(message);
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Seguridad</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <FormField id="password-current" label="Contraseña actual" error={errors.currentPassword}>
            <Input
              id="password-current"
              type="password"
              autoComplete="current-password"
              value={values.currentPassword}
              onChange={(e) => set("currentPassword", e.target.value)}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="password-new"
              label="Contraseña nueva"
              error={errors.newPassword}
              hint={errors.newPassword ? undefined : PASSWORD_HINT}
            >
              <Input
                id="password-new"
                type="password"
                autoComplete="new-password"
                value={values.newPassword}
                onChange={(e) => set("newPassword", e.target.value)}
              />
            </FormField>
            <FormField
              id="password-confirm"
              label="Repetí la contraseña nueva"
              error={errors.confirmPassword}
            >
              <Input
                id="password-confirm"
                type="password"
                autoComplete="new-password"
                value={values.confirmPassword}
                onChange={(e) => set("confirmPassword", e.target.value)}
              />
            </FormField>
          </div>

          {formError && (
            <p role="alert" className="text-sm text-destructive">
              {formError}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              Las otras sesiones abiertas con tu cuenta se van a cerrar.
            </p>
            <Button type="submit" variant="outline" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Cambiar contraseña
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
