/* ============================================================
   라리가 경기 일정 — 검색엔진용 미리 채우기 (Netlify Edge Function)
   (2026-12-04)

   왜 필요한가요?
     matchday.html 의 경기 목록·달력은 스크립트가 화면에 그립니다.
     그래서 쪽 원본에는 「예매 가능 경기 0 · 조건에 맞는 경기가 없어요」만
     들어 있어, 구글이 스크립트를 돌리기 전 화면을 보면
     "일정이 비어 있는 일정 쪽"이 됩니다.

   하는 일
     1) matchday.html 을 내보낼 때, 쪽 안의 MATCHES 배열(update-matches 가
        매주 자동으로 고치는 그 배열)에서 오늘 이후 경기 12개를 골라
     2) <!--MATCH-PREFILL--> 자리에 「다가오는 라리가 주요 경기」 목록을
        글자로 넣고 (현지 시각 + 한국 시각)
     3) 같은 경기를 SportsEvent 구조화 데이터로 <head> 에 넣습니다.
        (쪽 안 스크립트는 이 자료가 있으면 같은 것을 또 만들지 않습니다)
     4) 히어로의 「예매 가능 경기」 숫자도 실제 숫자로 바꿉니다.

   경기 데이터를 손으로 고칠 일은 없습니다. 지난 경기는 요청할 때마다
   저절로 빠집니다. 무슨 문제가 생겨도 원래 쪽을 그대로 내보냅니다.
============================================================ */

const 자리표 = '<!--MATCH-PREFILL-->';
const 도시이름 = { madrid: '마드리드', barcelona: '바르셀로나', sevilla: '세비야' };
const 요일 = ['일', '월', '화', '수', '목', '금', '토'];
const 보여줄수 = 12;

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function 마드리드오늘() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

/* 그날 마드리드의 UTC 차이(분) — 겨울 +60, 서머타임 +120 */
function 마드리드차이(날) {
  try {
    const t = new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Madrid', timeZoneName: 'shortOffset' })
      .formatToParts(new Date(날 + 'T12:00:00Z')).find((x) => x.type === 'timeZoneName').value;
    const m = t.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
    if (m) return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] || 0));
  } catch (e) { /* 아래 어림값으로 */ }
  const mo = Number(날.slice(5, 7));
  return (mo >= 4 && mo <= 10) ? 120 : 60;
}

function 날짜글(y, mo, d, dow) { return `${mo}월 ${d}일 (${요일[dow]})`; }

function 경기읽기(html) {
  const 배열 = html.match(/const MATCHES = \[([\s\S]*?)\];/);
  if (!배열) return [];
  const 덩어리 = 배열[1].match(/\{[^}]*\}/g) || [];
  const 꺼내기 = (b, k) => { const m = b.match(new RegExp(k + ":\\s*'([^']*)'")); return m ? m[1] : ''; };
  return 덩어리.map((b) => ({
    id: 꺼내기(b, 'id'), date: 꺼내기(b, 'date'), time: 꺼내기(b, 'time'), round: 꺼내기(b, 'round'),
    venue: 꺼내기(b, 'venue'), home: 꺼내기(b, 'home'), away: 꺼내기(b, 'away'),
  })).filter((m) => /^\d{4}-\d{2}-\d{2}$/.test(m.date) && m.home && m.away);
}

function 구장읽기(html) {
  const 표 = {};
  const 덩어리 = html.match(/const VENUES = \{([\s\S]*?)\n\};/);
  if (!덩어리) return 표;
  const re = /(\w+):\s*\{\s*name:'([^']*)',\s*city:'(\w+)'([^\n]*(?:\n(?!\s*\w+:\s*\{)[^\n]*)*)/g;
  let m;
  while ((m = re.exec(덩어리[1]))) {
    const 따로 = (m[4] || '').match(/cityName:'([^']*)'/);
    표[m[1]] = { name: m[2], city: 따로 ? 따로[1] : (도시이름[m[3]] || '') };
  }
  return 표;
}

