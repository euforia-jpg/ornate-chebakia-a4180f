/* ============================================================
   네이버 검색광고 전환 추적 (Netlify Edge Function)
   (2026-12-06)

   왜 필요한가요?
     네이버 광고주센터의 전환 추적이 「신청중」에 멈춰 있었습니다.
     사이트에는 네이버 애널리틱스(8e07cb01fa9c38)만 있고,
     광고용 네이버공통키(s_305d6b0912ea)와 전환 신호가 없었기 때문입니다.

   하는 일
     1) 모든 HTML 쪽의 </body> 바로 앞에 네이버 광고 공통 스크립트를 넣습니다.
        (기존 애널리틱스 코드는 그대로 둡니다)
     2) 손님이 문의·예약을 보내서 서버가 「접수됐다」고 답하면
        네이버 광고에 전환을 알립니다.
          - send-inquiry          (상담·견적 문의)   → lead
          - send-matchday-booking (라리가 예약 신청) → lead
          - send-deposit          (입금 확인 요청)   → schedule
     손님 이름·연락처 같은 개인정보는 보내지 않습니다.
     무슨 문제가 생겨도 원래 쪽을 그대로 내보냅니다.
============================================================ */

const 공통키 = 's_305d6b0912ea';
const 표시 = 'naver-ads-conv';

const 조각 = String.raw`
<!-- 네이버 광고 전환 추적 (공통키 ${공통키}) — netlify/edge-functions/naver-ads.js 가 넣습니다 -->
<script id="${표시}">
(function(){
  try {
    if (!/(^|\.)toureplus\.co\.kr$/.test(location.hostname)) return;
    var KEY = '${공통키}';
    function 준비(cb){
      if (window.wcs) return cb();
      var s = document.createElement('script');
      s.src = 'https://wcs.naver.net/wcslog.js';
      s.onload = cb;
      document.head.appendChild(s);
    }
    function 키맞추기(){
      if (!window.wcs_add) window.wcs_add = {};
      window.wcs_add['wa'] = KEY;
      wcs.inflow('toureplus.co.kr');
    }
    준비(function(){ try { 키맞추기(); wcs_do(); } catch(e){} });

    var 종류 = { 'send-inquiry':'lead', 'send-matchday-booking':'lead', 'send-deposit':'schedule' };
    function 전환(type){
      준비(function(){ try { 키맞추기(); var _conv = {}; _conv.type = type; wcs.trans(_conv); } catch(e){} });
    }
    var 원래fetch = window.fetch;
    if (원래fetch) {
      window.fetch = function(input){
        var p = 원래fetch.apply(this, arguments);
        try {
          var url = typeof input === 'string' ? input : (input && input.url) || '';
          var m = url.match(/\/\.netlify\/functions\/(send-inquiry|send-matchday-booking|send-deposit)(\?|$)/);
          if (m) {
            p.then(function(res){
              if (!res || !res.ok) return;
              res.clone().json().catch(function(){ return null; }).then(function(d){
                if (!d || d.ok !== false) 전환(종류[m[1]]);
              });
            }).catch(function(){});
          }
        } catch(e){}
        return p;
      };
    }
  } catch(e){}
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
    if (html.includes(표시) || !html.includes('</body>')) return 그대로();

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
