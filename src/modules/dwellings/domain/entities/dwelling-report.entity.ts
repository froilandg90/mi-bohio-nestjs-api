import { InvalidDwellingDataError } from '../errors/dwelling.errors.js';

export const DWELLING_REPORT_REASONS = [
  'ESTAFA',
  'LINK EXTERNO NO EXISTE',
  'NO DISPONIBLE',
  'OTROS',
] as const;

export type DwellingReportReason = (typeof DWELLING_REPORT_REASONS)[number];

export interface DwellingReportProps {
  id?: string;
  dwellingId: string;
  dwellingOwner: Record<string, unknown>;
  reporter: Record<string, unknown>;
  reason: DwellingReportReason;
  description?: string;
  createdAt: Date;
}

export type CreateDwellingReportInput = Omit<
  DwellingReportProps,
  'id' | 'createdAt'
> & { createdAt?: Date };

export class DwellingReport {
  private constructor(private readonly props: DwellingReportProps) {}

  static create(input: CreateDwellingReportInput): DwellingReport {
    if (
      !DWELLING_REPORT_REASONS.includes(
        input.reason as DwellingReportReason,
      )
    ) {
      throw new InvalidDwellingDataError('La razón del reporte no es válida');
    }

    const description = input.description?.trim();
    if (description && description.length > 1000) {
      throw new InvalidDwellingDataError(
        'La descripción no puede superar los 1000 caracteres',
      );
    }

    return new DwellingReport({
      dwellingId: input.dwellingId,
      dwellingOwner: { ...input.dwellingOwner },
      reporter: { ...input.reporter },
      reason: input.reason,
      ...(description ? { description } : {}),
      createdAt: input.createdAt ? new Date(input.createdAt) : new Date(),
    });
  }

  static reconstitute(props: DwellingReportProps): DwellingReport {
    return new DwellingReport({
      ...props,
      dwellingOwner: { ...props.dwellingOwner },
      reporter: { ...props.reporter },
      createdAt: new Date(props.createdAt),
    });
  }

  toPrimitives(): DwellingReportProps {
    return {
      ...this.props,
      dwellingOwner: { ...this.props.dwellingOwner },
      reporter: { ...this.props.reporter },
      createdAt: new Date(this.props.createdAt),
    };
  }
}
