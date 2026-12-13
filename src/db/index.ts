import { neon } from '@neondatabase/serverless';
import { drizzle, type NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from './schema';

type Db = NeonHttpDatabase<typeof schema>;

let cached: Db | null = null;
let probedReady: boolean | null = null;
let warned = false;

/** Returns the Drizzle client, or null when DATABASE_URL is not configured. */
export function getDb(): Db | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  if (!cached) {
    cached = drizzle(neon(url), { schema });
  }
  return cached;
}

export function isDbConfigured(): boolean {
  return !!process.env.DATABASE_URL;
}

/**
 * One-time probe per process: true only when the database is reachable and
 * the core catalogue tables have been migrated + imported. Any failure falls
 * back to the bundled JSON dataset so the site never hard-crashes.
 */
export async function isDbReady(): Promise<boolean> {
  if (probedReady !== null) return probedReady;
  const db = getDb();
  if (!db) {
    probedReady = false;
    return probedReady;
  }
  try {
    const rows = await db.select({ id: schema.works.id }).from(schema.works).limit(1);
    probedReady = rows.length > 0;
  } catch (err) {
    if (!warned) {
      warned = true;
      console.warn('[db] Neon probe failed, using JSON fallback:', (err as Error)?.message || err);
    }
    probedReady = false;
  }
  return probedReady;
}

/** Test hook / long-running server utility: forget the cached probe result. */
export function resetDbProbe() {
  probedReady = null;
}

export { schema };
