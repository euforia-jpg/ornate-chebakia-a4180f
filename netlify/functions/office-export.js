/*
  ===========================================================
  사무실로 요약 내보내기 (office-export) — 한 시간에 한 번
  -----------------------------------------------------------
  ★ 읽기만 합니다. 저장소에 아무것도 쓰거나 지우지 않습니다 ★

  문의함 · 예약 관리 · 방문 통계를 읽어
  손님을 알아볼 수 없는 요약 줄로 만든 뒤,
  통합 운영 DB(구글 시트)의 「홈페이지」 탭을 받는 스크립트로 보냅니다.
  요청서: 「홈페이지 수정 요청서 — 어드민 요약을 통합 운영 DB로 내보내기」(2026-12-01)

  netlify.toml 에 이 함수만 예약(schedule)으로 걸어 둡니다 (매시 50분).
  예약 함수라서 주소로 직접 부를 수 없습니다(Netlify 가 막습니다).

  -----------------------------------------------------------
  읽는 곳 (모두 읽기만)
    Blobs 「euforia-inbox」     inquiry · deposit · matchday · aichat, meta/<열쇠>
    Blobs 「euforia-bookings」  b/<예약코드>
    Blobs 「euforia-stats」     d/<날짜>
    공개 상품 목록              https://toureplus.co.kr/products.js (예약의 상품 분류용)

  쓰레드 줄은 보내지 않습니다 (2026-12-01 김 결정 — 쓰레드 토큰을 이 작업에 쓰지 않음).
  어드민 비밀번호 · GitHub · 쓰레드 토큰은 이 함수에서 읽지 않습니다.

  보내지 않는 것
    손님 이름 · 전화 · 메일 · 카카오톡 ID · 여권 · 생년월일 · 주소 · 입금자명
    손님용 개인 링크(/my/…) · 방문자 IP · 문의 원문 전체 · 내부 메모
    (자유 글은 이름·연락처·주소(URL)를 가린 뒤 80자만 보냅니다)

  환경 변수
    OFFICE_EXPORT_URL  받는 쪽 구글 웹 앱 주소
    HOMEPAGE_SECRET    받는 쪽과 같은 비밀값
    둘 중 하나라도 없으면 아무것도 보내지 않고 끝냅니다.

  실패하면 함수 로그에 오류만 남기고 끝납니다.
  손님 화면 · 문의 접수 · 어드민에는 아무 영향이 없습니다.
  ===========================================================
*/

'use strict';

const { connectLambda, getStore } = require('@netlify/blobs');

const SITE = 'https://toureplus.co.kr';
const ADMIN = SITE + '/admin';
const TZ = 'Europe/Madrid';

const 문의기간일 = 60;
const 문의상한 = 200;
const 예약상한 = 150;
const 방문일수 = 14;

const INBOX_KEY = /^(inquiry|deposit|matchday|aichat)\/\d{4}-\d{2}-\d{2}\/[A-Za-z0-9_-]{1,60}$/;
const 문의유형 = { inquiry: '예약문의', deposit: '입금확인', matchday: '경기예약', aichat: 'AI 상담' };
const 예약단계 = ['문의', '확정', '잔금', '출발 준비', '여행 중', '종료'];

/* ---------------------------------------------------------- 시각 */
function 마드리드(ms) {
  const p = {};
  new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = x.value; });
  const h = p.hour === '24' ? '00' : p.hour;
  return p.year + '-' + p.month + '-' + p.day + ' ' + h + ':' + p.minute;
}
function 오늘마드리드() { return 마드리드(Date.now()).slice(0, 10); }
function 날더하기(d, n) {
  const t = new Date(d + 'T12:00:00Z');
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

/* 문의함의 접수 시각은 서울 기준("2026-09-18T14:03")으로 적혀 있습니다 → 밀리초 */
function 서울시각ms(s) {
  const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (!m) return NaN;
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 9, +m[5]);
}
/* 열쇠(inquiry/2026-09-18/1403-…)에서도 시각을 꺼낼 수 있습니다 */
function 열쇠시각ms(k) {
  const m = String(k).match(/^[a-z]+\/(\d{4}-\d{2}-\d{2})\/(\d{2})(\d{2})/);
  return m ? 서울시각ms(m[1] + 'T' + m[2] + ':' + m[3]) : NaN;
}

