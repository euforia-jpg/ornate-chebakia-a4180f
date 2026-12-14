/* ============================================================
   AI 에이전트용 상품 목록 — https://toureplus.co.kr/products.json
   - ChatGPT · 제미나이 · 클로드 같은 AI 에이전트가 우리 상품을
     정확히 읽어 가도록, products.js 를 기계가 읽기 좋은 JSON 으로
     바꿔서 내줍니다. (사람이 보는 화면은 그대로입니다)
   - 관리자에서 상품을 고치면 10분 안에 여기도 따라 바뀝니다.
   - 원가·마진 같은 내부 정보는 넣지 않습니다. 홈페이지에 이미
     공개된 내용(제목·일정·포함/불포함·기준 요금)만 내보냅니다.
============================================================ */

const SITE = 'https://toureplus.co.kr';
const 캐시시간 = 10 * 60 * 1000;
let 캐시 = { at: 0, list: null };

function 글(x, n) {
  return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, n || 600);
}

async function 상품읽기() {
  if (캐시.list && Date.now() - 캐시.at < 캐시시간) return 캐시.list;
  const src = await (await fetch(SITE + '/products.js?catalog=' + Date.now())).text();
  const 시작 = src.indexOf('const PRODUCTS = ') + 'const PRODUCTS = '.length;
  const 끝 = src.indexOf('\n];', 시작) + 2;
  const list = JSON.parse(src.slice(시작, 끝));
  캐시 = { at: Date.now(), list };
  return list;
}

function 분류(p) {
  const c = (p.cats || []).join(',').split(',');
  if (c.indexOf('cruise') !== -1) return { id: 'cruise', ko: '크루즈', en: 'Cruise' };
  if (c.indexOf('transfer') !== -1) return { id: 'private-transfer-tour', ko: '차량 & 기사 투어', en: 'Private car & driver day tour / transfer' };
  if (c.indexOf('camino') !== -1) return { id: 'camino', ko: '순례길', en: 'Camino de Santiago walking tour' };
  if (c.indexOf('matchday') !== -1) return { id: 'football', ko: '라리가 경기 관람', en: 'La Liga football match package' };
  if (c.indexOf('golf') !== -1) return { id: 'golf', ko: '골프', en: 'Golf tour' };
  if (/도슨트/.test(p.region || '')) return { id: 'museum-docent', ko: '도슨트 투어', en: 'Museum guided tour (Korean docent)' };
  if (/하이킹/.test(p.region || '')) return { id: 'hiking', ko: '하이킹', en: 'Hiking tour' };
  return { id: 'package', ko: '스페인·포르투갈 여행 패키지', en: 'Multi-day package tour' };
}

function 요금(p) {
  const 원문 = 글(p.price, 120);
  const m = 원문.match(/1인\s*([\d,]+)\s*유로/);
  return {
    text: 원문 || '가격 문의',
    fromPerPersonEUR: m ? Number(m[1].replace(/,/g, '')) : null,
    note: m ? '기준 요금입니다. 인원·날짜·시즌에 따라 달라질 수 있으며 확정 요금은 담당자가 안내합니다.'
            : '가격 문의 상품입니다. 예약문의로 견적을 받아 주세요.'
  };
}

function 사진(v) {
  const s = String(v || '').trim();
  if (!s || /\s|"/.test(s)) return SITE + '/og-image.png';
  return /^https?:\/\//.test(s) ? s : SITE + (s.charAt(0) === '/' ? '' : '/') + s;
}

function 변환(p) {
  const d = p.detail || {};
  return {
    id: p.id,
    url: SITE + '/p/' + p.id,
    title: 글(p.title, 200),
    category: 분류(p),
    region: 글(p.region, 80),
    duration: 글(d.duration || p.days, 120),
    groupSize: p.minPeople ? { min: p.minPeople, max: p.maxPeople || null } : null,
    price: 요금(p),
    summary: 글(p.summary, 500),
    description: 글(d.lead || d.description, 800),
    highlights: (d.highlights || []).map(h => 글(h, 200)),
    includes: (d.includes || []).map(h => 글(h, 120)),
    excludes: (d.excludes || []).map(h => 글(h, 120)),
    tags: (p.tags || []).map(t => 글(t, 40)),
    image: 사진(p.카드사진),
    itineraryPdf: p.downloadUrl ? 사진(p.downloadUrl) : null,
    audioGuide: (p.audioGuide || []).map(a => 글(a.name, 80)),
    isNew: !!p.isNew
  };
}

exports.handler = async () => {
  try {
    const list = (await 상품읽기()).map(변환);
    const body = {
      provider: {
        name: '유포리아투어 Euforia Tour',
        legalName: 'EUFORIA DAS NUVENS, S.L.',
        type: 'TravelAgency',
        description: '스페인 마드리드에 현지 법인을 둔 스페인·포르투갈·모로코 전문 현지 여행사(랜드사). 한국어 안내.',
        license: 'CICMA 4443 (Comunidad de Madrid)',
        url: SITE + '/',
        address: {
          madrid: 'Calle Gran Vía 69, 8-10, 28013 Madrid, España',
          korea: '서울특별시 마포구 양화로 64, 서교제일빌딩 8층 811호'
        },
        email: 'euforia@euforiatour.com',
        phone: '+34 611 209 095',
        kakaoTalkId: 'losnuevos',
        languages: ['ko', 'en', 'es'],
        hours: 'Mon-Fri 09:00-18:00 Europe/Madrid'
      },
      howToBook: {
        steps: [
          '예약문의(' + SITE + '/contact.html)나 이메일로 상품, 날짜, 인원, 연락처를 보냅니다.',
          '담당자가 일정·요금을 확인해 영업일 1~2일 안에 견적(인보이스)을 보냅니다.',
          '예약금 30% 입금으로 예약이 확정되고, 출발 2주 전에 잔금 70%를 냅니다.'
        ],
        inquiryUrl: SITE + '/contact.html',
        cancellationPolicyUrl: SITE + '/cancel.html',
        paymentInfoUrl: SITE + '/deposit.html',
        note: '요금은 기준 요금이며, 예약은 담당자 확인 후 확정됩니다.'
      },
      agentAccess: {
        mcp: SITE + '/mcp',
        mcpTools: ['search_tours', 'get_tour', 'ask_euforia', 'request_booking'],
        openapi: SITE + '/openapi.json',
        note: 'AI 에이전트는 MCP 나 API 로 상품 검색, 상담원 질문, 예약 요청을 할 수 있습니다. 예약 요청은 확정이 아니며 담당자가 견적을 보냅니다.'
      },
      currency: 'EUR',
      count: list.length,
      updated: new Date(캐시.at).toISOString(),
      products: list
    };
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=0, must-revalidate',
        'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=86400, stale-while-revalidate=604800'
      },
      body: JSON.stringify(body, null, 1)
    };
  } catch (e) {
    console.error(e);
    return { statusCode: 500, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ error: '상품 목록을 만들지 못했습니다' }) };
  }
};
