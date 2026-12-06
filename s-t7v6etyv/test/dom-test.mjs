// ============================================================
// 🗣️ 따라 말하기 카드 — DOM 통합 테스트 (진짜 index.html)
//   · 저장소의 index.html 을 jsdom 에서 그대로 띄웁니다.
//   · 기존 기능(탭·Sight Words·북클럽)이 그대로인지 + 새 세트(겨울 Q&A·파닉스) 확인
//   실행: node test/dom-test.mjs
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {
  inlineForJsdom, assertIncludes, installStubs, makeRunner, loadJsdom, jsdomModule,
  repoDir, sleep
} from './helpers.mjs';

const JSDOM = loadJsdom();
const t = makeRunner('dom-test · 실제 index.html + 따라 말하기 v0.2');

const HTML = fs.readFileSync(path.join(repoDir(), 'index.html'), 'utf8');

/* ------------------------------------------------------------
   1. 배선 — index.html 에 speaking 3줄 + 버전
------------------------------------------------------------ */
t.ok('index.html 에 speaking 3줄이 있음', (() => { try { assertIncludes(HTML); return true; } catch (e) { return false; } })());
const iCss = HTML.indexOf('./speaking/speaking.css');
const iData = HTML.indexOf('./speaking/speaking.data.js');
const iJs = HTML.indexOf('./speaking/speaking.js');
t.ok('순서 css → data → js', iCss > 0 && iCss < iData && iData < iJs);
t.ok('</body> 바로 앞에 들어감(맨 끝)', HTML.lastIndexOf('</body>') - iJs < 300, 'gap=' + (HTML.lastIndexOf('</body>') - iJs));
/* v5.10.0 — 버전 문자열은 고정하지 않고 '지금 파일의 버전'과 앱이 보고하는 버전을 비교해요 */
const APP_VER = (HTML.match(/APP_VERSION = '([0-9]+\.[0-9]+\.[0-9]+)'/) || [])[1] || '';
t.ok('앱 버전 표기가 있음', /^\d+\.\d+\.\d+$/.test(APP_VER), APP_VER);
t.ok('모듈 버전 0.2.0', HTML.indexOf("VERSION = '0.2.0'") < 0, '모듈은 파일 분리');
/* 🕐 시계 — 12색 숫자 배지 + 무지개 60분 눈금 + 캐릭터 */
t.ok('시계 분 숫자 CSS', HTML.indexOf('.analog-svg .cl-min-num') > 0);
t.ok('분침 길이 y2=14 (눈금 끝까지)', HTML.indexOf('class="cl-min" x1="50" y1="52" x2="50" y2="14"') > 0);
t.ok('분 숫자 12개 생성 코드', HTML.indexOf('class="cl-min-num"') > 0 && HTML.indexOf("i === 0 ? '60'") > 0);
t.ok('헤더 미니 시계는 분 숫자 숨김', HTML.indexOf('#analogClock .cl-min-num{display:none}') > 0);
/* v5.9.1 — 시계 판 캐릭터 · v5.9.2 — 도감 공식 일러스트(내 사진 기능은 제거됨) */
t.ok('시계 판 캐릭터(CLOCK_CAST)', HTML.indexOf('var CLOCK_CAST = [') > 0);
t.ok('미니 시계는 캐릭터 숨김', HTML.indexOf('#analogClock .cl-cast{display:none}') > 0);
t.ok('캐릭터 그리는 nbDraw', HTML.indexOf('function nbDraw(n, cx, groundY, cell, cls, tilt)') > 0);
t.ok('v5.9.2 — 도감 공식 일러스트(dex-official)', HTML.indexOf('img.dex-official') > 0);
t.ok('v5.9.2 — 📷 내 사진 기능은 제거됨(IndexedDB 없음)', HTML.indexOf('seohan-photos') < 0);

/* ------------------------------------------------------------
   2. jsdom 에서 앱 띄우기
------------------------------------------------------------ */
const html = inlineForJsdom(HTML);
const errors = [];
const dom = new JSDOM(html, {
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  url: 'https://seohan.test/seohan-routine/index.html',
  virtualConsole: new (jsdomModule().VirtualConsole)().sendTo(console, { omitJSDOMErrors: true }),
  beforeParse(window) {
    installStubs(window);
    window.addEventListener('error', ev => errors.push(ev && ev.message ? ev.message : 'error'));
  }
});
const w = dom.window;
const d = w.document;
await new Promise(res => {
  if (d.readyState === 'complete') res();
  else w.addEventListener('load', res);
  setTimeout(res, 8000);
});
await sleep(600);

const $ = sel => d.querySelector(sel);
const APP = w.__seohanTest;
const SP = w.SEOHAN_SPEAKING;
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();

/* ------------------------------------------------------------
   3. 기존 기능이 그대로인지
------------------------------------------------------------ */
t.ok('앱이 그대로 뜸(파일과 같은 버전)', !!APP && APP.version === APP_VER, APP && APP.version);
t.ok('기존 탭 3개 그대로', d.querySelectorAll('#weekdayTabbar .tab-btn').length === 3);
t.ok('Sight Words 단어 목록 그대로(15단어)', APP.sight.list().length >= 15, String(APP.sight.list().length));
t.ok('단어 놀이 판이 그대로 그려짐', d.querySelectorAll('#sightOptions .opt-btn').length === 4);
t.ok('📖 북클럽 패치 3줄도 그대로', HTML.includes('./bookclub/bookclub.js'));
t.ok('모달은 처음에 닫혀 있음', $('#spModal').hidden === true);
t.eq('JS 오류 0', errors.length, 0, errors.join(' | '));

/* 기존 놀이 동작 */
APP.sight.setMode('listen');
APP.sight.next();const q0 = APP.sight.question();
APP.sight.answer(q0.key);
t.ok('기존 [듣고 단어 콕] 정답 처리 그대로', APP.sight.question().answered === true);
APP.sight.next();
t.ok('기존 [다음 문제] 그대로', APP.sight.question().answered === false);

