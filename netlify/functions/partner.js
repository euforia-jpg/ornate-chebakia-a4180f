/*
  ===========================================================
  거래처(대리점) 페이지 — 거래처 코드 · 비밀번호 · 예약 요청 · 모객 현황
  -----------------------------------------------------------
  ★ GitHub 토큰을 쓰지 않습니다. 거래처 · 손님 정보는 저장소(GitHub)에 올라가지 않습니다 ★

  세 쪽에서 부릅니다.

  ① 거래처 테스트 페이지 https://toureplus.co.kr/partner
       apply            계약 동의 → 신청 목록에 저장 + 문의함 · 메일 · 카카오톡 알림

  ② 거래처 정식 페이지 https://toureplus.co.kr/partner/<거래처코드>   (partner.html)
       login            거래처 코드 + 비밀번호 → 출입증(7일)
       me · profile · pw            내 정보 · 로고 · 비밀번호 바꾸기
       board            날짜별 모객 현황 (전체 합계 + 우리 인원, 다른 거래처 이름은 내보내지 않음)
       book             예약 요청 → 「예약 관리」에 한 건 자동으로 만들고 알림 (결제 금액은 입금가 기준)
       bookings         우리 예약 요청과 진행 상태
       quotes · quotesSave          견적 보관
       pins             지도에 표시할 거래처 (상호 · 지역만)

  ③ 관리자 대쉬보드 「거래처」 탭 (관리자 로그인 토큰 필요)   (partner-admin.html)
       adminList · agencySave · agencyDelete · appDelete · promoSave

  -----------------------------------------------------------
  예약 요청이 들어오면 (book)

    1. Netlify Blobs 「euforia-bookings」에 예약 한 건을 「문의」 단계로 만듭니다.
       상품 · 날짜 · 인원 · 결제 금액 · 어느 거래처인지가 미리 채워져 있습니다.
       → 통합앱 「웹 예약」과 같은 예약이라 거기서 바로 보입니다.
    2. 예약문의와 같은 길(send-inquiry)로 문의함 · 메일 · 카카오톡 알림을 보냅니다.
    3. 담당자가 그 예약을 「확정」으로 바꾸면 거래처 화면에 여행티켓이 나타납니다.
       (거래처 화면은 그 예약의 단계를 그대로 읽어 옵니다)

  모객 현황 (board) — 손으로 올릴 것 없이 저절로 모입니다

    ① 「euforia-bookings」(예약 관리 · 통합앱 웹 예약)의 모든 예약
         유포리아 직접 예약 + 거래처 예약. 「문의」 단계는 확인 중, 「확정」 이후는 확정 예약.
    ② 「euforia-inbox」(문의함 — 홈페이지 예약문의, 메일 알림과 같은 내용)
         관심 상품이 홈페이지 상품과 같고 희망일 · 인원이 적힌 문의를 「확인 중」으로 셉니다.
         빼는 것: 거래처가 보낸 알림([거래처 …] — ①에 이미 있음), 테스트 문의,
                  같은 손님(이메일 · 전화)이 같은 상품 · 날짜로 이미 예약 관리에 있는 문의,
                  문의함에서 지운 문의.

  -----------------------------------------------------------
  어디에 저장하나 — Netlify Blobs 「euforia-partners」
      a/<거래처코드>      거래처 한 곳 (비밀번호는 풀 수 없는 값으로만 저장)
      ap/<신청id>         계약 동의 신청
      r/<요청id>          예약 요청 (예약코드 EU-…와 짝)
      q/<거래처코드>      견적 보관
      promo               이달의 프로모션
      fail/<거래처코드>   비밀번호 틀린 횟수 (8번 틀리면 10분 잠금)

  환경변수: ADMIN_SECRET (이미 있는 값) — 관리자 · 거래처 출입증 서명에 씁니다.
  ===========================================================
*/

'use strict';

const crypto = require('crypto');
const { connectLambda, getStore } = require('@netlify/blobs');

