import { z } from 'zod';
import { createDwellingSchema } from './create-dwelling.schema.js';

export const updateDwellingSchema = createDwellingSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Debe enviar al menos un campo para actualizar',
  });

export type UpdateDwellingDto = z.infer<typeof updateDwellingSchema>;
