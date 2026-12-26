export interface CatalogRoofOptionProps {
  category: string;
  code: string;
  label: string;
  enabled: boolean;
}

export class CatalogRoofOption {
  private constructor(private readonly props: CatalogRoofOptionProps) {}

  static reconstitute(props: CatalogRoofOptionProps): CatalogRoofOption {
    return new CatalogRoofOption({ ...props });
  }

  toPrimitives(): CatalogRoofOptionProps {
    return { ...this.props };
  }
}
