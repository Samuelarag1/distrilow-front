"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useActiveBranch } from "@/components/common/branch-color";
import { userInitials } from "@/lib/profile/initials";
import { cn } from "@/lib/utils";

/**
 * A user's photo (a signed URL of the private bucket), or their initials in a
 * disc of the active branch's color while there is none or it can't load.
 * Drawn by the app itself: no external image service sees anyone's name or
 * email (doc 05, it replaced DiceBear).
 */
export function UserAvatar({
  name,
  email,
  src,
  className,
  fallbackClassName,
}: {
  /** The real name, not the email standing in for it: the initials use it. */
  name?: string | null;
  email?: string | null;
  src?: string | null;
  className?: string;
  fallbackClassName?: string;
}) {
  const hasBranchColor = Boolean(useActiveBranch().color);

  return (
    <Avatar className={className}>
      {src ? (
        <AvatarImage
          src={src}
          alt={name || email || "Foto de perfil"}
          className="object-cover"
        />
      ) : null}
      <AvatarFallback
        className={cn(
          "font-semibold",
          hasBranchColor ? "bg-branch/15 text-foreground" : "bg-muted text-foreground",
          fallbackClassName
        )}
      >
        {userInitials(name, email)}
      </AvatarFallback>
    </Avatar>
  );
}
