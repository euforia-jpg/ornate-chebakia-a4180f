/* ============================================================
   네이버 예약 바로가기 버튼 (Netlify Edge Function)
   (2026-12-08)

   하는 일
     모든 HTML 쪽의 </body> 바로 앞에 "네이버 예약" 버튼을 넣습니다.
     버튼은 화면 왼쪽 아래에 떠 있고, 누르면 네이버 예약
     (스마트플레이스 "유포리아투어 스페인 현지투어 예약")으로 이동합니다.
     오른쪽 아래 상담 버튼과 겹치지 않게 왼쪽에 둡니다.
     예약 주소를 바꾸려면 아래 예약주소 한 줄만 고치면 됩니다.
     무슨 문제가 생겨도 원래 쪽을 그대로 내보냅니다.
============================================================ */

const 예약주소 = 'https://m.booking.naver.com/booking/5/bizes/1799939';
const 표시 = 'naver-booking-fab';

const 조각 = String.raw`
<!-- 네이버 예약 바로가기 — netlify/edge-functions/naver-booking.js 가 넣습니다 -->
<style id="${표시}-css">
#${표시}{position:fixed;left:20px;bottom:20px;z-index:290;display:flex;align-items:center;gap:8px;
  padding:0 16px 0 6px;height:48px;border-radius:24px;background:#03C75A;color:#fff;text-decoration:none;
  font:700 14px/1 -apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Noto Sans KR',sans-serif;
  box-shadow:0 8px 24px -8px rgba(3,199,90,.6);letter-spacing:-.2px}
#${표시}:hover{background:#02b351}
#${표시} .nb-n{width:36px;height:36px;border-radius:50%;background:#fff;color:#03C75A;display:flex;
  align-items:center;justify-content:center;font:900 18px/1 Arial,sans-serif}
#${표시} .nb-sub{display:block;font-weight:500;font-size:11px;opacity:.9;margin-top:3px}
@media (max-width:480px){#${표시}{left:12px;bottom:76px;height:44px;font-size:13px}#${표시} .nb-sub{display:none}}
@media print{#${표시}{display:none}}
</style>
<a id="${표시}" href="${예약주소}" target="_blank" rel="noopener" aria-label="네이버 예약으로 예약 신청하기">
  <span class="nb-n">N</span>
  <span>네이버 예약<span class="nb-sub">스마트플레이스에서 예약 신청</span></span>
</a>
`;

export default async (request, context) => {
  const 원래 = await context.next();
  let html = null;
  try {
    const 종류 = 원래.headers.get('content-type') || '';
    if (원래.status !== 200 || !종류.includes('text/html')) return 원래;
    html = await 원래.text();
    const 그대로 = () => new Response(html, { status: 원래.status, headers: 원래.headers });
    if (html.includes('id="' + 표시 + '"') || !html.includes('</body>')) return 그대로();

    const i = html.lastIndexOf('</body>');
    const 새것 = html.slice(0, i) + 조각 + html.slice(i);
    const 머리 = new Headers(원래.headers);
    머리.delete('content-length');
    return new Response(새것, { status: 200, headers: 머리 });
  } catch (e) {
    return html !== null ? new Response(html, { status: 원래.status, headers: 원래.headers }) : 원래;
  }
};

export const config = {
  path: '/*',
  excludedPath: [
    '/admin', '/admin.html', '/audio-admin.html', '/my', '/my.html',
    '/llms.txt', '/llms-full.txt', '/products.json', '/openapi.json', '/mcp',
    '/api/*', '/.netlify/*', '/sitemap.xml', '/rss.xml', '/robots.txt',
    '/*.js', '/*.css', '/*.json', '/*.png', '/*.jpg', '/*.jpeg', '/*.webp', '/*.svg', '/*.ico', '/*.pdf', '/*.mp3'
  ]
};
