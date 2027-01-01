// 댓글 하나를 공유했을 때 링크 미리보기에 뜨는 그림이에요 (talpan.kr/card/댓글번호.png).
// 가려진 말, 지운 말, 확인 중인 말은 그리지 않고 늘 쓰던 그림(og.png)으로 보내요.
// 여기가 고장 나도 사이트는 그대로 열려요.
const S = require('./_say.js'), zlib = require('zlib');
const { initWasm, Resvg } = require('./_resvg.js'), A = require('./_card-assets.js'), COIN = require('./_coin.js');

const un = s => zlib.brotliDecompressSync(Buffer.from(s, 'base64'));
let ready = null;
const load = () => ready || (ready = (async () => { await initWasm(un(A.wasm)); return A.fonts.map(f => new Uint8Array(un(f))) })().catch(e => { ready = null; throw e }));

const x = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// 글자 너비 (글꼴에서 미리 재 둔 값). 글꼴에 없는 글자(이모지 등)는 -1
function wide(c) {
  if (c >= 0xAC00 && c <= 0xD7A3) return A.hangul;
  let a = 0, b = A.widths.length - 1;
  while (a <= b) { const m = a + b >> 1, w = A.widths[m]; if (c < w[0]) b = m - 1; else if (c > w[1]) a = m + 1; else return w[2] }
  return -1;
}
const len = (s, fs) => { let n = 0; for (const c of s) n += Math.max(0, wide(c.codePointAt(0))); return n * fs / 1000 };
// 그릴 수 없는 글자는 빼요
const clean = s => [...String(s).normalize('NFC').replace(/\r\n?/g, '\n').replace(/[\t\u00a0]/g, ' ')].filter(c => c === '\n' || wide(c.codePointAt(0)) > 0).join('').replace(/ {2,}/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
function cutTo(s, fs, w) { if (len(s, fs) <= w) return s; const a = [...s]; while (a.length && len(a.join('') + '…', fs) > w) a.pop(); return a.join('').trimEnd() + '…' }
function wrap(s, fs, w, max) {
  const out = [];
  for (const para of s.split('\n')) {
    let line = '';
    for (const word of para.split(/( +)/)) {
      if (len(line + word, fs) <= w) { line += word; continue }
      if (line.trim()) out.push(line.trim());
      line = word.trimStart();
      while (len(line, fs) > w) { const a = [...line]; let k = a.length; while (k > 1 && len(a.slice(0, k).join(''), fs) > w) k--; out.push(a.slice(0, k).join('')); line = a.slice(k).join('') }
    }
    if (line.trim()) out.push(line.trim());
    if (out.length > max) break;
  }
  if (out.length > max) { out.length = max; out[max - 1] = cutTo(out[max - 1] + '……', fs, w).replace(/…+$/, '…') }
  return out;
}

const W = 1200, H = 630, L = 72, IN = W - L * 2, SIDE = { Y: ['찬성', '#53ae95'], N: ['반대', '#a894d6'] };
// 모자를 쓴 탈은 수가 많아 사이트의 그림을 받아 와요. 못 받으면 맨얼굴로 그려요
async function mask(k) {
  k = (k || '').replace('c-', '-'); // 엽전은 따로 얹어요
  const m = /^[a-z]c?-([a-z]+)$/.exec(k || ''), base = A.masks['r-' + (m && m[1])] || A.masks['r-gaksi'];
  if (!m || !A.masks['r-' + m[1]] || A.masks[k]) return A.masks[k] || base;
  try { const r = await fetch(S.SITE + 'masks/' + k + '.jpg', { signal: AbortSignal.timeout(2500) }); if (r.ok) return Buffer.from(await r.arrayBuffer()).toString('base64') } catch (e) {}
  return base;
}
function draw(c, title, ended, m) {
  const [side, col] = SIDE[c.stance] || SIDE.Y, body = clean([...c.body].slice(0, 400).join('')); // 그림에는 앞부분만 들어가요
  if (!body) return '';
  // 짧은 말은 크게, 긴 말은 작게. 그래도 넘치면 끝을 줄여요
  const ROOM = 272; let size = 64, lines;
  for (; ; size -= 4) { const n = Math.floor(ROOM / (size * 1.4)); lines = wrap(body, size, IN, n + 1); if (lines.length <= n) break; if (size <= 40) { lines = wrap(body, size, IN, n); break } }
  const lh = size * 1.4, y0 = 212 + (ROOM - lines.length * lh) / 2 + size * 1.06;
  const t = (px, X, Y, fill, s, w = 700, more = '') => `<text x="${X}" y="${Y}" font-family="Pretendard, Noto Sans KR" font-weight="${w}" font-size="${px}" fill="${fill}" ${more}>${x(s)}</text>`;
  const [lw, lh0] = A.logoSize, logoH = 58, logoW = lw / lh0 * logoH;
  const nick = cutTo(clean(c.nick || ''), 38, 420), top = cutTo(clean(title || ''), 25, 640), go = ended ? '읽어 보기' : '받아치기';
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs><clipPath id="a"><circle cx="${L + 46}" cy="146" r="43"/></clipPath></defs>
<rect width="${W}" height="${H}" fill="#0a0807"/><rect x="22" y="22" width="${W - 44}" height="${H - 44}" fill="none" stroke="#2c2720" stroke-width="2"/>
<image x="${L}" y="100" width="92" height="92" clip-path="url(#a)" xlink:href="data:image/jpeg;base64,${m}"/><circle cx="${L + 46}" cy="146" r="45" fill="none" stroke="${col}" stroke-width="3"/>${/^[a-z]c-/.test(c.avatar || '') ? `<image x="${L + 61}" y="161" width="39" height="39" xlink:href="data:image/png;base64,${COIN}"/>` : ''}
${t(26, L + 112, 134, col, side)}${t(38, L + 112, 178, col, nick)}
<image x="${W - L - logoW}" y="112" width="${logoW}" height="${logoH}" xlink:href="data:image/png;base64,${A.logo}"/>
${t(25, L, 72, '#a59c8e', top, 500)}
${lines.map((l, i) => t(size, L, (y0 + i * lh).toFixed(1), '#f6f1e7', l)).join('')}
<rect x="${L}" y="508" width="${IN}" height="2" fill="#2c2720"/>
${t(36, L, 575, '#f3eee4', ended ? '이 말, 어떻게 생각해?' : '이 말, 받아칠 수 있어?')}
<rect x="${W - L - 190}" y="534" width="190" height="60" rx="6" fill="#e8c27a"/>${t(30, W - L - 95, 575, '#17120a', go, 700, 'text-anchor="middle"')}
</svg>`;
}

async function png(c, title, ended) {
  const svg = draw(c, title, ended, await mask(c.avatar));
  if (!svg) return null;
  const fontBuffers = await load(), r = new Resvg(svg, { font: { fontBuffers, loadSystemFonts: false, defaultFontFamily: 'Pretendard' } }), i = r.render(), b = Buffer.from(i.asPng());
  i.free(); r.free(); return b;
}

module.exports = async (req, res) => {
  let b = null;
  try {
    const u = (req && req.url) || '', id = (/\/card\/(\d{1,12})\.png/.exec(u) || /[?&]c=(\d{1,12})(?:&|$)/.exec(u) || [])[1];
    const s = id && await S.say(id);
    b = s && await png(s.c, s.title, s.ended);
  } catch (e) { console.error('card', e && e.message) }
  if (!b) { res.statusCode = 302; res.setHeader('Location', S.SITE + S.OG); res.setHeader('Cache-Control', 'no-store'); return res.end() }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'image/png');
  // 가려지거나 지워지면 곧 사라지게 짧게만 저장해 둬요
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60');
  res.end(b);
};
module.exports.png = png;
