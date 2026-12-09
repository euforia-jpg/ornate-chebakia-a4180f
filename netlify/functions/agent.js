/* ============================================================
   AI 에이전트 창구 — 다른 회사의 AI(ChatGPT · 클로드 · 제미나이 등)가
   손님 대신 우리 상품을 찾고, 우리 AI 상담원에게 묻고, 예약 요청을
   넣을 수 있게 열어 둔 문입니다.

   두 가지 방식으로 같은 일을 합니다.
   1) MCP 서버   https://toureplus.co.kr/mcp
      클로드 · ChatGPT 같은 에이전트에 이 주소만 등록하면 바로 붙습니다.
      도구 4개: search_tours · get_tour · ask_euforia · request_booking
   2) 일반 API   (설명서: https://toureplus.co.kr/openapi.json)
      GET  /api/tours            상품 찾기 (?q= ?category= ?maxPrice= ?id=)
      POST /api/ask              AI 상담원에게 묻기
      POST /api/booking-request  예약 요청 넣기

   ★ 예약은 "요청"까지만 받습니다. 확정과 결제는 지금처럼 담당자가
     견적(인보이스)을 보내고 예약금 30% 를 받은 뒤에 합니다.
   ★ 예약 요청은 기존 예약문의(send-inquiry)로 그대로 넘겨서
     문의함 · 카카오톡 · 메일 알림이 똑같이 갑니다.
   ★ 상담은 기존 AI 상담원(ai-consult)을 그대로 써서, 문의함
     「AI 상담」에 "AI 에이전트" 페이지로 기록됩니다.
   ★ 너무 많이 부르면 막습니다 (한 곳에서 한 시간에 질문 40번 · 예약 요청 5번).
============================================================ */

const { connectLambda, getStore } = require('@netlify/blobs');
const 상담 = require('./ai-consult.js');
const 예약문의 = require('./send-inquiry.js');
const 목록 = require('./catalog.js');

const SITE = 'https://toureplus.co.kr';
const 창고이름 = 'euforia-agent';
const 판 = '1.0.0';

/* ---------------- 공통 ---------------- */
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Authorization',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id'
};
function 응답(code, obj, 더) {
  return {
    statusCode: code,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, CORS, 더 || {}),
    body: obj === null ? '' : JSON.stringify(obj)
  };
}
function 글(x, n) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, n || 500); }

function 창고(event) {
  try { if (event && event.blobs) connectLambda(event); } catch (e) {}
  return getStore({ name: 창고이름 });
}

function 아이피(event) {
  const h = (event && event.headers) || {};
  return String(h['x-nf-client-connection-ip'] || h['x-forwarded-for'] || 'unknown').split(',')[0].trim().replace(/[^0-9a-fA-F:.]/g, '').slice(0, 45) || 'unknown';
}

async function 횟수제한(event, 종류, 한도) {
  try {
    const store = 창고(event);
    const 시 = new Date().toISOString().slice(0, 13);
    const key = 'rl/' + 종류 + '/' + 시 + '/' + 아이피(event);
    const n = Number(await store.get(key)) || 0;
    if (n >= 한도) return false;
    await store.set(key, String(n + 1));
  } catch (e) { /* 저장소가 안 되면 막지 않습니다 */ }
  return true;
}

/* ---------------- 상품 ---------------- */
async function 상품전체() {
  const r = await 목록.handler({});
  return JSON.parse(r.body);
}

const 별칭 = {
  toledo: '톨레도', segovia: '세고비아', avila: '아빌라', madrid: '마드리드', barcelona: '바르셀로나',
  sevilla: '세비야', seville: '세비야', granada: '그라나다', cordoba: '꼬르도바 코르도바', ronda: '론다',
  malaga: '말라가', mijas: '미하스', nerja: '네르하', valencia: '발렌시아', cuenca: '쿠엥카', zaragoza: '사라고사',
  montserrat: '몬세라트', bilbao: '빌바오', burgos: '부르고스', 'san sebastian': '산세바스티안', pamplona: '팜플로나',
  salamanca: '살라망카', merida: '메리다', lisbon: '리스본', lisboa: '리스본', porto: '포르투 포루투', fatima: '파티마',
  algarve: '알가르베', benagil: '베나길', santiago: '산티아고', galicia: '갈리시아', asturias: '아스투리아스',
  morocco: '모로코', portugal: '포르투갈', spain: '스페인', cruise: '크루즈', camino: '순례길', football: '라리가 축구',
  soccer: '라리가 축구', laliga: '라리가', 'la liga': '라리가', golf: '골프', hiking: '하이킹', museum: '미술관 도슨트',
  prado: '프라도', day: '당일', private: '프라이빗', transfer: '이동 차량'
};