/* ---------------------------------------------------------- 글 다듬기 */
function 칸(v, n) {
  return String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
}

/* 자유 글에서 손님을 알아볼 수 있는 것을 가립니다 (보내는 쪽의 첫 번째 막) */
function 가림(글, 이름들) {
  let t = String(글 == null ? '' : 글);
  (이름들 || []).forEach(function (n) {
    n = String(n || '').trim();
    const 길이됨 = function (x) { return /[가-힣]/.test(x) ? x.length >= 2 : x.length >= 3; };
    if (!길이됨(n)) return;
    const 조각 = [n].concat(n.split(/\s+/).filter(길이됨));
    /* 한글 세 글자 이름이면 이름 두 글자만 부르는 경우도 가립니다 (예: 길동 씨) */
    if (/^[가-힣]{3}$/.test(n)) 조각.push(n.slice(1));
    조각.forEach(function (x) {
      t = t.split(x).join('[이름]');
      const re = new RegExp(x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      t = t.replace(re, '[이름]');
    });
  });
  return t
    .replace(/https?:\/\/\S+|www\.\S+|toureplus\.co\.kr\/\S*/gi, '[링크]')
    .replace(/[A-Za-z0-9._%+\-]+@[A-Za-z0-9\-]+(?:\.[A-Za-z0-9\-]+)+/g, '[메일]')
    .replace(/(카카오톡|카톡|카카오|kakao(?:talk)?|line|라인|whatsapp|왓츠앱|instagram|인스타)\s*(아이디|id)?\s*[:：]?\s*@?[A-Za-z0-9._\-]{3,}/gi, '[연락처]')
    .replace(/\+?\d[\d\s\-().]{6,}\d/g, function (m) {
      if (/^\d{4}[-.\/]\d{1,2}[-.\/]\d{1,2}$/.test(m.trim())) return m;   /* 날짜는 그대로 */
      return m.replace(/\D/g, '').length >= 9 ? '[전화]' : m;
    });
}

/* "성인 2, 아동 1" · "4명" → "3" · "4" (숫자만) */
function 인원수(v) {
  const s = String(v == null ? '' : v);
  if (/^\s*\d+\s*$/.test(s)) return String(parseInt(s, 10));
  const 범위 = s.match(/(\d+)\s*[~\-]\s*(\d+)/);
  if (범위) return String(Math.max(+범위[1], +범위[2]));
  const 수 = (s.match(/\d+/g) || [])
    .map(Number).filter(function (n) { return n > 0 && n < 500; });
  if (!수.length) return '';
  if (/총\s*\d+/.test(s)) return String(Number(s.match(/총\s*(\d+)/)[1]));
  return String(수.reduce(function (a, b) { return a + b; }, 0));
}

/* 자유 글 날짜 → yyyy-MM-dd (알아볼 수 없으면 빈칸) */
function 날짜만(v) {
  const s = String(v == null ? '' : v);
  let m = s.match(/(\d{4})\s*[-.\/년]\s*(\d{1,2})\s*[-.\/월]\s*(\d{1,2})/);
  if (m) {
    const y = +m[1], mo = +m[2], d = +m[3];
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
      return y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
    }
  }
  return '';
}

/* ---------------------------------------------------------- 저장소 */
function 창고(event, 이름) {
  try { if (event && event.blobs) connectLambda(event); } catch (e) { /* 지역 시험 */ }
  return getStore({ name: 이름 });
}

async function 모두열쇠(store, prefix) {
  const res = await store.list(prefix ? { prefix: prefix } : undefined);
  return (res && res.blobs ? res.blobs : []).map(function (b) { return b.key; });
}

async function 여러개읽기(store, keys) {
  const out = {};
  for (let i = 0; i < keys.length; i += 20) {
    const chunk = keys.slice(i, i + 20);
    const got = await Promise.all(chunk.map(function (k) {
      return store.get(k, { type: 'json' }).catch(function () { return null; });
    }));
    got.forEach(function (v, j) { if (v && typeof v === 'object') out[chunk[j]] = v; });
  }
  return out;
}

