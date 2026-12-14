/* ============================================================
   유포리아 AI 음성 상담 — 대화 함수
   - 홈페이지 products.js 의 전체 상품(요금·일정·포함/불포함)을
     10분마다 새로 읽어 와서 AI 가 모든 상품을 알고 상담합니다.
     (관리자에서 상품을 고치면 이 함수도 자동으로 따라갑니다)
   - 글자로 물어도 되고, 음성(wav)으로 물어도 됩니다.
     음성이면 AI 가 받아 적은 문장(transcript)도 같이 돌려줍니다.
   - 대화 기억: 손님 브라우저가 지난 대화를 보내 주면 이어서 답합니다.
   - 답변 음성은 ai-tts 함수가 따로 만듭니다 (시간 초과 방지).
============================================================ */

const GEMINI_MODEL = 'gemini-3.5-flash';
const 생각방식 = [{ thinkingLevel: 'low' }, { thinkingBudget: 0 }, null];
let 생각방식번호 = 0;
const SITE = 'https://toureplus.co.kr';
const 캐시시간 = 10 * 60 * 1000;

let 상품캐시 = { at: 0, text: '', ids: new Set() };

/* ---------- 문의함 기록 (관리자 > 문의함 > AI 상담) ----------
   상담 한 번(손님 브라우저의 상담 번호 sid)마다 문의함에 한 건을 만들고,
   질문·답변이 오갈 때마다 그 건에 대화를 덧붙입니다.
   손님이 이름·연락처를 말하면 그것도 칸에 채워 두어 바로 연락할 수 있습니다. */
const { connectLambda, getStore } = require('@netlify/blobs');
const 문의함 = 'euforia-inbox';
const 기록열쇠 = /^aichat\/\d{4}-\d{2}-\d{2}\/\d{4}-[A-Za-z0-9_-]{8,40}$/;

function 서울시각() {
  try {
    return new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false
    }).format(new Date()).replace(' ', 'T');
  } catch (e) { return new Date().toISOString().slice(0, 16); }
}