function 찾기(products, q) {
  const 원문 = String(q.query || q.q || '').toLowerCase().trim();
  let 말 = 원문;
  Object.keys(별칭).forEach(function (k) { if (말.indexOf(k) !== -1) 말 += ' ' + 별칭[k]; });
  const 조각 = 말.split(/[\s,·\-\/]+/).filter(function (w) { return w.length >= 2; });
  const 최대 = Number(q.maxPricePerPersonEUR || q.maxPrice) || 0;
  const 분류 = String(q.category || '').trim();
  let 후보 = products.filter(function (p) {
    if (분류 && p.category.id !== 분류) return false;
    if (최대 && !(p.price.fromPerPersonEUR && p.price.fromPerPersonEUR <= 최대)) return false;
    return true;
  });
  if (조각.length) {
    후보 = 후보.map(function (p) {
      const 제목 = (p.title + ' ' + p.region).toLowerCase();
      const 본문 = (p.summary + ' ' + p.description + ' ' + p.highlights.join(' ') + ' ' + p.tags.join(' ') + ' ' + p.category.ko + ' ' + p.category.en).toLowerCase();
      let 점수 = 0;
      조각.forEach(function (w) { if (제목.indexOf(w) !== -1) 점수 += 3; else if (본문.indexOf(w) !== -1) 점수 += 1; });
      return { p: p, 점수: 점수 };
    }).filter(function (x) { return x.점수 > 0; })
      .sort(function (a, b) { return b.점수 - a.점수; })
      .map(function (x) { return x.p; });
  }
  const 몇개 = Math.min(Math.max(Number(q.limit) || 8, 1), 20);
  return 후보.slice(0, 몇개).map(function (p) {
    return { id: p.id, title: p.title, category: p.category.id, duration: p.duration, price: p.price.text,
             fromPerPersonEUR: p.price.fromPerPersonEUR, groupSize: p.groupSize, summary: p.summary, url: p.url };
  });
}

/* ---------------- 상담 (기존 AI 상담원) ---------------- */
function 대화번호(x) {
  const s = String(x || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 32);
  if (s.length >= 6) return s;
  let r = '';
  const a = 'abcdefghijklmnopqrstuvwxyz0123456789';
  for (let i = 0; i < 16; i++) r += a.charAt(Math.floor(Math.random() * a.length));
  return r;
}

async function 묻기(event, 입력) {
  const 질문 = 글(입력.question || 입력.message, 1500);
  if (!질문) throw new Error('question 이 비어 있습니다');
  const cid = 대화번호(입력.conversationId);
  const store = 창고(event);
  let 기록 = null;
  try { 기록 = await store.get('conv/' + cid, { type: 'json' }); } catch (e) { 기록 = null; }
  if (!기록) 기록 = { history: [], recordKey: '' };

  const 이름 = 글(입력.agentName || 'AI 에이전트', 40);
  const r = await 상담.handler({
    httpMethod: 'POST',
    blobs: event.blobs,
    headers: event.headers,
    body: JSON.stringify({
      message: 질문,
      history: 기록.history.slice(-16),
      page: 'AI 에이전트 (' + 이름 + ')',
      sid: 'agent-' + cid,
      recordKey: 기록.recordKey || ''
    })
  });
  const j = JSON.parse(r.body || '{}');
  if (!j.success) throw new Error(j.error || '상담원이 답하지 못했습니다');

  기록.history.push({ role: 'user', text: 질문 }, { role: 'bot', text: j.reply });
  기록.history = 기록.history.slice(-20);
  if (j.recordKey) 기록.recordKey = j.recordKey;
  기록.updated = new Date().toISOString();
  try { await store.setJSON('conv/' + cid, 기록); } catch (e) {}

  return { conversationId: cid, answer: j.reply, language: j.lang, links: j.links || [],
           note: '기준 요금은 확정 금액이 아닙니다. 예약은 request_booking 으로 요청하면 담당자가 견적을 보냅니다.' };
}