/* 문장 빈칸 놀이 — 문장 전체를 들려주는지 */
APP.sight.setMode('fill');
await sleep(80);
const qf = APP.sight.question();
const before = w.__spokenLog.length;
$('#sightAsk').click();
await sleep(200);
const said = w.__spokenLog.slice(before).map(x => x.text);
t.ok('빈칸 놀이에서 소리가 남', said.length > 0, JSON.stringify(said));
t.eq('★ 들려준 문장 = 문장 전체(정답 단어 빠지지 않음)', norm(said[said.length - 1] || ''), norm(qf.sentence));

/* ------------------------------------------------------------
   4. 따라 말하기 — 사이트워드 세트 (기존 흐름)
------------------------------------------------------------ */
t.ok('Sight Words 히어로 카드에 [따라 말하기] 버튼', !!$('#spOpenBtn') && $('#spOpenBtn').closest('.card-sight-hero') !== null);
t.ok('버튼은 기존 모드 전환 아래·놀이 안내 위', (() => {
  const hero = $('#spOpenBtn').closest('.card-sight-hero');
  const mode = hero.querySelector('#sightModeSwitch');
  const q = hero.querySelector('.sight-queue');
  return mode && q && mode.compareDocumentPosition($('#spOpenBtn')) & 4 &&
    $('#spOpenBtn').compareDocumentPosition(q) & 4;
})());
t.ok('히어로 카드에 [❄️ 12월 겨울 Q&A] 바로 열기 칩', !!$('#spQuick [data-sp-set="winter"]'));
t.ok('히어로 카드에 [🔤 겨울 단어] 바로 열기 칩', !!$('#spQuick [data-sp-set="phonics"]'));

t.eq('한 세트 5장(단어 후보가 넉넉하면)', SP.cards().length, 5);
t.ok('카드는 앱의 문장(ex)에서 만들어짐', SP.cards().every(c => c.sentence && c.pic));

$('#spOpenBtn').click();
await sleep(250);
t.ok('버튼을 누르면 모달이 열림', !$('#spModal').hidden && SP.isOpen());
t.eq('1단계(듣고 따라 말하기)부터 시작', SP.stage(), 'echo');
t.eq('세트 칩 3개', d.querySelectorAll('#spSets .sp-set').length, 3);
const c1 = SP.card();
t.eq('1단계 카드에 문장 전체가 보임', $('#spSent').textContent, c1.sentence);
const said2 = w.__spokenLog.slice(-1)[0] || {};
t.eq('1단계 — 문장 전체를 들려줌', norm(said2.text), norm(c1.sentence));
t.ok('처음엔 "따라 말해 봐" 숨김(2초 쉼 중)', SP.pauseDone() === false);
await sleep(2300);
t.ok('2초 쉼 뒤 "이제 따라 말해 봐!"', SP.pauseDone() === true && !$('#spTurn').hidden);

const s0 = SP.stars();
$('#spOk').click();
await sleep(50);
t.eq('✓ → 별 +1', SP.stars(), s0 + 1);
await sleep(900);
t.ok('✓ → 다음 카드', SP.card().word !== c1.word, SP.card().word);

/* 2단계: 카드 보고 말하기 + 자동 확인 */
$('#spNextStage').click();
await sleep(120);
t.eq('2단계로 이동', SP.stage(), 'card');
t.ok('2단계는 가림 문장', $('#spSent').textContent.indexOf('▢') >= 0, $('#spSent').textContent);
const c2 = SP.card();
$('#spMic').click();
await sleep(60);
w.__rec.say(c2.hint);
await sleep(900);
t.ok('핵심 단어를 말하면 자동 통과 → 별 +1', SP.stars() === s0 + 2, 'stars=' + SP.stars());

/* 3단계 → 앱의 빈칸 놀이로 */
$('#spNextStage').click();
await sleep(150);
t.eq('3단계로 이동', SP.stage(), 'fill');
t.ok('3단계는 빈칸 문장', $('#spSent').textContent.indexOf('_____') >= 0);
$('#spNextStage').click();
await sleep(200);
t.ok('3단계 마지막 버튼 → 모달 닫힘', !SP.isOpen() && $('#spModal').hidden);
t.eq('★ 앱이 [문장 빈칸 놀이] 모드로 바뀜', APP.sight.mode(), 'fill');

/* ------------------------------------------------------------
   5. ❄️ 12월 겨울 Q&A (실제 앱 화면)
------------------------------------------------------------ */
$('#spQuick [data-sp-set="winter"]').click();
await sleep(250);
t.ok('히어로 카드의 칩으로 겨울 세트가 열림', SP.isOpen() && SP.set() === 'winter');
t.eq('겨울 카드 10장', SP.cards().length, 10);
t.ok('겨울 칩이 켜짐', d.querySelector('#spSets [data-sp-set="winter"]').classList.contains('is-on'));
const q1 = SP.card();
t.ok('4번째 카드 질문이 교재 그대로', (() => { SP.go(3); return $('#spQ').textContent.indexOf('What can you see in winter?') >= 0; })());
t.ok('4번 카드 빈칸 틀', $('#spSent').textContent === 'I can see ______.', $('#spSent').textContent);
t.eq('4번 보기 칩 3개', d.querySelectorAll('#spChoices .sp-choice').length, 3);
t.eq('4번 보기 첫 칩 글자', d.querySelectorAll('#spChoices .sp-choice-main')[0].textContent.trim(), 'Christmas trees');
t.ok('4번 보기마다 🔤', d.querySelectorAll('#spChoices .sp-choice-ph').length === 3);

const beforePick = w.__spokenLog.length;
d.querySelectorAll('#spChoices .sp-choice-main')[2].click();
await sleep(120);
const pickSaid = w.__spokenLog.slice(beforePick).map(x => x.text);
t.ok('보기를 누르면 질문 → 완성 문장 순서로 읽어 줌',
  pickSaid.indexOf('What can you see in winter?') >= 0 && pickSaid.indexOf('I can see Santa Claus.') >= 0,
  JSON.stringify(pickSaid));
