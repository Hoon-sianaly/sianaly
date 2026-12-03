// HTML for one card-news slide (1080×1350, 인스타 4:5). 같은 그림을 네이버 블로그 글에도 써요.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const {root, SITE} = require('./lib.cjs');

const FORMATS = {
  card: {width: 1080, height: 1350, pad: '96px 88px 88px'},
};
const symbol = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(root, 'sianaly-symbol.svg')).toString('base64');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
// **굵게** 표시만 허용하고 나머지는 글자 그대로 보여 줘요.
const rich = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
const dirClass = c => c ? `chg ${c.dir}` : 'chg';
// 두 가지 디자인: light = 흰 바탕에 파랑·남색 (코스피), dark = 남색 바탕 (코스닥)
const BARS = {
  light: {neg: '#f4b8ba', negLast: '#e5484d', pos: '#b8d3f4', posLast: '#1f6fe5', zero: 'rgba(11,37,69,.22)'},
  news: {neg: '#e6b3ad', negLast: '#a3201a', pos: '#c9c2b4', posLast: '#1a1a1a', zero: 'rgba(0,0,0,.25)'},
  dark: {neg: '#a54b5a', negLast: '#ff6b6b', pos: '#3a5f8f', posLast: '#43a5f5', zero: 'rgba(255,255,255,.28)'},
};

function barChart(series, width, theme) {
  const c = BARS[theme];
  const values = series.rows.map(r => r.value), max = Math.max(...values.map(Math.abs), 1e-15);
  const hasNeg = values.some(v => v < 0), hasPos = values.some(v => v > 0);
  // 마이너스 막대는 숫자를 막대 아래에 쓰니까, 분기 이름과 겹치지 않게 아래 여백을 더 둬요.
  const bottom = hasNeg ? 92 : 50, H = 250 + (hasNeg ? 42 : 0), top = 44, plot = H - top - bottom;
  const zeroY = top + (hasNeg && hasPos ? plot * Math.max(...values) / (Math.max(...values) - Math.min(...values)) : hasNeg ? 0 : plot);
  const scale = hasNeg && hasPos ? plot / (Math.max(...values) - Math.min(...values)) : plot / max;
  const slot = width / values.length, bw = Math.min(96, slot * 0.56);
  const bars = series.rows.map((r, i) => {
    const x = slot * i + (slot - bw) / 2, h = Math.max(Math.abs(r.value) * scale, r.value === 0 ? 0 : 3);
    const y = r.value >= 0 ? zeroY - h : zeroY, last = i === values.length - 1;
    const fill = r.value < 0 ? (last ? c.negLast : c.neg) : (last ? c.posLast : c.pos);
    const ty = r.value >= 0 ? y - 12 : y + h + 30;
    return `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="8" fill="${fill}"/>`
      + `<text x="${x + bw / 2}" y="${ty}" class="v${last ? ' last' : ''}">${esc(r.text)}</text>`
      + `<text x="${x + bw / 2}" y="${H - 8}" class="p${last ? ' last' : ''}">${esc(r.short)}</text>`;
  }).join('');
  return `<div class="series"><div class="slabel">${esc(series.label)}</div><svg viewBox="0 -20 ${width} ${H + 20}" width="${width}" height="${H + 20}">`
    + `<line x1="0" x2="${width}" y1="${zeroY}" y2="${zeroY}" stroke="${c.zero}" stroke-width="2"/>${bars}</svg></div>`;
}

