import { z } from 'zod';

export const userProfileUpdateSchema = z.object({
  name: z.string().optional(),
  surname: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
});

export type UserProfileUpdateDto = z.infer<typeof userProfileUpdateSchema>;