/* ---------------------------------------------------------- 문의 */
async function 문의줄(event) {
  const store = 창고(event, 'euforia-inbox');
  const all = await 모두열쇠(store);
  const keys = all.filter(function (k) { return INBOX_KEY.test(k); });
  const 메타있음 = new Set(all.filter(function (k) { return k.indexOf('meta/') === 0; }).map(function (k) { return k.slice(5); }));
  const 메타 = await 여러개읽기(store, keys.filter(function (k) { return 메타있음.has(k); }).map(function (k) { return 'meta/' + k; }));
  const 상태 = function (k) {
    const m = 메타['meta/' + k];
    if (m && m.상태) return String(m.상태);
    return k.indexOf('aichat/') === 0 ? '' : '미답변';
  };

  const 기준 = Date.now() - 문의기간일 * 86400000;
  const 고른 = keys.filter(function (k) {
    const t = 열쇠시각ms(k);
    if (t >= 기준) return true;
    const s = 상태(k);
    return s === '미답변' || s === '답변중';
  });
  고른.sort(function (a, b) { return 열쇠시각ms(b) - 열쇠시각ms(a); });
  const 읽을 = 고른.slice(0, 문의상한);
  const 원본 = await 여러개읽기(store, 읽을);

  const rows = [];
  읽을.forEach(function (k) {
    const v = 원본[k];
    if (!v) return;
    const kind = k.split('/')[0];
    const c = v.내용 || {};
    let t = 서울시각ms(v.at);
    if (!isFinite(t)) t = 열쇠시각ms(k);
    const 이름들 = [c.이름, c.입금자명];
    const r = {
      kind: '문의', id: 칸(k, 60), at: isFinite(t) ? 마드리드(t) : '',
      type: 문의유형[kind] || kind, status: 칸(상태(k), 20),
      title: '', date: '', people: '', amount: '', summary: '',
      link: ADMIN + '#inbox', note: '',
    };
    if (kind === 'inquiry') {
      r.title = 칸(가림(c.관심상품, 이름들), 80);
      r.date = 날짜만(c.희망일);
      r.people = 인원수(c.인원);
      r.summary = 칸(가림(c.메시지, 이름들), 80);
    } else if (kind === 'deposit') {
      r.title = 칸(c.예약번호 ? '예약번호 ' + 가림(c.예약번호, 이름들) : '입금 확인 요청', 80);
      r.date = 날짜만(c.입금일);
      r.summary = 칸('입금 확인 요청' + (c.금액 ? ' · ' + 가림(c.금액, 이름들) : '') + (c.입금일 ? ' · 입금일 ' + 가림(c.입금일, 이름들) : ''), 80);
    } else if (kind === 'matchday') {
      r.title = 칸(가림(c.경기, 이름들), 80);
      r.date = 날짜만(c.일시);
      r.people = 인원수(c.인원);
      r.summary = 칸([c.구역, c.수령방식, c.총금액].filter(Boolean).map(function (x) { return 가림(x, 이름들); }).join(' · '), 80);
    } else if (kind === 'aichat') {
      r.title = 칸(가림(c.관심상품, 이름들), 80);
      r.date = 날짜만(c.희망일);
      r.people = 인원수(c.인원);
      r.summary = 칸(가림(v.첫질문 || '', 이름들) + (c.질문수 ? ' (질문 ' + c.질문수 + '회)' : ''), 80);
    }
    rows.push(r);
  });
  return rows;
}

/* ---------------------------------------------------------- 예약 */
async function 상품분류표() {
  try {
    const ac = new AbortController();
    const timer = setTimeout(function () { ac.abort(); }, 8000);
    const src = await (await fetch(SITE + '/products.js?office=' + Date.now(), { signal: ac.signal })).text();
    clearTimeout(timer);
    const 시작 = src.indexOf('const PRODUCTS = ') + 'const PRODUCTS = '.length;
    const 끝 = src.indexOf('\n];', 시작) + 2;
    const list = JSON.parse(src.slice(시작, 끝));
    const 표 = {};
    list.forEach(function (p) { if (p && p.id) 표[p.id] = 칸(p.region, 30); });
    return 표;
  } catch (e) {
    console.error('[사무실 내보내기] 상품 분류를 읽지 못했습니다(분류 칸만 비웁니다):', e.message);
    return {};
  }
}

