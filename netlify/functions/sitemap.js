/*
  ===========================================================
  사이트맵 (검색엔진에게 "우리 쪽이 여기 있다" 고 알려 주는 목록)
  -----------------------------------------------------------
  ★ GitHub 토큰도, 저장소도 쓰지 않습니다 ★

  하는 일은 하나뿐입니다.
  홈페이지의 products.js 를 읽어, 상품 상세 쪽 주소까지 모두 넣은
  sitemap.xml 을 그때그때 만들어 돌려줍니다.

  왜 파일로 두지 않고 함수로 만드는가
    상품은 대쉬보드에서 늘 더하고 빼십니다.
    sitemap.xml 을 파일로 두면 그때마다 손으로 고쳐야 하고,
    고치는 것을 잊으면 새 상품이 검색에 안 잡힙니다.
    이 함수는 부를 때마다 products.js 를 다시 읽으므로
    상품을 올리시면 사이트맵도 저절로 따라옵니다.

  products.js 를 못 읽으면?
    아래 고정 목록(일반 쪽)만으로 사이트맵을 만들어 돌려줍니다.
    사이트맵이 비거나 깨지는 일은 없습니다.
  ===========================================================
*/

'use strict';

const crypto = require('crypto');
const { connectLambda, getStore } = require('@netlify/blobs');

const 도메인 = 'https://toureplus.co.kr';

/* 한 번 읽은 products.js 는 잠시 들고 있습니다 (검색엔진이 자주 부르지는 않습니다) */
const 캐시시간 = 30 * 60 * 1000;   // 30분
let 캐시 = { 때: 0, 상품: null };

/*
  일반 쪽 — 손님에게 보여 주는 쪽만 넣습니다.
  admin.html, audio-admin.html 같은 관리 쪽은 robots.txt 에서도 빼 두었으므로
  여기에도 넣지 않습니다.
*/
const 일반 = [
  ['', 1.0, 'daily'],
  ['tours.html', 0.9, 'weekly'],
  ['builder.html', 0.9, 'monthly'],
  ['hotels.html', 0.9, 'monthly'],
  ['golf.html', 0.8, 'monthly'],
  ['contact.html', 0.8, 'monthly'],
  ['matchday.html', 0.8, 'weekly'],
  ['concert.html', 0.8, 'weekly'],
  ['move.html', 0.7, 'monthly'],
  ['about.html', 0.7, 'yearly'],
  ['plan.html', 0.6, 'monthly'],
  ['audio-guide.html', 0.5, 'monthly'],
  ['faq.html', 0.5, 'yearly'],
  ['guide.html', 0.6, 'monthly'],
  ['guide-airport.html', 0.6, 'monthly'],
  ['guide-barcelona-madrid.html', 0.6, 'monthly'],
  ['guide-madrid-daytrip.html', 0.6, 'monthly'],
  ['guide-laliga.html', 0.6, 'monthly'],
  ['ai.html', 0.7, 'monthly'],
  ['group.html', 0.8, 'monthly'],
  ['terms.html', 0.3, 'yearly'],
  ['privacy.html', 0.3, 'yearly'],
  ['deposit.html', 0.4, 'yearly'],
  ['cancel.html', 0.3, 'yearly'],
  /* 영문 쪽 (2026-12-04) — netlify/functions/en.js */
  ['en/', 0.8, 'weekly'],
  ['en/private-driver-spain', 0.8, 'monthly'],
  ['en/ai-travel-agent', 0.6, 'monthly'],
  ['en/group-tours', 0.6, 'monthly'],
];

/* 영문 상품 쪽 — en.js 의 EN 표와 같은 목록입니다 (상품을 더 열면 여기에도 더해 주세요) */
const 영문상품 = ['madrid-toledo-day','car-madrid-toledo-segovia-day','car-madrid-segovia-avila-salamanca','car-madrid-zaragoza-barcelona','car-barcelona-zaragoza-madrid','car-barcelona-montserrat-zaragoza-madrid','car-madrid-merida-lisbon','car-lisbon-obidos-nazare-fatima-porto','car-lisbon-benagil-sevilla','car-sevilla-ronda-mijas-malaga'];

