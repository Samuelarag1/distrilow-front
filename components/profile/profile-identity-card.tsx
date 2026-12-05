"use client";

import { useRef, useState } from "react";
import { Camera, Loader2, Trash2, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { UserAvatar } from "@/components/common/user-avatar";
import { useActiveBranch } from "@/components/common/branch-color";
import type { MyProfile } from "@/lib/api-types";
import {
  AVATAR_ACCEPTED_TYPES,
  resizeAvatar,
  validateAvatarFile,
} from "@/lib/profile/avatar-image";
import { ROLE_LABELS } from "@/lib/users/user-form";
import { getUserFacingErrorMessage } from "@/lib/user-feedback";
import { cn } from "@/lib/utils";

/**
 * Who you are: your photo (or initials), name, email and role. The photo is
 * cut to a 256 px square in the browser before it is uploaded (doc 05).
 * Upload errors stay here, next to the photo, instead of a passing toast.
 */
export function ProfileIdentityCard({
  profile,
  onUpload,
  onRemove,
}: {
  profile: MyProfile;
  onUpload: (image: Blob) => Promise<void>;
  onRemove: () => Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"upload" | "remove" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hasBranchColor = Boolean(useActiveBranch().color);
  const hasPhoto = Boolean(profile.avatarUrl);

  const pickFile = () => inputRef.current?.click();

  const handleFile = async (file: File | undefined) => {
    // Cleared so that choosing the same file again still triggers a change.
    if (inputRef.current) inputRef.current.value = "";
    if (!file) return;

    const invalid = validateAvatarFile(file);
    if (invalid) {
      setError(invalid);
      return;
    }

    setError(null);
    setBusy("upload");
    try {
      await onUpload(await resizeAvatar(file));
    } catch (err) {
      setError(getUserFacingErrorMessage(err, "No pudimos subir la foto. Intentá de nuevo."));
    } finally {
      setBusy(null);
    }
  };

  const handleRemove = async () => {
    setError(null);
    setBusy("remove");
    try {
      await onRemove();
    } catch (err) {
      setError(getUserFacingErrorMessage(err, "No pudimos quitar la foto. Intentá de nuevo."));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
        <div className="relative">
          <div
            className={cn(
              "rounded-full",
              hasBranchColor && "ring-2 ring-branch ring-offset-4 ring-offset-card"
            )}
          >
            <UserAvatar
              name={profile.name}
              email={profile.email}
              src={profile.avatarUrl}
              className="h-28 w-28"
              fallbackClassName="text-3xl"
            />
          </div>
          <button
            type="button"
            onClick={pickFile}
            disabled={busy !== null}
            aria-label={hasPhoto ? "Cambiar foto" : "Subir foto"}
            className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border-4 border-card bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {busy === "upload" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Camera className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="mt-2 min-w-0 max-w-full">
          <p className="truncate text-lg font-bold">{profile.name || profile.email}</p>
          {profile.name && (
            <p className="truncate text-sm text-muted-foreground">{profile.email}</p>
          )}
        </div>
        <span
          className={cn(
            "rounded-full px-3 py-0.5 text-xs font-semibold",
            hasBranchColor ? "bg-branch/10" : "bg-secondary"
          )}
        >
          {ROLE_LABELS[profile.role] ?? profile.role}
        </span>

        <div className="mt-1 flex flex-wrap justify-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={pickFile} disabled={busy !== null}>
            <Upload className="mr-2 h-4 w-4" />
            {hasPhoto ? "Cambiar foto" : "Subir foto"}
          </Button>
          {hasPhoto && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleRemove}
              disabled={busy !== null}
            >
              {busy === "remove" ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="mr-2 h-4 w-4" />
              )}
              Quitar
            </Button>
          )}
        </div>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            JPG, PNG o WebP. Se recorta en un círculo.
          </p>
        )}

        <input
          ref={inputRef}
          type="file"
          accept={AVATAR_ACCEPTED_TYPES.join(",")}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => void handleFile(event.target.files?.[0])}
        />
      </CardContent>
    </Card>
  );
}