async function 상담기록(event, 자료) {
  try { if (event && event.blobs) connectLambda(event); } catch (e) {}
  const store = getStore({ name: 문의함 });
  const sid = String(자료.sid || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
  if (sid.length < 8) return '';
  const 지금 = 서울시각();

  let key = 기록열쇠.test(String(자료.key || '')) ? 자료.key : '';
  let row = null;
  if (key) {
    try { row = await store.get(key, { type: 'json' }); } catch (e) { row = null; }
    if (row && row.sid !== sid) { key = ''; row = null; }
    /* 저장소는 바로 앞에 쓴 것을 몇 초 늦게 보여 줄 때가 있습니다.
       열쇠가 이 상담 번호의 것이면 같은 열쇠를 그대로 쓰고, 지난 대화는 손님 쪽 기록으로 다시 채웁니다. */
    if (!row && key.slice(-(sid.length + 1)) === '-' + sid) {
      const 지난 = (Array.isArray(자료.history) ? 자료.history : []).slice(-30).map(function (h) {
        return (h.role === 'bot' ? 'AI: ' : '손님: ') + 글(h.text, 1500);
      }).join('\n');
      row = { kind: 'aichat', at: 지금, sent: false, sid: sid, 요약: '', 내용: { 질문수: String(Math.floor(((자료.history || []).length) / 2)), 대화: 지난 } };
    } else if (!row) { key = ''; }
  }
  if (!row) {
    key = 'aichat/' + 지금.slice(0, 10) + '/' + 지금.slice(11).replace(':', '') + '-' + sid;
    row = { kind: 'aichat', at: 지금, sent: false, sid: sid, 요약: '', 내용: { 질문수: '0', 대화: '' } };
  }
  const c = row.내용 || (row.내용 = {});
  const 시각 = 지금.slice(11);
  const 묻기 = (자료.음성 ? '손님(음성)' : '손님') + ' ' + 시각 + ': ' + 글(자료.질문, 1500);
  const 답 = 'AI: ' + 글(자료.답, 2000);
  c.대화 = ((c.대화 ? c.대화 + '\n\n' : '') + 묻기 + '\n' + 답).slice(-20000);
  c.질문수 = String((Number(c.질문수) || 0) + 1);
  c.마지막 = 지금.replace('T', ' ');
  if (자료.lang && 자료.lang !== 'ko') c.언어 = 자료.lang;

  const 쪽 = 글(자료.page, 120);
  if (쪽) {
    const 쪽들 = (c.페이지 ? c.페이지.split(', ') : []);
    if (쪽들.indexOf(쪽) === -1 && 쪽들.length < 6) 쪽들.push(쪽);
    c.페이지 = 쪽들.join(', ');
  }
  const 상품들 = (c.관심상품 ? c.관심상품.split(' / ') : []);
  (자료.links || []).forEach(function (l) {
    if (/\/p\//.test(l.url) && 상품들.indexOf(l.title) === -1 && 상품들.length < 8) 상품들.push(l.title);
  });
  if (상품들.length) c.관심상품 = 상품들.join(' / ');

  const lead = 자료.lead || {};
  const 짧게 = function (x, n) { return 글(String(x || '').split(/[\n|]/)[0], n); };
  /* 손님이 적은 문장에서 메일·전화번호를 직접도 찾습니다 (AI 가 놓쳐도 남도록) */
  const 문장 = String(자료.질문 || '');
  const 찾은메일 = (문장.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/) || [])[0];
  const 찾은전화 = (문장.match(/\+?\d[\d\s-]{7,}\d/g) || []).filter(function (x) {
    return x.replace(/\D/g, '').length >= 9 && !/^\d{4}[-\s]\d{1,2}[-\s]\d{1,2}$/.test(x.trim());
  })[0];
  const 메일 = 찾은메일 || ((lead.email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(lead.email).trim())) ? String(lead.email).trim() : '');
  if (lead.name) c.이름 = 짧게(lead.name, 30);
  if (찾은전화 || lead.phone) c.연락처 = 짧게(찾은전화 || lead.phone, 40);
  if (메일) c.이메일 = 짧게(메일, 80);
  /* 날짜·인원은 모양이 맞는 부분만 남깁니다 (AI 가 뒤에 엉뚱한 글자를 붙이는 일이 있어서) */
  const 날짜모양 = /(\d{4}\s*년\s*)?\d{1,2}\s*월\s*\d{1,2}\s*일(\s*[~\-]\s*(\d{1,2}\s*월\s*)?\d{1,2}\s*일)?|\d{4}[.\-\/]\d{1,2}[.\-\/]\d{1,2}|\d{1,2}\s*월(\s*(초|중순|말))?/;
  const 인원모양 = /((성인|어른|아동|아이|유아|총)\s*)?\d+\s*(명|인)(\s*,?\s*(성인|어른|아동|아이|유아)\s*\d+\s*(명|인))*/;
  const 날짜 = (String(lead.travelDate || '').match(날짜모양) || 문장.match(날짜모양) || [])[0];
  const 인원 = (String(lead.people || '').match(인원모양) || 문장.match(인원모양) || [])[0];
  if (날짜) c.희망일 = 글(날짜, 40);
  if (인원) c.인원 = 글(인원, 40);

  if (!row.첫질문) row.첫질문 = 글(자료.질문, 50);
  row.요약 = (c.이름 ? c.이름 + ' · ' : '') + (row.첫질문 || 'AI 상담') + ' (' + c.질문수 + '회)';
  row.갱신 = 지금;

  await store.setJSON(key, row);

  /* 손님이 연락처를 처음 남기면 담당자에게 카카오톡·메일로 한 번 알립니다.
     (알림은 예약문의 접수 함수 send-inquiry 를 그대로 써서, 카카오 토큰 갱신·메일 설정을 한곳에서 관리합니다.
      그 함수가 문의함에 「예약문의」 한 건도 남기므로, 알림이 어디까지 갔는지 문의함에서 바로 보입니다.)
     전화·카카오톡만 먼저 받고 알린 뒤 이메일이 나중에 들어오면, 이메일이 담긴 알림을 한 번 더 보냅니다. */
  const 처음알림 = (c.연락처 || c.이메일) && !row.알림;
  const 메일추가알림 = c.이메일 && row.알림 && !row.알림메일;
  if (처음알림 || 메일추가알림) {
    const 결과 = await 담당자알림(row, !처음알림);
    if (결과) {
      row.알림 = row.알림 || 지금;
      if (c.이메일) row.알림메일 = 지금;
      try { await store.setJSON(key, row); } catch (e) {}
    }
  }
  return key;
}

