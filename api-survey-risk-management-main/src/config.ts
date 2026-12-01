import 'dotenv/config';

// Jangan throw saat module dimuat — kalau throw di sini, serverless function
// gagal total (FUNCTION_INVOCATION_FAILED) tanpa pesan yang bisa dibaca.
// Validasi dilakukan oleh assertConfig() saat buildServer(), dan errornya
// dilaporkan lewat HTTP oleh fallback app di server.ts.

export const config = {
  port: Number(process.env.PORT ?? 4000),
  webOrigin: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET ?? '',
  jwtCookieName: process.env.JWT_COOKIE_NAME ?? 'sr_token',
  databaseUrl: process.env.DATABASE_URL ?? '',
  // Object storage (S3-compatible).
  // Prioritas: Neon Object Storage — `neon deploy` meng-inject env AWS_* standar
  // (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_ENDPOINT_URL_S3, AWS_REGION).
  // Fallback ke Backblaze B2 (STORAGE_*/B2_*) untuk setup lama.
  // Neon memakai path-style addressing → forcePathStyle otomatis aktif.
  storage: {
    endpoint: process.env.AWS_ENDPOINT_URL_S3 ?? process.env.STORAGE_ENDPOINT ?? '',
    region: process.env.AWS_REGION ?? process.env.STORAGE_REGION ?? process.env.B2_REGION ?? '',
    forcePathStyle:
      Boolean(process.env.AWS_ENDPOINT_URL_S3) ||
      process.env.STORAGE_FORCE_PATH_STYLE === 'true' ||
      process.env.B2_FORCE_PATH_STYLE === 'true',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? process.env.B2_KEY_ID ?? '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? process.env.B2_APPLICATION_KEY ?? '',
    bucketName: process.env.STORAGE_BUCKET ?? 'assets',
  },
};

/** Validasi env kritis saat startup. Lemparkan error yang jelas & lengkap. */
export function assertConfig(): void {
  const missing: string[] = [];
  if (!config.jwtSecret) missing.push('JWT_SECRET');
  if (!config.databaseUrl) missing.push('DATABASE_URL');
  if (!config.storage?.endpoint) missing.push('AWS_ENDPOINT_URL_S3 (Neon Object Storage; fallback: STORAGE_ENDPOINT)');
  if (!config.storage?.region) missing.push('AWS_REGION (Neon Object Storage; fallback: STORAGE_REGION / B2_REGION)');
  if (!config.storage?.accessKeyId) missing.push('AWS_ACCESS_KEY_ID (Neon Object Storage; fallback: B2_KEY_ID)');
  if (!config.storage?.secretAccessKey) missing.push('AWS_SECRET_ACCESS_KEY (Neon Object Storage; fallback: B2_APPLICATION_KEY)');
  if (missing.length > 0) {
    throw new Error(`Missing required env vars: ${missing.join(', ')}`);
  }
}
