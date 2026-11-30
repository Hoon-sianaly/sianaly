#!/usr/bin/env node
// Checks a hand-written card set (make-custom.cjs) before it is uploaded. Both passes must pass.
//   1차 (내용): 출처가 있고 주소가 맞는 모양인지, 깨진 글자가 없는지, 글자가 카드 밖으로 넘치지 않는지, 인스타 글 규칙
//   2차 (파일): 카드 장수·크기·용량
// 사실 확인은 Claude가 출처를 읽고 쓰고, 올리기 전에 주인이 미리보기를 보고 OK해요. 이 검토는 그다음 안전장치예요.
// Usage: node scripts/social/review-custom.cjs <post folder> [--preview]
'use strict';
const fs = require('node:fs'), path = require('node:path');
const L = require('./lib.cjs');

const dir = path.resolve(process.argv[2] || '');
const preview = process.argv.includes('--preview');
const m = L.readJSON(path.join(dir, 'manifest.json'));
const checker = title => { const items = []; return {title, items, check(ok, what) { items.push({ok: !!ok, what}); }, get ok() { return items.every(i => i.ok); }}; };

const one = checker('1차 검토 (내용)');
{
  one.check(m.sources.length >= 1, `출처가 ${m.sources.length}개 있어요`);
  for (const s of m.sources) one.check(s.name && (!s.url || /^https:\/\/[^\s]+$/.test(s.url)), `출처 "${s.name}"의 이름과 주소 모양이 맞아요`);
  const work = path.join(dir, 'work');
  const html = fs.readdirSync(work).filter(n => n.endsWith('.html')).map(n => fs.readFileSync(path.join(work, n), 'utf8')).join('\n');
  const visible = html.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, '').replace(/data:[^"]+/g, ''); // 사진 데이터는 글자가 아니에요
  one.check(!/undefined|NaN|Infinity|\bnull\b|\[object/.test(visible), '그림 안에 깨진 글자(undefined, NaN 등)가 없어요');
  one.check(/투자 권유/.test(visible), '그림에 "투자 권유 아님" 안내가 있어요');
  one.check(visible.includes('자료: '), '그림 아래에 자료(출처) 표시가 있어요');
  one.check(!m.overflow.length, m.overflow.length ? `글자가 넘친 카드가 있어요: ${m.overflow.join(', ')}번 (글을 줄여야 해요)` : '모든 카드의 글자가 칸 안에 들어가요');
  const cap = m.text.instagram.caption;
  one.check(cap.length <= 2200, `인스타 글이 2200자 이하예요 (${cap.length}자)`);
  one.check((cap.match(/#\S+/g) || []).length <= 30, '인스타 해시태그가 30개 이하예요');
  one.check(/투자 권유가 아닙니다/.test(cap) && /출처/.test(cap), '인스타 글에 출처와 투자 권유 아님 안내가 있어요');
  one.check(!/undefined|NaN|\bnull\b|\[object/.test(cap), '인스타 글에 깨진 글자가 없어요');
}

const two = checker('2차 검토 (파일)');
{
  const cards = m.files.card;
  two.check(cards.length >= 2 && cards.length <= 10, `카드뉴스 장수가 인스타 규칙(2~10장)에 맞아요 (${cards.length}장)`);
  for (const name of cards) {
    const file = path.join(dir, name), size = fs.existsSync(file) ? fs.statSync(file).size : 0;
    two.check(size > 20000 && size < 8 * 1024 * 1024, `${name} 용량이 알맞아요 (${Math.round(size / 1024)}KB)`);
    if (name.endsWith('.jpg')) { const d = L.jpegSize(file); two.check(d && d.width === 1080 && d.height === 1350, `${name} 크기가 1080×1350이에요`); }
    else two.check(preview, `${name}은 미리보기용 PNG예요`);
  }
}

const result = {id: m.id, ok: one.ok && two.ok, reviewedAt: new Date().toISOString(), passes: [one, two].map(c => ({title: c.title, ok: c.ok, items: c.items}))};
fs.writeFileSync(path.join(dir, 'review.json'), JSON.stringify(result, null, 2));
const lines = [`## ${m.id} 검토 결과: ${result.ok ? '통과 ✅' : '불합격 ❌ (올리지 않아요)'}`, `${m.title} · ${m.topic}`, ''];
for (const c of [one, two]) {
  lines.push(`### ${c.title}: ${c.ok ? '통과' : '불합격'} (${c.items.filter(i => i.ok).length}/${c.items.length})`);
  for (const i of c.items) if (!i.ok || process.env.REVIEW_VERBOSE) lines.push(`- ${i.ok ? '✅' : '❌'} ${i.what}`);
  lines.push('');
}
console.log(lines.join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
process.exit(result.ok ? 0 : 1);
