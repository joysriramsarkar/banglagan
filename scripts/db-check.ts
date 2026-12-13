/**
 * Read-only integrity checks for the Neon catalogue.
 * Usage: npm run db:check
 */
import { config as loadEnv } from 'dotenv';
import { neon } from '@neondatabase/serverless';

loadEnv({ path: '.env.local' });
loadEnv();

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set (.env.local)');
  process.exit(1);
}
const sql = neon(url);

async function main() {
  const checks: Array<[string, number, string]> = [];
  const add = async (name: string, query: Promise<any>, expect: string) => {
    const rows: any[] = (await query) as any[];
    checks.push([name, Number(rows[0]?.n ?? 0), expect]);
  };

  await add('works', sql`select count(*)::int as n from works`, '>0');
  await add('artists', sql`select count(*)::int as n from artists`, '>0');
  await add('recordings', sql`select count(*)::int as n from recordings`, '>0');
  await add('lyrics', sql`select count(*)::int as n from lyrics`, '>0');
  await add('canonical genres', sql`select count(*)::int as n from genres where merged_into_id is null`, '>0');
  await add('work_credits', sql`select count(*)::int as n from work_credits`, '>0');
  await add('works without genre', sql`select count(*)::int as n from works w where not exists (select 1 from work_genres wg where wg.work_id = w.id)`, '0 ideal');
  await add('works without lyricist credit', sql`select count(*)::int as n from works w where not exists (select 1 from work_credits wc join credit_roles r on r.id = wc.role_id where wc.work_id = w.id and r.code = 'lyricist')`, 'report only');
  await add('recordings without work', sql`select count(*)::int as n from recordings r where not exists (select 1 from recording_works rw where rw.recording_id = r.id)`, '0');
  await add('lyrics without work', sql`select count(*)::int as n from lyrics where work_id is null`, '0');
  await add('orphan citations', sql`select count(*)::int as n from citations c where not exists (select 1 from sources s where s.id = c.source_id)`, '0');
  await add('placeholder year 2000 works', sql`select count(*)::int as n from works where composed_year = 2000`, '0');
  await add('placeholder release dates', sql`select count(*)::int as n from recordings where release_date = date '2000-01-01'`, '0');
  await add('duplicate canonical slugs (works)', sql`select count(*)::int as n from (select slug from works group by slug having count(*) > 1) d`, '0');
  await add('search documents (works)', sql`select count(*)::int as n from search_documents where entity_type = 'work'`, '= works');
  await add('contributions', sql`select count(*)::int as n from contributions`, '>=1');
  await add('revisions', sql`select count(*)::int as n from revisions`, 'report only');

  let failed = false;
  for (const [name, n, expect] of checks) {
    const hardZero = expect === '0';
    const bad = hardZero && n !== 0;
    if (bad) failed = true;
    console.log(`${bad ? 'FAIL' : 'ok  '} ${name}: ${n} (expect ${expect})`);
  }
  const sample: any[] = await sql`select title_bn, composed_year, slug from works order by legacy_id limit 3` as any[];
  console.log('sample works:', sample.map((s) => `${s.title_bn} [${s.composed_year ?? 'বছর অজানা'}]`).join(' | '));
  if (failed) process.exit(1);
  console.log('DB check done.');
}

main().catch((err) => {
  console.error('DB check failed:', err);
  process.exit(1);
});
