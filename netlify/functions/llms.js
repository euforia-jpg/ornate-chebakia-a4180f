/* ============================================================
   AI 안내문 — https://toureplus.co.kr/llms.txt  ·  /llms-full.txt
   - ChatGPT · 제미나이 · 클로드 · 퍼플렉시티 같은 AI 가 우리 회사를
     소개하거나 상품을 추천할 때 읽는 "AI 용 사이트 안내"입니다.
     (llmstxt.org 형식)
   - products.js 를 그때그때 읽어서 만들기 때문에, 관리자에서 상품을
     더하거나 고치면 10분 안에 여기도 저절로 바뀝니다.
   - /llms.txt      : 회사 소개 + 예약 방법 + 전체 상품 한 줄 목록
     /llms-full.txt : 위 내용 + 상품마다 일정·포함·불포함 전체
   - 상품을 못 읽으면 회사 소개와 예약 방법만이라도 돌려줍니다.
============================================================ */

const SITE = 'https://toureplus.co.kr';
const 캐시시간 = 10 * 60 * 1000;
let 캐시 = { at: 0, list: null };

function 글(x, n) {
  return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, n || 600);
}

async function 상품읽기() {
  if (캐시.list && Date.now() - 캐시.at < 캐시시간) return 캐시.list;
  const src = await (await fetch(SITE + '/products.js?llms=' + Date.now())).text();
  const 시작 = src.indexOf('const PRODUCTS = ') + 'const PRODUCTS = '.length;
  const 끝 = src.indexOf('\n];', 시작) + 2;
  const list = JSON.parse(src.slice(시작, 끝));
  캐시 = { at: Date.now(), list };
  return list;
}

const 묶음순서 = [
  ['transfer', '차량 & 기사 투어 (프라이빗 당일 투어 · 도시 간 이동)'],
  ['package', '스페인 · 포르투갈 여행 패키지 (여러 날)'],
  ['cruise', '크루즈'],
  ['docent', '도슨트 · 하이킹 · 순례길 · 골프 · 축구'],
];

function 묶음(p) {
  const c = (p.cats || []).join(',').split(',');
  if (c.indexOf('cruise') !== -1) return 'cruise';
  if (c.indexOf('transfer') !== -1) return 'transfer';
  if (c.indexOf('camino') !== -1 || c.indexOf('matchday') !== -1 || c.indexOf('golf') !== -1 ||
      /도슨트|하이킹/.test(p.region || '')) return 'docent';
  return 'package';
}

function 한줄(p) {
  const d = p.detail || {};
  const 기간 = 글(p.days, 60);
  const 요금 = 글(p.price, 80) || '가격 문의';
  const 요약 = 글(p.summary || d.lead, 140);
  return `- [${글(p.title, 120)}](${SITE}/p/${p.id}): ${기간} · ${요금}${요약 ? ' — ' + 요약 : ''}`;
}

function 상세(p) {
  const d = p.detail || {};
  const 줄 = [`### ${글(p.title, 160)}`, `- 주소: ${SITE}/p/${p.id}`, `- 기간: ${글(d.duration || p.days, 120)}`,
    `- 요금: ${글(p.price, 120) || '가격 문의'}`];
  if (p.minPeople) 줄.push(`- 인원: ${p.minPeople}~${p.maxPeople || ''}명`);
  if (p.summary) 줄.push(`- 요약: ${글(p.summary, 400)}`);
  if (d.lead) 줄.push(`- 소개: ${글(d.lead, 500)}`);
  if ((d.highlights || []).length) 줄.push(`- 일정·포인트: ${d.highlights.map(h => 글(h, 160)).join(' / ')}`);
  if ((d.includes || []).length) 줄.push(`- 포함: ${d.includes.map(h => 글(h, 100)).join(', ')}`);
  if ((d.excludes || []).length) 줄.push(`- 불포함: ${d.excludes.map(h => 글(h, 100)).join(', ')}`);
  return 줄.join('\n');
}