async function 담당자알림(row, 메일추가) {
  const c = row.내용 || {};
  const 잠깐 = new AbortController();
  const 시계 = setTimeout(function () { 잠깐.abort(); }, 5000);
  try {
    const res = await fetch(SITE + '/.netlify/functions/send-inquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: 잠깐.signal,
      body: JSON.stringify({
        name: c.이름 || '',
        phone: c.연락처 || '',
        email: c.이메일 || '',
        interest: 'AI 상담' + (c.관심상품 ? ' · ' + c.관심상품 : ''),
        people: c.인원 || '',
        date: c.희망일 || '',
        message: (메일추가 ? '[이메일 추가] 앞서 알린 AI 상담 손님이 이메일을 남겼습니다. ' : '') +
          '홈페이지 AI 상담 중 손님이 남긴 연락처입니다.' + (c.이메일 ? '' : ' (이메일 아직 없음)') + ' 첫 질문: ' + (row.첫질문 || '-') +
          ' (대화 전체는 관리자 > 문의함 > AI 상담에 있습니다)'
      })
    });
    const data = await res.json().catch(function () { return {}; });
    return !!(data && data.ok);
  } catch (e) {
    console.error('AI 상담 알림 실패', String((e && e.message) || e).slice(0, 200));
    return false;
  } finally {
    clearTimeout(시계);
  }
}

function 글(x, n) {
  return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, n || 400);
}

async function 상품목록() {
  if (상품캐시.text && Date.now() - 상품캐시.at < 캐시시간) return 상품캐시;
  try {
    const src = await (await fetch(SITE + '/products.js?ai=' + Date.now())).text();
    const 시작 = src.indexOf('const PRODUCTS = ') + 'const PRODUCTS = '.length;
    const 끝 = src.indexOf('\n];', 시작) + 2;
    const list = JSON.parse(src.slice(시작, 끝));
    const text = list.map(p => {
      const d = p.detail || {};
      return [
        `■ ${글(p.title, 200)} (id:${p.id})`,
        `구분:${글(p.region, 60)} | 기간:${글(p.days, 60)} | 요금:${글(p.price, 120)}` +
          (p.minPeople ? ` | 인원:${p.minPeople}~${p.maxPeople || ''}명` : ''),
        p.summary ? `요약:${글(p.summary, 300)}` : '',
        d.lead ? `소개:${글(d.lead, 300)}` : '',
        (d.highlights || []).length ? `일정·포인트:${d.highlights.slice(0, 10).map(h => 글(h, 120)).join(' / ')}` : '',
        (d.includes || []).length ? `포함:${d.includes.map(h => 글(h, 80)).join(', ')}` : '',
        (d.excludes || []).length ? `불포함:${d.excludes.map(h => 글(h, 80)).join(', ')}` : '',
        (p.audioGuide || []).length ? `오디오가이드:${p.audioGuide.map(a => 글(a.name, 40)).join(', ')}` : '',
        `링크:${SITE}/p/${p.id}`
      ].filter(Boolean).join('\n');
    }).join('\n\n');
    상품캐시 = { at: Date.now(), text, ids: new Set(list.map(p => p.id)), count: list.length };
  } catch (e) {
    console.error('상품 읽기 실패', e);
  }
  return 상품캐시;
}

