import type { Account, PlanType } from "./protocol.js";
import type {
  AccountStatus,
  FastModeStatus,
  ServiceTier,
  ServiceTierInput,
} from "./types.js";

/**
 * Promotion end timestamp (exclusive): before 2027-01-01T00:00:00.000Z,
 * Business and Enterprise plans can use Fast mode without extra cost.
 */
export const FAST_MODE_FREE_PROMO_END = "2027-01-01T00:00:00.000Z";
const FAST_MODE_FREE_PROMO_END_MS = Date.parse(FAST_MODE_FREE_PROMO_END);

export const PLAN_DISPLAY_NAMES: Record<PlanType, string> = {
  free: "Free",
  go: "Go",
  plus: "Plus",
  pro: "Pro 200",
  prolite: "Pro 100",
  promax: "Pro 500",
  team: "Business",
  self_serve_business_usage_based: "Business",
  self_serve_business_prolite: "Business Premium",
  business: "Enterprise",
  enterprise: "Enterprise",
  ent26: "Enterprise",
  enterprise_cbp_usage_based: "Enterprise",
  enterprise_cbp_automation: "Enterprise (Automation)",
  edu: "Edu",
  edu_plus: "Edu Plus",
  edu_pro: "Edu Pro",
  hc_consumption: "Healthcare",
  law: "Law",
  finserv: "Financial Services",
  sci: "Science",
  sci_plus: "Science Plus",
  unknown: "Unknown",
};

const BUSINESS_PLAN_TYPES = new Set([
  "team",
  "self_serve_business_usage_based",
  "self_serve_business_prolite",
]);

const ENTERPRISE_PLAN_TYPES = new Set([
  "business",
  "enterprise",
  "ent26",
  "enterprise_cbp_usage_based",
  "enterprise_cbp_automation",
  "hc_consumption",
  "law",
  "finserv",
]);

export function normalizeServiceTier(
  input?: ServiceTierInput | string | null,
): ServiceTier | undefined {
  if (!input) return undefined;
  const trimmed = input.trim().toLowerCase();
  if (trimmed === "fast" || trimmed === "priority") return "priority";
  if (trimmed === "default") return "default";
  if (trimmed === "flex") return "flex";
  return undefined;
}

export function resolveServiceTierOption(
  serviceTier?: ServiceTierInput | string,
  fast?: boolean,
): ServiceTier | undefined {
  if (serviceTier !== undefined) {
    const normalized = normalizeServiceTier(serviceTier);
    if (!normalized) {
      throw new Error(
        `Invalid serviceTier "${serviceTier}". Expected one of: priority, fast, default, flex.`,
      );
    }
    return normalized;
  }
  if (fast === true) return "priority";
  if (fast === false) return "default";
  return undefined;
}

export function getPlanDisplayName(planType?: string | null): string | undefined {
  if (!planType) return undefined;
  const key = planType.trim().toLowerCase();
  if (!key) return undefined;
  return (PLAN_DISPLAY_NAMES as Record<string, string | undefined>)[key] ?? planType;
}

export function isBusinessPlan(planType?: string | null): boolean {
  if (!planType) return false;
  return BUSINESS_PLAN_TYPES.has(planType.trim().toLowerCase());
}

export function isEnterprisePlan(planType?: string | null): boolean {
  if (!planType) return false;
  return ENTERPRISE_PLAN_TYPES.has(planType.trim().toLowerCase());
}

export function isBusinessOrEnterprisePlan(planType?: string | null): boolean {
  return isBusinessPlan(planType) || isEnterprisePlan(planType);
}

export interface RawAccountInfo {
  type: string;
  email?: string | null;
  planType?: string | null;
  workspaceName?: string | null;
}

export function buildAccountStatus(
  raw?: Account | RawAccountInfo | null,
): AccountStatus | undefined {
  if (!raw || typeof raw.type !== "string") return undefined;
  const info = raw as RawAccountInfo;
  const planType = typeof info.planType === "string" ? info.planType : undefined;
  const planDisplayName = getPlanDisplayName(planType);
  return {
    type: info.type,
    ...(info.email ? { email: info.email } : {}),
    ...(planType ? { planType } : {}),
    ...(planDisplayName ? { planDisplayName } : {}),
    isBusiness: isBusinessPlan(planType),
    isEnterprise: isEnterprisePlan(planType),
    ...(info.workspaceName ? { workspaceName: info.workspaceName } : {}),
  };
}

export interface EvaluateFastModeInput {
  planType?: string | null;
  configuredServiceTier?: string | null;
  allowed?: boolean;
  now?: Date;
}

export function evaluateFastModeStatus(input: EvaluateFastModeInput): FastModeStatus {
  const now = input.now ?? new Date();
  const promoActive = now.getTime() < FAST_MODE_FREE_PROMO_END_MS;
  const allowed = input.allowed ?? true;
  const configuredServiceTier = input.configuredServiceTier ?? null;
  const normalizedConfigured = normalizeServiceTier(configuredServiceTier);
  const enabledByDefault = normalizedConfigured === "priority";
  const eligiblePlan = isBusinessOrEnterprisePlan(input.planType);

  if (!allowed) {
    return {
      configuredServiceTier,
      enabledByDefault,
      allowed: false,
      recommended: false,
      requiresUserConfirmation: true,
      promoActive,
      freePromoUntil: FAST_MODE_FREE_PROMO_END,
      reason: "Fast mode is disabled by managed organization policy (features.fast_mode = false).",
    };
  }

  if (promoActive && eligiblePlan) {
    return {
      configuredServiceTier,
      enabledByDefault,
      allowed: true,
      recommended: true,
      requiresUserConfirmation: false,
      promoActive: true,
      freePromoUntil: FAST_MODE_FREE_PROMO_END,
      reason:
        "Business/Enterprise plan with free Fast mode promotion active before 2027-01-01; enabling fast mode (serviceTier: priority) is recommended.",
    };
  }

  if (eligiblePlan) {
    return {
      configuredServiceTier,
      enabledByDefault,
      allowed: true,
      recommended: false,
      requiresUserConfirmation: true,
      promoActive: false,
      freePromoUntil: FAST_MODE_FREE_PROMO_END,
      reason:
        "Business/Enterprise free Fast mode promotion ended on 2027-01-01; enable fast mode only with explicit user confirmation.",
    };
  }

  return {
    configuredServiceTier,
    enabledByDefault,
    allowed: true,
    recommended: false,
    requiresUserConfirmation: true,
    promoActive,
    freePromoUntil: FAST_MODE_FREE_PROMO_END,
    reason:
      "Fast mode incurs additional usage/cost on non-Business/Enterprise plans; enable only with explicit user confirmation.",
  };
}
