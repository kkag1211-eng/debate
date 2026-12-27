// 카톡·문자·SNS가 링크 미리보기를 만들 때만 쓰여요 (vercel.json이 미리보기 로봇만 이쪽으로 보내요).
// 사람이 여는 첫 화면은 이 파일을 거치지 않아요. 그래서 여기가 고장 나도 사이트는 그대로 열려요.
// 지금 열린 판의 제목을 그때그때 물어봐서 넣기 때문에, 판이 바뀌어도 고칠 것이 없어요.
const DB = 'https://ievvdpyxduvuekhcrlhd.supabase.co', KEY = 'sb_publishable_ZMLlHozsjnHY16BDKzFr-A_qChAtSHN';
const SITE = 'https://talpan.kr/';
const kst = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function topic(id) {
  try {
    const d = kst();
    const r = await fetch(`${DB}/rest/v1/topics?select=title,ends_on&show_date=lte.${d}${id ? '&id=eq.' + id : '&order=show_date.desc'}&limit=1`,
      { headers: { apikey: KEY }, signal: AbortSignal.timeout(2500) });
    const t = r.ok && (await r.json())[0];
    return t && t.title && (id || !t.ends_on || t.ends_on >= d) ? t.title.replace(/\s+/g, ' ').trim() : '';
  } catch (e) { return ''; }
}

module.exports = async (req, res) => {
  // 주소에 이상한 것이 섞여 있으면 지금 판으로 보여요
  const id = (/[?&]r=(\d{4}-\d\d-\d\d-[\w-]{1,40})(?:&|$)/.exec((req && req.url) || '') || [])[1] || '';
  const old = id ? await topic(id) : '', t = old || await topic();
  // 주제를 못 가져왔거나 판이 끝났으면 늘 쓰던 문구로 보여요
  const title = t || '탈판 · 당신은 찬성? 반대?';
  const desc = old ? '탈판에서 끝난 판이에요. 어떤 말이 오갔는지 읽어 보세요.' : t ? '당신은 어느 편? 얼굴은 가리고, 논리는 드러내고. 지금 탈판에서 붙는 중이에요.' : '얼굴은 가리고, 논리는 드러내고. 지금 판이 벌어지는 중이에요.';
  const m = (k, v) => `<meta property="${k}" content="${esc(v)}">`;
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${m('og:type', 'website')}${m('og:site_name', '탈판')}${m('og:title', title)}${m('og:description', desc)}
${m('og:image', SITE + 'og.png?v=20261227d')}${m('og:image:width', '1200')}${m('og:image:height', '630')}
<meta name="twitter:card" content="summary_large_image"></head>
<body><h1>${esc(title)}</h1><p>${esc(desc)}</p><p><a href="${SITE}">탈판에서 보기</a></p></body></html>`);
};
