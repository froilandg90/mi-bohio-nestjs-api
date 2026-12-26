export interface CatalogCurrencySnapshot {
  code: string;
  name: string;
  enabled: boolean;
}

export interface CatalogCurrencyProps {
  code: string;
  name: string;
  enabled: boolean;
}

export class CatalogCurrency {
  private constructor(
    private readonly codeValue: string,
    private readonly nameValue: string,
    private readonly enabledValue: boolean,
  ) {}

  static reconstitute(props: CatalogCurrencyProps): CatalogCurrency {
    return new CatalogCurrency(props.code, props.name, props.enabled);
  }

  toPrimitives(): CatalogCurrencySnapshot {
    return {
      code: this.codeValue,
      name: this.nameValue,
      enabled: this.enabledValue,
    };
  }
}