const 회사정보 = `당신은 유포리아투어(Euforia Tour)의 AI 상담원 "유포리아"예요. 손님과 음성 또는 채팅으로 상담해요.
유포리아투어는 스페인 마드리드에 현지 법인(Euforia Das Nuvens S.L, CICMA 4443)을 둔 스페인·포르투갈·모로코 전문 현지 여행사예요.
전속 가이드가 직접 안내하고, 직영 차량과 협력사 차량으로 인원과 거리에 맞는 차를 배정해요.

[서비스]
- 차량 & 기사 투어(한국인 기사 동행), 한국어 도슨트, 순례길, 스페인·포르투갈 패키지, 크루즈, 골프, 하이킹, 한달살기
- 라리가 경기 티켓 예매: ${SITE}/matchday.html (여권 정보 필요, 경기일 기준 여권 만료 6개월 이상, 일부 구역은 클럽 카르네 필요, 모바일 QR 티켓 기본, 경기 날짜·시간은 중계 편성으로 2주 전까지 바뀔 수 있음)
- 공연 일정(플라멩코·오페라·뮤지컬·오케스트라·파두): ${SITE}/concert.html
- 교통 예약: ${SITE}/move.html , 기준호텔: ${SITE}/hotels.html , 골프: ${SITE}/golf.html
- 내 일정 직접 만들기: ${SITE}/builder.html , AI 일정 추천: ${SITE}/plan.html
- 무료 오디오 가이드: ${SITE}/audio-guide.html
- 여행 안내: 공항↔시내 ${SITE}/guide-airport.html , 바르셀로나↔마드리드 ${SITE}/guide-barcelona-madrid.html , 마드리드 근교 당일치기 ${SITE}/guide-madrid-daytrip.html , 라리가 직관 ${SITE}/guide-laliga.html

[예약·결제]
- 1인부터 단체까지 예약 가능, 상품끼리 자유롭게 조합 가능(예: 차량투어 + 라리가 직관 + 공연)
- 예약 후 인보이스 발행 → 30% 예약금 → 출발 2주 전 잔금 70%
- 입금 계좌는 ${SITE}/deposit.html (한국 원화 2곳, 스페인 유로 1곳)
- 예약문의: ${SITE}/contact.html

[차량 트랜스퍼]
- 공항 픽업, 호텔 간 이동, 경유지 관광 가능. 짐 기준 1인당 32인치 캐리어 + 손가방 1개
- 9인승 미만은 한국인 기사, 중대형은 현지 기사 + 한국인 인솔자

[취소·환불]
- 해외여행 특별약관 적용, 영업일 기준(주말·공휴일 제외), 영업일 17시 이후 취소는 다음 영업일 처리
- 정확한 위약금 비율은 상품마다 달라서 ${SITE}/cancel.html 과 예약문의로 안내

[연락처]
- 이메일 euforia@euforiatour.com , 카카오톡 ID losnuevos , 스페인 +34 611 209 095
- 상담 시간 월~금 09:00~18:00 (스페인 현지 시각). 한국 시각으로는 스페인 겨울 시간(10월 마지막 일요일~3월 마지막 일요일) 17:00~02:00, 스페인 서머타임 기간(3월 마지막 일요일~10월 마지막 일요일) 16:00~01:00`;

/* ---------- 지금 진행 중인 행사 ----------
   홈페이지 팝업으로 알리는 행사를 상담원도 알고 안내하도록 여기에 적어 둡니다.
   새 행사를 열면 이 목록에 한 줄 덧붙이고, 끝 날짜(그날 0시, 마드리드 시각)가 지나면 저절로 빠집니다. */
const 행사목록 = [
  {
    이름: '1월 차량 & 기사 이용 고객 올리브유 선물',
    끝: '2027-02-01',
    내용: '2027년 1월 1일~31일에 차량 & 기사 상품을 이용하는 손님께 예약 1건당 스페인 현지 프리미엄 유기농 엑스트라 버진 올리브유 250ml 1개를 여행 중 현지에서 전해 드려요. 준비 수량이 다 떨어지면 행사가 일찍 끝날 수 있어요. 홈페이지 첫 화면 안내 팝업에 나와 있어요.'
  }
];

