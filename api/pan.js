// 검색으로 찾아오는 사람을 위한 글 페이지예요. 글이 처음부터 HTML에 들어 있어서 네이버와 구글이 그대로 읽어요.
//   /pan            열린 판 모두 보기
//   /pan/<판 번호>   판 하나: 무슨 일인데?, 양쪽 주장, 지금까지의 숫자
//   /sitemap.xml    검색엔진에 주는 주소 목록
// 판이 새로 열리면 저절로 생겨요. 아직 열리지 않은 판은 나오지 않아요. 이용자가 쓴 글과 닉네임은 넣지 않아요(지운 글이 검색에 남지 않게).
// 첫 화면(index.html)과 따로라서, 여기가 고장 나도 사이트는 그대로 열려요.
const { DB, KEY, SITE, OG, kst, raw } = require('./_say.js');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const flat = s => String(s || '').replace(/\s+/g, ' ').trim(), web = u => /^https:\/\//.test(u || '');
const day = d => { const [y, m, n] = d.split('-').map(Number); return `${y}년 ${m}월 ${n}일` };
const list = a => (Array.isArray(a) ? a : []).map(x => flat(x)).filter(Boolean);
const url = t => `${SITE}pan/${encodeURIComponent(t.id)}`;
const photo = t => !t.image_path ? '' : t.image_path.startsWith('site/') ? SITE + encodeURIComponent(t.image_path.slice(5)) : `${DB}/storage/v1/object/public/topics/${t.image_path.split('/').map(encodeURIComponent).join('/')}`;
const past = t => !!t.ends_on && t.ends_on < kst();
// 사람들이 검색하는 말(찬성, 반대, 주장)이 제목에 들어가게. 주제에 이미 있으면 되풀이하지 않아요
const head = t => `${flat(t.title)} ${/찬성/.test(t.title) && /반대/.test(t.title) ? '양쪽' : '찬성 반대'} 주장 정리`;
// 검색 결과에 보이는 설명: 요약을 문장이 끊기지 않게 150자까지
function brief(s) {
  let out = '';
  for (const x of flat(s).split(/(?<=[.?!])\s+/)) { if (out && (out + ' ' + x).length > 150) break; out += (out ? ' ' : '') + x }
  return out.length > 160 ? out.slice(0, 157) + '…' : out;
}

const CSS = `:root{color-scheme:dark;--Y:#53ae95;--N:#a894d6;--acc:#f0b44c;--mute:#a9a39b;--line:#2b2826}*{box-sizing:border-box}
body{margin:0;background:#0a0807;color:#f4f1ea;font:17px/1.75 "Pretendard Variable",Pretendard,system-ui,"Noto Sans KR",sans-serif;word-break:keep-all;overflow-wrap:anywhere}
.w{max-width:720px;margin:0 auto;padding:18px 20px 64px}a{color:inherit}p{margin:0 0 12px;text-wrap:pretty}
.top{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:22px;font-size:15px}.top a{text-decoration:none;color:var(--mute);padding:8px 0}.top .lg{display:flex;align-items:center;gap:9px;font-size:20px;font-weight:800;color:#f4f1ea}.top img{width:32px;height:32px;border-radius:8px;display:block}
.st{color:var(--acc);font-size:15px;font-weight:600;margin:0 0 6px}h1{font-size:clamp(27px,7vw,38px);line-height:1.3;letter-spacing:-.02em;margin:0 0 18px;text-wrap:balance}h2{font-size:21px;line-height:1.4;margin:34px 0 10px}
figure{margin:0 0 22px}figure img{width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:14px;display:block;background:#1a1816}figcaption,.sm{font-size:14px;line-height:1.6;color:var(--mute)}figcaption{margin-top:6px}
.ar{display:grid;gap:14px}@media(min-width:640px){.ar{grid-template-columns:1fr 1fr}}.ar section{border-top:3px solid var(--c);padding-top:12px}.ar h3{margin:0 0 6px;font-size:18px;color:var(--c)}ul{margin:0;padding-left:20px}li{margin:0 0 9px;text-wrap:pretty}li::marker{color:var(--mute)}
.num{display:flex;flex-wrap:wrap;gap:4px 18px;margin:0 0 12px;font-weight:600}.go{display:block;margin:34px 0 10px;padding:15px 18px;border-radius:14px;background:var(--acc);color:#1a1206;font-size:18px;font-weight:700;text-align:center;text-decoration:none}.go+.sm{text-align:center}
.ls{list-style:none;padding:0}.ls li{margin:0;border-top:1px solid var(--line)}.ls a{display:block;padding:15px 0;text-decoration:none;font-weight:600;line-height:1.45}.ls a:hover{color:var(--acc)}.ls small{display:block;font-weight:400;font-size:14px;color:var(--mute)}
a:focus-visible{outline:2px solid var(--acc);outline-offset:3px}footer{margin-top:44px;padding-top:16px;border-top:1px solid var(--line);font-size:14px;color:var(--mute)}`;

