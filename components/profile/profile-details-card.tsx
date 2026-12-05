"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FormField, focusFirstError } from "@/components/common/form-field";
import type { MyProfile } from "@/lib/api-types";
import {
  PROFILE_NAME_MAX,
  PROFILE_PHONE_MAX,
  profileToFormValues,
  validateProfileForm,
  type ProfileFormErrors,
  type ProfileFormValues,
} from "@/lib/profile/profile";

/**
 * Your name and phone. The email is shown but not editable: an admin changes
 * it from Usuarios. Mount it with a `key` of the saved values so it starts
 * over after each save.
 */
export function ProfileDetailsCard({
  profile,
  onSave,
}: {
  profile: MyProfile;
  onSave: (values: ProfileFormValues) => Promise<void>;
}) {
  const initial = profileToFormValues(profile);
  const [values, setValues] = useState<ProfileFormValues>(initial);
  const [errors, setErrors] = useState<ProfileFormErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  const isDirty =
    values.name.trim() !== initial.name.trim() || values.phone.trim() !== initial.phone.trim();

  const set = (field: keyof ProfileFormValues, value: string) =>
    setValues((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const found = validateProfileForm(values);
    setErrors(found);
    if (Object.keys(found).length) {
      focusFirstError([
        ["profile-name", found.name],
        ["profile-phone", found.phone],
      ]);
      return;
    }

    setIsSaving(true);
    try {
      await onSave(values);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Datos personales</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="profile-name" label="Nombre y apellido" error={errors.name}>
              <Input
                id="profile-name"
                autoComplete="name"
                maxLength={PROFILE_NAME_MAX}
                value={values.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="Ej: Ana Gómez"
              />
            </FormField>
            <FormField id="profile-phone" label="Teléfono (opcional)" error={errors.phone}>
              <Input
                id="profile-phone"
                type="tel"
                autoComplete="tel"
                maxLength={PROFILE_PHONE_MAX}
                value={values.phone}
                onChange={(e) => set("phone", e.target.value)}
                placeholder="Ej: 351 555-1234"
              />
            </FormField>
          </div>

          <FormField
            id="profile-email"
            label="Email"
            hint="Lo cambia un administrador desde Usuarios."
          >
            <Input id="profile-email" value={profile.email} readOnly disabled />
          </FormField>

          <div className="flex justify-end">
            <Button type="submit" disabled={!isDirty || isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Guardar cambios
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