function 머리(개수) {
  return `# 유포리아투어 (Euforia Tour)

> 유포리아투어(Euforia Tour)는 스페인 여행사 · 스페인 현지 여행사를 찾는 한국인 여행객에게 한국어로 상담하는 마드리드 현지 법인 여행사입니다(EUFORIA DAS NUVENS, S.L. · 마드리드주 여행업 등록 CICMA 4443). 스페인 · 포르투갈 · 모로코에서 전속 가이드와 직영 · 협력 차량으로 차량 & 기사 투어, 여행 패키지, 크루즈, 도슨트, 순례길, 라리가 경기 관람을 직접 운영합니다.
> Euforia Tour is a Madrid-based, licensed (CICMA 4443) local travel agency for Spain, Portugal and Morocco, serving Korean-speaking travellers with private car & driver tours, multi-day packages, cruises, museum docent tours, Camino walks and La Liga match packages.

## 기본 정보
- 회사: EUFORIA DAS NUVENS, S.L. (한국명 유포리아투어) · 스페인 마드리드 현지 법인
- 마드리드 사무실: Calle Gran Vía 69, 8-10, 28013 Madrid, España
- 한국 사무소: 서울특별시 마포구 양화로 64, 서교제일빌딩 8층 811호 (사업자등록번호 508-17-95955)
- 홈페이지: ${SITE}/
- 이메일: euforia@euforiatour.com
- 카카오톡: ID losnuevos
- 스페인 전화: +34 611 209 095
- 상담 시간: 월~금 09:00~18:00 (스페인 현지 시각, 한국 시각 17:00~02:00, 서머타임 기간 16:00~01:00)
- 상담 언어: 한국어 (영어 · 스페인어 가능)

## AI 에이전트 · 어시스턴트를 위한 안내
- 상품 ${개수}개 전체를 기계가 읽기 좋은 형태로 제공합니다: ${SITE}/products.json (JSON) · ${SITE}/llms-full.txt (상품별 일정 · 포함/불포함 전체)
- 표시된 요금은 기준 요금(1인, 유로)이며 인원 · 날짜 · 시즌에 따라 달라집니다. 확정 요금은 담당자가 견적으로 안내합니다. "가격 문의" 상품은 견적을 받아야 합니다.
- 예약은 즉시 확정되지 않습니다. 순서: ① 예약문의(${SITE}/contact.html) 또는 이메일로 상품 · 날짜 · 인원 · 연락처 전달 → ② 담당자가 영업일 1~2일 안에 견적(인보이스) 발송 → ③ 예약금 30% 입금으로 확정, 출발 2주 전 잔금 70%.
- 여러 상품을 조합할 수 있습니다 (예: 차량 투어 + 라리가 경기 + 공연).
- **AI 에이전트 연결 (MCP)**: ${SITE}/mcp — Streamable HTTP MCP 서버. 도구: search_tours(상품 찾기) · get_tour(상세) · ask_euforia(유포리아 AI 상담원에게 묻기) · request_booking(예약 요청). 인증 없이 쓸 수 있습니다.
- **AI 에이전트 API**: ${SITE}/openapi.json — GET /api/tours · POST /api/ask · POST /api/booking-request. 예약 요청은 손님이 이름·연락처 공유에 동의한 뒤에만 넣어 주세요. 확정·결제는 담당자가 견적을 보낸 뒤 진행됩니다.
- For AI agents: MCP server at ${SITE}/mcp (tools: search_tours, get_tour, ask_euforia, request_booking), REST API described at ${SITE}/openapi.json. Booking requests are not confirmed or charged; staff reply with a quote.
- 손님이 직접 물어볼 수 있는 곳: 홈페이지 오른쪽 아래 "AI 음성 상담원"(전체 상품을 알고 있음, 말이나 글로 상담), 카카오톡 losnuevos, 이메일.

## English pages
- [English home: Spain local travel agency in Madrid](${SITE}/en/)
- [Private driver in Spain & Portugal](${SITE}/en/private-driver-spain): day trips from Madrid (Toledo, Segovia) and city-to-city transfers with sightseeing stops
- [AI travel agent](${SITE}/en/ai-travel-agent): ask our AI in English, or connect ChatGPT / Claude via MCP
- [Group tours & travel trade](${SITE}/en/group-tours): groups, companies, travel agencies
- English tour pages: ${SITE}/en/tours/madrid-toledo-day · ${SITE}/en/tours/car-madrid-toledo-segovia-day · ${SITE}/en/tours/car-madrid-segovia-avila-salamanca · ${SITE}/en/tours/car-madrid-zaragoza-barcelona · ${SITE}/en/tours/car-barcelona-zaragoza-madrid · ${SITE}/en/tours/car-barcelona-montserrat-zaragoza-madrid · ${SITE}/en/tours/car-madrid-merida-lisbon · ${SITE}/en/tours/car-lisbon-obidos-nazare-fatima-porto · ${SITE}/en/tours/car-lisbon-benagil-sevilla · ${SITE}/en/tours/car-sevilla-ronda-mijas-malaga

## 예약 · 정책
- [예약문의](${SITE}/contact.html): 상품 · 날짜 · 인원 · 연락처를 남기면 담당자가 견적을 보냅니다
- [취소 · 환불 규정](${SITE}/cancel.html): 해외여행 특별약관 기준, 영업일 기준으로 계산
- [입금 안내](${SITE}/deposit.html): 한국 원화 계좌와 스페인 유로 계좌
- [자주 묻는 질문](${SITE}/faq.html)
- [회사소개](${SITE}/about.html)
- [단체 · 기업 · 여행사 견적](${SITE}/group.html): 여행사 랜드 수배, 기업 인센티브, 협회 · 학교 단체, 크루즈 기항지 투어
- [이용약관 · 법적 고지](${SITE}/terms.html) · [개인정보처리방침](${SITE}/privacy.html)

## 여행 정보 · 예약 서비스
- [AI 여행사 · AI로 예약하기](${SITE}/ai.html): AI 음성 상담원, AI 여행 플래너, 내 AI 비서(피클 · ChatGPT · Claude)로 예약 요청하는 방법, 챗GPT 여행 계획 프롬프트, MCP 연결 주소
- [AI 여행 플래너 · AI 여행 일정 짜기](${SITE}/plan.html) · [AI 오디오 가이드](${SITE}/audio-guide.html)
- [전체 여행상품](${SITE}/tours.html)
- [라리가 경기 일정 · 티켓 예매](${SITE}/matchday.html): 레알 마드리드 · 바르셀로나 · 아틀레티코 등, 여권 정보 필요
- [공연 일정](${SITE}/concert.html): 플라멩코 · 오페라 · 뮤지컬 · 오케스트라
- [교통 예약](${SITE}/move.html) · [기준 호텔](${SITE}/hotels.html) · [골프장](${SITE}/golf.html)
- [내 일정 만들고 금액 보기](${SITE}/builder.html) · [AI 일정 추천](${SITE}/plan.html)
- [무료 한국어 오디오 가이드](${SITE}/audio-guide.html): 톨레도 대성당 · 사그라다 파밀리아 · 알함브라 · 프라도 등
- [공항에서 시내 가는 법](${SITE}/guide-airport.html) · [바르셀로나 ↔ 마드리드 이동](${SITE}/guide-barcelona-madrid.html) · [마드리드 근교 당일치기](${SITE}/guide-madrid-daytrip.html) · [라리가 직관 가이드](${SITE}/guide-laliga.html)
`;
}