function page({ title, desc, canon, image, body, ld, index = true }) {
  const m = (k, v) => `<meta property="${k}" content="${esc(v)}">`;
  return `<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
${index ? `<link rel="canonical" href="${esc(canon)}"><meta name="robots" content="max-image-preview:large">
${m('og:type', 'article')}${m('og:site_name', '탈판')}${m('og:title', title)}${m('og:description', desc)}${m('og:url', canon)}${m('og:image', image)}
<meta name="twitter:card" content="summary_large_image">` : '<meta name="robots" content="noindex">'}
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="theme-color" content="#0a0807">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"><style>${CSS}</style>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}</head>
<body><div class="w"><header class="top"><a class="lg" href="/"><img src="/icon-192.png" alt="" width="32" height="32">탈판</a><a href="/pan">주제 모아 보기</a></header>
<main>${body}</main>
<footer>얼굴은 가리고, 논리는 드러내고.<br>익명 찬반 정치 토론판, 탈판이에요.<br><a href="/policy.html">이용약관</a> · <a href="/privacy.html">개인정보 처리방침</a></footer></div>
<script>if(location.hostname==='talpan.kr'){window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};window.va('beforeSend',e=>({...e,url:location.origin+location.pathname}));const s=document.createElement('script');s.defer=true;s.src='/_vercel/insights/script.js';document.head.append(s)}</script></body></html>`;
}

const when = t => !past(t) ? `지금 벌어지는 판${t.ends_on ? ` · ${day(t.ends_on)}까지` : ''}` : t.closed_at ? `끝난 판 · ${day(t.ends_on)} 마감` : `${day(t.ends_on)} 마감 · 아직 말싸움 중`;
const rows = a => `<ul class="ls">${a.map(t => `<li><a href="/pan/${encodeURIComponent(t.id)}">${esc(flat(t.title))}<small>${esc(when(t))}</small></a></li>`).join('')}</ul>`;

// 숫자는 첫 화면과 같은 곳에서 가져와요. 마감한 판은 마감한 때의 결과로, 10명이 되기 전에는 편별 수를 보이지 않아요
async function count(q) {
  try { const r = await fetch(`${DB}/rest/v1/comment_feed?select=id&topic_id=eq.${q}&hidden=is.false&held=is.false&body=not.is.null`, { method: 'HEAD', headers: { apikey: KEY, Prefer: 'count=exact' }, signal: AbortSignal.timeout(2500) }); return r.ok ? +(r.headers.get('content-range') || '').split('/')[1] || 0 : 0 } catch (e) { return 0 }
}
async function numbers(t) {
  const q = encodeURIComponent(t.id);
  if (past(t)) { const r = await raw(`rpc/round_result?t=${q}`); return r && r.id === t.id ? { y: +r.y || 0, n: +r.n || 0, ops: (+r.ops || 0) + (+r.late || 0) } : null }
  const [s, c] = await Promise.all([raw(`stance_stats?select=stance,n&topic_id=eq.${q}`), count(q)]);
  if (!s) return null;
  const of = k => +(s.find(x => x.stance === k) || {}).n || 0;
  return { y: of('Y'), n: of('N'), ops: c };
}