const SITE = 'https://toureplus.co.kr';
const STORE = 'euforia-partners';
const BOOK = 'euforia-bookings';
const INBOX = 'euforia-inbox';
const 문의기간 = 240;   /* 문의함은 최근 240일 안에 들어온 문의까지 봅니다 */
const 출입일수 = 7;
const 기본요율 = { transfer: 10, tour: 8, cruise: 5 };
const 글자 = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   /* 헷갈리는 O · 0 · I · 1 은 뺐습니다 */
const 로고최대 = 200 * 1024;

/* ---------------------------------------------------------- 공통 */
function json(status, body) {
  return {
    statusCode: status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
    body: JSON.stringify(body),
  };
}
function 잘못(status, msg) { return Object.assign(new Error(msg), { status: status }); }

function checkAdmin(token) {
  const secret = process.env.ADMIN_SECRET;
  if (!secret || !token || String(token).indexOf('.') === -1) return false;
  const [exp, sig] = String(token).split('.');
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const want = crypto.createHmac('sha256', secret).update(exp).digest('hex');
  if (!sig || want.length !== sig.length) return false;
  return crypto.timingSafeEqual(Buffer.from(want), Buffer.from(sig));
}

function stores(event) {
  try { if (event && event.blobs) connectLambda(event); } catch (e) { /* 지역 시험 */ }
  return { db: getStore({ name: STORE }), bk: getStore({ name: BOOK }), ib: getStore({ name: INBOX }) };
}

function 지금() { return new Date().toISOString(); }
function 오늘() {
  const p = {};
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
  return p.year + '-' + p.month + '-' + p.day;
}
function 날짜(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) ? String(s) : ''; }
function 하루더(s, n) { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function 글(s, n) { return String(s == null ? '' : s).replace(/\u0000/g, '').trim().slice(0, n || 200); }
function 무작위(n) { let s = ''; const b = crypto.randomBytes(n); for (let i = 0; i < n; i++) s += 글자[b[i] % 글자.length]; return s; }
function 코드꼴(s) { const c = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return /^[A-Z0-9]{4,12}$/.test(c) ? c : ''; }
function 요율(r) {
  const o = {};
  Object.keys(기본요율).forEach(function (k) {
    const v = Number(r && r[k]);
    o[k] = isFinite(v) && v >= 0 && v <= 50 ? Math.round(v * 10) / 10 : 기본요율[k];
  });
  return o;
}

/* ---------------------------------------------------------- 비밀번호 · 출입증 */
function 비번만들기(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return { salt: salt, hash: crypto.scryptSync(String(pw), salt, 32).toString('hex') };
}
function 비번맞나(a, pw) {
  if (!a || !a.pw || !a.pw.salt || !a.pw.hash) return false;
  const got = crypto.scryptSync(String(pw), a.pw.salt, 32);
  const want = Buffer.from(a.pw.hash, 'hex');
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}
function 서명(code, exp, a) {
  /* 비밀번호를 바꾸면 예전 출입증은 바로 못 쓰게, 저장된 값의 앞부분을 같이 넣습니다 */
  return crypto.createHmac('sha256', process.env.ADMIN_SECRET || '')
    .update('partner:' + code + ':' + exp + ':' + String(a.pw && a.pw.hash || '').slice(0, 16)).digest('hex');
}
function 출입증(a) {
  const exp = Date.now() + 출입일수 * 86400000;
  return 'p.' + a.code + '.' + exp + '.' + 서명(a.code, exp, a);
}
async function 거래처확인(db, token) {
  const m = String(token || '').match(/^p\.([A-Z0-9]{4,12})\.(\d+)\.([0-9a-f]{64})$/);
  if (!m || !process.env.ADMIN_SECRET || Number(m[2]) < Date.now()) throw 잘못(401, '다시 로그인해 주십시오');
  const a = await db.get('a/' + m[1], { type: 'json' });
  if (!a || a.status !== 'active') throw 잘못(401, '사용할 수 없는 거래처 코드입니다');
  const want = 서명(a.code, m[2], a);
  if (!crypto.timingSafeEqual(Buffer.from(want), Buffer.from(m[3]))) throw 잘못(401, '다시 로그인해 주십시오');
  return a;
}

/* 거래처 화면에 내보내는 것만 (비밀번호 · 내부 메모 · 사업자번호 제외) */
function 거래처용(a) {
  return { code: a.code, name: a.name, addr: a.addr || '', tel: a.phone || '', mail: a.email || '', logo: a.logo || '', rates: 요율(a.rates) };
}
/* 관리자 화면에 내보내는 것 (비밀번호 값은 빼고 있는지만) */
function 관리자용(a) {
  const o = Object.assign({}, a);
  delete o.pw; delete o.logo;
  o.hasPw = !!(a.pw && a.pw.hash); o.hasLogo = !!a.logo; o.rates = 요율(a.rates);
  o.url = SITE + '/partner/' + a.code;
  return o;
}

/* ---------------------------------------------------------- 상품 (홈페이지 products.js 그대로) */
let 상품캐시 = { at: 0, list: null };
async function 상품() {
  if (상품캐시.list && Date.now() - 상품캐시.at < 10 * 60 * 1000) return 상품캐시.list;
  const src = await (await fetch(SITE + '/products.js?partner=' + Date.now())).text();
  const 시작 = src.indexOf('const PRODUCTS = ') + 'const PRODUCTS = '.length;
  const 끝 = src.indexOf('\n];', 시작) + 2;
  const list = JSON.parse(src.slice(시작, 끝));
  상품캐시 = { at: Date.now(), list: list };
  return list;
}
function 값(p) {
  const m = String(p.price || '').match(/([0-9][0-9,]*)\s*(?:유로|EUR)/i);
  if (m) return Number(m[1].replace(/,/g, ''));
  return (p['요금'] && typeof p['요금']['값'] === 'number') ? p['요금']['값'] : null;
}
function 구분(p) {
  const c = p.cats || [];
  return c.indexOf('cruise') !== -1 ? 'cruise' : (c.indexOf('transfer') !== -1 ? 'transfer' : 'tour');
}
function 끝날(p, start) {
  const d = String(p.days || '');
  const m = d.match(/(\d+)\s*박\s*(\d+)\s*일/) || d.match(/()(\d+)\s*일/);
  const n = m ? Math.max(1, Math.min(60, Number(m[2]))) : 1;
  return 하루더(start, n - 1);
}
function 인원수(s) { const m = String(s || '').match(/\d+/); return m ? Math.min(200, Number(m[0])) : 0; }

/* ---------------------------------------------------------- 알림 (예약문의와 같은 길) */
async function 알림(내용) {
  const ac = new AbortController();
  const timer = setTimeout(function () { ac.abort(); }, 9000);
  try {
    const r = await fetch(SITE + '/.netlify/functions/send-inquiry', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(내용), signal: ac.signal,
    });
    return r.ok;
  } catch (e) {
    console.error('[거래처] 알림 실패:', (e && e.message) || e);
    return false;
  } finally { clearTimeout(timer); }
}