function 금액(b) {
  const 합 = {};
  (b.pay || []).forEach(function (p) {
    const n = Number(p && p.amount) || 0;
    if (n > 0) 합[p.cur || 'EUR'] = (합[p.cur || 'EUR'] || 0) + n;
  });
  return Object.keys(합).map(function (c) { return (Math.round(합[c] * 100) / 100) + ' ' + c; }).join(' + ');
}

async function 예약줄(event) {
  const store = 창고(event, 'euforia-bookings');
  const keys = (await 모두열쇠(store, 'b/')).filter(function (k) { return /^b\/[A-Z0-9-]{4,30}$/.test(k); });
  const 원본 = await 여러개읽기(store, keys);
  const 경계 = 날더하기(오늘마드리드(), -7);
  const 분류 = await 상품분류표();

  const list = keys.map(function (k) { return 원본[k]; }).filter(function (b) {
    if (!b) return false;
    if (/취소/.test(String(b.state || b.cancel || ''))) return false;   /* 지금 예약 단계에는 취소가 없지만, 생기면 뺍니다 */
    return !b.start || b.start >= 경계;
  });
  list.sort(function (a, b) {
    return (a.start || '9999') < (b.start || '9999') ? -1 : (a.start || '9999') > (b.start || '9999') ? 1 : 0;
  });

  return list.slice(0, 예약상한).map(function (b) {
    const 이름들 = [b.name, b.surname];
    const pid = (String(b.productUrl || '').match(/^\/p\/([A-Za-z0-9-]+)$/) || [])[1] || '';
    const 단계 = 예약단계[b.status] || '';
    const 안냄 = (b.pay || []).filter(function (p) { return !p.paid; }).length;
    const 요약조각 = [];
    if (b.start) 요약조각.push(b.end && b.end !== b.start ? b.start + '~' + b.end : b.start);
    if ((b.pay || []).length) 요약조각.push('결제 ' + b.pay.length + '건 중 미납 ' + 안냄 + '건');
    if (b.unread) 요약조각.push('안 읽은 손님 메시지 ' + b.unread + '건');
    if (b.locked) 요약조각.push('손님 페이지 잠김');
    const t = Date.parse(b.created || '');
    return {
      kind: '예약', id: 칸(b.code, 60), at: isFinite(t) ? 마드리드(t) : '',
      type: 칸(pid ? (분류[pid] || '') : '', 30), status: 칸(단계, 20),
      title: 칸((pid ? pid + ' ' : '') + 가림(b.product, 이름들), 80),
      date: /^\d{4}-\d{2}-\d{2}$/.test(b.start || '') ? b.start : '',
      people: 인원수(b.people),
      amount: (b.status >= 1) ? 칸(금액(b), 20) : '',
      summary: 칸(요약조각.join(' · '), 80),
      link: ADMIN + '#bookings', note: '',
    };
  });
}

/* ---------------------------------------------------------- 방문 */
async function 방문줄(event) {
  const store = 창고(event, 'euforia-stats');
  const 오늘 = 오늘마드리드();
  const 날들 = [];
  for (let i = 0; i < 방문일수; i++) 날들.push(날더하기(오늘, -i));
  const 원본 = await 여러개읽기(store, 날들.map(function (d) { return 'd/' + d; }));
  return 날들.map(function (d) {
    const v = 원본['d/' + d] || {};
    const 클릭 = Object.keys(v.clicks || {}).reduce(function (a, k) { return a + (Number(v.clicks[k]) || 0); }, 0);
    const 상품 = Object.keys(v.products || {}).map(function (k) { return [k, Number(v.products[k]) || 0]; })
      .sort(function (a, b) { return b[1] - a[1]; })[0];
    const 조각 = ['방문 ' + (v.visits || 0), '조회 ' + (v.views || 0), '클릭 ' + 클릭];
    if (상품 && 상품[1] > 0 && /^[A-Za-z0-9-]{1,60}$/.test(상품[0])) 조각.push('인기 ' + 상품[0] + ' ' + 상품[1]);
    if (d === 오늘) 조각.push('오늘(집계 중)');
    return {
      kind: '방문', id: d, at: d, type: '일별', status: '', title: '', date: '', people: '',
      amount: '', summary: '', link: ADMIN + '#stats', note: 칸(조각.join(' · '), 120),
    };
  });
}

