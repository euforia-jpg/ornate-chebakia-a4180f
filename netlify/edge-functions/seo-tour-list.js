/* ============================================================
   검색 로봇용 상품 목록 (Netlify Edge Function) — 2026-12-12
   하는 일
     첫 화면(/)과 대표 여행상품(/tours) 의 상품 카드 칸
     (<div class="tour-grid" id="tourGrid">) 은 원래 비어 있고,
     손님 브라우저에서 자바스크립트가 카드를 그립니다.
     자바스크립트를 잘 돌리지 않는 검색 로봇(네이버 등)은 이 칸을
     빈 칸으로 봐서, 이 함수가 그 안에 상품 링크 목록을
     <noscript> 로 미리 넣어 줍니다.
   손님 화면
     <noscript> 는 자바스크립트가 켜진 브라우저에서는 보이지 않고,
     카드가 그려질 때 칸 내용이 통째로 바뀌므로 화면은 지금과 똑같습니다.
   상품을 더하거나 빼도?
     products.js 를 그때그때 읽어 만들어서 따로 고칠 것이 없습니다(10분 캐시).
   무슨 문제가 생겨도 원래 쪽을 그대로 내보냅니다.
============================================================ */
const 칸 = '<div class="tour-grid" id="tourGrid"></div>';
const 캐시시간 = 10 * 60 * 1000;
let 캐시 = { at: 0, html: '' };

function 안전(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function 글만(s, n) {
  const t = String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return n && t.length > n ? t.slice(0, n - 1) + '…' : t;
}

async function 목록만들기(주소) {
  if (캐시.html && Date.now() - 캐시.at < 캐시시간) return 캐시.html;
  const 응답 = await fetch(new URL('/products.js', 주소).toString());
  if (!응답.ok) return '';
  const src = await 응답.text();
  const 표 = 'const PRODUCTS = ';
  const 시작 = src.indexOf(표);
  if (시작 < 0) return '';
  const 끝 = src.indexOf('\n];', 시작);
  if (끝 < 0) return '';
  const list = JSON.parse(src.slice(시작 + 표.length, 끝 + 2));
  const 줄 = list.filter(p => p && p.id && p.title).map(p => {
    const 링크 = p.link || ('/p/' + encodeURIComponent(p.id));
    const 덧 = [p.region, p.days].filter(Boolean).map(x => 글만(x)).join(' · ');
    const 요약 = 글만(p.summary, 120);
    return '<li><a href="' + 안전(링크) + '">' + 안전(글만(p.title)) + '</a>' +
      (덧 ? ' · ' + 안전(덧) : '') + (요약 ? '<br>' + 안전(요약) : '') + '</li>';
  });
  if (!줄.length) return '';
  const html = '<noscript><ul class="seo-tour-list">' + 줄.join('') + '</ul></noscript>';
  캐시 = { at: Date.now(), html };
  return html;
}

export default async (request, context) => {
  const 원래 = await context.next();
  let html = null;
  try {
    const 종류 = 원래.headers.get('content-type') || '';
    if (원래.status !== 200 || !종류.includes('text/html')) return 원래;
    html = await 원래.text();
    const 그대로 = () => new Response(html, { status: 원래.status, headers: 원래.headers });
    if (!html.includes(칸)) return 그대로();
    const 목록 = await 목록만들기(request.url);
    if (!목록) return 그대로();
    const 새것 = html.replace(칸, '<div class="tour-grid" id="tourGrid">' + 목록 + '</div>');
    const 머리 = new Headers(원래.headers);
    머리.delete('content-length');
    return new Response(새것, { status: 200, headers: 머리 });
  } catch (e) {
    return html !== null ? new Response(html, { status: 원래.status, headers: 원래.headers }) : 원래;
  }
};

export const config = {
  path: ['/', '/index.html', '/tours', '/tours.html']
};
