import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { discountPayload, parseTransactionEvent } = await import("../src/lib/server/paddle");
const { isAdminEmail, normalizeAffiliateCode } = await import("../src/lib/server/admin");
const { effectivePlan } = await import("../src/lib/server/accounts");

describe("isAdminEmail", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("només deixa entrar els correus de ADMIN_EMAILS, confirmats", () => {
    vi.stubEnv("ADMIN_EMAILS", " admin@exemple.cat , altra@exemple.cat");
    expect(isAdminEmail("Admin@Exemple.cat", true)).toBe(true);
    expect(isAdminEmail("altra@exemple.cat", true)).toBe(true);
    expect(isAdminEmail("admin@exemple.cat", false)).toBe(false);
    expect(isAdminEmail("intrus@exemple.cat", true)).toBe(false);
    expect(isAdminEmail(null, true)).toBe(false);
  });

  it("sense ADMIN_EMAILS no hi entra ningú", () => {
    vi.stubEnv("ADMIN_EMAILS", "");
    expect(isAdminEmail("", true)).toBe(false);
    expect(isAdminEmail("admin@exemple.cat", true)).toBe(false);
  });
});

describe("normalizeAffiliateCode", () => {
  it("accepta lletres i números i ho passa a minúscules", () => {
    expect(normalizeAffiliateCode(" Julia23 ")).toBe("julia23");
  });
  it("rebutja guions, espais i accents", () => {
    expect(normalizeAffiliateCode("la-julia")).toBeNull();
    expect(normalizeAffiliateCode("la julia")).toBeNull();
    expect(normalizeAffiliateCode("júlia")).toBeNull();
    expect(normalizeAffiliateCode("a")).toBeNull();
    expect(normalizeAffiliateCode(42)).toBeNull();
  });
});

describe("effectivePlan", () => {
  const now = Date.parse("2026-12-14T12:00:00Z");
  it("Premium si paga", () => expect(effectivePlan({ plan: "premium" }, now)).toBe("premium"));
  it("Premium si té regal vigent", () =>
    expect(effectivePlan({ plan: "free", premium_until: "2027-01-14T12:00:00Z" }, now)).toBe("premium"));
  it("Gratis si el regal ha caducat", () =>
    expect(effectivePlan({ plan: "free", premium_until: "2026-12-01T00:00:00Z" }, now)).toBe("free"));
  it("Gratis sense perfil", () => expect(effectivePlan(null, now)).toBe("free"));
});

describe("discountPayload", () => {
  const base = {
    code: "julia",
    description: "Influencer",
    type: "percentage" as const,
    amount: 20,
    months: 3,
    usageLimit: null,
    expiresAt: null,
  };

  it("20% els 3 primers mesos", () => {
    expect(discountPayload(base)).toMatchObject({
      code: "JULIA",
      type: "percentage",
      amount: "20",
      currency_code: null,
      enabled_for_checkout: true,
      recur: true,
      maximum_recurring_intervals: 3,
    });
  });

  it("només el primer pagament", () => {
    expect(discountPayload({ ...base, months: 1 })).toMatchObject({ recur: false, maximum_recurring_intervals: null });
  });

  it("per sempre", () => {
    expect(discountPayload({ ...base, months: null })).toMatchObject({ recur: true, maximum_recurring_intervals: null });
  });

  it("euros en cèntims", () => {
    expect(discountPayload({ ...base, type: "flat", amount: 1.5 })).toMatchObject({ amount: "150", currency_code: "EUR" });
  });

  it("rebutja valors dolents", () => {
    expect(() => discountPayload({ ...base, code: "amb-guio" })).toThrow();
    expect(() => discountPayload({ ...base, amount: 0 })).toThrow();
    expect(() => discountPayload({ ...base, amount: 150 })).toThrow();
    expect(() => discountPayload({ ...base, months: 0 })).toThrow();
    expect(() => discountPayload({ ...base, expiresAt: "demà" })).toThrow();
  });
});

describe("parseTransactionEvent", () => {
  const event = {
    event_type: "transaction.completed",
    occurred_at: "2026-12-14T10:00:00Z",
    data: {
      id: "txn_1",
      subscription_id: "sub_1",
      discount_id: "dsc_1",
      currency_code: "EUR",
      billed_at: "2026-12-14T09:59:00Z",
      custom_data: { user_id: "11111111-2222-3333-4444-555555555555" },
      details: { totals: { total: "399", tax: "69" } },
    },
  };

  it("treu imports i persona", () => {
    expect(parseTransactionEvent(event)).toEqual({
      id: "txn_1",
      userId: "11111111-2222-3333-4444-555555555555",
      subscriptionId: "sub_1",
      discountId: "dsc_1",
      currency: "EUR",
      totalCents: 399,
      netCents: 330,
      billedAt: "2026-12-14T09:59:00.000Z",
    });
  });

  it("ignora altres avisos", () => {
    expect(parseTransactionEvent({ ...event, event_type: "transaction.updated" })).toBeNull();
    expect(parseTransactionEvent({ event_type: "transaction.completed", data: {} })).toBeNull();
  });

  it("no es refia d'un user_id estrany", () => {
    const bad = { ...event, data: { ...event.data, custom_data: { user_id: "x' or 1=1" } } };
    expect(parseTransactionEvent(bad)?.userId).toBeNull();
  });
});
