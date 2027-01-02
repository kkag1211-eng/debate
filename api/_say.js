// 미리보기 글(share.js)과 그림(card.js)이 함께 쓰는 것: 주소와, 댓글 하나를 서버에 물어보는 길
const DB = 'https://ievvdpyxduvuekhcrlhd.supabase.co', KEY = 'sb_publishable_ZMLlHozsjnHY16BDKzFr-A_qChAtSHN';
const SITE = 'https://talpan.kr/', OG = 'og.png?v=20261227e';
const kst = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
// 답을 통째로 돌려줘요. 서버가 답하지 않으면 null (빈 목록 []과 구별돼요)
async function raw(path, ms = 2500) {
  try { const r = await fetch(`${DB}/rest/v1/${path}`, { headers: { apikey: KEY }, signal: AbortSignal.timeout(ms) }); return r.ok ? await r.json() : null } catch (e) { return null }
}
const get = async (path, ms) => ((await raw(path, ms)) || [])[0] || null;
// 누구나 볼 수 있는 말만 돌려줘요. 가려진 말, 지운 말, 운영자가 아직 확인하지 않은 말이면 null
async function say(id) {
  const c = await get(`comment_feed?select=id,topic_id,stance,body,hidden,held,nick,avatar&id=eq.${id}&limit=1`);
  if (!c || !c.body || c.hidden || c.held) return null;
  const t = await get(`topics?select=title,ends_on,closed_at&id=eq.${encodeURIComponent(c.topic_id)}&limit=1`);
  return { c, title: t && t.title ? t.title.replace(/\s+/g, ' ').trim() : '', past: !!(t && t.ends_on && t.ends_on < kst()), ended: !!(t && t.ends_on && t.ends_on < kst() && t.closed_at) };   // ended = 완전히 닫혀서 읽기만 할 수 있는 판
}
module.exports = { DB, KEY, SITE, OG, kst, raw, get, say };