async function 모두(db, prefix) {
  const { blobs } = await db.list({ prefix: prefix });
  const out = [];
  for (const x of blobs) { const v = await db.get(x.key, { type: 'json' }); if (v) out.push(v); }
  return out;
}

/* ---------------------------------------------------------- 모객 현황 */
let 예약캐시 = { at: 0, list: null, inq: null };
function 연락(s) { return String(s || '').toLowerCase().replace(/[^0-9a-z@.]/g, ''); }
function 전화끝(s) { const d = String(s || '').replace(/\D/g, ''); return d.length >= 7 ? d.slice(-8) : ''; }

async function 전체예약(s, 새로) {
  if (!새로 && 예약캐시.list && Date.now() - 예약캐시.at < 15000) return 예약캐시.list;
  const today = 오늘(), out = [], 짝 = {};
  const { blobs } = await s.bk.list({ prefix: 'b/' });
  for (const x of blobs) {
    const b = await s.bk.get(x.key, { type: 'json' });
    if (!b || !날짜(b.start) || b.start < today) continue;
    const pid = (String(b.productUrl || '').match(/^\/p\/([A-Za-z0-9-]+)$/) || [])[1];
    if (!pid) continue;
    out.push({ code: b.code, pid: pid, date: b.start, pax: 인원수(b.people), status: b.status || 0, from: b.partner ? 'partner' : 'euforia' });
    /* 같은 손님 문의를 두 번 세지 않으려고 이메일 · 전화 끝자리를 적어 둡니다 */
    [연락(b.email), 전화끝(b.phone)].forEach(function (c) { if (c) 짝[pid + '|' + b.start + '|' + c] = true; });
  }
  const inq = [];
  try { (await 문의함(s, today, 짝)).forEach(function (q) { out.push(q); inq.push(q); }); }
  catch (e) { console.error('[거래처] 문의함 읽기 실패:', (e && e.message) || e); }
  예약캐시 = { at: Date.now(), list: out, inq: inq };
  return out;
}

