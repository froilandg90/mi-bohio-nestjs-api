import { resolvePublicationAllowance } from '../services/publication-allowance.policy.js';

export type CatalogPlanProps = Record<string, unknown> & {
  plan: string;
};

export class CatalogPlan {
  private constructor(private readonly props: CatalogPlanProps) {}

  static reconstitute(props: CatalogPlanProps): CatalogPlan {
    return new CatalogPlan({
      ...props,
      ...(isRecord(props.capabilities)
        ? { capabilities: { ...props.capabilities } }
        : {}),
    });
  }

  get plan(): string {
    return this.props.plan;
  }

  get publicationAllowance(): number | null {
    const capabilities = isRecord(this.props.capabilities)
      ? this.props.capabilities
      : {};
    const publications = isRecord(capabilities.publications)
      ? capabilities.publications
      : {};
    return resolvePublicationAllowance(this.plan, publications.included);
  }

  toPrimitives(): CatalogPlanProps {
    return {
      ...this.props,
      ...(isRecord(this.props.capabilities)
        ? { capabilities: { ...this.props.capabilities } }
        : {}),
    };
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