/* 스페인 현지 날짜 (홈페이지 발행 시각과 같은 기준) */
function 오늘() {
  const f = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit',
  });
  const p = {};
  f.formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
  return p.year + '-' + p.month + '-' + p.day;
}

/* XML 안에서 뜻이 달라지는 다섯 글자를 막아 둡니다 */
function 안전(s) {
  return String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

/*
  products.js 에서 상품 id 를 뽑습니다.

  파일 생김새는 이렇습니다.
      const PRODUCTS = [ { "id": "...", ... }, … ];
      function euFare(...) { … }
  배열만 떼어 내 JSON 으로 읽습니다. 끝을 '\n];' 로 찾는 것은
  뒤에 붙은 함수들까지 통째로 삼키지 않기 위해서입니다.

  상세 쪽이 열리는 상품만 넣습니다.
  product.html 은 `detail` 이 없는 항목을 "상품을 찾을 수 없어요" 로 돌리므로,
  그런 항목을 사이트맵에 넣으면 검색엔진에게 빈 쪽을 알려 주는 셈이 됩니다.
*/
function 상품뽑기(글) {
  const 시 = 글.indexOf('[');
  if (시 === -1) return [];
  let 끝 = 글.indexOf('\n];', 시);
  끝 = 끝 === -1 ? 글.lastIndexOf(']') + 1 : 끝 + 2;
  let arr;
  try {
    arr = JSON.parse(글.slice(시, 끝));
  } catch (e) {
    return [];
  }
  if (!Array.isArray(arr)) return [];
  return arr
    .filter(function (p) {
      /*
        id 는 아래에서 encodeURIComponent 로 감싸므로 한글 id 도 괜찮습니다.
        주소로 만들 수 없는 것(빈 값·공백·따옴표·제어문자)만 걸러 냅니다.
        — 조용히 빠지는 상품이 생기지 않도록 넓게 받습니다.
      */
      return p && typeof p.id === 'string' && p.detail &&
             p.id.length > 0 && p.id.length <= 80 &&
             !/[\s"'<>\u0000-\u001f]/.test(p.id);
    })
    /* 상품 내용의 지문 — 내용이 바뀐 날을 알아내는 데 씁니다 (2026-12-13) */
    .map(function (p) {
      return { id: p.id, 지문: crypto.createHash('sha1').update(JSON.stringify(p)).digest('hex').slice(0, 16) };
    });
}

/*
  상품마다 「내용이 실제로 바뀐 날」 (2026-12-13)
  예전에는 모든 주소의 lastmod 를 늘 오늘 날짜로 적었습니다.
  매일 모든 쪽이 바뀌었다고 하면 구글 · 메타 같은 검색 로봇은
  이 날짜를 믿지 않고 무시합니다. 그래서 상품 내용의 지문을
  저장소(euforia-stats 창고의 sitemap/변경일 칸)에 적어 두고,
  지문이 달라진 날만 새 날짜로 바꿉니다.
  처음 보는 상품은 RSS 가 적어 둔 「처음 본 날」(rss/첫날)을 씁니다.
  저장소를 못 읽으면 예전처럼 오늘 날짜를 씁니다.
*/
async function 변경일표(event, 상품, 지금) {
  const 표 = {};
  try {
    if (event && event.blobs) connectLambda(event);
    const db = getStore('euforia-stats');
    const 기록 = (await db.get('sitemap/변경일', { type: 'json' })) || {};
    let 첫날 = null;
    let 바뀜 = false;
    for (const p of 상품) {
      const 전 = 기록[p.id];
      if (전 && 전.h === p.지문) { 표[p.id] = 전.d; continue; }
      if (!전) {
        if (첫날 === null) { try { 첫날 = (await db.get('rss/첫날', { type: 'json' })) || {}; } catch (e) { 첫날 = {}; } }
        기록[p.id] = { h: p.지문, d: 첫날[p.id] || 지금 };
      } else {
        기록[p.id] = { h: p.지문, d: 지금 };
      }
      표[p.id] = 기록[p.id].d;
      바뀜 = true;
    }
    if (바뀜) await db.setJSON('sitemap/변경일', 기록);
  } catch (e) {
    console.error('[sitemap] 변경일 저장소 실패:', e && e.message);
    상품.forEach(function (p) { if (!표[p.id]) 표[p.id] = 지금; });
  }
  return 표;
}

/* 같은 사이트의 products.js 를 그대로 가져옵니다 (토큰이 필요 없는 공개 파일입니다) */
async function 상품목록(주소) {
  if (캐시.상품 && (Date.now() - 캐시.때) < 캐시시간) return 캐시.상품;
  try {
    const r = await fetch(주소 + '/products.js', {
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const 들 = 상품뽑기(await r.text());
    if (들.length) {
      캐시 = { 때: Date.now(), 상품: 들 };
      return 들;
    }
    throw new Error('상품을 읽지 못했습니다');
  } catch (e) {
    console.error('[sitemap] products.js 읽기 실패:', e && e.message);
    /* 지난번에 읽어 둔 것이 있으면 그것이라도 씁니다 */
    return 캐시.상품 || [];
  }
}

function 줄(주소, 날, 중요도, 주기) {
  return '  <url><loc>' + 안전(주소) + '</loc>' +
         (날 ? '<lastmod>' + 날 + '</lastmod>' : '') +
         '<changefreq>' + 주기 + '</changefreq>' +
         '<priority>' + 중요도.toFixed(1) + '</priority></url>';
}

exports.handler = async function (event) {
  event = event || {};

  /*
    어느 주소로 들어왔든 사이트맵에는 늘 정식 도메인을 적습니다.
    (www 가 붙은 주소나 netlify.app 주소로 들어와도 한 가지로 맞춥니다)
  */
  const 기준 = 도메인;

  const 날 = 오늘();
  const 상품 = await 상품목록(기준);
  const 바뀐날 = 상품.length ? await 변경일표(event, 상품, 날) : {};

  const 줄들 = [];
  /* 일반 쪽은 바뀐 날을 정확히 알 수 없어 lastmod 를 적지 않습니다 (틀린 날짜보다 낫습니다) */
  일반.forEach(function (x) {
    줄들.push(줄(기준 + '/' + x[0], '', x[1], x[2]));
  });
  상품.forEach(function (item) {
    const id = item.id;
    /* 짧은 주소(/p/<상품id>)를 알려 줍니다 — 이쪽은 넷리파이 함수가
       그 상품의 제목·설명·카드 사진으로 머리말을 채워 내보냅니다.
       /product.html?id=… 를 알려 주면 38개 상품이 전부 같은 머리말로
       보여서, 구글이 한 쪽으로 묶어 버립니다. */
    줄들.push(줄(기준 + '/p/' + encodeURIComponent(id), 바뀐날[id] || 날, 0.8, 'weekly'));
  });

  /* 여행 가이드 글 (2026-12-05) — data/guides.json */
  try {
    const gr = await fetch(기준 + '/data/guides.json?sm=' + Date.now());
    const gj = await gr.json();
    줄들.push(줄(기준 + '/guide/', '', 0.6, 'weekly'));
    (gj.guides || []).forEach(function (g) {
      if (g && g.slug && !g.off && /^[a-z0-9-]{3,80}$/.test(g.slug)) 줄들.push(줄(기준 + '/guide/' + g.slug, g.updated || g.date || 날, 0.7, 'monthly'));
    });
  } catch (e) { console.error('[sitemap] guides.json 읽기 실패:', e && e.message); }

  영문상품.forEach(function (id) {
    줄들.push(줄(기준 + '/en/tours/' + id, '', 0.7, 'monthly'));
  });

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    줄들.join('\n') + '\n' +
    '</urlset>\n';

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      /* 검색엔진은 자주 오지 않습니다. 한 시간만 재어 두고 그 뒤로는 새로 만듭니다 */
      'Cache-Control': 'public, max-age=3600',
      'X-Robots-Tag': 'noindex',
    },
    body: xml,
  };
};
