// 카톡·문자·SNS가 링크 미리보기를 만들 때만 쓰여요 (vercel.json이 미리보기 로봇만 이쪽으로 보내요).
// 사람이 여는 첫 화면은 이 파일을 거치지 않아요. 그래서 여기가 고장 나도 사이트는 그대로 열려요.
// 지금 열린 판의 제목을 그때그때 물어봐서 넣기 때문에, 판이 바뀌어도 고칠 것이 없어요.
// 댓글 링크(?c=번호)면 그 댓글이 그림으로 떠요 (그림은 card.js가 그려요).
// 홍보 글용 판 링크(?n=0102)면 주제 대신 탈판 소개가 떠요. 미리보기를 만든 때와 누른 때의 판이 다를 수 있어서예요.
const { SITE, OG, kst, get, say } = require('./_say.js');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

async function topic(id) {
  const d = kst(), t = await get(`topics?select=title,ends_on,closed_at&show_date=lte.${d}${id ? '&id=eq.' + id : '&order=show_date.desc'}&limit=1`);
  return t && t.title && (id || !t.ends_on || t.ends_on >= d) ? { t: t.title.replace(/\s+/g, ' ').trim(), open: !t.closed_at } : null;
}

module.exports = async (req, res) => {
  // 주소에 이상한 것이 섞여 있으면 지금 판으로 보여요
  const url = (req && req.url) || '', id = (/[?&]r=(\d{4}-\d\d-\d\d-[\w-]{1,40})(?:&|$)/.exec(url) || [])[1] || '', cid = (/[?&]c=(\d{1,12})(?:&|$)/.exec(url) || [])[1];
  const s = cid ? await say(cid) : null;
  let title, desc, image = SITE + OG;
  if (s) {
    title = s.ended ? '이 말, 어떻게 생각해?' : '이 말, 받아칠 수 있어?';
    desc = `${s.title || '탈판'} · ${s.ended ? '끝난 판이에요. 읽어 보세요.' : s.past ? '마감된 판이지만 아직 받아칠 수 있어요.' : '누르면 바로 받아칠 수 있어요.'}`;
    image = `${SITE}card/${cid}.png`;
  } else if (!id && /[?&]n=\d{4}(?:&|$)/.test(url)) {
    title = '탈판 · 익명 찬반 토론';
    desc = '당신은 찬성? 반대? 얼굴은 가리고, 논리는 드러내고.';
  } else {
    const old = id ? await topic(id) : null, now = old || await topic(), t = now && now.t;
    // 주제를 못 가져왔거나 판이 끝났으면 늘 쓰던 문구로 보여요
    title = t || '탈판 · 당신은 찬성? 반대?';
    desc = old ? old.open ? '마감된 판이지만 아직 말싸움 중이에요. 한마디 보태 보세요.' : '탈판에서 끝난 판이에요. 어떤 말이 오갔는지 읽어 보세요.' : t ? '당신은 어느 편? 얼굴은 가리고, 논리는 드러내고. 지금 탈판에서 붙는 중이에요.' : '얼굴은 가리고, 논리는 드러내고. 지금 판이 벌어지는 중이에요.';
  }
  const m = (k, v) => `<meta property="${k}" content="${esc(v)}">`;
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${m('og:type', 'website')}${m('og:site_name', '탈판')}${m('og:title', title)}${m('og:description', desc)}
${m('og:image', image)}${m('og:image:width', '1200')}${m('og:image:height', '630')}
<meta name="twitter:card" content="summary_large_image"></head>
<body><h1>${esc(title)}</h1><p>${esc(desc)}</p><p><a href="${SITE}">탈판에서 보기</a></p></body></html>`);
};
