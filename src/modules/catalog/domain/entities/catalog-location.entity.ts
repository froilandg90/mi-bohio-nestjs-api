export interface CatalogLocationTownSnapshot {
  name: string;
  divisions: string[];
}

export interface CatalogLocationSnapshot {
  province: string;
  towns: CatalogLocationTownSnapshot[];
}

export interface CatalogLocationTownProps {
  name: string;
  divisions?: readonly string[] | null;
}

export interface CatalogLocationProps {
  province: string;
  towns?: readonly CatalogLocationTownProps[] | null;
}

export class CatalogLocation {
  private constructor(
    private readonly provinceValue: string,
    private readonly townsValue: CatalogLocationTownSnapshot[],
  ) {}

  static reconstitute(props: CatalogLocationProps): CatalogLocation {
    return new CatalogLocation(
      props.province,
      (props.towns ?? []).map((town) => ({
        name: town.name,
        divisions: [...(town.divisions ?? [])],
      })),
    );
  }

  filterByTownName(name: string): CatalogLocation | null {
    const normalizedName = name.trim().toLocaleLowerCase();
    const towns = this.townsValue.filter(
      (town) => town.name.toLocaleLowerCase() === normalizedName,
    );
    if (towns.length === 0) {
      return null;
    }

    return CatalogLocation.reconstitute({
      province: this.provinceValue,
      towns,
    });
  }

  toPrimitives(): CatalogLocationSnapshot {
    return {
      province: this.provinceValue,
      towns: this.townsValue.map((town) => ({
        name: town.name,
        divisions: [...town.divisions],
      })),
    };
  }
}
