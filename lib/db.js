// Neon Postgres（Vercel Storage 會自動給 DATABASE_URL）
const { neon } = require('@neondatabase/serverless');
let sql_ = null, ready = null;
const dbUrl = () => process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.STORAGE_URL || process.env.STORAGE_DATABASE_URL || process.env.STORAGE_POSTGRES_URL
  || (Object.entries(process.env).find(([k, v]) => /(DATABASE|POSTGRES)_URL$/.test(k) && /^postgres/.test(v || '')) || [])[1];
const sql = () => sql_ || (sql_ = neon(dbUrl()));
const run = (text, params = []) => sql().query(text, params);

// 第一次呼叫時自動建立資料表
function ensure() {
  if (!ready) ready = (async () => {
    await run(`create table if not exists entries (
      ig text primary key, pin_hash text not null, data jsonb not null, email text default '',
      notified jsonb not null default '[]'::jsonb, my_cc text default '', tw_cc text default '',
      created_at timestamptz not null default now(), updated_at timestamptz not null default now())`);
    await run('create index if not exists entries_my_cc on entries (my_cc)');
    await run('create index if not exists entries_tw_cc on entries (tw_cc)');
  })().catch(e => { ready = null; throw e; });
  return ready;
}
const go = async (text, params) => { await ensure(); return run(text, params); };

module.exports = {
  async getByIg(ig) { return (await go('select * from entries where ig = $1', [ig]))[0] || null; },
  candidates(a, b) {
    return go('select ig, data, email, notified from entries where my_cc = $1 or tw_cc = $2 limit 20000', [a || '-', b || '-']);
  },
  allForSheet() { return go('select ig, data, created_at, updated_at from entries order by created_at'); },
  personaRows() { return go("select ig, data from entries order by updated_at desc limit 5000"); },
  seekRows(c) { return go('select ig, data from entries where tw_cc = $1 limit 20000', [c]); },
  insert(r) {
    return go(`insert into entries (ig, pin_hash, data, email, my_cc, tw_cc, updated_at) values ($1,$2,$3,$4,$5,$6,now())`,
      [r.ig, r.pin_hash, JSON.stringify(r.data), r.email || '', r.my_cc, r.tw_cc]);
  },
  updateData(ig, r) {
    return go(`update entries set data=$2, email=$3, my_cc=$4, tw_cc=$5, updated_at=now() where ig=$1`,
      [ig, JSON.stringify(r.data), r.email || '', r.my_cc, r.tw_cc]);
  },
  setNotified(ig, list) { return go('update entries set notified=$2 where ig=$1', [ig, JSON.stringify(list)]); },
  remove(ig) { return go('delete from entries where ig=$1', [ig]); },
  async upsert(rows, ignore) {
    for (const r of rows) {
      await go(`insert into entries (ig, pin_hash, data, email, notified, my_cc, tw_cc, updated_at)
        values ($1,$2,$3,$4,$5,$6,$7,$8)
        on conflict (ig) do ${ignore ? 'nothing' : 'update set pin_hash=excluded.pin_hash, data=excluded.data, email=excluded.email, notified=excluded.notified, my_cc=excluded.my_cc, tw_cc=excluded.tw_cc, updated_at=excluded.updated_at'}`,
        [r.ig, r.pin_hash, JSON.stringify(r.data), r.email || '', JSON.stringify(r.notified || []), r.my_cc, r.tw_cc, r.updated_at]);
    }
  },
  async count() { return (await go('select count(*)::int as n from entries'))[0].n; },
  async boardLists() {
    const [t1, t12, s] = await Promise.all([
      go(`select data->>'top1' as name, count(*)::int as n from entries where coalesce(data->>'top1','')<>'' group by 1 order by 2 desc limit 300`),
      go(`select name, count(distinct ig)::int as n from (select ig, data->>'top1' as name from entries union all select ig, data->>'top2' from entries) t
          where coalesce(name,'')<>'' group by 1 order by 2 desc limit 300`),
      go(`select data->>'top_song' as name, count(*)::int as n from entries where coalesce(data->>'top_song','')<>'' group by 1 order by 2 desc limit 300`)
    ]);
    return { t1, t12, s };
  }
};