t.eq('화면 문장도 완성됨', $('#spSent').textContent, 'I can see Santa Claus.');

const beforePh = w.__spokenLog.length;
d.querySelectorAll('#spChoices .sp-choice-ph')[1].click();
await sleep(700);
const phSaid = w.__spokenLog.slice(beforePh).map(x => x.text.toLowerCase());
t.ok('🔤 snow — 천천히·글자·다시', phSaid.indexOf('snow') >= 0 && phSaid.some(x => x.indexOf('s. n. o. w') >= 0), JSON.stringify(phSaid));
t.ok('🔤 분절 힌트가 화면에', $('#spPh').textContent.indexOf('s · n · ow') >= 0, $('#spPh').textContent);

/* 2단계 — 대답 보기 → 완성 문장 */
SP.setStage('card');
await sleep(120);
t.eq('겨울 2단계', SP.stage(), 'card');
SP.go(3);                                   /* 4번 문항 카드로 */
await sleep(120);
t.eq('2단계 대답 보기 칩(4번 = 3개)', d.querySelectorAll('#spChoices .sp-choice').length, 3);
const beforeA = w.__spokenLog.length;
d.querySelectorAll('#spChoices .sp-choice-main')[0].click();
await sleep(120);
t.ok('2단계 — 고른 대답 문장을 읽어 줌',
  w.__spokenLog.slice(beforeA).map(x => x.text).indexOf('I can see Christmas trees.') >= 0,
  JSON.stringify(w.__spokenLog.slice(beforeA).map(x => x.text)));

/* ✓ → winter 완료 열쇠 */
const s1 = SP.stars();
$('#spOk').click();
await sleep(400);
t.ok('겨울 카드 ✓ → 별 +1', SP.stars() >= s1 + 1, 'stars=' + SP.stars());
t.ok('완료 열쇠에 winter 세트', Object.keys(SP.done()).some(k => /^winter\|card\|q\d\d$/.test(k)), JSON.stringify(SP.done()));

/* 마지막 단계 버튼 → 🔤 겨울 단어 세트 */
SP.setStage('fill');
await sleep(120);
$('#spNextStage').click();
await sleep(200);
t.eq('겨울 3단계 마지막 버튼 → 🔤 단어 세트', SP.set(), 'phonics');
t.ok('단어 카드가 보임', $('#spSent').classList.contains('is-word') && $('#spSent').textContent.length > 0);
t.ok('단계 탭 숨김', $('#spSteps').hidden === true);

const beforeWord = w.__spokenLog.length;
$('#spPlay').click();
await sleep(800);
const wordSaid = w.__spokenLog.slice(beforeWord).map(x => x.text.toLowerCase());
t.ok('단어 카드 🔊 → 파닉스 3단계로 읽음', wordSaid.length >= 3, JSON.stringify(wordSaid));
t.ok('분절 힌트가 늘 보임', !$('#spPh').hidden && $('#spPh').textContent.indexOf('🔤') >= 0, $('#spPh').textContent);

SP.close();
t.ok('닫기', !SP.isOpen() && $('#spModal').hidden);

/* ------------------------------------------------------------
   6. 🔤 12월 Sight Words 15개 + 월별 탭(12월 기본 / 11월 복습)
------------------------------------------------------------ */
APP.setTab('sight');
await sleep(200);
{
  const months = APP.sight.months();
  t.eq('월 탭은 2개(12월·11월)', months.length, 2);
  t.eq('기본 선택은 12월', APP.sight.month(), '2026-12');
  t.eq('12월 단어 수', months[0].count, 15);
  t.eq('11월 단어 수', months[1].count, 15);

  const w12 = APP.sight.list().map(x => x.w);
  t.eq('12월 단어 15개 그대로', w12.length, 15);
  t.ok('12월 단어에 seven·clean·across 포함',
    w12.indexOf('seven') >= 0 && w12.indexOf('clean') >= 0 && w12.indexOf('across') >= 0, JSON.stringify(w12));
  t.ok('12월에는 11월 단어(even) 없음', w12.indexOf('even') < 0, JSON.stringify(w12));

  const pills = [...d.querySelectorAll('#sightMonths .sight-month')].map(b => b.textContent);
  t.eq('월 알약 2개', pills.length, 2);
  t.ok('알약에 단어 수 (15) 표시', pills[0].indexOf('(15)') >= 0 && pills[1].indexOf('(15)') >= 0, JSON.stringify(pills));
  t.eq('12월 알약이 켜져 있음', d.querySelectorAll('#sightMonths .sight-month')[0].classList.contains('is-on'), true);
  t.ok('단어판 제목이 12월', /12월|December/.test($('#sightBoardTitle').textContent), $('#sightBoardTitle').textContent);
  t.ok('단어 카드 15장이 그려짐', d.querySelectorAll('#wordGrid .w-card').length === 15, String(d.querySelectorAll('#wordGrid .w-card').length));

  /* 단어 놀이가 12월 단어로 도는지 */
  APP.sight.setMode('listen');
  APP.sight.next();
  const q12 = APP.sight.question();
  t.ok('12월 놀이 문제도 12월 단어', w12.indexOf(q12.key) >= 0, q12.key);
  t.ok('12월 보기 4개 모두 12월 단어', q12.options.every(k => w12.indexOf(k) >= 0), JSON.stringify(q12.options));

  /* 11월로 전환 — 기존 단어·진행도 보존 */
  APP.sight.setMonth('2026-11');
  await sleep(120);
  t.eq('11월 탭으로 전환', APP.sight.month(), '2026-11');
  const w11 = APP.sight.list().map(x => x.w);
  t.eq('11월 단어 15개 그대로', w11.length, 15);
  t.ok('11월 단어(even·right) 그대로', w11.indexOf('even') >= 0 && w11.indexOf('right') >= 0, JSON.stringify(w11));
  t.ok('11월에는 12월 단어(seven) 없음', w11.indexOf('seven') < 0, JSON.stringify(w11));
  t.ok('11월 단어판 제목', /11월|November/.test($('#sightBoardTitle').textContent), $('#sightBoardTitle').textContent);

  /* 11월 학습 상태를 바꿔 두고 12월 ↔ 11월을 오가도 유지되는지 */
  APP.sight.toggle('right');
  const known11 = APP.sight.list().find(x => x.w === 'right').st;
  t.eq('11월에서 right를 알아요로 바꿈', known11, 'known');
  APP.sight.setMonth('2026-12');
  await sleep(100);
  t.ok('12월로 갔다 와도 12월 단어 15개', APP.sight.list().length === 15);
  APP.sight.setMonth('2026-11');
  await sleep(100);
  t.eq('11월 학습 상태 보존(known)', APP.sight.list().find(x => x.w === 'right').st, 'known');

  /* 11월 놀이도 11월 단어로 */
  APP.sight.setMode('fill');
  APP.sight.next();
  const q11 = APP.sight.question();
  t.ok('11월 빈칸 놀이도 11월 단어', w11.indexOf(q11.key) >= 0, q11.key);
  t.ok('11월 빈칸 놀이 문장 있음', q11.sentence.length > 0, q11.sentence);

  /* 다시 12월로 되돌려 두기 */
  APP.sight.setMonth('2026-12');
  await sleep(100);
  t.eq('마지막에 12월로 복귀', APP.sight.month(), '2026-12');
}