/* ---------------- 예약 요청 ---------------- */
async function 예약요청(event, 입력) {
  const 이름 = 글(입력.customerName || 입력.name, 60);
  const 메일 = 글(입력.email, 120);
  const 전화 = 글(입력.phone || 입력.kakaoTalkId, 60);
  const 날짜 = 글(입력.travelDate || 입력.date, 80);
  const 인원 = 글(입력.people || 입력.partySize, 60);
  const 틀린것 = [];
  if (!이름) 틀린것.push('customerName');
  if (!메일 && !전화) 틀린것.push('email 또는 phone');
  if (메일 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(메일)) 틀린것.push('email 형식');
  if (!날짜) 틀린것.push('travelDate');
  if (!인원) 틀린것.push('people');
  if (틀린것.length) { const e = new Error('필수 항목이 없습니다: ' + 틀린것.join(', ')); e.code = 400; throw e; }

  let 상품이름 = 글(입력.productTitle, 160);
  if (입력.productId) {
    try {
      const 전체 = await 상품전체();
      const p = 전체.products.find(function (x) { return x.id === String(입력.productId); });
      if (p) 상품이름 = p.title + ' (' + p.url + ')';
    } catch (e) {}
  }
  const 에이전트 = 글(입력.agentName || 'AI 에이전트', 40);
  const 날 = new Date();
  const 번호 = 'AG-' + 날.toISOString().slice(2, 10).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  const 메시지 = '[AI 에이전트 예약 요청 · ' + 에이전트 + ' · ' + 번호 + ']\n' + 글(입력.message || 입력.notes, 1500);

  const r = await 예약문의.handler({
    httpMethod: 'POST',
    blobs: event.blobs,
    headers: event.headers,
    body: JSON.stringify({
      name: 이름, phone: 전화, email: 메일, interest: 상품이름 || '상품 미지정 (AI 에이전트)',
      people: 인원, date: 날짜, message: 메시지
    })
  });
  const j = JSON.parse(r.body || '{}');
  if (!j.ok) throw new Error('접수하지 못했습니다. euforia@euforiatour.com 으로 직접 보내 주세요.');
  return {
    status: 'request_received',
    reference: 번호,
    confirmed: false,
    nextSteps: [
      '유포리아투어 담당자가 영업일 기준 1~2일 안에 손님 연락처로 일정과 견적(인보이스)을 보냅니다.',
      '예약금 30% 입금 시 예약이 확정되고, 잔금 70% 는 출발 2주 전에 냅니다.',
      '급하면 카카오톡 losnuevos 또는 euforia@euforiatour.com 으로 참조번호(' + 번호 + ')를 알려 주세요.'
    ],
    note: '이 단계에서는 예약이 확정되지 않았고 결제도 없습니다. 손님에게 "요청 접수"라고 안내해 주세요.'
  };
}

