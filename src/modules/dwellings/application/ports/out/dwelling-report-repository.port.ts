import type { DwellingReport } from '../../../domain/entities/dwelling-report.entity.js';

export const DWELLING_REPORT_REPOSITORY_PORT = Symbol(
  'DWELLING_REPORT_REPOSITORY_PORT',
);

export interface DwellingReportRepositoryPort {
  create(report: DwellingReport): Promise<DwellingReport>;
}
