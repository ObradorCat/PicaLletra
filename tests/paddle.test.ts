import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { verifyPaddleSignature, planForStatus, parseSubscriptionEvent } = await import("../src/lib/server/paddle");

const secret = "pdl_ntfset_secret_de_prova";
const body = '{"event_type":"subscription.created","data":{"id":"sub_1"}}';
const sign = (ts: number, raw = body, key = secret) =>
  createHmac("sha256", key).update(`${ts}:${raw}`).digest("hex");

describe("verifyPaddleSignature", () => {
  const now = 1_800_000_000;

  it("accepta una signatura bona", () => {
    expect(verifyPaddleSignature(body, `ts=${now};h1=${sign(now)}`, secret, now)).toBe(true);
  });

  it("accepta si una de diverses h1 és bona (canvi de secret)", () => {
    const header = `ts=${now};h1=${"0".repeat(64)};h1=${sign(now)}`;
    expect(verifyPaddleSignature(body, header, secret, now)).toBe(true);
  });

  it("rebutja si el cos ha canviat", () => {
    expect(verifyPaddleSignature(body + " ", `ts=${now};h1=${sign(now)}`, secret, now)).toBe(false);
  });

  it("rebutja un secret diferent", () => {
    expect(verifyPaddleSignature(body, `ts=${now};h1=${sign(now, body, "altre")}`, secret, now)).toBe(false);
  });

  it("rebutja avisos massa vells", () => {
    const old = now - 3600;
    expect(verifyPaddleSignature(body, `ts=${old};h1=${sign(old)}`, secret, now)).toBe(false);
  });

  it("rebutja capçaleres buides o mal fetes", () => {
    expect(verifyPaddleSignature(body, null, secret, now)).toBe(false);
    expect(verifyPaddleSignature(body, "h1=abc", secret, now)).toBe(false);
    expect(verifyPaddleSignature(body, `ts=${now};h1=zz`, secret, now)).toBe(false);
    expect(verifyPaddleSignature(body, `ts=${now};h1=${sign(now)}`, "", now)).toBe(false);
  });
});

describe("planForStatus", () => {
  it("dona Premium mentre la subscripció és viva", () => {
    expect(planForStatus("active")).toBe("premium");
    expect(planForStatus("trialing")).toBe("premium");
    expect(planForStatus("past_due")).toBe("premium");
  });
  it("torna a gratis si està cancel·lada o pausada", () => {
    expect(planForStatus("canceled")).toBe("free");
    expect(planForStatus("paused")).toBe("free");
    expect(planForStatus(undefined)).toBe("free");
  });
});

describe("parseSubscriptionEvent", () => {
  const user = "0b6c3f1e-8d2a-4c5b-9e7f-1a2b3c4d5e6f";

  it("treu les dades d'una subscripció", () => {
    const u = parseSubscriptionEvent({
      event_type: "subscription.updated",
      occurred_at: "2026-12-14T10:00:00.123456Z",
      data: {
        id: "sub_1",
        status: "active",
        customer_id: "ctm_1",
        custom_data: { user_id: user },
        current_billing_period: { ends_at: "2027-01-14T10:00:00Z" },
      },
    });
    expect(u).toEqual({
      userId: user,
      customerId: "ctm_1",
      subscriptionId: "sub_1",
      status: "active",
      plan: "premium",
      currentPeriodEnd: "2027-01-14T10:00:00Z",
      occurredAt: "2026-12-14T10:00:00.123Z",
    });
  });

  it("ignora un user_id que no és un uuid", () => {
    const u = parseSubscriptionEvent({
      event_type: "subscription.canceled",
      data: { id: "sub_1", status: "canceled", customer_id: "ctm_1", custom_data: { user_id: "x,y" } },
    });
    expect(u?.userId).toBeNull();
    expect(u?.plan).toBe("free");
  });

  it("ignora altres avisos", () => {
    expect(parseSubscriptionEvent({ event_type: "transaction.completed", data: { id: "txn_1" } })).toBeNull();
    expect(parseSubscriptionEvent(null)).toBeNull();
  });
});