function body(slide, format, theme) {
  const chartWidth = 856; // 본문 폭에서 상자 안쪽 여백(24px×2)을 뺀 값
  switch (slide.type) {
    // 기사형(news) 표지: 위에 사진을 크게, 아래에 제목·요약·이름줄
    case 'cover': if (theme === 'news') return (slide.photoSrc ? `<figure class="photo"><img src="${slide.photoSrc}" alt="" style="object-position:${esc(slide.photoPosition || 'center 25%')}"><figcaption>${esc(slide.photoCredit)}</figcaption></figure>` : '')
      + `<h1 class="big">${rich(slide.title)}</h1><p class="lead">${rich(slide.subtitle)}</p>` + (slide.meta ? `<div class="meta">${esc(slide.meta)}</div>` : '');
      return `<div class="chip">${esc(slide.chip)}</div><h1 class="big${slide.title.length > 12 ? ' long' : ''}">${rich(slide.title)}</h1>`
      + `<div class="meta">${esc(slide.meta)}</div><p class="lead">${rich(slide.subtitle)}</p>`;
    case 'list': return `<h2>${esc(slide.heading)}</h2><ol class="list">${slide.items.map((it, i) => `<li><span class="n">${i + 1}</span><div><b>${esc(it.name)}</b>${it.desc ? `<p>${esc(it.desc)}</p>` : ''}</div></li>`).join('')}</ol>`;
    case 'numbers': return `<h2>${esc(slide.heading)}</h2><div class="period">${esc(slide.period)}</div>`
      + slide.items.map(it => `<div class="num"><div class="nl">${esc(it.label)}</div><div class="nv${it.negative ? ' neg' : ''}">${esc(it.value)}</div>`
        + (it.change ? `<div class="${dirClass(it.change)}">${esc(it.change.text)}</div>` : '') + `</div>`).join('')
      + (slide.note ? `<p class="note">${esc(slide.note)}</p>` : '');
    case 'chart': return `<h2>${esc(slide.heading)}</h2>` + slide.series.map(s => barChart(s, chartWidth, theme)).join('') + (slide.note ? `<p class="note">${esc(slide.note)}</p>` : '');
    // 인물·뉴스 카드용: 제목 + 짧은 문단 몇 개 (이야기형)
    case 'story': return (slide.kicker ? `<div class="kicker">${esc(slide.kicker)}</div>` : '') + `<h2>${rich(slide.heading)}</h2>`
      + `<div class="story">${slide.paragraphs.map(p => `<p>${rich(p)}</p>`).join('')}</div>` + (slide.ask ? `<p class="ask">${rich(slide.ask)}</p>` : '');
    // 인물·뉴스 카드용: 항목: 값 표 (예: 출생 1930년 / 회사 버크셔 해서웨이)
    case 'facts': return `<h2>${esc(slide.heading)}</h2><dl class="facts">${slide.items.map(it => `<div><dt>${esc(it.label)}</dt><dd>${esc(it.value)}</dd></div>`).join('')}</dl>`
      + (slide.note ? `<p class="note">${esc(slide.note)}</p>` : '');
    case 'quote': return `<h2>${esc(slide.heading)}</h2><blockquote>“${esc(slide.quote)}”</blockquote>` + (slide.by ? `<p class="by">— ${esc(slide.by)}</p>` : '') + (slide.note ? `<p class="note">${esc(slide.note)}</p>` : '');
    case 'message': return `<h2>${esc(slide.heading)}</h2><p class="msg">${esc(slide.body)}</p>`;
    case 'outro': return `<div class="chip">${esc(slide.chip)}</div><h2 class="out">${esc(slide.heading)}</h2><p class="lead">${esc(slide.body)}</p>`
      + `<div class="url">${esc(SITE)}</div><p class="note">${esc(slide.note)}</p>`;
    default: throw Error('알 수 없는 슬라이드 종류: ' + slide.type);
  }
}

// 두 디자인에 함께 쓰는 모양 (색은 글자색을 따라가요)
const COMMON_CSS = `.facts{display:flex;flex-direction:column;gap:0;border-top:2px solid currentColor;border-color:rgba(127,150,190,.35)}
.facts div{display:flex;gap:28px;padding:26px 4px;border-bottom:2px solid rgba(127,150,190,.25)}
.facts dt{flex:none;width:220px;font-size:34px;font-weight:700;opacity:.65}.facts dd{font-size:40px;font-weight:800;line-height:1.35}
h1.big.long{font-size:78px;line-height:1.22}.kicker{font-size:32px;font-weight:800;opacity:.6;letter-spacing:.02em}
.story{display:flex;flex-direction:column;gap:30px}.story p{font-size:40px;line-height:1.55;font-weight:500}
.story strong,h1 strong,.ask strong{font-weight:900}.ask{font-size:46px;line-height:1.45;font-weight:800;border-radius:24px;padding:30px 34px;background:rgba(67,165,245,.14)}
blockquote{font-size:60px;line-height:1.4;font-weight:900}.by{font-size:36px;font-weight:700;opacity:.7}`;

