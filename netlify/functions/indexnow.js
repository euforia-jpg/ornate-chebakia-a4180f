/* ============================================================
   빙(Bing) 즉시 알림 — IndexNow (2026-12-13)
   - 메타 AI 를 비롯한 AI 검색이 빙 검색 결과를 참고하므로,
     사이트 주소가 바뀌거나 새로 생기면 빙에 바로 알려 줍니다.
   - netlify.toml 에서 매일 한 번 깨어납니다.
     · 평일·주말 매일: 사이트맵에서 최근 2일 안에 바뀐 주소(lastmod)만 알림
     · 매주 월요일: 사이트맵의 모든 주소를 한 번 알림 (lastmod 가 없는 쪽 포함)
   - 열쇠 파일: 저장소 맨 위 2e655a14d15d4c8d936bb1a0e02e9ce4.txt (내용 = 열쇠 그대로)
     열쇠 파일을 지우거나 이름을 바꾸면 빙이 알림을 받지 않습니다.
   - 손님 정보는 보내지 않습니다. 공개 주소 목록만 보냅니다.
============================================================ */

const SITE = 'https://toureplus.co.kr';
const HOST = 'toureplus.co.kr';
const KEY = '2e655a14d15d4c8d936bb1a0e02e9ce4';

function 주소목록(xml) {
  const 결과 = [];
  const 칸 = xml.split('<url>').slice(1);
  for (const c of 칸) {
    const loc = (c.match(/<loc>\s*([^<\s]+)\s*<\/loc>/) || [])[1];
    const mod = (c.match(/<lastmod>\s*([^<\s]+)\s*<\/lastmod>/) || [])[1];
    if (loc && loc.indexOf(SITE) === 0) 결과.push({ loc: loc.replace(/&amp;/g, '&'), mod: mod || '' });
  }
  return 결과;
}

exports.handler = async (event) => {
  try {
    const 지금 = new Date();
    const 월요일 = 지금.getUTCDay() === 1;
    const 기준 = new Date(지금.getTime() - 2 * 24 * 3600 * 1000).toISOString().slice(0, 10);
    const xml = await (await fetch(SITE + '/sitemap.xml?indexnow=' + Date.now())).text();
    const 전체 = 주소목록(xml);
    const 보낼것 = 월요일 ? 전체.map(u => u.loc) : 전체.filter(u => u.mod && u.mod.slice(0, 10) >= 기준).map(u => u.loc);
    if (!보낼것.length) {
      console.log('[IndexNow] 오늘 알릴 주소 없음 (사이트맵 ' + 전체.length + '개)');
      return { statusCode: 200, body: 'nothing' };
    }
    const 답 = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: KEY, keyLocation: SITE + '/' + KEY + '.txt', urlList: 보낼것.slice(0, 10000) }),
    });
    console.log('[IndexNow] ' + (월요일 ? '전체 ' : '바뀐 것 ') + 보낼것.length + '개 → ' + 답.status);
    return { statusCode: 200, body: 'sent ' + 보낼것.length + ' / ' + 답.status };
  } catch (e) {
    console.error('[IndexNow] 실패', e);
    return { statusCode: 200, body: 'error' };
  }
};
