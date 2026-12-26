import { DwellingReport } from '../../../../../domain/entities/dwelling-report.entity.js';
import type {
  DwellingReportProps,
} from '../../../../../domain/entities/dwelling-report.entity.js';

export class DwellingReportPersistenceMapper {
  static toPersistence(report: DwellingReport): Record<string, unknown> {
    const { id: _id, ...props } = report.toPrimitives();
    return props;
  }

  static toDomain(
    row: Record<string, unknown> & { _id: unknown },
  ): DwellingReport {
    return DwellingReport.reconstitute({
      id: String(row._id),
      dwellingId: String(row.dwellingId),
      dwellingOwner: asRecord(row.dwellingOwner),
      reporter: asRecord(row.reporter),
      reason: String(row.reason) as DwellingReportProps['reason'],
      ...(typeof row.description === 'string'
        ? { description: row.description }
        : {}),
      createdAt: readDate(row.createdAt),
    });
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readDate(value: unknown): Date {
  const date = value instanceof Date ? new Date(value) : new Date(String(value));
  return Number.isNaN(date.getTime()) ? new Date(0) : date;
}
