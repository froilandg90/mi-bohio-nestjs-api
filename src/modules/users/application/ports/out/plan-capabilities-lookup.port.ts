export const PLAN_CAPABILITIES_LOOKUP_PORT = Symbol(
  'PLAN_CAPABILITIES_LOOKUP_PORT',
);

export interface PlanCapabilitiesLookupPort {
  getForSubscriptionPlan(plan: string): Promise<{
    included: number | null;
    periodDays?: number;
    visibleWindowDays?: number;
  }>;
}
