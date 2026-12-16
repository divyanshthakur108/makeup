import 'dotenv/config';
import { z } from 'zod';

const bool = (def: 'true' | 'false') =>
  z.enum(['true', 'false']).default(def).transform((v) => v === 'true');

const schema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().default(5050),
    MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
    JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
    JWT_EXPIRES_IN: z.string().default('12h'),
    CLIENT_ORIGIN: z.string().default('http://localhost:5180'),
    TRUST_PROXY: bool('false'),
    ALLOW_START_WITHOUT_DB: bool('false'),

    // Rate limits (requests per 15 minutes per IP unless noted)
    API_RATE_LIMIT: z.coerce.number().default(300),
    AUTH_RATE_LIMIT: z.coerce.number().default(10),
    FORM_RATE_LIMIT: z.coerce.number().default(10),

    // Media
    MAX_UPLOAD_MB: z.coerce.number().positive().max(50).default(8),
    STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
    UPLOAD_DIR: z.string().default('uploads'),
    /** Prefix for locally stored files, e.g. "https://api.example.com" (leave empty for same-origin /uploads/...) */
    PUBLIC_UPLOAD_BASE_URL: z.string().default(''),

    // S3-compatible object storage (AWS S3, Cloudflare R2, DigitalOcean Spaces, MinIO...)
    S3_BUCKET: z.string().optional(),
    S3_REGION: z.string().default('auto'),
    S3_ENDPOINT: z.string().optional(),
    S3_ACCESS_KEY_ID: z.string().optional(),
    S3_SECRET_ACCESS_KEY: z.string().optional(),
    S3_PUBLIC_URL: z.string().optional(),
    S3_FORCE_PATH_STYLE: bool('false'),
  })
  .superRefine((v, ctx) => {
    if (v.STORAGE_DRIVER === 's3') {
      for (const k of ['S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY', 'S3_PUBLIC_URL'] as const) {
        if (!v[k]) ctx.addIssue({ code: 'custom', path: [k], message: `${k} is required when STORAGE_DRIVER=s3` });
      }
    }
  });

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:');
  console.error(z.prettifyError(parsed.error));
  process.exit(1);
}

export const env = parsed.data;
