import { config as loadEnv } from 'dotenv';
import { defineConfig } from 'drizzle-kit';

loadEnv({ path: '.env.local' });
loadEnv();

// Migrations and dumps must use the direct (unpooled) connection. Derive it
// from the pooled DATABASE_URL by dropping the `-pooler` host suffix when a
// dedicated unpooled URL has not been provided.
const pooled = process.env.DATABASE_URL || '';
const direct = process.env.DATABASE_URL_UNPOOLED || pooled.replace('-pooler.', '.');

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: { url: direct },
  strict: true,
  verbose: true,
});
