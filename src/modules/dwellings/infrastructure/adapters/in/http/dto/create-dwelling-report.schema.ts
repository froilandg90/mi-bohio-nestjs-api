import { z } from 'zod';
import { DWELLING_REPORT_REASONS } from '../../../../../domain/entities/dwelling-report.entity.js';

export const createDwellingReportSchema = z.object({
  reason: z.enum(DWELLING_REPORT_REASONS),
  description: z.string().trim().max(1000).optional(),
});

export type CreateDwellingReportDto = z.infer<
  typeof createDwellingReportSchema
>;
