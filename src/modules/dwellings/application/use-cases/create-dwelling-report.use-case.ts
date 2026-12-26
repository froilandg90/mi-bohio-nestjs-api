import { Inject, Injectable } from '@nestjs/common';
import { DwellingReport } from '../../domain/entities/dwelling-report.entity.js';
import type { DwellingReportReason } from '../../domain/entities/dwelling-report.entity.js';
import { DwellingNotFoundError } from '../../domain/errors/dwelling.errors.js';
import { DWELLING_DETAIL_REPOSITORY_PORT } from '../ports/out/dwelling-detail.port.js';
import type { DwellingDetailRepositoryPort } from '../ports/out/dwelling-detail.port.js';
import { DWELLING_REPORT_REPOSITORY_PORT } from '../ports/out/dwelling-report-repository.port.js';
import type { DwellingReportRepositoryPort } from '../ports/out/dwelling-report-repository.port.js';

export interface CreateDwellingReportInput {
  dwellingId: string;
  reporter: { id: string; username: string; email: string };
  reason: DwellingReportReason;
  description?: string;
}

@Injectable()
export class CreateDwellingReportUseCase {
  constructor(
    @Inject(DWELLING_DETAIL_REPOSITORY_PORT)
    private readonly dwellingRepository: DwellingDetailRepositoryPort,
    @Inject(DWELLING_REPORT_REPOSITORY_PORT)
    private readonly reportRepository: DwellingReportRepositoryPort,
  ) {}

  async execute(input: CreateDwellingReportInput): Promise<DwellingReport> {
    const dwelling = await this.dwellingRepository.findById(input.dwellingId);
    if (!dwelling) {
      throw new DwellingNotFoundError(input.dwellingId);
    }

    const report = DwellingReport.create({
      dwellingId: input.dwellingId,
      dwellingOwner: dwelling.toPrimitives().user,
      reporter: input.reporter,
      reason: input.reason,
      description: input.description,
    });
    return this.reportRepository.create(report);
  }
}
