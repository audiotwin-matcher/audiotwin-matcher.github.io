// 從舊系統（Google 試算表）搬資料進 Neon。需要 x-sync-token 標頭。
// mode=full：全部覆蓋寫入；mode=gap：只補新資料庫還沒有的 IG（切換後補漏用）
const m = require('../lib/match');
const db = require('../lib/db');
const { sign } = require('../lib/sign');
const APPS_SCRIPT = 'https://script.google.com/macros/s/AKfycbzRvgxll-s9opCcejyw81qdjbk2Qc524I2xV2JNjxa8gDQLSpX9Xf0CVucOFe_Dvppn6g/exec';

async function mirror() {
  const COLS = ['my_city','my_country','my_age','my_sign','my_joined_m','my_joined_y','tw_city','tw_country','tw_age','tw_sign','tw_joined_m','tw_joined_y','link_a','link_b','shared_n','song','song_artist','song_plays','top1','top2','top_song','email','persona_ok'];
  const list = await db.allForSheet();
  const rows = list.map(r => [r.ig, new Date(r.created_at).toISOString(), new Date(r.updated_at).toISOString()].concat(COLS.map(k => (r.data || {})[k] || '')));
  // 簽章兩邊對中文的編碼不同，所以把非 ASCII 字元轉成 \uXXXX
  const payload = JSON.stringify({ t: Date.now(), head: ['ig', 'created', 'updated'].concat(COLS), rows }).replace(/[\u007f-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  const r = await fetch(APPS_SCRIPT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ fn: 'mirror', arg: { payload, sig: sign(payload) } }), redirect: 'follow' });
  const j = await r.json().catch(() => ({}));
  return j.r && j.r.ok ? rows.length : ('apps script: ' + JSON.stringify(j).slice(0, 120));
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-sync-token');
  if (req.method === 'OPTIONS') return res.status(204).end();
  const tok = process.env.SYNC_TOKEN || '';
  // Vercel 每小時的排程只做補漏（gap），重複執行也無害
  const cron = req.method === 'GET' && /vercel-cron/i.test(req.headers['user-agent'] || '');
  if (!cron && (!tok || req.headers['x-sync-token'] !== tok)) return res.status(401).json({ e: 'unauthorized' });
  if (cron) req.query = Object.assign({}, req.query, { mode: 'gap' });
  try {
    const payload = JSON.stringify({ t: Date.now() });
    const r = await fetch(APPS_SCRIPT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ fn: 'export', arg: { payload, sig: sign(payload) } }), redirect: 'follow' });
    const j = await r.json();
    if (!j.r || !j.r.ok) return res.status(502).json({ e: 'export failed', detail: j });
    const rows = j.r.rows.map(x => {
      const d = m.clean(x.data); d.email = d.email || '';
      return { ig: x.ig, pin_hash: x.pin_hash, data: d, email: d.email, notified: x.data.notified || [],
        my_cc: m.canonCountry(d.my_country) || '', tw_cc: m.canonCountry(d.tw_country) || '',
        updated_at: x.updated || new Date().toISOString() };
    }).filter(x => x.ig && x.pin_hash);
    const gap = (req.query && req.query.mode) === 'gap';
    await db.upsert(rows, gap);
    // 反向：把新資料庫的全部登記寫回試算表的「new_site」分頁，方便站長看（不含 PIN）
    let mirrored = null;
    try { mirrored = await mirror(); } catch (e) { mirrored = 'failed: ' + e.message; }
    res.status(200).json({ ok: true, mode: gap ? 'gap' : 'full', source: rows.length, total: await db.count(), mirrored });
  } catch (err) {
    console.error(err);
    res.status(500).json({ e: String(err.message || err) });
  }
};