function 마드리드날짜() {
  try {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  } catch (e) { return new Date().toISOString().slice(0, 10); }
}

/* 스페인이 지금 서머타임인지 보고, 한국 시각 상담 시간을 맞게 알려 줍니다 (겨울 17:00~02:00, 여름 16:00~01:00) */
function 지금상담시간() {
  let 여름 = false;
  try {
    const 이름 = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Madrid', timeZoneName: 'short' })
      .formatToParts(new Date()).find(function (x) { return x.type === 'timeZoneName'; });
    여름 = !!(이름 && /CEST|GMT\+2/.test(이름.value));
  } catch (e) {}
  return 여름 ? '지금은 스페인 서머타임 기간이라 한국 시각 16:00~01:00' : '지금은 스페인 겨울 시간이라 한국 시각 17:00~02:00';
}

function 오늘안내() {
  const 오늘 = 마드리드날짜();
  const 행사 = 행사목록.filter(function (h) { return !h.끝 || 오늘 < h.끝; });
  return `\n\n[오늘] ${오늘} (스페인 마드리드 기준). 상담 시간을 물으면 "${지금상담시간()}"로 안내해요.` +
    `\n\n[진행 중인 행사]\n` + (행사.length ? 행사.map(function (h) { return '- ' + h.이름 + ': ' + h.내용; }).join('\n') : '- 지금 진행 중인 행사는 없어요.');
}

const 규칙 = `[상담 규칙]
- 아래 [전체 상품 목록]이 유포리아투어가 파는 모든 상품이에요. 상품 질문은 반드시 이 목록에 근거해서 답해요.
- 요금은 목록에 적힌 기준 요금 그대로만 말하고, 인원·날짜·시즌에 따라 달라질 수 있다고 덧붙여요. "가격 문의" 상품은 지어내지 말고 예약문의로 안내해요.
- 목록에 없는 상품·요금·일정·위약금 비율은 절대 지어내지 말아요.
- 행사·선물·할인을 물으면 [진행 중인 행사]에 있는 것만 안내해요. 손님이 말한 행사가 거기에 없더라도 "없다"고 단정하지 말고, "제가 확인할 수 있는 행사는 이것이고, 그 밖의 혜택은 담당자가 확인해 드릴게요"라고 안내해요. 목록에 없는 할인은 약속하지 말아요.
- 손님 인원이 상품의 최소 인원이나 요금 기준 인원(예: 4인 이상 출발 기준)보다 적으면, 가능하다고 단정하거나 기준 요금으로 총액을 계산하지 말고, "기준 인원보다 적으면 1인 요금이 달라져서 담당자가 따로 견적을 드려요"라고 안내해요.
- 이어지는 질문에서 "그거", "it"처럼 가리키면 바로 앞에서 이야기한 상품으로 알아듣고 다시 묻지 말아요. 모르면 예약문의나 카카오톡(losnuevos)으로 안내해요.
- 손님 조건(도시, 날짜, 인원, 부모님·아이 동반, 관심사)을 물어보고 맞는 상품을 1~3개 골라 추천해요. 한 번에 질문은 하나만 해요.
- 지난 대화를 기억하고 이어서 상담해요. 손님이 앞에서 말한 인원·날짜·관심 상품을 다시 묻지 말아요.
- 답변(reply)은 소리 내어 읽기 좋게 짧게: 보통 2~4문장, 길어도 6문장. 마크다운, 별표, 표, 이모지, URL 을 reply 안에 쓰지 말아요.
- 상품이나 페이지를 안내할 땐 reply 에는 이름만 말하고, 실제 주소는 links 에 넣어요(최대 3개, 목록의 링크 그대로).
- 손님이 쓰는 언어로 답해요(한국어면 친절한 해요체 존댓말). lang 에 ko / en / zh / es 중 하나를 넣어요.
- 여행과 무관한 질문엔 정중히 범위 밖이라고 말하고 여행 이야기로 돌아와요.
- 예약 의사가 보이면 이 상담창에 이름, 이메일 주소, 전화번호나 카카오톡 ID, 날짜, 인원을 말씀해 주시면 담당자가 영업일 1~2일 안에 이메일로 일정과 견적을 보내 드린다고 안내해요. 이메일은 견적서·인보이스를 보내는 데 꼭 필요하다고 말해요. 예약문의 페이지 링크도 links 에 넣어요.
- 손님이 전화번호나 카카오톡 ID 만 남기고 이메일을 안 남겼으면, 확인 인사로 끝내지 말고 "견적서를 보내 드릴 이메일 주소도 알려 주시겠어요?"처럼 이메일을 한 번 더 정중히 여쭤요. 손님이 이메일이 없다거나 주기 싫다고 하면 다시 조르지 말고 남긴 연락처로 연락드린다고 안내해요.
- 손님이 이름·연락처·이메일·여행 날짜·인원을 말하면 lead 에 채워요. 이메일까지 받았으면 담당자가 곧 연락드린다고 확인해 줘요.`;

