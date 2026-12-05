"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BranchColorDot } from "@/components/common/branch-color";
import type { MyProfile } from "@/lib/api-types";
import { formatMemberSince } from "@/lib/profile/profile";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/users/user-form";

/** Your account as the admin set it up: role, branches and since when. Read only. */
export function ProfileAccountCard({ profile }: { profile: MyProfile }) {
  const memberSince = formatMemberSince(profile.createdAt);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Tu cuenta</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-[10rem_1fr]">
          <dt className="text-muted-foreground">Rol</dt>
          <dd>
            <span className="font-semibold">{ROLE_LABELS[profile.role] ?? profile.role}</span>
            {ROLE_DESCRIPTIONS[profile.role] && (
              <span className="text-muted-foreground"> · {ROLE_DESCRIPTIONS[profile.role]}</span>
            )}
          </dd>

          <dt className="text-muted-foreground">Sucursales</dt>
          <dd className="flex flex-wrap gap-2">
            {profile.branches.length ? (
              profile.branches.map((branch) => (
                <span
                  key={branch.id}
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium"
                >
                  <BranchColorDot color={branch.color} />
                  {branch.name}
                  {branch.isDefault && (
                    <span className="text-muted-foreground">· predeterminada</span>
                  )}
                </span>
              ))
            ) : (
              <span className="text-muted-foreground">Sin sucursales asignadas</span>
            )}
          </dd>

          <dt className="text-muted-foreground">En DistriLow desde</dt>
          <dd>{memberSince ?? "—"}</dd>
        </dl>
      </CardContent>
    </Card>
  );
}
