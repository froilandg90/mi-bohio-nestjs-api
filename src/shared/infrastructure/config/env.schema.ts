import { z } from 'zod';

const positiveInteger = (fallback: number) =>
  z.preprocess((value) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0
      ? Math.floor(parsed)
      : fallback;
  }, z.number().int().positive());

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(1),
  CORS_ORIGINS: z.string().default(''),
  APP_LINK_BASE_URL: z.string().url().default('https://mibohio.org'),
  RESEND_API_KEY: z.string().optional(),
  RESEND_API_BASE_URL: z.string().url().default('https://api.resend.com'),
  EMAIL_FROM: z.string().default('onboarding@resend.dev'),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CLOUDINARY_API_BASE_URL: z.string().url().default('https://api.cloudinary.com'),
  FREE_PLAN_ACTIVE_DAYS: positiveInteger(30),
  FREE_PLAN_PUBLICATION_WINDOW_DAYS: positiveInteger(15),
});

export type Environment = z.infer<typeof envSchema>;
