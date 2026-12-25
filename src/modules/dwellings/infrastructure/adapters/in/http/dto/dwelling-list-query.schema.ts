import { z } from 'zod';

export const dwellingListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).default(3),
  popular: z.enum(['true', 'false']).optional(),
  recent: z.enum(['true', 'false']).optional(),
  search: z.string().optional(),
  listingType: z.enum(['venta', 'permuta', 'ambas']).optional(),
  price: z.coerce.number().positive().optional(),
  currency: z.string().optional(),
  provinces: z.string().optional(),
  floor: z.coerce.number().int().min(1).optional(),
  amountBedRoom: z.coerce.number().int().min(1).optional(),
  garage: z.enum(['true', 'false']).optional(),
  telephone: z.enum(['true', 'false']).optional(),
  internet: z.enum(['true', 'false']).optional(),
  cesspool: z.enum(['true', 'false']).optional(),
  yard: z.enum(['true', 'false']).optional(),
  voltage: z.enum(['true', 'false']).optional(),
  porch: z.enum(['true', 'false']).optional(),
  categories: z.string().optional(),
});

export type DwellingListQueryDto = z.infer<typeof dwellingListQuerySchema>;
