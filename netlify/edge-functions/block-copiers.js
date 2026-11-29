/* ============================================================
   사이트 통째로 퍼가는 프로그램 막기 (Netlify Edge Function)
   - HTTrack · WebCopier · 웹사이트 다운로더 같은 "사이트 복제 프로그램"이
     홈페이지를 통째로 내려받으려 하면 403 으로 막습니다.
   - 구글 · 네이버 검색 로봇, ChatGPT · 클로드 같은 AI, 일반 손님 브라우저는
     그대로 들어옵니다.
   - AI 에이전트용 주소(/llms.txt, /products.json, /mcp, /api/…)와
     함수 주소는 이 검사를 거치지 않습니다.
   - 무슨 문제가 생겨도 막지 않고 그냥 통과시킵니다 (사이트가 멈추지 않게).
============================================================ */

const 복제프로그램 = /httrack|webcopier|web copier|webzip|offline explorer|offline downloader|sitesucker|site sucker|teleport ?pro|cyotek|webcopy|website.?(copier|downloader|ripper|extractor)|webreaper|getleft|backstreet browser|wget\/|webstripper|blackwidow|grabber|sitesnagger|pagenest|superbot|leechget|websauger|webwhacker/i;

export default async (request, context) => {
  try {
    const ua = request.headers.get('user-agent') || '';
    if (복제프로그램.test(ua)) {
      return new Response('403 Forbidden - 유포리아투어 홈페이지는 무단 복제를 허용하지 않습니다. / Copying this website is not allowed.', {
        status: 403,
        headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }
      });
    }
  } catch (e) { /* 검사에 실패해도 손님은 들어오게 합니다 */ }
  return context.next();
};

export const config = {
  path: '/*',
  excludedPath: [
    '/llms.txt', '/llms-full.txt', '/products.json', '/openapi.json', '/mcp',
    '/api/*', '/.netlify/*', '/sitemap.xml', '/rss.xml', '/robots.txt'
  ]
};
