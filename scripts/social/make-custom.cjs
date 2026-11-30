#!/usr/bin/env node
// Makes one card news set from a hand-written spec (인물 카드, 경제 뉴스 카드 등 — 요청할 때만 만들어요).
// The spec is a JSON file in social/custom/. Claude writes it after checking the facts, and the owner OKs the preview.
// Usage: node scripts/social/make-custom.cjs <spec.json> [--out output/social] [--preview]
//
// Spec shape:
// {
//   "kind": "person" | "news" | ...,      // 표지 위 작은 글자를 안 주면 kind로 정해요
//   "title": "워런 버핏",                   // 기록·글 제목에 쓰는 이름
//   "theme": "light" | "dark" | "news",   // 기본 light (흰 바탕). news는 미국 잡지 기사 느낌 (로고 없음)
//   "section": "Profile",                 // news 디자인 맨 위 작은 글자
//   "slides": [ {type: "cover", ...}, ... ],  // slides.cjs의 cover, list, numbers, facts, quote, message 종류
//   "caption": "인스타 본문 (해시태그와 출처는 자동으로 붙여요)",
//   "tags": ["워런버핏", "투자"],
//   "sources": [{"name": "버크셔 해서웨이 주주서한", "url": "https://..."}],
//   "outro": false                        // 마지막 sianaly.com 안내 장을 빼고 싶을 때
// }
'use strict';
const fs = require('node:fs'), path = require('node:path');
const L = require('./lib.cjs');
const {FORMATS, slideHTML} = require('./slides.cjs');

const argv = process.argv.slice(2);
const specFile = path.resolve(argv.find(a => !a.startsWith('--')) || '');
const opt = name => { const i = argv.indexOf('--' + name); return i >= 0 ? (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true) : null; };
const preview = !!opt('preview');
const outRoot = path.resolve(opt('out') || path.join(L.root, 'output', 'social'));
const spec = L.readJSON(specFile);

const KIND = {person: '인물 카드', news: '경제 뉴스'};
const theme = ['dark', 'news'].includes(spec.theme) ? spec.theme : 'light';
const now = L.kstNow();
const slug = path.basename(specFile, '.json').replace(/[^0-9A-Za-z-]/g, '').slice(0, 40) || 'card';
const id = `${now.date}-custom-${slug}`;
const dir = path.join(outRoot, id);

if (!Array.isArray(spec.slides) || !spec.slides.length) throw Error('slides가 비어 있어요.');
if (!Array.isArray(spec.sources) || !spec.sources.length) throw Error('sources(출처)가 없어요. 출처 없는 카드는 만들지 않아요.');

// 사진은 그림 안에 바로 넣어요 (photo: 저장소 안 경로, photoCredit: 사진 출처·조건 — 꼭 적어야 해요)
const photoSrc = p => 'data:image/jpeg;base64,' + fs.readFileSync(path.resolve(L.root, p)).toString('base64');
const slides = spec.slides.map(s => {
  if (s.photo && !s.photoCredit) throw Error('사진 출처(photoCredit)가 없어요: ' + s.photo);
  if (s.photo) s = {...s, photoSrc: photoSrc(s.photo)};
  return s.type === 'cover' && s.chip === undefined ? {...s, chip: KIND[spec.kind] || '시애널리'} : s;
});
if (spec.outro !== false) slides.push({type: 'outro', chip: '더 보기', heading: '기업 실적은\nsianaly.com에서',
  body: '국내 상장사 실적을 공시 숫자 그대로, 쉽게 정리해 두었어요.', note: '이 카드는 공개된 자료를 정리한 것이며 투자 권유가 아닙니다.'});
const sourceLine = spec.sources.map(s => s.name).slice(0, 2).join(', ') + (spec.sources.length > 2 ? ' 외' : '');

fs.rmSync(dir, {recursive: true, force: true});
fs.mkdirSync(path.join(dir, 'work'), {recursive: true});
const {width, height} = FORMATS.card, card = [], overflow = [];
slides.forEach((slide, i) => {
  const html = path.join(dir, 'work', `card-${i + 1}.html`), png = path.join(dir, 'work', `card-${i + 1}.png`);
  fs.writeFileSync(html, slideHTML(slide, 'card', i, slides.length, theme, {source: sourceLine, section: spec.section}));
  if (L.fits(html, width, height) === false) overflow.push(i + 1);
  L.screenshot(html, png, width, height);
  if (preview) { fs.copyFileSync(png, path.join(dir, `card-${i + 1}.png`)); card.push(`card-${i + 1}.png`); return; }
  L.ffmpeg(['-y', '-i', png, '-q:v', '2', path.join(dir, `card-${i + 1}.jpg`)]);
  card.push(`card-${i + 1}.jpg`);
});

const disclaimer = '※ 공개된 자료를 정리한 것이며 투자 권유가 아닙니다.';
const tags = [...new Set([...(spec.tags || []), '시애널리', '경제공부'])].slice(0, 20);
const caption = [spec.caption.trim(), '', '📚 출처', ...spec.sources.map(s => `- ${s.name}${s.url ? ` (${s.url})` : ''}`),
  ...spec.slides.filter(s => s.photo).map(s => `📷 ${s.photoCredit}${s.photoUrl ? ` (${s.photoUrl})` : ''}`), '',
  disclaimer, '', tags.map(t => '#' + t.replace(/\s+/g, '')).join(' ')].join('\n');

const manifest = {id, date: now.date, slot: 'custom', topic: spec.kind || 'custom', title: spec.title, theme, uploadAt: new Date().toISOString(),
  spec: path.relative(L.root, specFile).replace(/\\/g, '/'), sources: spec.sources, overflow,
  files: {card}, text: {instagram: {caption}}, slides: slides.map(({photoSrc, ...s}) => s)};
fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`만들었어요: ${id} · ${spec.title} · 카드 ${card.length}장` + (overflow.length ? ` · ⚠ 글자가 넘친 카드: ${overflow.join(', ')}번` : ''));
console.log(dir);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `dir=${dir}\nid=${id}\n`);
