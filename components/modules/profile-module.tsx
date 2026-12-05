"use client";

import useSWR from "swr";

import { useUser } from "@/components/providers/user-provider";
import { useToast } from "@/hooks/use-toast";
import { BrandSpinner } from "@/components/common/brand-spinner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ProfileIdentityCard } from "@/components/profile/profile-identity-card";
import { ProfileDetailsCard } from "@/components/profile/profile-details-card";
import { ProfileAccountCard } from "@/components/profile/profile-account-card";
import { ProfileSecurityCard } from "@/components/profile/profile-security-card";
import { backendApi } from "@/lib/backend-api";
import type { ChangeMyPasswordRequest, MyProfile } from "@/lib/api-types";
import { toUpdateMyProfileRequest, type ProfileFormValues } from "@/lib/profile/profile";
import { updateSessionUser } from "@/lib/session";
import { getUserFacingErrorMessage } from "@/lib/user-feedback";

/**
 * Perfil (doc 05): your photo, name and phone, your account and your
 * password. The data comes from GET /users/me when the screen opens; every
 * save answers with the updated profile, which also goes into the session so
 * the sidebar and the profile menu change at once.
 */
export function ProfileModule() {
  const { currentUser } = useUser();
  const { toast } = useToast();

  const {
    data: profile,
    error,
    isLoading,
    mutate,
  } = useSWR(currentUser ? `profile:me:${currentUser.id}` : null, () =>
    backendApi.profile.get()
  );

  const apply = async (next: MyProfile) => {
    await mutate(next, { revalidate: false });
    updateSessionUser({ name: next.name, avatarUrl: next.avatarUrl });
  };

  const handleSaveDetails = async (values: ProfileFormValues) => {
    try {
      await apply(await backendApi.profile.update(toUpdateMyProfileRequest(values)));
      toast({ title: "Datos guardados", description: "Tu nombre y teléfono quedaron actualizados." });
    } catch (err) {
      toast({
        variant: "destructive",
        title: "No pudimos guardar tus datos",
        description: getUserFacingErrorMessage(err, "Revisá los datos e intentá de nuevo."),
      });
    }
  };

  // Photo errors are shown on the card, next to the photo.
  const handleUpload = async (image: Blob) => {
    await apply(await backendApi.profile.uploadAvatar(image));
    toast({ title: "Foto actualizada" });
  };

  const handleRemove = async () => {
    await apply(await backendApi.profile.removeAvatar());
    toast({ title: "Foto quitada", description: "Se muestran tus iniciales." });
  };

  // Password errors are shown on the card, under the field.
  const handleChangePassword = async (body: ChangeMyPasswordRequest) => {
    await backendApi.profile.changePassword(body);
    toast({
      title: "Contraseña cambiada",
      description: "Las otras sesiones abiertas con tu cuenta se van a cerrar.",
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Perfil</h1>
        <p className="text-muted-foreground">Tus datos y tu cuenta en DistriLow.</p>
      </div>

      {isLoading && (
        <div className="flex min-h-[40vh] items-center justify-center">
          <BrandSpinner label="Cargando tu perfil..." />
        </div>
      )}

      {error && !isLoading && (
        <Card>
          <CardContent className="flex flex-col items-start gap-3 p-6">
            <p className="text-sm text-destructive">
              {getUserFacingErrorMessage(error, "No pudimos cargar tu perfil.")}
            </p>
            <Button variant="outline" onClick={() => void mutate()}>
              Reintentar
            </Button>
          </CardContent>
        </Card>
      )}

      {profile && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
          <ProfileIdentityCard
            profile={profile}
            onUpload={handleUpload}
            onRemove={handleRemove}
          />
          <div className="flex min-w-0 flex-col gap-6">
            <ProfileDetailsCard
              key={`${profile.name ?? ""}|${profile.phone ?? ""}`}
              profile={profile}
              onSave={handleSaveDetails}
            />
            <ProfileAccountCard profile={profile} />
            <ProfileSecurityCard onChangePassword={handleChangePassword} />
          </div>
        </div>
      )}
    </div>
  );
}
