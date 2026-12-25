import { z } from 'zod';

export const catalogLocationListQuerySchema = z.object({
  province: z.string().optional(),
  town: z.string().optional(),
});

export type CatalogLocationListQueryDto = z.infer<
  typeof catalogLocationListQuerySchema
>;
