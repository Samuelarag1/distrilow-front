import type { MyProfile, UpdateMyProfileRequest, UserRole } from "@/lib/api-types";
import { normalizeSessionBranches } from "@/lib/session";

// Your own profile (Perfil, doc 05) as plain functions: how the backend's
// answer is read, what the form opens with, what it accepts and what it
// sends. The backend is the authority; the limits here are the same ones.

export const PROFILE_NAME_MAX = 100;
export const PROFILE_PHONE_MAX = 50;

/** A trimmed string, or null for anything empty or not a string. */
export function textOrNull(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

/** GET/PATCH /users/me and the photo routes all answer with this shape. */
export function normalizeProfile(raw: unknown): MyProfile {
  const value = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    id: typeof value.id === "string" ? value.id : "",
    email: typeof value.email === "string" ? value.email : "",
    role: (typeof value.role === "string" ? value.role : "staff") as UserRole,
    name: textOrNull(value.name),
    phone: textOrNull(value.phone),
    avatarUrl: textOrNull(value.avatarUrl),
    createdAt: typeof value.createdAt === "string" ? value.createdAt : "",
    branches: normalizeSessionBranches(value.branches),
  };
}

export type ProfileFormValues = { name: string; phone: string };

export type ProfileFormErrors = Partial<Record<keyof ProfileFormValues, string>>;

export function profileToFormValues(profile: MyProfile): ProfileFormValues {
  return { name: profile.name ?? "", phone: profile.phone ?? "" };
}

export function validateProfileForm(values: ProfileFormValues): ProfileFormErrors {
  const errors: ProfileFormErrors = {};
  if (values.name.trim().length > PROFILE_NAME_MAX) {
    errors.name = `Hasta ${PROFILE_NAME_MAX} caracteres.`;
  }
  if (values.phone.trim().length > PROFILE_PHONE_MAX) {
    errors.phone = `Hasta ${PROFILE_PHONE_MAX} caracteres.`;
  }
  return errors;
}

/** Trimmed; an empty name or phone goes as null, which clears it. */
export function toUpdateMyProfileRequest(values: ProfileFormValues): UpdateMyProfileRequest {
  return { name: textOrNull(values.name), phone: textOrNull(values.phone) };
}

/** "12 de marzo de 2026", or null when the date is missing or unreadable. */
export function formatMemberSince(iso: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("es-AR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(date);
}