const CSS_LIGHT = f => `*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${f.width}px;height:${f.height}px;overflow:hidden}
body{font-family:'Noto Sans CJK KR','Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#0b2545;
 background:radial-gradient(circle at 92% 4%,rgba(67,165,245,.16),transparent 38%),#ffffff;
 border-top:18px solid #0b2a5c;
 padding:${f.pad};display:flex;flex-direction:column;letter-spacing:-.02em;word-break:keep-all}
header{display:flex;align-items:center;gap:16px;font-weight:800;font-size:34px;letter-spacing:.06em;color:#0b2a5c}
header img{width:58px;height:58px}header .pg{margin-left:auto;font-size:28px;font-weight:600;color:#8aa0bd;letter-spacing:0}
main{flex:1;display:flex;flex-direction:column;justify-content:center;gap:26px}
footer{font-size:26px;color:#8aa0bd;display:flex;justify-content:space-between;border-top:2px solid #e3ecf7;padding-top:22px}
.chip{align-self:flex-start;background:#0b2a5c;color:#fff;font-weight:800;font-size:36px;padding:12px 28px;border-radius:999px}
h1.big{font-size:104px;line-height:1.12;font-weight:900;color:#0b2a5c}
.meta{font-size:34px;color:#1f6fe5;font-weight:700}
.lead{font-size:44px;line-height:1.45;font-weight:600;color:#33476a}
h2{font-size:64px;line-height:1.2;font-weight:900;color:#0b2a5c}
.period{font-size:36px;color:#1f6fe5;font-weight:700;margin-top:-8px}
.num{background:#f3f8fe;border:2px solid #dbe8f8;border-radius:28px;padding:30px 36px}
.nl{font-size:34px;color:#5a6f8f;font-weight:700}
.nv{font-size:92px;font-weight:900;line-height:1.15;color:#0b2a5c}.nv.neg{color:#d93f45}
.chg{font-size:36px;font-weight:700;margin-top:6px;color:#5a6f8f}.chg.up{color:#1f6fe5}.chg.down{color:#d93f45}
.list{list-style:none;display:flex;flex-direction:column;gap:24px}
.list li{display:flex;gap:24px;background:#f3f8fe;border:2px solid #dbe8f8;border-radius:24px;padding:28px 30px}
.list .n{flex:none;width:58px;height:58px;border-radius:50%;background:#1f6fe5;color:#fff;font-weight:900;font-size:34px;display:flex;align-items:center;justify-content:center}
.list b{font-size:42px;font-weight:800;color:#0b2a5c}.list p{font-size:34px;line-height:1.45;color:#46597a;margin-top:6px}
.series{background:#f3f8fe;border:2px solid #dbe8f8;border-radius:24px;padding:22px 24px 6px}
.slabel{font-size:34px;font-weight:800;color:#1f6fe5}
svg text{font-family:inherit;text-anchor:middle}svg .v{font-size:26px;font-weight:700;fill:#6a7f9e}svg .v.last{fill:#0b2a5c;font-size:28px;font-weight:900}
svg .p{font-size:25px;fill:#8aa0bd}svg .p.last{fill:#0b2a5c;font-weight:800}
.msg{font-size:58px;line-height:1.45;font-weight:800;color:#0b2a5c}
h2.out{font-size:76px;white-space:pre-line}.url{font-size:62px;font-weight:900;color:#1f6fe5}
.note{font-size:28px;line-height:1.5;color:#8aa0bd}
.story strong,h1 strong{color:#1f6fe5}.story p{color:#33476a}
`;
const CSS_DARK = f => `*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${f.width}px;height:${f.height}px;overflow:hidden}
body{font-family:'Noto Sans CJK KR','Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif;color:#fff;
 background:radial-gradient(circle at 85% 8%,rgba(67,165,245,.35),transparent 42%),linear-gradient(160deg,#0a2a5c 0%,#071f46 55%,#05162f 100%);
 padding:${f.pad};display:flex;flex-direction:column;letter-spacing:-.02em;word-break:keep-all}
header{display:flex;align-items:center;gap:16px;font-weight:800;font-size:34px;letter-spacing:.06em}
header img{width:58px;height:58px}header .pg{margin-left:auto;font-size:28px;font-weight:600;color:rgba(255,255,255,.55);letter-spacing:0}
main{flex:1;display:flex;flex-direction:column;justify-content:center;gap:26px}
footer{font-size:26px;color:rgba(255,255,255,.5);display:flex;justify-content:space-between}
.chip{align-self:flex-start;background:#43a5f5;color:#04203f;font-weight:800;font-size:36px;padding:12px 28px;border-radius:999px}
h1.big{font-size:104px;line-height:1.12;font-weight:900}
.meta{font-size:34px;color:#9cc9f5;font-weight:600}
.lead{font-size:44px;line-height:1.45;font-weight:600;color:rgba(255,255,255,.92)}
h2{font-size:64px;line-height:1.2;font-weight:900}
.period{font-size:36px;color:#9cc9f5;font-weight:700;margin-top:-8px}
.num{background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.12);border-radius:28px;padding:30px 36px}
.nl{font-size:34px;color:rgba(255,255,255,.7);font-weight:700}
.nv{font-size:92px;font-weight:900;line-height:1.15}.nv.neg{color:#ff8a8a}
.chg{font-size:36px;font-weight:700;margin-top:6px;color:#d8e6f5}.chg.up{color:#7cc4ff}.chg.down{color:#ff9b9b}
.list{list-style:none;display:flex;flex-direction:column;gap:24px}
.list li{display:flex;gap:24px;background:rgba(255,255,255,.07);border-radius:24px;padding:28px 30px}
.list .n{flex:none;width:58px;height:58px;border-radius:50%;background:#43a5f5;color:#04203f;font-weight:900;font-size:34px;display:flex;align-items:center;justify-content:center}
.list b{font-size:42px;font-weight:800}.list p{font-size:34px;line-height:1.45;color:rgba(255,255,255,.82);margin-top:6px}
.series{background:rgba(255,255,255,.06);border-radius:24px;padding:22px 24px 6px}
.slabel{font-size:34px;font-weight:800;color:#9cc9f5}
svg text{font-family:inherit;text-anchor:middle}svg .v{font-size:26px;font-weight:700;fill:rgba(255,255,255,.8)}svg .v.last{fill:#fff;font-size:28px;font-weight:900}
svg .p{font-size:25px;fill:rgba(255,255,255,.6)}svg .p.last{fill:#fff;font-weight:800}
.msg{font-size:58px;line-height:1.45;font-weight:800}
h2.out{font-size:76px;white-space:pre-line}.url{font-size:62px;font-weight:900;color:#43a5f5}
.note{font-size:28px;line-height:1.5;color:rgba(255,255,255,.55)}
.story strong,h1 strong{color:#7cc4ff}.story p{color:rgba(255,255,255,.9)}
`;