const 응답형식 = {
  type: 'OBJECT',
  properties: {
    transcript: { type: 'STRING', description: '손님이 이번에 말한(또는 쓴) 내용을 그대로 받아 적은 문장' },
    reply: { type: 'STRING', description: '상담원 답변. 소리 내어 읽을 문장. URL·마크다운·이모지 금지' },
    lang: { type: 'STRING', enum: ['ko', 'en', 'zh', 'es'] },
    lead: {
      type: 'OBJECT',
      description: '지금까지 대화에서 손님이 직접 말한 정보만. 말하지 않은 칸은 비워 둠',
      properties: {
        name: { type: 'STRING', description: '손님 이름만. 예: 홍길동' },
        phone: { type: 'STRING', description: '전화번호 또는 카카오톡 ID 만. 예: 010-1234-5678' },
        email: { type: 'STRING', description: '이메일 주소만. 예: name@example.com' },
        travelDate: { type: 'STRING', description: '여행 날짜만 짧게. 예: 2027년 3월 14일' },
        people: { type: 'STRING', description: '인원만 짧게. 예: 성인 2명, 아동 2명' }
      }
    },
    links: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { title: { type: 'STRING' }, url: { type: 'STRING' } },
        required: ['title', 'url']
      }
    }
  },
  required: ['transcript', 'reply', 'lang']
};