/* 문의함(홈페이지 예약문의)에서 모객 현황에 셀 것만 골라냅니다 */
async function 문의함(s, today, 짝) {
  const 상품표 = {}, 상품id = {};
  (await 상품()).forEach(function (p) { 상품표[String(p.title).trim()] = p.id; 상품id[p.id] = true; });
  const 기준 = 하루더(today, -문의기간);
  const { blobs } = await s.ib.list({ prefix: 'inquiry/' });
  const keys = blobs.map(function (x) { return x.key; }).filter(function (k) {
    const m = k.match(/^inquiry\/(\d{4}-\d{2}-\d{2})\//); return m && m[1] >= 기준;
  });
  const out = [];
  for (const k of keys) {
    const v = await s.ib.get(k, { type: 'json' });
    const n = v && v.내용;
    if (!n) continue;
    const 이름 = String(n.이름 || '');
    if (/^\s*\[거래처/.test(이름)) continue;
    if (/테스트|test/i.test(이름 + ' ' + String(n.메시지 || ''))) continue;
    /* 관심 상품: 홈페이지 상품 이름 그대로, 또는 「이름 (…/p/상품id)」 꼴(유포리아 연동 도구 · 메일 자동 반영) */
    const 관심 = String(n.관심상품 || '').trim(), 주소 = 관심.match(/\/p\/([A-Za-z0-9-]+)/);
    const pid = 상품표[관심] || (주소 && 상품id[주소[1]] ? 주소[1] : '') || 상품표[관심.replace(/\s*\([^()]*\)\s*$/, '')];
    const date = 날짜(n.희망일), pax = 인원수(n.인원);
    if (!pid || !date || date < today || !pax) continue;
    const 같은손님 = [연락(n.이메일), 전화끝(n.연락처)].some(function (c) { return c && 짝[pid + '|' + date + '|' + c]; });
    if (같은손님) continue;
    out.push({ code: 'inbox:' + k, pid: pid, date: date, pax: Math.min(pax, 60), status: 0, from: 'inbox', at: String(v.at || ''), first: 이름.trim().charAt(0), title: 관심.replace(/\s*\([^()]*\)\s*$/, '') });
  }
  return out;
}

async function 내요청(db, code) {
  return (await 모두(db, 'r/')).filter(function (r) { return r.code === code; });
}
async function 현황(s, a, 새로) {
  const 내것 = {};
  (await 내요청(s.db, a.code)).forEach(function (r) { 내것[r.bcode] = true; });
  const map = {};
  (await 전체예약(s, 새로)).forEach(function (b) {
    if (!b.pax || b.status >= 5) return;
    const k = b.pid + '|' + b.date;
    const o = map[k] || (map[k] = { pid: b.pid, date: b.date, inq: 0, bk: 0, mine: 0, mineInq: 0 });
    if (b.status >= 1) { o.bk += b.pax; if (내것[b.code]) o.mine += b.pax; }
    else { o.inq += b.pax; if (내것[b.code]) o.mineInq += b.pax; }
  });
  return Object.keys(map).map(function (k) { return map[k]; });
}

/* ---------------------------------------------------------- ① 계약 동의 신청 */
async function 신청(body, s) {
  const f = body.form || {};
  const ap = {
    id: Date.now().toString(36) + 무작위(4), at: 지금(), done: false, code: '',
    company: 글(f.company, 60), ceo: 글(f.ceo, 40), bizno: 글(f.bizno, 20), tourno: 글(f.tourno, 40),
    addr: 글(f.addr, 120), region: 글(f.region, 10), person: 글(f.person, 40), phone: 글(f.phone, 30),
    email: 글(f.email, 80), kakao: 글(f.kakao, 40), memo: 글(f.memo, 600),
  };
  if (!ap.company || !ap.ceo || !ap.addr || !ap.person || !ap.phone || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(ap.email)) throw 잘못(400, '필수 항목을 확인해 주십시오');
  if (f.ok1 !== true || f.ok2 !== true) throw 잘못(400, '동의 항목에 표시해 주십시오');
  /* 하루에 너무 많이 들어오면(장난 · 자동 입력) 저장하지 않습니다 */
  const dayKey = 'apc/' + 오늘();
  const n = Number(await s.db.get(dayKey, { type: 'text' }) || 0);
  if (n >= 40) throw 잘못(429, '오늘은 접수가 많아 받지 못했습니다. 카카오톡 losnuevos 로 알려 주십시오');
  await s.db.set(dayKey, String(n + 1));
  await s.db.setJSON('ap/' + ap.id, ap);
  const sent = await 알림({
    name: '[거래처 계약 동의] ' + ap.company + ' / ' + ap.person, phone: ap.phone, email: ap.email,
    interest: '거래처 계약 동의 (거래처 코드 발급 요청)', people: '', date: '',
    message: ['■ 거래처 계약 조건 · 입금/취소 조건에 동의함', '상호: ' + ap.company, '대표자: ' + ap.ceo,
      '사업자등록번호: ' + (ap.bizno || '-'), '관광사업 등록번호: ' + (ap.tourno || '-'), '주소: ' + ap.addr,
      '지역: ' + (ap.region || '-'), '담당자: ' + ap.person, '카카오톡: ' + (ap.kakao || '-'), '전하는 말: ' + (ap.memo || '-'),
      '', '어드민 「거래처」 탭의 신청 목록에서 「등록」을 누르면 거래처 코드가 만들어집니다.', SITE + '/admin'].join('\n'),
  });
  return json(200, { ok: true, notified: sent });
}

/* ---------------------------------------------------------- ② 거래처 */
async function 로그인(body, s) {
  const code = 코드꼴(body.code);
  if (!code) throw 잘못(400, '거래처 코드를 확인해 주십시오');
  const fk = 'fail/' + code;
  const f = (await s.db.get(fk, { type: 'json' })) || { n: 0, until: 0 };
  if (f.until > Date.now()) throw 잘못(429, '비밀번호를 여러 번 틀려 잠시 잠겼습니다. 10분 뒤 다시 시도해 주십시오');
  const a = await s.db.get('a/' + code, { type: 'json' });
  if (!a || a.status !== 'active' || !비번맞나(a, body.pw)) {
    f.n = (f.n || 0) + 1;
    if (f.n >= 8) { f.n = 0; f.until = Date.now() + 10 * 60 * 1000; }
    await s.db.setJSON(fk, f);
    throw 잘못(401, '거래처 코드 또는 비밀번호가 맞지 않습니다');
  }
  if (f.n || f.until) await s.db.setJSON(fk, { n: 0, until: 0 });
  a.lastLogin = 지금();
  await s.db.setJSON('a/' + code, a);
  return json(200, { ok: true, token: 출입증(a), agency: 거래처용(a), promo: await 프로모션(s.db) });
}
async function 프로모션(db) {
  const p = await db.get('promo', { type: 'json' });
  return (p && p.on && (p.title || p.body)) ? { title: p.title || '', body: p.body || '', updated: p.updated || '' } : null;
}

function 요청상태(r, b) {
  if (!b) return '취소';
  return b.status >= 1 ? '확정' : '확인 중';
}

async function 거래처(action, body, s) {
  const a = await 거래처확인(s.db, body.token);

  if (action === 'me') return json(200, { ok: true, agency: 거래처용(a), promo: await 프로모션(s.db) });

  if (action === 'profile') {
    const p = body.profile || {};
    a.addr = 글(p.addr, 120); a.phone = 글(p.tel, 30); a.email = 글(p.mail, 80);
    if (typeof p.logo === 'string') {
      if (p.logo === '') a.logo = '';
      else if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(p.logo) && p.logo.length <= 로고최대) a.logo = p.logo;
      else throw 잘못(400, '로고 그림이 너무 크거나 형식이 맞지 않습니다');
    }
    a.updated = 지금();
    await s.db.setJSON('a/' + a.code, a);
    return json(200, { ok: true, agency: 거래처용(a) });
  }

  if (action === 'pw') {
    if (!비번맞나(a, body.old)) throw 잘못(400, '지금 비밀번호가 맞지 않습니다');
    if (String(body.pw || '').length < 8 || String(body.pw).length > 60) throw 잘못(400, '새 비밀번호는 8자 이상으로 정해 주십시오');
    a.pw = 비번만들기(body.pw); a.updated = 지금();
    await s.db.setJSON('a/' + a.code, a);
    return json(200, { ok: true, token: 출입증(a) });
  }

  if (action === 'board') return json(200, { ok: true, rows: await 현황(s, a, false) });

  if (action === 'quotes') return json(200, { ok: true, quotes: (await s.db.get('q/' + a.code, { type: 'json' })) || [] });
  if (action === 'quotesSave') {
    const list = (Array.isArray(body.quotes) ? body.quotes : []).slice(0, 80).map(function (q) {
      return { id: 글(q.id, 20), pid: 글(q.pid, 80), date: 날짜(q.date), pax: Math.max(1, Math.min(60, parseInt(q.pax, 10) || 1)), cust: 글(q.cust, 30), sell: Math.max(0, Math.min(1000000, Math.round(Number(q.sell) || 0))), status: '견적', at: 날짜(q.at) };
    }).filter(function (q) { return q.id && q.pid && q.date; });
    await s.db.setJSON('q/' + a.code, list);
    return json(200, { ok: true });
  }

  if (action === 'bookings') {
    const list = await 내요청(s.db, a.code);
    const out = [];
    for (const r of list) {
      const b = await s.bk.get('b/' + r.bcode, { type: 'json' });
      out.push({ id: r.id, no: r.bcode, pid: r.pid, date: r.date, pax: r.pax, cust: r.cust, sell: r.sell || 0, at: r.at, status: 요청상태(r, b) });
    }
    out.sort(function (x, y) { return String(y.at).localeCompare(String(x.at)); });
    return json(200, { ok: true, items: out });
  }

  if (action === 'pins') {
    const all = await 모두(s.db, 'a/');
    return json(200, { ok: true, pins: all.filter(function (x) { return x.status === 'active' && x.onMap !== false && x.region; })
      .map(function (x) { return { name: x.name, region: x.region, me: x.code === a.code }; }) });
  }

  if (action === 'book') {
    const date = 날짜(body.date), pax = Math.max(1, Math.min(60, parseInt(body.pax, 10) || 0));
    if (!date || date < 오늘()) throw 잘못(400, '출발일을 다시 골라 주십시오');
    const p = (await 상품()).filter(function (x) { return x.id === body.pid; })[0];
    if (!p) throw 잘못(400, '상품을 찾지 못했습니다');
    const cust = 글(body.cust, 30), memo = 글(body.memo, 400);
    const v = 값(p), rate = 요율(a.rates)[구분(p)];
    /* 입금가 = 홈페이지 요금 − 커미션(1인, 유로 단위로 반올림). 거래처는 입금가를 보냅니다 */
    const com = v == null ? 0 : Math.round(v * rate / 100), net = v == null ? null : v - com, total = net == null ? null : net * pax;
    const sell = Math.max(0, Math.min(1000000, Math.round(Number(body.sell) || 0)));

    /* 예약코드 EU-YYMM-XXXX — 「예약 관리」와 같은 규칙 */
    let bcode = '';
    for (let i = 0; i < 8 && !bcode; i++) {
      const c = 'EU-' + date.slice(2, 7).replace('-', '') + '-' + 무작위(4);
      if (!(await s.bk.get('b/' + c, { type: 'json' }))) bcode = c;
    }
    if (!bcode) throw 잘못(500, '예약번호를 만들지 못했습니다. 다시 눌러 주십시오');
    const link = crypto.randomBytes(18).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const today = 오늘(), 잔금기한 = 하루더(date, -14) < today ? today : 하루더(date, -14);
    const pay = total == null ? [] : [
      { label: '예약금 30%', amount: Math.round(total * 30) / 100, cur: 'EUR', due: today, paid: false, auto: false },
      { label: '잔금 70%', amount: Math.round(total * 70) / 100, cur: 'EUR', due: 잔금기한, paid: false, auto: false },
    ];
    const 메모 = ['[거래처 예약] ' + a.name + ' (거래처 코드 ' + a.code + ')',
      '거래처 담당: ' + [a.person, a.phone, a.email].filter(Boolean).join(' / '),
      '손님: ' + (cust || '-') + ' · ' + pax + '명',
      total == null ? '요금: 가격 문의 상품 (견적 필요)'
        : '홈페이지 요금 1인 ' + v + '유로 · 커미션 ' + rate + '% (' + com + '유로) · 입금가 1인 ' + net + '유로 × ' + pax + '명 = ' + total + '유로',
      sell ? '거래처 판매가: 1인 ' + sell + '유로 (손님 안내용)' : '',
      memo ? '거래처 메모: ' + memo : ''].filter(Boolean).join('\n');
    const now = 지금();
    const b = {
      code: bcode, link: link, locked: false, created: now, updated: now, lastSeen: '', msgs: [], unread: 0, docs: [], msgDay: {},
      thanksAt: '', thanksMail: '', feedback: null, status: 0,
      surname: 글(a.name, 40).toUpperCase(), name: cust, people: pax + '명', start: date, end: 끝날(p, date),
      product: 글(p.title, 120), productUrl: '/p/' + p.id, notice: '', email: '', phone: '', memo: 메모,
      days: [], pay: pay, cars: [], partner: { code: a.code, name: a.name },
    };
    await s.bk.setJSON('b/' + bcode, b);
    await s.bk.set('link/' + link, bcode);
    const r = { id: Date.now().toString(36) + 무작위(4), code: a.code, agency: a.name, pid: p.id, title: p.title, date: date, pax: pax, cust: cust, sell: sell, memo: memo, at: now, bcode: bcode };
    await s.db.setJSON('r/' + r.id, r);
    예약캐시.at = 0;
    const sent = await 알림({
      name: '[거래처 예약] ' + a.name, phone: a.phone || '', email: a.email || '', interest: p.title, people: pax + '명', date: date,
      message: 메모 + '\n\n예약번호 ' + bcode + ' — 「예약 관리(웹 예약)」에 「문의」 단계로 미리 채워 두었습니다. 확인 후 「확정」으로 바꾸면 거래처 화면에 여행티켓이 나옵니다.',
    });
    return json(200, { ok: true, no: bcode, notified: sent });
  }

  throw 잘못(400, '모르는 요청입니다');
}

/* ---------------------------------------------------------- ③ 관리자 */
async function 관리자(action, body, s) {
  if (action === 'adminList') {
    const agencies = (await 모두(s.db, 'a/')).sort(function (x, y) { return String(y.created).localeCompare(String(x.created)); });
    const apps = (await 모두(s.db, 'ap/')).sort(function (x, y) { return String(y.at).localeCompare(String(x.at)); });
    const reqs = (await 모두(s.db, 'r/')).sort(function (x, y) { return String(y.at).localeCompare(String(x.at)); }).slice(0, 200);
    for (const r of reqs) { r.status = 요청상태(r, await s.bk.get('b/' + r.bcode, { type: 'json' })); }
    await 전체예약(s, true);
    const auto = (예약캐시.inq || []).map(function (q) { return { at: q.at, first: q.first, title: q.title, date: q.date, pax: q.pax }; })
      .sort(function (x, y) { return String(x.date).localeCompare(String(y.date)); });
    return json(200, { ok: true, agencies: agencies.map(관리자용), applications: apps, requests: reqs, auto: auto,
      promo: (await s.db.get('promo', { type: 'json' })) || { on: false, title: '', body: '' }, defaults: 기본요율 });
  }

  if (action === 'agencySave') {
    const f = body.agency || {};
    let code = 코드꼴(f.code), a = null, 새것 = false;
    if (code) a = await s.db.get('a/' + code, { type: 'json' });
    if (!a) {
      if (f.code && !code) throw 잘못(400, '거래처 코드는 영문 대문자 · 숫자 4~12자로 정해 주세요');
      if (code && body.isNew !== true) throw 잘못(404, '거래처를 찾지 못했습니다');
      for (let i = 0; i < 8 && !code; i++) { const c = 'EP' + 무작위(4); if (!(await s.db.get('a/' + c, { type: 'json' }))) code = c; }
      if (!code) throw 잘못(500, '거래처 코드를 만들지 못했습니다. 다시 눌러 주세요');
      a = { code: code, created: 지금(), status: 'active', onMap: true, logo: '', pw: null };
      새것 = true;
    } else if (body.isNew === true) throw 잘못(409, '이미 쓰고 있는 거래처 코드입니다');
    a.name = 글(f.name, 60);
    if (!a.name) throw 잘못(400, '상호를 넣어 주세요');
    a.ceo = 글(f.ceo, 40); a.bizno = 글(f.bizno, 20); a.tourno = 글(f.tourno, 40); a.addr = 글(f.addr, 120);
    a.region = 글(f.region, 10); a.person = 글(f.person, 40); a.phone = 글(f.phone, 30); a.email = 글(f.email, 80);
    a.kakao = 글(f.kakao, 40); a.note = 글(f.note, 600);
    a.rates = 요율(f.rates); a.status = f.status === 'paused' ? 'paused' : 'active'; a.onMap = f.onMap !== false;
    a.updated = 지금();
    /* 비밀번호 — newPw 가 'auto' 면 만들어 드리고, 글자를 주시면 그 글자로 정합니다 */
    let plain = '';
    if (body.newPw === 'auto' || (새것 && !body.newPw)) plain = 무작위(10).toLowerCase();
    else if (body.newPw) {
      plain = String(body.newPw);
      if (plain.length < 8 || plain.length > 60) throw 잘못(400, '비밀번호는 8자 이상으로 정해 주세요');
    }
    if (plain) a.pw = 비번만들기(plain);
    await s.db.setJSON('a/' + code, a);
    if (body.fromApp) {
      const ap = await s.db.get('ap/' + String(body.fromApp), { type: 'json' });
      if (ap) { ap.done = true; ap.code = code; await s.db.setJSON('ap/' + ap.id, ap); }
    }
    return json(200, { ok: true, agency: 관리자용(a), pw: plain, isNew: 새것 });
  }

  if (action === 'agencyDelete') {
    const code = 코드꼴(body.code);
    if (!code) throw 잘못(400, '거래처 코드가 올바르지 않습니다');
    await s.db.delete('a/' + code); await s.db.delete('q/' + code); await s.db.delete('fail/' + code);
    return json(200, { ok: true });
  }

  if (action === 'appDelete') {
    if (!/^[a-z0-9A-Z]{6,30}$/.test(String(body.id || ''))) throw 잘못(400, '신청을 찾지 못했습니다');
    await s.db.delete('ap/' + body.id);
    return json(200, { ok: true });
  }

  if (action === 'promoSave') {
    const p = body.promo || {};
    const o = { on: !!p.on, title: 글(p.title, 60), body: 글(p.body, 800), updated: 지금() };
    await s.db.setJSON('promo', o);
    return json(200, { ok: true, promo: o });
  }

  throw 잘못(400, '모르는 요청입니다');
}

exports.handler = async function (event) {
  event = event || {};
  if (event.httpMethod !== 'POST') return json(405, { error: 'POST 만 받습니다' });
  let body = {};
  try { body = JSON.parse(event.body || '{}'); } catch (e) { body = {}; }
  const action = String(body.action || '');
  let s;
  try { s = stores(event); } catch (e) { return json(500, { error: '저장소를 열지 못했습니다' }); }
  try {
    if (action === 'apply') return await 신청(body, s);
    if (action === 'login') return await 로그인(body, s);
    if (/^(adminList|agencySave|agencyDelete|appDelete|promoSave)$/.test(action)) {
      if (!checkAdmin(body.token)) return json(401, { error: '로그인이 필요합니다' });
      return await 관리자(action, body, s);
    }
    return await 거래처(action, body, s);
  } catch (e) {
    if (e && e.status) return json(e.status, { error: e.message });
    console.error('[거래처]', (e && e.stack) || e);
    return json(500, { error: '처리하지 못했습니다. 잠시 뒤 다시 시도해 주십시오' });
  }
};