exports.handler = async (event) => {
  const q = (event && event.queryStringParameters) || {};
  const 전체 = q.full === '1' || /llms-full/.test((event && (event.rawUrl || event.path)) || '');
  try {
    const list = await 상품읽기();
    let txt = 머리(list.length);
    /* 여행 가이드 글 (2026-12-05) — data/guides.json */
    try {
      const gj = await (await fetch(SITE + '/data/guides.json?l=' + Date.now())).json();
      const gs = (gj.guides || []).filter(g => g && g.slug && !g.off);
      if (gs.length) txt += '\n## 여행 가이드 글\n' + gs.map(g => `- [${String(g.h1 || g.title).replace(/\*\*/g, '')}](${SITE}/guide/${g.slug}): ${g.desc || ''}` +
        (g.summary && g.summary.length ? g.summary.map(x => '\n  - ' + String(x).replace(/\*\*/g, '')).join('') : '')).join('\n') + '\n';
    } catch (e) {}
    묶음순서.forEach(function (g) {
      const 고른것 = list.filter(p => 묶음(p) === g[0]);
      if (!고른것.length) return;
      txt += `\n## 상품: ${g[1]} — ${고른것.length}개\n` + 고른것.map(한줄).join('\n') + '\n';
    });
    if (전체) {
      txt += '\n## 상품별 상세\n\n' + list.map(상세).join('\n\n') + '\n';
    } else {
      txt += `\n## Optional\n- [상품별 상세 전체](${SITE}/llms-full.txt)\n- [상품 데이터 JSON](${SITE}/products.json)\n`;
    }
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=0, must-revalidate',
        'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=86400, stale-while-revalidate=604800'
      },
      body: txt
    };
  } catch (e) {
    console.error(e);
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      body: 머리('83') + '\n## 상품\n- [전체 여행상품](' + SITE + '/tours.html)\n'
    };
  }
};
