export type Tier = "free" | "pro" | "enterprise";
export type Profile = { id: string; email: string; full_name: string; phone_number: string | null; date_of_birth: string | null; role: string; subscription_tier: string; organization_name: string | null; max_seats: number; is_verified_provider: boolean };
export type Passport = { is_active: boolean; valid_until: string };
export const today = () => new Date().toISOString().slice(0, 10);

export function isPro(p: Pick<Profile, "subscription_tier" | "role"> | null) {
  return !!p && (p.subscription_tier === "pro" || p.subscription_tier === "enterprise" || p.role === "admin");
}
export function isEnterprise(p: Pick<Profile, "subscription_tier" | "role"> | null) {
  return !!p && (p.subscription_tier === "enterprise" || p.role === "admin");
}
export function isAdmin(p: Pick<Profile, "role"> | null) {
  return p?.role === "admin";
}
export type OhsStatus = "guest" | "unverified" | "pending" | "compliant";
export function ohsStatus(signedIn: boolean, passports: Passport[], hasPendingVerification: boolean, on = today()): OhsStatus {
  if (!signedIn) return "guest";
  if (passports.some((p) => p.is_active && p.valid_until >= on)) return "compliant";
  return hasPendingVerification ? "pending" : "unverified";
}
export function passesQuiz(scorePercent: number, threshold: number | null | undefined) {
  return scorePercent >= (threshold ?? 80);
}
export function expiryState(expiresAt: string | null, on = today()): "expired" | "soon" | "ok" | "missing" {
  if (!expiresAt) return "missing";
  if (expiresAt < on) return "expired";
  const days = (new Date(expiresAt).getTime() - new Date(on).getTime()) / 86400000;
  return days <= 30 ? "soon" : "ok";
}
export function addDays(days: number, from = today()) {
  const d = new Date(from + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
