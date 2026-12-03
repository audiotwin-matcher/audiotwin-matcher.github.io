// Audio Twin Matcher API：POST {fn, arg} → {r} 或 {e}
const m = require('../lib/match');
const db = require('../lib/db');
const { pinHash, sign } = require('../lib/sign');

const APPS_SCRIPT = 'https://script.google.com/macros/s/AKfycbzRvgxll-s9opCcejyw81qdjbk2Qc524I2xV2JNjxa8gDQLSpX9Xf0CVucOFe_Dvppn6g/exec';
const MAIL_MAX = 5;

const pinOf = raw => String(raw && raw.pin || '').replace(/[^0-9]/g, '');
const cc = s => m.canonCountry(s) || '';

// 候選人：對方住在我 Twin 的國家，或對方的 Twin 住在我的國家
async function candidates(d) {
  const a = cc(d.tw_country), b = cc(d.my_country);
  if (!a && !b) return [];
  const rows = await db.candidates(a, b);
  return rows.map(r => ({ ig: r.ig, d: r.data, email: r.email, notified: r.notified || [] }));
}

// 排行榜：資料庫先分組，這裡再把中英文名、錯字合併
let boardCache = null, boardAt = 0;
function merge(list, artist) {
  const out = [];
  list.forEach(x => {
    const label = artist ? m.artistKey_(x.name) : x.name;
    if (!m.norm(label)) return;
    const g = out.find(o => m.near(o.name, label));
    if (g) g.n += x.n; else out.push({ name: label, n: x.n });
  });
  return out.sort((p, q) => q.n - p.n);
}
async function getBoard(force) {
  if (!force && boardCache && Date.now() - boardAt < 60000) return boardCache;
  const [L, total] = await Promise.all([db.boardLists(), db.count()]);
  const top1All = merge(L.t1, true);
  boardCache = { total, top1: top1All.slice(0, 10), top12: merge(L.t12, true).slice(0, 10), song: merge(L.s, false).slice(0, 10), _top1All: top1All };
  boardAt = Date.now();
  return boardCache;
}
const BOARD_MIN = 50;   // 人數夠多才公開排行和人數（前端不顯示數字）
const publicBoard = b => b.total < BOARD_MIN ? { locked: true, top1: [], top12: [], song: [] } : ({ total: b.total, top1: b.top1, top12: b.top12, song: b.song });
function sameTop(d, b) {
  if (!m.norm(d.top1)) return 0;
  const g = b._top1All.find(x => m.nearArtist(x.name, d.top1));
  return g ? g.n : 0;
}

async function sendMail(to, pct) {
  const payload = JSON.stringify({ to, pct, t: Date.now() });
  const r = await fetch(APPS_SCRIPT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ fn: 'mail', arg: { payload, sig: sign(payload) } }), redirect: 'follow' });
  const j = await r.json().catch(() => ({}));
  return !!(j.r && j.r.ok);
}

// 有新的高分配對時，通知之前登記、留了 Email 的人（每對只寄一次）
async function notify(me, meIg, rows) {
  let sent = 0;
  for (const r of rows) {
    if (sent >= MAIL_MAX) break;
    if (r.ig === meIg || !r.email || (r.notified || []).includes(meIg)) continue;
    const s = m.score(r.d, me);
    if (!s || s.pct < m.MAIL_MIN || !s.twoWay) continue;
    try {
      if (await sendMail(r.email, s.pct)) {
        sent++;
        await db.setNotified(r.ig, (r.notified || []).concat(meIg));
      }
    } catch (e) { /* 寄信失敗不影響登記 */ }
  }
}

async function result(ig, d, rows) {
  const b = await getBoard();
  const matches = m.matchesFor(d, ig, rows), skip = {};
  rows.forEach(r => { const s = m.score(d, r.d); if (s && s.pct >= m.LIKELY) skip[r.ig] = 1; });
  const persona = b.total < BOARD_MIN ? null : m.personaFor(d, ig, (await db.personaRows()).map(r => ({ ig: r.ig, d: r.data })), skip);
  return { ok: true, ig, data: d, matches, persona, sameTop: b.total < BOARD_MIN ? 0 : sameTop(d, b), board: publicBoard(b) };
}

const API = {
  async api_submit(raw) {
    const ig = m.cleanIg(raw && raw.ig), pin = pinOf(raw);
    if (ig.length < 2) return { ok: false, err: '請填 IG 帳號' };
    if (pin.length < 4 || pin.length > 8) return { ok: false, err: 'PIN 要 4 到 8 位數字' };
    const d = m.clean(raw);
    if (!d.my_country || !d.tw_country || !d.my_city || !d.tw_city) return { ok: false, err: '請至少填你的國家和 Twin 的國家' };
    const h = pinHash(ig, pin);
    const mine = await db.getByIg(ig);
    const row = { data: d, email: d.email, my_cc: cc(d.my_country), tw_cc: cc(d.tw_country) };
    if (mine) {
      if (mine.pin_hash !== h) return { ok: false, err: '這個 IG 已經有人登記了，PIN 不對' };
      await db.updateData(ig, row);
    } else {
      try { await db.insert(Object.assign({ ig, pin_hash: h }, row)); }
      catch (e) { if (/duplicate|unique/i.test(e.message)) return { ok: false, err: '這個 IG 已經有人登記了，PIN 不對' }; throw e; }
    }
    const rows = await candidates(d);
    await notify(d, ig, rows);
    boardAt = 0;
    return result(ig, d, rows);
  },
  async api_lookup(raw) {
    const ig = m.cleanIg(raw && raw.ig), pin = pinOf(raw);
    const mine = ig && await db.getByIg(ig);
    if (!mine) return { ok: false, err: '找不到這個 IG，先填表登記吧' };
    if (mine.pin_hash !== pinHash(ig, pin)) return { ok: false, err: 'IG 或 PIN 不對' };
    return result(ig, mine.data, await candidates(mine.data));
  },
  async api_delete(raw) {
    const ig = m.cleanIg(raw && raw.ig), pin = pinOf(raw);
    const mine = ig && await db.getByIg(ig);
    if (!mine || mine.pin_hash !== pinHash(ig, pin)) return { ok: false, err: 'IG 或 PIN 不對' };
    await db.remove(ig); boardAt = 0;
    return { ok: true };
  },
  // 有人在找我嗎？不用登記，只用「你自己」那一區的資料查
  async api_seek(raw) {
    const me = m.clean(raw);
    const c = cc(me.my_country);
    if (!c) return { ok: false, err: '請至少填你的國家' };
    const rows = (await db.seekRows(c)).map(r => ({ ig: r.ig, d: r.data }));
    return Object.assign({ ok: true }, m.seekFor(me, rows));
  },
  async api_board() { return publicBoard(await getBoard()); }
};

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  // 每 5 分鐘的排程用 GET 叫醒函式（不碰資料庫，Neon 免費額度不受影響）
  if (req.method === 'GET') return res.status(200).json({ ok: true, warm: true });
  if (req.method !== 'POST') return res.status(405).json({ e: 'POST only' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const f = API[body.fn];
    if (!f) return res.status(400).json({ e: 'bad request' });
    res.status(200).json({ r: await f(body.arg || {}) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ e: 'server error' });
  }
};
module.exports.API = API;
