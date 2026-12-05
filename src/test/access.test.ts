import { describe, expect, it } from "vitest";
import { addDays, expiryState, isEnterprise, isPro, ohsStatus, passesQuiz } from "@/lib/access";

describe("TalimPal access rules", () => {
  it("never shows compliant without an active unexpired passport", () => {
    expect(ohsStatus(false, [], false)).toBe("guest");
    expect(ohsStatus(true, [{ is_active: true, valid_until: "2026-01-01" }], false, "2026-02-01")).toBe("unverified");
    expect(ohsStatus(true, [{ is_active: false, valid_until: "2027-01-01" }], true, "2026-02-01")).toBe("pending");
    expect(ohsStatus(true, [{ is_active: true, valid_until: "2026-02-01" }], false, "2026-02-01")).toBe("compliant");
  });
  it("gates tiers", () => {
    expect(isPro({ subscription_tier: "free", role: "operator" })).toBe(false);
    expect(isPro({ subscription_tier: "pro", role: "operator" })).toBe(true);
    expect(isEnterprise({ subscription_tier: "pro", role: "operator" })).toBe(false);
    expect(isEnterprise({ subscription_tier: "free", role: "admin" })).toBe(true);
  });
  it("passes at the threshold, default 80", () => {
    expect(passesQuiz(80, null)).toBe(true);
    expect(passesQuiz(79, undefined)).toBe(false);
    expect(passesQuiz(70, 70)).toBe(true);
  });
  it("flags expiring within 30 days", () => {
    expect(expiryState("2026-01-31", "2026-02-01")).toBe("expired");
    expect(expiryState("2026-03-03", "2026-02-01")).toBe("soon");
    expect(expiryState("2026-04-01", "2026-02-01")).toBe("ok");
    expect(addDays(365, "2026-01-01")).toBe("2027-01-01");
  });
});
