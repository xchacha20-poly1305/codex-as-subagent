import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildAccountStatus,
  evaluateFastModeStatus,
  getPlanDisplayName,
  isBusinessOrEnterprisePlan,
  isBusinessPlan,
  isEnterprisePlan,
  normalizeServiceTier,
  resolveServiceTierOption,
} from "./subscription.js";

describe("subscription plan classification", () => {
  it("maps wire planType values to Codex TUI display names", () => {
    assert.equal(getPlanDisplayName("team"), "Business");
    assert.equal(getPlanDisplayName("self_serve_business_usage_based"), "Business");
    assert.equal(getPlanDisplayName("self_serve_business_prolite"), "Business Premium");
    assert.equal(getPlanDisplayName("business"), "Enterprise");
    assert.equal(getPlanDisplayName("enterprise"), "Enterprise");
    assert.equal(getPlanDisplayName("plus"), "Plus");
    assert.equal(getPlanDisplayName("pro"), "Pro 200");
  });

  it("identifies Business and Enterprise plans accurately", () => {
    assert.equal(isBusinessPlan("team"), true);
    assert.equal(isBusinessPlan("self_serve_business_prolite"), true);
    assert.equal(isBusinessPlan("plus"), false);

    assert.equal(isEnterprisePlan("business"), true);
    assert.equal(isEnterprisePlan("enterprise"), true);
    assert.equal(isEnterprisePlan("team"), false);

    assert.equal(isBusinessOrEnterprisePlan("team"), true);
    assert.equal(isBusinessOrEnterprisePlan("business"), true);
    assert.equal(isBusinessOrEnterprisePlan("pro"), false);
  });

  it("builds AccountStatus with display name and flags", () => {
    const status = buildAccountStatus({
      type: "chatgpt",
      email: "user@example.com",
      planType: "team",
      workspaceName: "Acme",
    });
    assert.deepEqual(status, {
      type: "chatgpt",
      email: "user@example.com",
      planType: "team",
      planDisplayName: "Business",
      isBusiness: true,
      isEnterprise: false,
      workspaceName: "Acme",
    });
  });
});

describe("evaluateFastModeStatus", () => {
  it("recommends Fast mode on Business/Enterprise before 2027-01-01", () => {
    const res = evaluateFastModeStatus({
      planType: "team",
      configuredServiceTier: "priority",
      allowed: true,
      now: new Date("2026-12-23T12:00:00.000Z"),
    });
    assert.equal(res.recommended, true);
    assert.equal(res.requiresUserConfirmation, false);
    assert.equal(res.promoActive, true);
    assert.equal(res.enabledByDefault, true);
  });

  it("requires explicit user confirmation on Business/Enterprise on or after 2027-01-01", () => {
    const res = evaluateFastModeStatus({
      planType: "enterprise",
      configuredServiceTier: null,
      allowed: true,
      now: new Date("2027-01-01T00:00:00.000Z"),
    });
    assert.equal(res.recommended, false);
    assert.equal(res.requiresUserConfirmation, true);
    assert.equal(res.promoActive, false);
  });

  it("requires explicit user confirmation on non-Business/Enterprise plans even before 2027-01-01", () => {
    const res = evaluateFastModeStatus({
      planType: "plus",
      configuredServiceTier: null,
      allowed: true,
      now: new Date("2026-12-23T12:00:00.000Z"),
    });
    assert.equal(res.recommended, false);
    assert.equal(res.requiresUserConfirmation, true);
    assert.equal(res.promoActive, true);
  });

  it("does not recommend Fast mode when disabled by managed requirements", () => {
    const res = evaluateFastModeStatus({
      planType: "team",
      configuredServiceTier: "priority",
      allowed: false,
      now: new Date("2026-12-23T12:00:00.000Z"),
    });
    assert.equal(res.allowed, false);
    assert.equal(res.recommended, false);
    assert.equal(res.requiresUserConfirmation, true);
  });
});

describe("serviceTier helpers", () => {
  it("normalizes fast/priority/default/flex", () => {
    assert.equal(normalizeServiceTier("fast"), "priority");
    assert.equal(normalizeServiceTier("priority"), "priority");
    assert.equal(normalizeServiceTier("default"), "default");
    assert.equal(normalizeServiceTier("flex"), "flex");
    assert.equal(normalizeServiceTier("unknown"), undefined);
  });

  it("resolves explicit serviceTier over fast boolean", () => {
    assert.equal(resolveServiceTierOption("flex", true), "flex");
    assert.equal(resolveServiceTierOption(undefined, true), "priority");
    assert.equal(resolveServiceTierOption(undefined, false), "default");
    assert.equal(resolveServiceTierOption(undefined, undefined), undefined);
    assert.throws(() => resolveServiceTierOption("bogus", undefined));
  });
});