/* ---------------- MCP ---------------- */
const 도구들 = [
  {
    name: 'search_tours',
    title: '유포리아투어 상품 찾기',
    description: '[유포리아투어 스페인 여행] Search Euforia Tour (유포리아투어) products (Spain/Portugal/Morocco: private car & driver day tours and transfers, multi-day packages, cruises, museum docent, Camino, La Liga, golf). Query may be Korean or English (e.g. "Toledo day tour", "리스본 포르투"). Prices are reference per-person EUR, not final quotes.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: '도시·관심사·키워드 (예: 톨레도 당일, Lisbon to Seville, cruise Barcelona)' },
        category: { type: 'string', enum: ['private-transfer-tour', 'package', 'cruise', 'museum-docent', 'camino', 'football', 'golf', 'hiking'] },
        maxPricePerPersonEUR: { type: 'number', description: '1인 기준 요금 상한(유로)' },
        limit: { type: 'integer', minimum: 1, maximum: 20, default: 8 }
      }
    },
    annotations: { title: '유포리아투어 상품 찾기', readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  },
  {
    name: 'get_tour',
    title: '상품 상세 보기',
    description: '[유포리아투어 스페인 여행] Get full details of one Euforia Tour (유포리아투어) product by id (itinerary highlights, inclusions, exclusions, group size, reference price, URL).',
    inputSchema: { type: 'object', properties: { id: { type: 'string', description: 'search_tours 결과의 id' } }, required: ['id'] },
    annotations: { title: '유포리아투어 상품 상세 보기', readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  },
  {
    name: 'ask_euforia',
    title: '유포리아 AI 상담원에게 묻기',
    description: '[유포리아투어 스페인 여행] Ask Euforia Tour\'s (유포리아투어) own AI travel consultant (knows every product, booking rules, cancellation policy). Pass the same conversationId to continue a conversation. Answers in the language of the question.',
    inputSchema: {
      type: 'object',
      properties: {
        question: { type: 'string' },
        conversationId: { type: 'string', description: '이어서 물을 때 앞 답변의 conversationId' },
        agentName: { type: 'string', description: '부르는 에이전트 이름 (예: ChatGPT, Claude)' }
      },
      required: ['question']
    },
    annotations: { title: '유포리아투어 AI 상담원에게 묻기', readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  },
  {
    name: 'request_booking',
    title: '예약 요청 넣기',
    description: '[유포리아투어 스페인 여행] Send a booking REQUEST to Euforia Tour (유포리아투어) staff on behalf of the traveller. This does NOT confirm or charge anything: staff reply with a quote/invoice within 1-2 business days; booking is confirmed after a 30% deposit. Only call this after the traveller agreed to share their name and contact.',
    inputSchema: {
      type: 'object',
      properties: {
        productId: { type: 'string', description: 'search_tours 의 id (없으면 productTitle 이나 message 에 원하는 내용)' },
        productTitle: { type: 'string' },
        travelDate: { type: 'string', description: '여행 날짜 (예: 2027-03-14)' },
        people: { type: 'string', description: '인원 (예: 성인 2명, 아동 1명)' },
        customerName: { type: 'string' },
        email: { type: 'string' },
        phone: { type: 'string', description: '전화번호 또는 카카오톡 ID' },
        message: { type: 'string', description: '요청 사항 (호텔 위치, 언어, 특이사항 등)' },
        agentName: { type: 'string' }
      },
      required: ['travelDate', 'people', 'customerName']
    },
    annotations: { title: '유포리아투어 예약 요청 넣기', readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true }
  }
];

const 안내 = '유포리아투어(Euforia Tour)는 스페인 마드리드 현지 법인(CICMA 4443) 여행사입니다. search_tours 로 상품을 찾고 get_tour 로 상세를 보고, 궁금한 점은 ask_euforia 로 상담원에게 물으세요. 예약은 request_booking 으로 "요청"만 넣을 수 있고, 확정·결제는 담당자가 견적을 보낸 뒤 진행됩니다. 요금은 1인 기준 요금(EUR)이며 확정 금액이 아닙니다.';

async function 도구실행(event, 이름, 인자) {
  인자 = 인자 || {};
  if (이름 === 'search_tours') {
    const 전체 = await 상품전체();
    const 결과 = 찾기(전체.products, 인자);
    return { results: 결과, count: 결과.length, howToBook: 전체.howToBook.steps };
  }
  if (이름 === 'get_tour') {
    const 전체 = await 상품전체();
    const p = 전체.products.find(function (x) { return x.id === String(인자.id || ''); });
    if (!p) { const e = new Error('그런 상품 id 가 없습니다. search_tours 로 먼저 찾아 주세요.'); e.code = 404; throw e; }
    return { product: p, howToBook: 전체.howToBook };
  }
  if (이름 === 'ask_euforia') {
    if (!(await 횟수제한(event, 'ask', 40))) { const e = new Error('질문이 너무 많습니다. 잠시 뒤 다시 시도해 주세요.'); e.code = 429; throw e; }
    return await 묻기(event, 인자);
  }
  if (이름 === 'request_booking') {
    if (!(await 횟수제한(event, 'book', 5))) { const e = new Error('예약 요청이 너무 많습니다. euforia@euforiatour.com 으로 직접 보내 주세요.'); e.code = 429; throw e; }
    return await 예약요청(event, 인자);
  }
  const e = new Error('알 수 없는 도구: ' + 이름); e.code = -32602; throw e;
}

const 지원판 = ['2025-06-18', '2025-03-26', '2024-11-05'];

async function MCP한건(event, msg) {
  const id = msg && msg.id;
  const 알림 = id === undefined || id === null;
  const 결과 = function (r) { return { jsonrpc: '2.0', id: id, result: r }; };
  const 오류 = function (code, message) { return { jsonrpc: '2.0', id: id, error: { code: code, message: message } }; };
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return 알림 ? null : 오류(-32600, 'Invalid Request');

  switch (msg.method) {
    case 'initialize': {
      const 원함 = msg.params && msg.params.protocolVersion;
      return 결과({
        protocolVersion: 지원판.indexOf(원함) !== -1 ? 원함 : 지원판[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'euforia-tour', title: '유포리아투어 Euforia Tour', version: 판, websiteUrl: SITE + '/' },
        instructions: 안내
      });
    }
    case 'ping': return 결과({});
    case 'tools/list': return 결과({ tools: 도구들 });
    case 'resources/list': return 결과({ resources: [] });
    case 'prompts/list': return 결과({ prompts: [] });
    case 'tools/call': {
      const p = msg.params || {};
      try {
        const out = await 도구실행(event, p.name, p.arguments);
        return 결과({ content: [{ type: 'text', text: JSON.stringify(out, null, 1) }], structuredContent: out, isError: false });
      } catch (e) {
        if (e.code === -32602) return 오류(-32602, e.message);
        return 결과({ content: [{ type: 'text', text: '오류: ' + e.message }], isError: true });
      }
    }
    default:
      if (알림) return null;   /* notifications/initialized 등 */
      return 오류(-32601, 'Method not found: ' + msg.method);
  }
}

async function MCP(event) {
  if (event.httpMethod === 'GET') {
    return 응답(405, { error: '이 MCP 서버는 POST(Streamable HTTP, JSON 응답)만 씁니다.', server: 'euforia-tour', docs: SITE + '/llms.txt' }, { Allow: 'POST, OPTIONS' });
  }
  if (event.httpMethod === 'DELETE') return 응답(405, null, { Allow: 'POST, OPTIONS' });
  let 몸;
  try { 몸 = JSON.parse(event.body || ''); } catch (e) { return 응답(400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }); }
  if (Array.isArray(몸)) {
    const 답들 = (await Promise.all(몸.map(function (m) { return MCP한건(event, m); }))).filter(Boolean);
    return 답들.length ? 응답(200, 답들) : 응답(202, null);
  }
  const 답 = await MCP한건(event, 몸);
  return 답 ? 응답(200, 답) : 응답(202, null);
}