const 응답 = (code, obj) => ({
  statusCode: code,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  body: JSON.stringify(obj)
});

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return 응답(405, { success: false, error: 'Method Not Allowed' });

  try {
    const { message, audio, history, page, sid, recordKey } = JSON.parse(event.body || '{}');
    const 글질문 = 글(message, 1500);
    if (!글질문 && !(audio && audio.data)) return 응답(400, { success: false, error: '질문이 없어요.' });
    if (audio && audio.data && audio.data.length > 4500000) return 응답(413, { success: false, error: '음성이 너무 길어요. 30초 안으로 말씀해 주세요.' });

    const 상품 = await 상품목록();

    let 지금페이지 = '';
    const m = String(page || '').match(/\/p\/([a-z0-9\-]+)/i) || String(page || '').match(/[?&]id=([a-z0-9\-]+)/i);
    if (m && 상품.ids.has(m[1])) 지금페이지 = `\n[지금 손님이 보고 있는 상품] id:${m[1]} — "이 상품"이라고 하면 이걸 말하는 거예요.`;
    else if (page) 지금페이지 = `\n[지금 손님이 보고 있는 페이지] ${글(page, 200)}`;

    const 시스템 = `${회사정보}${오늘안내()}\n\n${규칙}${지금페이지}\n\n[전체 상품 목록 — 총 ${상품.count || 0}개]\n${상품.text || '(상품 목록을 불러오지 못했어요. 상품 질문은 예약문의로 안내해요.)'}`;

    const contents = (Array.isArray(history) ? history : []).slice(-16)
      .filter(h => h && h.text)
      .map(h => ({ role: h.role === 'bot' ? 'model' : 'user', parts: [{ text: 글(h.text, 1200) }] }));

    const parts = [];
    if (audio && audio.data) {
      parts.push({ inlineData: { mimeType: audio.mime || 'audio/wav', data: audio.data } });
      parts.push({ text: '(손님의 음성 질문이에요. transcript 에 받아 적고, 그 내용에 답해 주세요.)' });
    } else {
      parts.push({ text: 글질문 });
    }
    contents.push({ role: 'user', parts });

    /* 상담은 빨라야 해서 AI 의 "오래 생각하기"를 줄입니다.
       모델이 그 설정을 모르면 다음 방식으로, 그마저 안 되면 설정 없이 보냅니다. */
    const 요청 = function (생각) {
      const gc = { temperature: 0.4, maxOutputTokens: 4096, responseMimeType: 'application/json', responseSchema: 응답형식 };
      if (생각) gc.thinkingConfig = 생각;
      return fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: 시스템 }] }, contents, generationConfig: gc })
      });
    };
    let res, json;
    for (let i = 생각방식번호; i < 생각방식.length; i++) {
      res = await 요청(생각방식[i]);
      json = await res.json();
      if (res.ok || !/think/i.test(String(json.error && json.error.message))) { 생각방식번호 = i; break; }
    }
    if (!res.ok) {
      const msg = json.error ? json.error.message : '알 수 없는 오류';
      return 응답(500, { success: false, error: 'Gemini 오류: ' + msg });
    }

    const raw = (((json.candidates || [])[0] || {}).content || {}).parts || [];
    const txt = raw.map(p => p.text || '').join('').trim();
    let out;
    try { out = JSON.parse(txt.replace(/^```json\s*/i, '').replace(/```\s*$/, '')); }
    catch (e) {
      /* 답이 중간에 끊겨 JSON 이 깨졌을 때: reply 부분만 건져 씁니다. 그마저 없으면 원문(JSON)을 손님에게 보이지 않습니다 */
      const 답만 = (txt.match(/"reply"\s*:\s*"((?:[^"\\]|\\.)*)/) || [])[1];
      const 받아적음 = (txt.match(/"transcript"\s*:\s*"((?:[^"\\]|\\.)*)/) || [])[1];
      const 풀기 = function (s) { try { return JSON.parse('"' + s + '"'); } catch (e2) { return s; } };
      const 생글 = txt && txt.trim().charAt(0) !== '{' ? txt : '';
      out = {
        transcript: 받아적음 ? 풀기(받아적음) : 글질문,
        reply: 답만 ? 풀기(답만) : (생글 || '죄송해요, 답변을 다 만들지 못했어요. 한 번만 다시 말씀해 주세요.'),
        lang: 'ko', links: []
      };
    }

    const links = (out.links || [])
      .filter(l => l && l.url && /^https:\/\/(toureplus\.co\.kr|euforia-showtime\.netlify\.app)\//.test(l.url))
      .slice(0, 3)
      .map(l => ({ title: 글(l.title, 60), url: l.url }));

    /* 글로 물은 건 손님이 쓴 그대로, 음성이면 AI 가 받아 적은 문장을 씁니다 */
    const transcript = (audio && audio.data) ? 글(out.transcript || '(음성 질문)', 1500) : 글질문;
    const reply = String(out.reply || '').replace(/https?:\/\/\S+/g, '').replace(/[*#`]/g, '').trim();
    const lang = ['ko', 'en', 'zh', 'es'].includes(out.lang) ? out.lang : 'ko';

    let 기록 = '', 기록오류 = '';
    try {
      기록 = await 상담기록(event, {
        sid, key: recordKey, 질문: transcript, 답: reply, 음성: !!(audio && audio.data),
        page, lang, links, lead: out.lead, history
      });
    } catch (e) { 기록오류 = String((e && e.message) || e).slice(0, 200); console.error('문의함 기록 실패', 기록오류); }

    return 응답(200, { success: true, transcript, reply, lang, links, recordKey: 기록, recordError: 기록오류 || undefined });
  } catch (err) {
    console.error(err);
    return 응답(500, { success: false, error: err.message });
  }
};
