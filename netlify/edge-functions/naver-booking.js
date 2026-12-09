/* ============================================================
   네이버 예약 바로가기 버튼 (Netlify Edge Function)
   (2026-12-08)

   하는 일
     모든 HTML 쪽의 </body> 바로 앞에 "네이버 예약" 버튼을 넣습니다.
     버튼은 화면 왼쪽 아래에 떠 있고, 누르면 네이버 예약
     (스마트플레이스 "유포리아투어 스페인 현지투어 예약")으로 이동합니다.
     오른쪽 아래 상담 버튼과 겹치지 않게 왼쪽에 둡니다.
     예약 주소를 바꾸려면 아래 예약주소 한 줄만 고치면 됩니다.
     네이버예약열림 이 false 면 "준비 중" 안내 창도 함께 넣습니다.
     무슨 문제가 생겨도 원래 쪽을 그대로 내보냅니다.
============================================================ */

const 예약주소 = 'https://m.booking.naver.com/booking/5/bizes/1799939';

/* 네이버 검수가 끝나 예약 화면이 공개되면 true 로 바꾸세요.
   false 인 동안에는 네이버 예약 단추(떠 있는 단추·상품 카드·상세 타일)를
   누르면 네이버로 넘어가지 않고 "준비 중" 안내 창을 띄웁니다. (2026-12-08) */
const 네이버예약열림 = false;
const 표시 = 'naver-booking-fab';

/* 떠 있는 단추 문구 — 열림 여부에 따라 자동으로 바뀝니다 (2026-12-09) */
const 단추글 = 네이버예약열림 ? '네이버 예약' : '네이버 예약 준비중';
const 단추작은글 = 네이버예약열림 ? '스마트플레이스에서 예약 신청' : '곧 오픈 · 지금은 문의로 예약';
const 단추설명 = 네이버예약열림 ? '네이버 예약으로 예약 신청하기' : '네이버 예약 준비중';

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
<a id="${표시}" href="${예약주소}" target="_blank" rel="noopener" aria-label="${단추설명}">
  <span class="nb-n">N</span>
  <span>${단추글}<span class="nb-sub">${단추작은글}</span></span>
</a>
`;

const 준비중조각 = String.raw`
<style id="${표시}-soon-css">
#nb-soon{position:fixed;inset:0;z-index:2147483000;display:none;align-items:center;justify-content:center;
  background:rgba(20,28,36,.45);padding:20px}
#nb-soon.on{display:flex}
#nb-soon .bx{background:#fff;border-radius:18px;max-width:340px;width:100%;padding:26px 22px 18px;text-align:center;
  box-shadow:0 20px 50px -20px rgba(0,0,0,.45);font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Noto Sans KR',sans-serif}
#nb-soon .ic{width:52px;height:52px;margin:0 auto 12px;border-radius:14px;background:#03C75A;color:#fff;display:flex;
  align-items:center;justify-content:center;font:900 26px/1 Arial,sans-serif}
#nb-soon h3{margin:0 0 8px;font-size:17px;font-weight:800;color:#1f2a33;letter-spacing:-.3px}
#nb-soon p{margin:0 0 18px;font-size:13.5px;line-height:1.65;color:#5b6670;word-break:keep-all}
#nb-soon .bt{display:flex;gap:8px}
#nb-soon .bt a,#nb-soon .bt button{flex:1;height:44px;border-radius:12px;font-size:14px;font-weight:700;cursor:pointer;
  display:flex;align-items:center;justify-content:center;text-decoration:none;border:0}
#nb-soon .bt a{background:#03C75A;color:#fff}
#nb-soon .bt button{background:#EEF1F3;color:#1f2a33}
</style>
<div id="nb-soon" role="dialog" aria-modal="true" aria-labelledby="nb-soon-t">
  <div class="bx">
    <div class="ic">N</div>
    <h3 id="nb-soon-t">네이버 예약 준비 중이에요</h3>
    <p>네이버 예약은 곧 열릴 예정이에요.<br>지금은 홈페이지 문의로 예약을 도와드릴게요.</p>
    <div class="bt"><button type="button" data-nb-close>닫기</button><a href="/contact.html">예약 문의하기</a></div>
  </div>
</div>
<script>
(function(){
  var 창 = document.getElementById('nb-soon');
  if(!창) return;
  function 열기(){ 창.classList.add('on'); var b = 창.querySelector('[data-nb-close]'); if(b) b.focus(); }
  function 닫기(){ 창.classList.remove('on'); }
  창.addEventListener('click', function(e){ if(e.target === 창 || e.target.closest('[data-nb-close]')) 닫기(); });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape') 닫기(); });
  /* 네이버 예약으로 가는 모든 단추(떠 있는 단추, 상품 카드, 상세 타일)를 먼저 가로챕니다 */
  document.addEventListener('click', function(e){
    var t = e.target && e.target.closest && e.target.closest(
      'a[href*="booking.naver.com"], button.pbtn[title^="네이버 예약"], [data-also="naver"]');
    if(!t) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    열기();
  }, true);
})();
</script>
`;

export default async (request, context) => {
  const 원래 = await context.next();
  let html = null;
  try {
    const 종류 = 원래.headers.get('content-type') || '';
    if (원래.status !== 200 || !종류.includes('text/html')) return 원래;
    html = await 원래.text();
    const 그대로 = () => new Response(html, { status: 원래.status, headers: 원래.headers });
    if (!html.includes('</body>')) return 그대로();
    /* 상품 쪽(/p/…)은 단추가 이미 박힌 채로 저장돼 오기도 해서, 둘을 따로 확인합니다 */
    const 넣을것 = (html.includes('id="' + 표시 + '"') ? '' : 조각) +
      (네이버예약열림 || html.includes('id="nb-soon"') ? '' : 준비중조각);
    if (!넣을것) return 그대로();

    const i = html.lastIndexOf('</body>');
    const 새것 = html.slice(0, i) + 넣을것 + html.slice(i);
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