async function one(t, all) {
  const n = await numbers(t), pro = list(t.pro), con = list(t.con), img = photo(t), src = (Array.isArray(t.sources) ? t.sources : []).filter(s => s && web(s.url)), more = all.filter(x => x.id !== t.id).slice(0, 10), end = past(t);
  const side = n && n.y + n.n >= 10 ? `<span style="color:var(--Y)">찬성 ${n.y}명</span><span style="color:var(--N)">반대 ${n.n}명</span>` : '', ops = n && n.ops ? `<span>의견 ${n.ops}개</span>` : '';
  const body = `<p class="st">${esc(when(t))}</p><h1>${esc(flat(t.title))}</h1>
${img ? `<figure><img src="${esc(img)}" alt="${esc(flat(t.title))} 대표 이미지" width="1280" height="720">${t.image_credit ? `<figcaption>사진: ${web(t.image_credit_url) ? `<a href="${esc(t.image_credit_url)}" rel="noopener">${esc(t.image_credit)}</a>` : esc(t.image_credit)}</figcaption>` : ''}</figure>` : ''}
<h2>무슨 일인데?</h2><p>${esc(flat(t.summary))}</p>
${pro.length || con.length ? `<h2>양쪽 주장</h2><div class="ar">${[['Y', '찬성', pro], ['N', '반대', con]].map(([k, w, a]) => `<section style="--c:var(--${k})"><h3>${w} 쪽 주장</h3><ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>`).join('')}</div>` : ''}
${side || ops ? `<h2>${end ? '탈판에서는 이렇게 갈렸어요' : '탈판에서는 지금'}</h2><p class="num">${side}${ops}</p><p class="sm">탈판에서 의견을 쓴 사람만 센 수예요. 여론조사가 아니에요.</p>` : ''}
<a class="go" href="${end ? '/?r=' + encodeURIComponent(t.id) : '/'}">${end && t.closed_at ? '어떤 말이 오갔는지 보기' : '의견 보고 한마디 던지기'}</a><p class="sm">남들에게는 탈과 닉네임만 보여요.</p>
${src.length ? `<h2>관련 기사</h2><p>${src.map(s => `<a href="${esc(s.url)}" rel="noopener">${esc(s.name)}</a>`).join(' · ')}</p>` : ''}
${more.length ? `<h2>다른 판도 보기</h2>${rows(more)}` : ''}`;
  const title = head(t), desc = brief(t.summary), org = { '@type': 'Organization', name: '탈판', url: SITE, logo: { '@type': 'ImageObject', url: SITE + 'icon-512.png' } };
  return page({ title: title + ' - 탈판', desc, canon: url(t), image: img || SITE + OG, body, ld: { '@context': 'https://schema.org', '@type': 'Article', headline: title, description: desc, image: [img || SITE + OG], datePublished: t.show_date + 'T00:00:00+09:00', inLanguage: 'ko', author: org, publisher: org, mainEntityOfPage: url(t) } });
}

module.exports = async (req, res) => {
  const u = new URL((req && req.url) || '/', SITE), map = u.searchParams.has('map') || u.pathname === '/sitemap.xml', id = (/^\/pan\/([\w-]{1,60})\/?$/.exec(u.pathname) || [])[1] || (u.pathname.startsWith('/api/') && u.searchParams.get('id')) || '';
  const send = (code, html, type = 'text/html') => {
    res.statusCode = code; res.setHeader('Content-Type', type + '; charset=utf-8');
    // 잘 만든 페이지는 5분 동안 그대로 내줘요. 그래서 사람이나 로봇이 몰려도 서버에는 거의 묻지 않아요
    res.setHeader('Cache-Control', code === 200 ? 'public, max-age=0, s-maxage=300, stale-while-revalidate=600' : 'no-store');
    if (code === 503) res.setHeader('Retry-After', '300');
    res.end(html);
  };
  const all = await raw(`topics?select=id,title,summary,pro,con,sources,show_date,ends_on,closed_at,image_path,image_credit,image_credit_url&show_date=lte.${kst()}&order=show_date.desc`, 4000);
  // 서버가 잠깐 답하지 않을 때: 빈 페이지가 검색에 올라가지 않게 "잠시 뒤에 다시"로 알려요
  if (!all) return send(503, page({ title: '탈판', desc: '', index: false, body: '<h1>지금은 불러오지 못했어요</h1><p>잠시 뒤에 다시 열어 주세요.</p><a class="go" href="/">탈판 첫 화면으로</a>' }));
  if (map) return send(200, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[SITE, SITE + 'pan', ...all.map(url)].map(x => `<url><loc>${esc(x)}</loc></url>`).join('\n')}\n</urlset>\n`, 'application/xml');
  if (!id) return send(200, page({ title: '정치 이슈 찬성 반대 주장 모아 보기 - 탈판', desc: '요즘 뜨거운 정치 이슈마다 무슨 일인지, 찬성과 반대가 무엇을 주장하는지 정리했어요. 읽고 나서 익명으로 한마디 던져 보세요.', canon: SITE + 'pan', image: SITE + OG, body: `<h1>주제 모아 보기</h1><p>판마다 무슨 일인지, 찬성과 반대가 무엇을 주장하는지 읽어 보세요.</p>${rows(all)}<a class="go" href="/">지금 판으로</a>` }));
  const t = all.find(x => x.id === id);
  if (!t) return send(404, page({ title: '없는 판이에요 - 탈판', desc: '', index: false, body: '<h1>없는 판이에요</h1><p>주소가 바뀌었거나 아직 열리지 않은 판이에요.</p><a class="go" href="/">지금 판으로</a>' }));
  send(200, await one(t, all));
};