// 미국 잡지 기사 느낌: 미색 종이, 명조(세리프) 글씨, 검은 줄, 로고 없음
const CSS_NEWS = f => `*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${f.width}px;height:${f.height}px;overflow:hidden}
body{font-family:'Noto Serif CJK KR','Noto Serif KR','Batang',serif;color:#1a1a1a;background:#f7f4ec;
 padding:64px 84px 64px;display:flex;flex-direction:column;letter-spacing:-.025em;word-break:keep-all}
header{display:flex;align-items:baseline;justify-content:space-between;border-bottom:6px double #1a1a1a;padding-bottom:18px;
 font-family:'Noto Sans CJK KR','Noto Sans KR','Malgun Gothic',sans-serif;font-size:26px;font-weight:700;letter-spacing:.22em;text-transform:uppercase}
header .pg{font-weight:500;letter-spacing:.08em;color:#6b6457}
main{flex:1;display:flex;flex-direction:column;justify-content:center;gap:30px;padding:36px 0 30px}
main.cover{justify-content:flex-start;gap:26px;padding-top:30px}
footer{font-family:'Noto Sans CJK KR','Noto Sans KR','Malgun Gothic',sans-serif;font-size:22px;color:#7a7264;display:flex;justify-content:space-between;border-top:2px solid #1a1a1a;padding-top:16px;letter-spacing:0}
.photo{margin:0 -84px;position:relative}.photo img{display:block;width:1080px;height:600px;object-fit:cover;filter:grayscale(.15) contrast(1.03)}
.photo figcaption{font-family:'Noto Sans CJK KR','Noto Sans KR','Malgun Gothic',sans-serif;font-size:19px;color:#7a7264;text-align:right;padding:8px 84px 0;letter-spacing:0}
h1.big{font-size:64px;line-height:1.3;font-weight:700}
h1 strong{font-weight:900;box-shadow:inset 0 -.22em 0 rgba(196,40,30,.22)}
.lead{font-size:33px;line-height:1.55;color:#4a453b}
.meta{font-family:'Noto Sans CJK KR','Noto Sans KR','Malgun Gothic',sans-serif;font-size:24px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#a3201a}
.kicker{font-family:'Noto Sans CJK KR','Noto Sans KR','Malgun Gothic',sans-serif;font-size:26px;font-weight:700;letter-spacing:.18em;color:#a3201a;opacity:1}
h2{font-size:62px;line-height:1.28;font-weight:700;padding-bottom:28px;border-bottom:2px solid #1a1a1a}
.story{display:flex;flex-direction:column;gap:28px}.story p{font-size:37px;line-height:1.68;color:#2a2722}
.story strong{font-weight:800;color:#1a1a1a;box-shadow:inset 0 -.28em 0 rgba(196,40,30,.16)}
.ask{font-size:42px;line-height:1.5;font-weight:700;background:none;border-radius:0;border-top:6px solid #1a1a1a;border-bottom:2px solid #1a1a1a;padding:30px 0;margin-top:10px}
.ask::before{content:'“';display:block;font-size:110px;line-height:.6;color:#a3201a;height:46px}
.note{font-size:26px;line-height:1.5;color:#7a7264}
.facts dt{font-size:30px}.facts dd{font-size:36px}
blockquote{font-size:56px;line-height:1.45;font-weight:700}.by{font-size:30px;color:#6b6457}
`;