/* ---------------------------------------------------------- 보내기 */
async function 보내기(url, secret, rows) {
  const ac = new AbortController();
  const timer = setTimeout(function () { ac.abort(); }, 20000);
  try {
    /* 구글 웹 앱은 302 로 답한 뒤 다른 주소에서 결과를 줍니다 → 리디렉션을 따라갑니다 */
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: secret, rows: rows }),
      redirect: 'follow',
      signal: ac.signal,
    });
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch (e) { data = null; }
    return { http: res.status, data: data, raw: data ? '' : text.slice(0, 200) };
  } finally {
    clearTimeout(timer);
  }
}

async function 모으기(event) {
  const 결과 = await Promise.allSettled([문의줄(event), 예약줄(event), 방문줄(event)]);
  const 이름 = ['문의', '예약', '방문'];
  const 실패 = [];
  결과.forEach(function (r, i) { if (r.status === 'rejected') 실패.push(이름[i] + ': ' + ((r.reason && r.reason.message) || r.reason)); });
  /* 문의·예약·방문 중 하나라도 못 읽으면 보내지 않습니다.
     「0건」으로 잘못 보이지 않도록, 시트의 갱신시각이 멈춰 「지연」으로 보이게 둡니다. */
  if (결과[0].status === 'rejected' || 결과[1].status === 'rejected' || 결과[2].status === 'rejected') {
    return { rows: null, 실패: 실패 };
  }
  const rows = [].concat(결과[0].value, 결과[1].value, 결과[2].value);
  return { rows: rows, 실패: 실패 };
}

exports.handler = async function (event) {
  const url = String(process.env.OFFICE_EXPORT_URL || '').trim();
  const secret = String(process.env.HOMEPAGE_SECRET || '').trim();
  if (!url || !secret) {
    console.log('[사무실 내보내기] OFFICE_EXPORT_URL 또는 HOMEPAGE_SECRET 이 없어 보내지 않았습니다');
    return { statusCode: 200, body: 'skip: env missing' };
  }
  try {
    const m = await 모으기(event);
    if (m.실패.length) console.error('[사무실 내보내기] 읽기 실패 —', m.실패.join(' / '));
    if (!m.rows) return { statusCode: 200, body: 'skip: read failed' };

    const 건수 = { 문의: 0, 예약: 0, 방문: 0, 쓰레드: 0 };
    m.rows.forEach(function (r) { 건수[r.kind]++; });
    const r = await 보내기(url, secret, m.rows);
    const ok = !!(r.data && r.data.ok === true);
    const 줄 = '[사무실 내보내기] ' + (ok ? '성공' : '실패') + ' — HTTP ' + r.http +
      ' · 보냄 문의 ' + 건수.문의 + ' · 예약 ' + 건수.예약 + ' · 방문 ' + 건수.방문 + ' · 쓰레드 ' + 건수.쓰레드 +
      ' · 받는쪽: ' + (r.data ? JSON.stringify(r.data) : r.raw);
    if (ok) console.log(줄); else console.error(줄);
    return { statusCode: 200, body: ok ? 'ok' : 'send failed' };
  } catch (e) {
    console.error('[사무실 내보내기] 예외:', (e && e.message) || e);
    return { statusCode: 200, body: 'error' };
  }
};

/* 지역 시험용 */
exports._시험 = { 가림: 가림, 인원수: 인원수, 날짜만: 날짜만, 서울시각ms: 서울시각ms, 마드리드: 마드리드, 모으기: 모으기 };