/* ---------------- 입구 ---------------- */
function 길(event) {
  const q = event.queryStringParameters || {};
  if (q.route) return q.route;
  const 주소 = String(event.rawUrl || event.path || '');
  if (/\/mcp\b/.test(주소)) return 'mcp';
  if (/\/api\/ask/.test(주소)) return 'ask';
  if (/\/api\/booking-request/.test(주소)) return 'booking';
  if (/\/api\/tours/.test(주소)) return 'tours';
  return '';
}

exports.handler = async function (event) {
  event = event || {};
  if (event.httpMethod === 'OPTIONS') return 응답(204, null);
  const route = 길(event);
  try {
    if (route === 'mcp') return await MCP(event);

    if (route === 'tours') {
      const q = event.queryStringParameters || {};
      const 전체 = await 상품전체();
      if (q.id) {
        const p = 전체.products.find(function (x) { return x.id === q.id; });
        return p ? 응답(200, { product: p, howToBook: 전체.howToBook }) : 응답(404, { error: '그런 상품 id 가 없습니다' });
      }
      return 응답(200, { results: 찾기(전체.products, q), howToBook: 전체.howToBook });
    }

    if (event.httpMethod !== 'POST') return 응답(405, { error: 'POST 로 보내 주세요' }, { Allow: 'POST, OPTIONS' });
    let 몸 = {};
    try { 몸 = JSON.parse(event.body || '{}'); } catch (e) { return 응답(400, { error: 'JSON 이 아닙니다' }); }

    if (route === 'ask') {
      if (!(await 횟수제한(event, 'ask', 40))) return 응답(429, { error: '질문이 너무 많습니다. 잠시 뒤 다시 시도해 주세요.' });
      return 응답(200, await 묻기(event, 몸));
    }
    if (route === 'booking') {
      if (!(await 횟수제한(event, 'book', 5))) return 응답(429, { error: '예약 요청이 너무 많습니다. euforia@euforiatour.com 으로 직접 보내 주세요.' });
      return 응답(200, await 예약요청(event, 몸));
    }
    return 응답(404, { error: '알 수 없는 주소입니다', docs: SITE + '/openapi.json' });
  } catch (e) {
    console.error('[agent]', e);
    return 응답(e.code === 400 ? 400 : e.code === 404 ? 404 : e.code === 429 ? 429 : 500, { error: e.message });
  }
};