// opts.source: 아래쪽 "자료:" 글자 (기본은 전자공시)
function slideHTML(slide, format, index, total, theme = 'light', opts = {}) {
  if (!BARS[theme]) throw Error('알 수 없는 디자인: ' + theme);
  const f = FORMATS[format];
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>
${theme === 'news' ? COMMON_CSS + CSS_NEWS(f) : (theme === 'dark' ? CSS_DARK(f) : CSS_LIGHT(f)) + COMMON_CSS}</style></head><body>
${theme === 'news'
  ? `<header><span>${esc(opts.section || 'Profile')}</span><span class="pg">${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}</span></header>`
  : `<header><img src="${symbol}" alt=""><span>SIANALY</span><span class="pg">${index + 1} / ${total}</span></header>`}
<main${slide.type === 'cover' && theme === 'news' ? ' class="cover"' : ''}>${body(slide, format, theme)}</main>
<footer><span>자료: ${esc(opts.source || '전자공시(DART)')}${theme === 'news' ? '' : ' · ' + esc(SITE)}</span><span>투자 권유 아님</span></footer>
<script>addEventListener('load',()=>{const b=document.body;b.setAttribute('data-fit',b.scrollHeight<=b.clientHeight+1&&b.scrollWidth<=b.clientWidth+1?'ok':'over')})</script>
</body></html>`;
}

module.exports = {FORMATS, slideHTML};