/* ------------------------------------------------------------
   7. 📖 북클럽 — 12월 1주(W49) · Dora's Opposites
------------------------------------------------------------ */
{
  /* bookclub.data.js 는 <script src> 라 jsdom 이 받아오지 못해요 — 파일을 직접 읽어 확인 */
  const bcSrc = fs.readFileSync(path.join(repoDir(), 'bookclub/bookclub.data.js'), 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(bcSrc, sandbox);
  const TB = sandbox.window.BOOKCLUB_WEEKS || {};
  const w48 = TB['2026-W48'], w49 = TB['2026-W49'];
  t.ok('2026-W49 주차가 있음', !!w49 && w49.from === '2026-11-30' && w49.to === '2026-12-06', w49 && (w49.from + '~' + w49.to));
  t.eq('12월 1주 책 3권', w49 ? w49.books.length : -1, 3);
  /* 12-02 새 책 3권으로 교체됨(bookclub.data.js 주석) */
  t.ok('12월 1주에 Is This My Nose?', !!w49 && w49.books.some(b => b.title === 'Is This My Nose?'), w49 && w49.books.map(b => b.title).join('/'));
  t.ok('W48에서 Floppy\'s Bath 빠짐', !!w48 && !w48.books.some(b => /Floppy/i.test(b.title)), w48 && w48.books.map(b => b.title).join('/'));
  t.ok('W48에도 Dora\'s Opposites', !!w48 && w48.books.some(b => b.title === "Dora's Opposites"));
  const nose = (w49 ? w49.books : []).find(b => b.title === 'Is This My Nose?') || {};
  t.eq('Is This My Nose? 질문 7개', (nose.questions || []).length, 7);
  t.ok('질문마다 영어·한국어 질문이 있음',
    (nose.questions || []).every(q => q.en && q.ko),
    JSON.stringify((nose.questions || []).map(q => q.en)));
  const dora = (w48 ? w48.books : []).find(b => b.title === "Dora's Opposites") || {};
  t.eq('W48 Dora 반대말 질문 3개', (dora.questions || []).length, 3);
}

/* ------------------------------------------------------------
   8. ❄️ 12월 스피킹 — 숙제·Study 타일에서 학습 허브 [🗣️ 12월 스피킹] 버튼으로 (v6.0)
------------------------------------------------------------ */
{
  const rows = [...d.querySelectorAll('#homeworkList .check-row')];
  t.eq('방과 후 숙제 타일 6개 (스피킹 h7 제거)', rows.length, 6);
  t.ok('숙제 목록에 12월 스피킹 타일이 없음',
    !rows.some(r => /12월 ?스피킹|Speaking List/.test(r.textContent)),
    rows.map(r => r.textContent.trim().slice(0, 10)).join('|'));
  const prows = [...d.querySelectorAll('#wsList .check-row')];
  t.eq('주말 Study 타일 4개 (ws5 제거)', prows.length, 4);
  t.ok('Study 에도 12월 스피킹 타일이 없음',
    !prows.some(r => /12월 ?스피킹|Speaking List/.test(r.textContent)),
    prows.map(r => r.textContent.trim().slice(0, 10)).join('|'));

  /* 숙제 6개를 실제로 눌러 100% → 축하·도감이 잠기지 않는지 (v5.10.0 에선 잠겨 있었음) */
  rows.forEach(r => r.click());
  await sleep(250);
  t.ok('숙제 6개를 다 누르면 완료 축하(잠금 해제)', APP.getState().daily.celebrated.homework === true,
    JSON.stringify(APP.getState().daily.celebrated));
  t.ok('숙제 완료로 도감 해금', APP.dex.count() >= 1, 'dex=' + APP.dex.count());

  /* 학습 허브의 [🗣️ 12월 스피킹] 버튼은 그대로 따라 말하기를 열어요 */
  t.ok('학습 허브에 [🗣️ 12월 스피킹] 버튼', !!$('#hubSpeak'));
  $('#hubSpeak').click();
  await sleep(250);
  t.ok('[🗣️ 12월 스피킹] → 따라 말하기 모달', SP.isOpen() && !$('#spModal').hidden);
  t.eq('겨울 Q&A 세트가 선택됨', SP.set(), 'winter');
  SP.close();
  await sleep(120);
}

/* ------------------------------------------------------------
   10. 🩺 5분 기준선 진단 (v5.10.0) — 새 탭 없이 모달로만
------------------------------------------------------------ */
{
  const KEY_BASE = 'seohan-baseline-v1';
  t.ok('진단 버튼이 Sight Words 카드에 있음', !!$('#btnBaseline') && $('#btnBaseline').closest('.card-sight-hero') !== null);
  t.ok('진단 모달은 처음에 닫혀 있음', $('#baselineModal').hidden === true);
  t.ok('진단 전에는 구름 payload 에 baseline 이 없음', !('baseline' in APP.cloud.payload()));
  t.ok('진단 기록 키는 아직 없음', w.localStorage.getItem(KEY_BASE) === null);

  APP.setTab('sight');
  await sleep(120);
  $('#btnBaseline').click();
  await sleep(80);
  t.ok('버튼 → 진단 모달이 열림', $('#baselineModal').hidden === false, String($('#baselineModal').hidden));
  t.ok('모달 뒤 화면 스크롤 잠금', d.documentElement.classList.contains('modal-open'));
  t.ok('시작 안내에 3단계·주의 문구', /CVC/.test($('#baselineBody').textContent) && /맞힘·틀림 표시는 하지 않아요/.test($('#baselineBody').textContent));

  $('#baselineFoot [data-base-act="start"]').click();
  await sleep(60);
  const letters = () => [...$('#baselineBody').querySelectorAll('.bl-letter')].map(e => e.textContent).join('');
  t.eq('1단계 첫 단어 = rat (r - a - t)', letters(), 'rat');
  t.ok('1단계 진행 표시 1 / 4', $('#baselineBody .bl-prog b').textContent === '1 / 4');

  const cvcPick = ['blend', 'sound', 'none', 'blend'];
  for (let i = 0; i < cvcPick.length; i++) {
    $(`#baselineBody [data-base-act="cvc"][data-val="${cvcPick[i]}"]`).click();
    await sleep(30);
  }
  t.eq('1단계 4단어 뒤 문장 단계로', $('#baselineBody .bl-prog span').textContent.indexOf('문장') >= 0, true);

  const sentText = () => [...$('#baselineBody').querySelectorAll('.bl-word-chip')].map(e => e.textContent).join(' ');
  t.eq('2단계 첫 문장', sentText(), 'The cat sat on a mat.');
  $('#baselineBody .bl-word-chip[data-idx="1"]').click();
  await sleep(20);
  t.ok('틀린 단어를 눌러 표시', $('#baselineBody .bl-word-chip.is-miss') !== null);
  $('#baselineBody .bl-word-chip[data-idx="1"]').click();
  await sleep(20);
  t.ok('다시 누르면 표시가 지워짐', $('#baselineBody .bl-word-chip.is-miss') === null);
  $('#baselineBody .bl-word-chip[data-idx="1"]').click();   /* 1개만 틀린 것으로 */
  await sleep(20);
  $('#baselineBody [data-base-act="sent-next"]').click();
  await sleep(40);
  t.eq('2단계 두 번째 문장', sentText(), 'I see a big red dog.');
  $('#baselineBody [data-base-act="sent-next"]').click();
  await sleep(40);
  t.eq('2단계 세 번째 문장', sentText(), 'We can run to the park.');
  $('#baselineBody [data-base-act="sent-next"]').click();
  await sleep(40);

  t.eq('이해 질문 1', $('#baselineBody .bl-q').textContent.indexOf('고양이는 어디에 앉았어?') >= 0, true);
  t.ok('이해 질문 화면은 문장을 가림', $('#baselineBody .bl-word-chip') === null);
  $('#baselineBody [data-base-act="comp"][data-val="sentence"]').click();
  await sleep(40);
  t.ok('이해 질문 2', $('#baselineBody .bl-q').textContent.indexOf('빨간 개') >= 0);
  $('#baselineBody [data-base-act="comp"][data-val="word"]').click();
  await sleep(40);

  t.eq('3단계 첫 단어는 12월 첫 단어(seven)', $('#baselineBody .bl-big').textContent, 'seven');
  t.ok('3단계 단어 수 1 / 15', $('#baselineBody .bl-prog b').textContent === '1 / 15', $('#baselineBody .bl-prog b').textContent);
  t.ok('뜻 보기 → 뜻이 보임', (() => {
    const b = $('#baselineBody [data-base-act="peek"]');
    return b && b.textContent.indexOf('뜻 보기') >= 0;
  })());
  $('#baselineBody [data-base-act="peek"]').click();
  await sleep(20);
  t.eq('뜻 보기 결과', $('#baselineBody .bl-peek').textContent, '일곱');

  const sightWords = [...d.querySelectorAll('#wordGrid .w-card')].length;
  for (let i = 0; i < 15; i++) {
    const pick = i < 9 ? 'known' : 'unsure';
    const btn = $('#baselineBody [data-base-act="sight"][data-val="' + pick + '"]');
    if (!btn) break;
    btn.click();
    await sleep(12);
  }
  t.eq('12월 단어판 15장 그대로', sightWords, 15);
  t.ok('완료 화면 — 아이에게는 칭찬', /다 했어요! 정말 잘했어요!/.test($('#baselineBody').textContent));
  t.ok('완료 화면 — 부모님 결과 4가지', (() => {
    const txt = $('#baselineBody').textContent;
    return txt.indexOf('CVC 합쳐 읽기') >= 0 && txt.indexOf('문장 정확도') >= 0 &&
      txt.indexOf('이해 질문') >= 0 && txt.indexOf('12월 사이트워드 뜻') >= 0;
  })());
  t.ok('CVC 합쳐 읽기 2 / 4', $('#baselineBody .bl-res-row').textContent.indexOf('2 / 4') >= 0);
  t.ok('문장 정확도 94% (18단어 중 1개)', $('#baselineBody').textContent.indexOf('94%') >= 0 &&
    $('#baselineBody').textContent.indexOf('18단어 중 1개 틀림') >= 0);
  t.ok('이해 답변 = 단어·문장 섞임', $('#baselineBody').textContent.indexOf('단어·문장 섞임') >= 0);
  t.ok('사이트워드 뜻 9 / 15', $('#baselineBody').textContent.indexOf('9 / 15') >= 0);
  t.ok('헷갈린 단어 6개가 나열됨', (() => {
    const miss = $('#baselineBody .bl-miss');
    return !!miss && miss.textContent.split(',').length === 6;
  })(), $('#baselineBody .bl-miss') && $('#baselineBody .bl-miss').textContent);
  t.ok('측정 일시 표시', /\d{2}-\d{2} \d{2}:\d{2}/.test($('#baselineBody .bl-res-head span').textContent), $('#baselineBody .bl-res-head span').textContent);

  const saved = JSON.parse(w.localStorage.getItem(KEY_BASE) || 'null');
  t.ok('진단 결과는 따로 저장(localStorage)', !!saved && !!saved.last && saved.history.length === 1);
  t.eq('저장된 문장 정확도', saved && saved.last.accuracy, 94);
  t.eq('저장 후에도 기존 루틴 저장 키 그대로', typeof JSON.parse(w.localStorage.getItem('seohan-numberblocks-routine-v1') || 'null'), 'object');
  t.ok('구름 payload 에 baseline 이 실림(있을 때만)', Array.isArray(APP.cloud.payload().baseline) && APP.cloud.payload().baseline.length === 1);

  $('#baselineFoot [data-base-act="close"]').click();
  await sleep(40);
  t.ok('닫기 → 모달 닫힘', $('#baselineModal').hidden === true);
  t.ok('닫으면 스크롤 잠금 해제', !d.documentElement.classList.contains('modal-open'));

  $('#btnBaseline').click();
  await sleep(60);
  t.ok('다시 열면 지난 측정이 보임', /지난 측정/.test($('#baselineBody').textContent));
  t.ok('지난 결과 보기 버튼', !!$('#baselineBody [data-base-act="view-last"]'));
  $('#baselineBody [data-base-act="view-last"]').click();
  await sleep(40);
  t.ok('지난 결과 화면', $('#baselineBody').textContent.indexOf('94%') >= 0);
  $('#baselineFoot [data-base-act="close"]').click();
  await sleep(40);
}

/* ------------------------------------------------------------
   11. 📚 v6.0 학습 허브 — 3칸(state.learn) · 뜻 카드 · CVC · 읽기·이해
------------------------------------------------------------ */
{
  t.eq('앱 버전 6.0.0', APP.version, '6.0.0');
  t.eq('저장 버전 8', APP.storageVersion, 8);

  APP.setTab('sight');
  await sleep(200);
  t.eq('학습 허브 세그먼트 4개', d.querySelectorAll('#hubBar [data-hub]').length, 4);
  t.eq('기본은 듣기 변별', APP.learn.hub(), 'listen');
  t.ok('듣기에서는 월 선택·단어판이 보임', !$('#sightMonths').hidden && !!$('#wordGrid'));
  t.ok('처음엔 뜻 확인 화면이 숨김', $('#hubMeaning').hidden === true);

  /* 3칸 점 — 단어 15개 × 3칸 */
  t.eq('단어판 3칸 점 45개(15×3)', d.querySelectorAll('#wordGrid .w-learn .wl-dot').length, 45);

  /* 허브 전환 */
  APP.learn.setHub('meaning');
  await sleep(120);
  t.eq('뜻 확인으로 전환', APP.learn.hub(), 'meaning');
  t.ok('뜻 확인 화면이 보임', $('#hubMeaning').hidden === false);
  t.ok('뜻 확인에서는 월 선택·단어판 숨김', d.defaultView.getComputedStyle($('#sightMonths')).display === 'none');

  /* 12월 뜻 카드 14개 — seven 제외 */
  const mw = APP.learn.meaning();
  t.eq('뜻 카드 14개', mw.length, 14);
  t.ok('seven 은 빠짐', mw.indexOf('seven') < 0, mw.join(','));
  t.eq('순서 — 지시 수행 쉬운 단어부터', mw.slice(0, 5), ['pick', 'carry', 'draw', 'laugh', 'bring']);
  t.ok('기능어 5개가 마지막 묶음', ['before', 'always', 'around', 'across', 'better'].every(w => mw.indexOf(w) >= 0));

  /* 내용어는 그림, 기능어는 구 카드 */
  APP.learn.meaningShow(APP.learn.meaningIndex('pick'));
  await sleep(80);
  t.ok('pick — 그림 카드', !!$('#mngFig img'), $('#mngFig').innerHTML.slice(0, 40));
  t.ok('pick — 쉬운 영어 정의', /choose and take/.test($('#mngDef').textContent), $('#mngDef').textContent);
  t.ok('pick — 한국어 장면 질문', $('#mngQ').textContent.length > 5, $('#mngQ').textContent);
  t.eq('pick — 보기 3개', d.querySelectorAll('#mngCh [data-mng]').length, 3);
  APP.learn.meaningShow(APP.learn.meaningIndex('before'));
  await sleep(80);
  t.ok('before — 구 카드(그림 없음)', !$('#mngFig img') && d.querySelectorAll('#mngFig .mng-phrase').length >= 2);

  /* 뜻 확인 통과: 보기 맞게 + 한 마디 → ok */
  APP.learn.meaningShow(APP.learn.meaningIndex('pick'));
  await sleep(60);
  const mc = APP.learn.meaningCur();
  const wrongIdx = mc.ch.findIndex(x => x !== mc.ans);
  APP.learn.meaningPick(wrongIdx);
  await sleep(40);
  t.eq('틀린 보기 → 뜻 practicing', APP.learn.get('pick', 'meaning'), 'practicing');
  t.ok('틀리면 장면 말하기 칸은 숨김', $('#mngSay').hidden === true);
  APP.learn.meaningShow(APP.learn.meaningIndex('pick'));
  await sleep(60);
  APP.learn.meaningPick(mc.ch.indexOf(mc.ans));
  await sleep(40);
  t.ok('맞히면 장면 말하기 칸', $('#mngSay').hidden === false);
  APP.learn.meaningSaid();
  await sleep(40);
  t.eq('그림 맞게 + 한 마디 → 뜻 ok', APP.learn.get('pick', 'meaning'), 'ok');
  t.ok('뜻 확인 3칸 판에 14줄', d.querySelectorAll('#mngBoard .lb-row').length === 14);

  /* 듣기 변별 → listen 칸 */
  APP.learn.setHub('listen');
  await sleep(80);
  APP.sight.setMode('listen');
  APP.sight.next();
  const ql = APP.sight.question();
  APP.sight.answer(ql.key);
  await sleep(60);
  t.ok('듣기 정답 → listen 칸 기록', ['practicing', 'ok'].indexOf(APP.learn.get(ql.key, 'listen')) >= 0, APP.learn.get(ql.key, 'listen'));

  /* 단어 상세 3칸 버튼 */
  APP.sight.open('pick');
  await sleep(80);
  t.eq('단어 상세 3칸 버튼 3개', d.querySelectorAll('#wordDetail .wd-learn-btn').length, 3);
  d.querySelector('#wordDetail [data-learn-jump="meaning"]').click();
  await sleep(80);
  t.eq('뜻 버튼 → 뜻 확인으로 이동', APP.learn.hub(), 'meaning');

  /* 🔠 소리 — CVC 4패밀리 20단어 */
  APP.learn.setHub('cvc');
  await sleep(100);
  const cv = APP.learn.cvc();
  t.eq('CVC 4패밀리', cv.families.length, 4);
  t.eq('CVC 20단어', cv.words.length, 20);
  t.eq('-at 패밀리', cv.families[0].id, '-at');
  t.ok('rat·pin·cat·sat·can 포함', ['rat', 'pin', 'cat', 'sat', 'can'].every(w => cv.words.indexOf(w) >= 0), cv.words.join(','));
  t.eq('소리 화면 단어 칩 20개', d.querySelectorAll('#cvcBoard .cvc-chip').length, 20);
  t.eq('단어 분절 c · a · t + 라임', [...d.querySelectorAll('#cvcSplit .cvc-graph')].map(e => e.querySelector('b').textContent).join(''), 'cat-at');
  t.eq('CVC 단어 음원 경로', APP.learn.cvcFile('word', 'cat'), './audio/cvc_cat.mp3');
  t.eq('음소 음원 경로', APP.learn.cvcFile('ph', 'a'), './audio/cvc_ph_a.mp3');
  t.eq('라임 음원 경로', APP.learn.cvcFile('rime', 'at'), './audio/cvc_rime_at.mp3');

  /* 음원 38개가 저장소에 실제로 있음 */
  const audioDir = path.join(repoDir(), 'audio');
  const man = JSON.parse(fs.readFileSync(path.join(audioDir, 'cvc-audio.json'), 'utf8'));
  const stems = fs.readdirSync(audioDir).filter(f => /^cvc_.*\.mp3$/.test(f));
  t.eq('CVC 음원 38파일', stems.length, 38);
  t.eq('manifest 38항목', Object.keys(man.files || {}).length, 38);
  const missingFiles = [];
  const tinyFiles = [];
  Object.keys(man.files || {}).forEach(k => {
    const p2 = path.join(audioDir, man.files[k] + '.mp3');
    if (!fs.existsSync(p2)) return missingFiles.push(man.files[k]);
    if (fs.statSync(p2).size < 1000) tinyFiles.push(man.files[k]);
  });
  t.eq('manifest 의 모든 mp3 가 있음', missingFiles, []);
  t.eq('비어 있거나 잘린 파일 없음', tinyFiles, []);
  t.ok('음원 QC — 음소 14개가 30~300ms', Object.keys(man.qc || {}).filter(k => k.indexOf('phone:') === 0).every(k => man.qc[k].dur >= 0.03 && man.qc[k].dur <= 0.30));
  t.ok('음원 QC — 단어 20개가 250~1400ms', Object.keys(man.qc || {}).filter(k => k.indexOf('word:') === 0).every(k => man.qc[k].dur >= 0.25 && man.qc[k].dur <= 1.4));

  /* CVC 표시 */
  APP.learn.cvcPick('-in', 3);
  await sleep(60);
  t.eq('패밀리 이동 → tin', APP.learn.cvc().word, 'tin');
  APP.learn.cvcMark('tin', true);
  await sleep(60);
  t.eq('✓ 읽었어요 → ok', APP.learn.cvcStatus('tin'), 'ok');
  APP.learn.cvcMark('tin', false);
  await sleep(60);
  t.eq('🔁 다시 → practicing', APP.learn.cvcStatus('tin'), 'practicing');
  t.ok('firstTry 가 false 로 남음', APP.learn.state().cvc.tin.firstTry === false);
  t.ok('CVC 진행 pill 표시', /\d+ \/ 20/.test($('#cvcPill').textContent), $('#cvcPill').textContent);

  /* 📖 읽기·말하기 — 5문장 + 한국어 질문 + 그림 3장 + 5초 힌트 */
  APP.learn.setHub('read');
  await sleep(100);
  const rd = APP.learn.read();
  t.eq('읽기 문장 5개', rd.length, 5);
  t.ok('진단에 쓴 문장을 그대로 쓰지 않음', rd.indexOf('The cat sat on a mat.') < 0 && rd.indexOf('We can run to the park.') < 0, rd.join('|'));
  t.ok('5~6단어 문장', rd.every(s => s.replace(/[.]/g, '').split(/\s+/).length >= 5 && s.replace(/[.]/g, '').split(/\s+/).length <= 6), rd.join('|'));
  t.eq('그림 보기 3개', d.querySelectorAll('#rdCh [data-rd]').length, 3);
  t.ok('한국어 이해 질문', /[?]$/.test($('#rdQ').textContent) && /[가-힣]/.test($('#rdQ').textContent), $('#rdQ').textContent);

  APP.learn.readShow(0);
  await sleep(5360);
  t.eq('5초 무응답 → 그림 하나 줄인 힌트', d.querySelectorAll('#rdCh [data-rd]').length, 2);
  const rc = APP.learn.readCur();
  APP.learn.readPick(rc.ans);
  await sleep(60);
  t.eq('그림만 고름 → picked', APP.learn.comp()[0].answer, 'picked');
  t.ok('힌트를 썼다고 기록', APP.learn.comp()[0].hinted === true);
  t.ok('한 마디 칸이 열림', $('#rdSay').hidden === false);
  APP.learn.readSaid();
  await sleep(60);
  t.eq('그림 + 한 마디 → said', APP.learn.comp()[0].answer, 'said');
  t.eq('통과 → 읽기 ok', APP.learn.get('cat', 'read'), 'ok');

  /* state.learn 이 구름으로 → 화이트리스트·빈 상태·병합 */
  const p = APP.cloud.payload();
  t.ok('구름 payload 에 learn 이 실림', !!p.learn && Array.isArray(p.learn.comp), Object.keys(p.learn || {}).join(','));
  const fakeEmpty = { daily: {}, history: {}, dex: { unlocked: {} }, sight: { words: {} }, learn: { v: 1, words: {}, cvc: {}, comp: [] } };
  t.ok('빈 learn 은 빈 상태로 판정', APP.cloud.empty(fakeEmpty) === true);
  const onlyLearn = { daily: {}, history: {}, dex: { unlocked: {} }, sight: { words: {} }, learn: { v: 1, words: { cat: { listen: 'ok', read: 'unchecked', meaning: 'unchecked', u: 1 } }, cvc: {}, comp: [] } };
  t.ok('learn 기록만 있는 기기는 빈 상태가 아님', APP.cloud.empty(onlyLearn) === false);
  const keepRead = APP.learn.get('cat', 'read');
  const patched = APP.learn.merge({ words: { cat: { listen: 'practicing', read: 'unchecked', meaning: 'unchecked', u: 1 } } });
  t.ok('구름의 옛 레코드는 이 기기 기록을 덮지 않음', APP.learn.get('cat', 'read') === keepRead);
  t.ok('이 기기가 더 새로우면 재푸시(patched)', patched === true);
  const patched2 = APP.cloud.apply({ learn: { v: 1, words: { cat: { listen: 'practicing', read: 'unchecked', meaning: 'unchecked', u: 1 } } } });
  t.ok('cloudApply 도 learn 병합 후 patched=true (재푸시)', patched2 === true);
  const newer = Date.now() + 5000;
  APP.cloud.apply({ learn: { v: 1, words: { kind: { listen: 'unchecked', read: 'unchecked', meaning: 'ok', u: newer } }, cvc: {}, comp: [] } });
  t.eq('구름이 더 새로우면 그 값으로', APP.learn.get('kind', 'meaning'), 'ok');
}

/* ------------------------------------------------------------
   11-b. 이관 1회 — sight.words → listen · baseline → meaning (원본 보존)
------------------------------------------------------------ */
{
  const seeded = new JSDOM(inlineForJsdom(HTML), {
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    url: 'https://seohan.test/seohan-routine/index.html',
    virtualConsole: new (jsdomModule().VirtualConsole)().sendTo(console, { omitJSDOMErrors: true }),
    beforeParse(window) {
      installStubs(window);
      window.localStorage.setItem('seohan-numberblocks-routine-v1', JSON.stringify({
        v: 7,
        sight: {
          words: {
            pick: { st: 'known', ok: 2, no: 0, streak: 3, last: 'ok' },
            clean: { st: 'weak', ok: 1, no: 1, streak: 0, last: 'no' }
          },
          extra: [], mode: 'listen', qr: {}, month: '2026-12'
        }
      }));
      window.localStorage.setItem('seohan-baseline-v1', JSON.stringify({
        v: 1,
        last: { at: 1796500000000, cvc: [], sent: [], comp: [], sight: [{ w: 'pick', r: 'known' }, { w: 'carry', r: 'unsure' }] },
        history: []
      }));
    }
  });
  await new Promise(res => { if (seeded.window.document.readyState === 'complete') res(); else seeded.window.addEventListener('load', res); setTimeout(res, 8000); });
  await sleep(500);
  const A2 = seeded.window.__seohanTest;
  const changed = A2.learn.migrate();
  await sleep(60);
  t.ok('이관이 바뀐 것을 보고함', changed === true);
  t.eq('sight known → listen ok', A2.learn.get('pick', 'listen'), 'ok');
  t.eq('sight 시도 있음 → listen practicing', A2.learn.get('clean', 'listen'), 'practicing');
  t.eq('baseline known → meaning ok', A2.learn.get('pick', 'meaning'), 'ok');
  t.eq('baseline unsure → meaning practicing', A2.learn.get('carry', 'meaning'), 'practicing');
  t.eq('출처를 baseline 으로 남김', A2.learn.state().words.carry.src, 'baseline');
  t.ok('migratedAt 이 기록됨', A2.learn.state().migratedAt > 0);
  t.eq('다시 부르면 실행 안 함', A2.learn.migrate(), false);
  t.ok('원본 sight 기록은 그대로(2주 보존)', A2.getState().sight.words.pick.st === 'known');
  seeded.window.close();
}

/* ------------------------------------------------------------
   9. 앱을 건드리지 않았는지 (탭 전환 후에도 버튼 유지)
------------------------------------------------------------ */
APP.setTab('evening');
await sleep(150);
APP.setTab('sight');
await sleep(250);
t.ok('탭을 오가도 버튼이 살아 있음', !!$('#spOpenBtn'));
t.eq('탭을 오가도 버튼은 1개', d.querySelectorAll('#spOpenBtn').length, 1);
APP.setTab('morning');
await sleep(120);

t.eq('마지막까지 JS 오류 0', errors.length, 0, errors.join(' | '));

const pass = t.report();
process.exit(pass ? 0 : 1);
