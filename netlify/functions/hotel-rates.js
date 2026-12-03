/*
  ===========================================================
  호텔 실시간 요금 (Restel / Keytel)
  -----------------------------------------------------------
  hotels.html 의 「예약 요청」 창에 있는 「이 날짜 요금 보기」가 부릅니다.

  ★ 지금 상태 ★
  Restel 접속 계정이 아직 없어서, 이 함수는 항상
  { enabled:false } 를 돌려줍니다. 그래서 손님 화면에는
  실시간 요금 칸이 보이지 않고, 예약 요청은 예전과 똑같이 갑니다.

  ★ 켜는 방법 (계정을 받은 뒤) ★
  1. Netlify → Site configuration → Environment variables 에
       RESTEL_URL       (Restel 이 알려 주는 접속 주소)
       RESTEL_CODIGO    (codigousu)
       RESTEL_CLAVE     (clausu)
       RESTEL_AFILIA    (afiliacio)
       RESTEL_SECACC    (secacc)
     를 넣습니다.
  2. 아래 restelAvailability() 안의 요청·응답 부분을
     Restel 문서(wiki.restelhotels.com)의 공급 가능 요금 서비스 형식에 맞춰 채웁니다.
     (문서는 계정이 있어야 열리는 부분이 있어, 지금은 비워 두었습니다)
  3. hotels.html 의 HOTELS 목록에서 요금을 보여 줄 호텔에
     "rc":"Restel 호텔 코드" 를 넣습니다. rc 가 없는 호텔은 요금 칸이 안 보입니다.
  4. 다 되면 READY = true 로 바꿉니다.

  ★ 화면 확인용 예시 ★
  hotels.html?rates=demo 로 열면 demo=1 로 부르고,
  아래 예시 객실을 돌려줍니다. 손님 화면(주소에 ?rates=demo 가 없을 때)에는 안 나옵니다.

  ★ 요금 규칙 ★
  공개 홈페이지이므로 손님에게 보이는 요금은
  호텔 기준 판매가(PVP)보다 낮으면 안 됩니다 (Restel 조건).
  applyPrice() 에서 마진을 붙이고, PVP 값이 오면 그 아래로 내려가지 않게 합니다.
  -----------------------------------------------------------
  돌려주는 값
    { enabled:false }
    { enabled:true, rooms:[ { name, board, perNight, total, refundable, cancel } ] }
  ===========================================================
*/

const READY = false;      // Restel 연결을 끝내면 true 로
const MARGIN = 1.0;       // 손님 요금 = 원가 × MARGIN (확정되면 바꾸기)

function json(code, body, cache) {
  return {
    statusCode: code,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cache || 'no-store'
    },
    body: JSON.stringify(body)
  };
}

function hasKeys() {
  const e = process.env;
  return !!(e.RESTEL_URL && e.RESTEL_CODIGO && e.RESTEL_CLAVE && e.RESTEL_AFILIA && e.RESTEL_SECACC);
}

function nightsBetween(a, b) {
  const d = (new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5;
  return Math.round(d);
}

function round2(n) { return Math.round(n * 100) / 100; }

// 원가 → 손님 요금 (PVP 아래로는 내려가지 않게)
function applyPrice(net, pvp) {
  let price = net * MARGIN;
  if (pvp && price < pvp) price = pvp;
  return round2(price);
}

// ---- 화면 확인용 예시 (실제 요금 아님) ----
function demoRooms(n, rooms) {
  const base = [
    { name: '더블 또는 트윈룸', board: '조식 포함', net: 118, refundable: true, cancel: '도착 3일 전까지 무료 취소' },
    { name: '더블 또는 트윈룸', board: '객실만', net: 96, refundable: false, cancel: '환불 불가 요금' },
    { name: '슈피리어룸', board: '조식 포함', net: 142, refundable: true, cancel: '도착 7일 전까지 무료 취소' }
  ];
  return base.map(r => ({
    name: r.name, board: r.board, refundable: r.refundable, cancel: r.cancel,
    perNight: r.net,
    total: round2(r.net * n * rooms)
  }));
}

// ---- Restel 공급 가능 요금 조회 (계정 받은 뒤 채우기) ----
async function restelAvailability(/* { code, checkIn, checkOut, adults, children, rooms } */) {
  // 여기에 Restel XML 요청을 만들어 process.env.RESTEL_URL 로 보내고,
  // 응답에서 객실마다 이름·식사·원가·PVP·취소 조건을 꺼내
  // [{ name, board, net, pvp, refundable, cancel }] 로 돌려줍니다.
  throw new Error('Restel 요청 형식이 아직 들어가지 않았습니다');
}

exports.handler = async function (event) {
  const q = event.queryStringParameters || {};
  const live = READY && hasKeys();

  if (q.ping) return json(200, { enabled: live }, 'public, max-age=300');

  const checkIn = String(q.in || ''), checkOut = String(q.out || '');
  const okDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s);
  const n = okDate(checkIn) && okDate(checkOut) ? nightsBetween(checkIn, checkOut) : 0;
  const rooms = Math.min(60, Math.max(1, parseInt(q.rooms, 10) || 1));
  const adults = Math.min(120, Math.max(1, parseInt(q.ad, 10) || 1));
  const children = Math.min(60, Math.max(0, parseInt(q.ch, 10) || 0));
  if (n < 1 || n > 30) return json(400, { enabled: live, error: 'dates' });

  if (q.demo) return json(200, { enabled: true, demo: true, rooms: demoRooms(n, rooms) });

  if (!live) return json(200, { enabled: false });

  const code = String(q.code || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 20);
  if (!code) return json(400, { enabled: true, error: 'code' });

  try {
    const list = await restelAvailability({ code, checkIn, checkOut, adults, children, rooms });
    const out = list.map(r => {
      const perNight = applyPrice(r.net, r.pvp);
      return {
        name: r.name, board: r.board, refundable: !!r.refundable, cancel: r.cancel || '',
        perNight, total: round2(perNight * n * rooms)
      };
    }).sort((a, b) => a.perNight - b.perNight);
    return json(200, { enabled: true, rooms: out }, 'public, max-age=300');
  } catch (e) {
    console.error('hotel-rates', e && e.message);
    return json(200, { enabled: false });
  }
};