function 꾸미기(경기들, 구장) {
  const 줄 = [];
  const 자료 = [];
  for (const m of 경기들) {
    const v = 구장[m.venue] || {};
    const [y, mo, d] = m.date.split('-').map(Number);
    const 요일수 = new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
    const 시각있음 = /^\d{1,2}:\d{2}$/.test(m.time);
    const 대진 = `${m.home} – ${m.away}`;
    const 곳 = [v.name, v.city].filter(Boolean).join(' · ');
    let 현지 = 날짜글(y, mo, d, 요일수) + ' ' + (시각있음 ? m.time : '시간 미정');
    let 한국 = '시간 확정 후 안내';
    let 시작 = m.date;
    let 끝 = m.date;
    if (시각있음) {
      const [hh, mm] = m.time.split(':').map(Number);
      const 차 = 마드리드차이(m.date);
      const utc = Date.UTC(y, mo - 1, d, hh, mm) - 차 * 60000;
      const k = new Date(utc + 9 * 3600000);
      한국 = 날짜글(k.getUTCFullYear(), k.getUTCMonth() + 1, k.getUTCDate(), k.getUTCDay()) + ' ' +
        String(k.getUTCHours()).padStart(2, '0') + ':' + String(k.getUTCMinutes()).padStart(2, '0');
      const 부호 = 차 >= 0 ? '+' : '-';
      시작 = `${m.date}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00${부호}${String(Math.floor(Math.abs(차) / 60)).padStart(2, '0')}:${String(Math.abs(차) % 60).padStart(2, '0')}`;
      /* 경기 끝 시각 — 킥오프 + 2시간으로 적습니다 (구글 이벤트 권장 항목) */
      const e = new Date(utc + 2 * 3600000 + 차 * 60000);
      끝 = `${e.getUTCFullYear()}-${String(e.getUTCMonth() + 1).padStart(2, '0')}-${String(e.getUTCDate()).padStart(2, '0')}T` +
        `${String(e.getUTCHours()).padStart(2, '0')}:${String(e.getUTCMinutes()).padStart(2, '0')}:00${부호}${String(Math.floor(Math.abs(차) / 60)).padStart(2, '0')}:${String(Math.abs(차) % 60).padStart(2, '0')}`;
    }
    줄.push(
      `<li><time datetime="${esc(시작)}"><span class="mp-l">현지</span> ${esc(현지)}</time>` +
      `<span class="mp-kst"><span class="mp-l">한국</span> ${esc(한국)}</span>` +
      `<b>${esc(대진)}</b><span class="mp-at">${esc(곳)}${m.round ? ' · ' + esc(m.round) : ''}</span></li>`
    );
    const 이름 = `${m.home} vs ${m.away} — 라리가${m.round ? ' ' + m.round : ''}`;
    const g = {
      '@context': 'https://schema.org',
      '@type': 'SportsEvent',
      name: 이름,
      description: `${이름} · ${v.name || ''} — 유포리아투어에서 한국어로 티켓 예매를 도와드립니다.`,
      startDate: 시작,
      endDate: 끝,
      eventStatus: 'https://schema.org/EventScheduled',
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      sport: 'Soccer',
      image: ['https://toureplus.co.kr/card-stadium.jpg'],
      url: 'https://toureplus.co.kr/matchday.html#' + encodeURIComponent(m.id || ''),
      homeTeam: { '@type': 'SportsTeam', name: m.home },
      awayTeam: { '@type': 'SportsTeam', name: m.away },
      competitor: [{ '@type': 'SportsTeam', name: m.home }, { '@type': 'SportsTeam', name: m.away }],
      /* 구글 이벤트 권장 항목 (2026-12): 화면 쪽 스크립트와 같게 맞춤 */
      performer: [{ '@type': 'SportsTeam', name: m.home }, { '@type': 'SportsTeam', name: m.away }],
      location: { '@type': 'Place', name: v.name || '라리가 경기장', address: { '@type': 'PostalAddress', addressLocality: v.city || undefined, addressCountry: 'ES' } },
      organizer: { '@type': 'SportsOrganization', name: 'LaLiga', url: 'https://www.laliga.com' },
    };
    자료.push(g);
  }
  const 블록 =
    `<section class="mp-box" id="upcoming-fixtures" aria-labelledby="mpTitle"><div class="mp-in">` +
    `<h2 id="mpTitle">다가오는 라리가 주요 경기</h2>` +
    `<p class="mp-sub">현지(스페인) 시각과 한국 시각을 함께 적었습니다. 경기 시간은 중계 편성에 따라 바뀔 수 있어요.</p>` +
    `<ol class="mp-list">${줄.join('')}</ol>` +
    `<a class="mp-more" href="#browse">좌석·가격 보고 예매하기</a>` +
    `</div></section>`;
  const 구조 = `<script type="application/ld+json" id="mp-ld">${JSON.stringify(자료).replace(/</g, '\\u003c')}</script>`;
  return { 블록, 구조 };
}

export default async (request, context) => {
  const 원래 = await context.next();
  let html = null;
  try {
    const 종류 = 원래.headers.get('content-type') || '';
    if (원래.status !== 200 || !종류.includes('text/html')) return 원래;
    html = await 원래.text();
    const 그대로 = () => new Response(html, { status: 원래.status, headers: 원래.headers });
    if (!html.includes(자리표)) return 그대로();

    const 오늘 = 마드리드오늘();
    const 앞으로 = 경기읽기(html)
      .filter((m) => m.date >= 오늘)
      .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
    if (!앞으로.length) return 그대로();

    const { 블록, 구조 } = 꾸미기(앞으로.slice(0, 보여줄수), 구장읽기(html));
    let 새것 = html.replace(자리표, 블록).replace('</head>', 구조 + '\n</head>');
    새것 = 새것.replace(/(<div class="num" id="statMatches">)0(<\/div>)/, `$1${앞으로.length}$2`);

    const 머리 = new Headers(원래.headers);
    머리.delete('content-length');
    return new Response(새것, { status: 200, headers: 머리 });
  } catch (e) {
    /* 본문을 이미 읽었으면 읽은 그대로, 아니면 원래 응답을 내보냅니다 */
    return html !== null ? new Response(html, { status: 원래.status, headers: 원래.headers }) : 원래;
  }
};

export const config = { path: ['/matchday', '/matchday.html'] };
