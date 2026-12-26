import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { DwellingReportRepositoryPort } from '../../../../application/ports/out/dwelling-report-repository.port.js';
import type { DwellingReport } from '../../../../domain/entities/dwelling-report.entity.js';
import { DwellingReportOrmEntity } from './entities/dwelling-report.schema.js';
import { DwellingReportPersistenceMapper } from './mappers/dwelling-report-persistence.mapper.js';

@Injectable()
export class MongooseDwellingReportRepositoryAdapter
  implements DwellingReportRepositoryPort
{
  constructor(
    @InjectModel(DwellingReportOrmEntity.name)
    private readonly model: Model<DwellingReportOrmEntity>,
  ) {}

  async create(report: DwellingReport): Promise<DwellingReport> {
    const created = await this.model.create(
      DwellingReportPersistenceMapper.toPersistence(report),
    );
    return DwellingReportPersistenceMapper.toDomain(
      created.toObject() as unknown as Record<string, unknown> & {
        _id: unknown;
      },
    );
  }
}
