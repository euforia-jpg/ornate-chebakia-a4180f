/* ============================================================
   여행 가이드 글 — https://toureplus.co.kr/guide/<slug>  (2026-12-05)

   마케팅팀(AI)이 검색 노출이 부족한 주제를 골라 글을 쓰면
   data/guides.json 에 한 덩어리씩 더해집니다. 이 함수는 그 자료로
   가이드 쪽을 그때그때 만들어 냅니다.

   ★ 쪽 모양(머리 · 메뉴 · 바닥글 · 분석 스크립트)은 기존
     guide-madrid-daytrip.html 을 그대로 틀로 빌려 씁니다.
     그래서 홈페이지 디자인을 바꾸면 가이드 글도 같이 바뀝니다.
   ★ 글을 내리고 싶으면 data/guides.json 에서 그 글에 "off": true.
   ★ /guide/ 는 가이드 글 목록입니다.
   ★ 사이트맵(sitemap.js)과 AI 안내문(llms.js)도 같은 json 을 읽습니다.

   data/guides.json 한 덩어리 모양:
   { "slug": "sevilla-daytrip", "date": "2026-12-05",
     "title": "검색 제목(40자 이내)", "desc": "설명(80자 이내)",
     "h1": "화면 제목", "lead": "첫 문단", "image": "/pic-....jpg", "imageAlt": "",
     "keywords": ["...", "..."], "summary": ["3줄 요약 1", "2", "3"],
     "sections": [ { "h2": "", "p": ["문단"], "ul": ["항목"], "note": "",
                     "img": "/pic-....jpg", "imgAlt": "",
                     "table": { "head": ["",""], "rows": [["",""]] } } ],
     "products": ["상품id", ...],
     "faq": [ { "q": "", "a": "" } ] }
   글 안에서 **굵게** 만 쓸 수 있습니다 (나머지 태그는 글자로 나옵니다).
============================================================ */

'use strict';

const 목록 = require('./catalog.js');

const SITE = 'https://toureplus.co.kr';
const 틀주소 = SITE + '/guide-madrid-daytrip.html';
const 캐시시간 = 10 * 60 * 1000;
/* 가이드 쪽 내보내기 머리말 (2026-12-13 · 메타 AI 등 검색 로봇 속도)
   예전에는 브라우저 기억(5분)만 있어서 로봇이 올 때마다 함수가 새로 돌아
   한 쪽에 약 2초가 걸렸습니다. 넷리파이가 모든 지역이 함께 쓰는 창고(durable)에
   10분 동안 두고 내주게 합니다. 글을 고쳐 배포하면 창고도 비워집니다. */
const 쪽머리 = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'public, max-age=300',
  'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=86400, stale-while-revalidate=604800'
};
let 틀캐시 = { at: 0, html: '' };
let 글캐시 = { at: 0, list: null };
let 상품캐시 = { at: 0, map: null };

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function 글(s) { return esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'); }
function 사진(s) {
  s = String(s || '').trim();
  if (!s || /[\s"'<>]/.test(s)) return '';
  return /^https?:\/\//.test(s) ? s : SITE + (s.charAt(0) === '/' ? '' : '/') + s;
}

async function 틀() {
  if (틀캐시.html && Date.now() - 틀캐시.at < 캐시시간) return 틀캐시.html;
  const r = await fetch(틀주소 + '?tpl=' + Date.now());
  if (!r.ok) throw new Error('틀 읽기 실패 ' + r.status);
  틀캐시 = { at: Date.now(), html: await r.text() };
  return 틀캐시.html;
}

async function 가이드들() {
  if (글캐시.list && Date.now() - 글캐시.at < 2 * 60 * 1000) return 글캐시.list;
  try {
    const r = await fetch(SITE + '/data/guides.json?g=' + Date.now());
    const j = await r.json();
    const list = (j.guides || []).filter(function (g) { return g && g.slug && !g.off && /^[a-z0-9-]{3,80}$/.test(g.slug); });
    글캐시 = { at: Date.now(), list: list };
    return list;
  } catch (e) {
    console.error('[guide] guides.json 읽기 실패:', e && e.message);
    return 글캐시.list || [];
  }
}

async function 상품들() {
  if (상품캐시.map && Date.now() - 상품캐시.at < 캐시시간) return 상품캐시.map;
  const map = {};
  try {
    const r = await 목록.handler({});
    (JSON.parse(r.body).products || []).forEach(function (p) { map[p.id] = p; });
    상품캐시 = { at: Date.now(), map: map };
  } catch (e) { if (상품캐시.map) return 상품캐시.map; }
  return map;
}

function 갈기(html, re, 새것) { return re.test(html) ? html.replace(re, function () { return 새것; }) : html; }

function 머리바꾸기(html, o) {
  html = html.replace(/<head([^>]*)>/i, '<head$1><base href="' + SITE + '/">');
  html = 갈기(html, /<title>[\s\S]*?<\/title>/i, '<title>' + esc(o.title) + '</title>');
  html = 갈기(html, /<meta\s+name="description"[^>]*>/i, '<meta name="description" content="' + esc(o.desc) + '">');
  html = 갈기(html, /<link\s+rel="canonical"[^>]*>/i, '<link rel="canonical" href="' + esc(o.url) + '">');
  html = 갈기(html, /<meta\s+property="og:title"[^>]*>/i, '<meta property="og:title" content="' + esc(o.title) + '">');
  html = 갈기(html, /<meta\s+property="og:description"[^>]*>/i, '<meta property="og:description" content="' + esc(o.desc) + '">');
  html = 갈기(html, /<meta\s+property="og:url"[^>]*>/i, '<meta property="og:url" content="' + esc(o.url) + '">');
  html = 갈기(html, /<meta\s+name="twitter:title"[^>]*>/i, '<meta name="twitter:title" content="' + esc(o.title) + '">');
  html = 갈기(html, /<meta\s+name="twitter:description"[^>]*>/i, '<meta name="twitter:description" content="' + esc(o.desc) + '">');
  if (o.image) {
    html = 갈기(html, /<meta\s+property="og:image"[^>]*>/i, '<meta property="og:image" content="' + esc(o.image) + '">');
    html = 갈기(html, /<meta\s+name="twitter:image"[^>]*>/i, '<meta name="twitter:image" content="' + esc(o.image) + '">');
    html = html.replace(/<meta\s+property="og:image:(width|height)"[^>]*>\s*/gi, '');
    html = 갈기(html, /<meta\s+property="og:image:alt"[^>]*>/i, '<meta property="og:image:alt" content="' + esc(String(o.h1).replace(/\*\*/g, '')) + '">');
  }
  if (o.keywords) html = html.replace('</head>', '<meta name="keywords" content="' + esc(o.keywords) + '">\n</head>');
  html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/i, function () {
    return '<script type="application/ld+json">' + JSON.stringify(o.ld).replace(/</g, '\\u003c') + '</script>';
  });
  return html;
}

function 몸바꾸기(html, hero, article) {
  html = html.replace(/<div class="page-hero gd-hero">[\s\S]*?<\/div>(\s*<div class="section gd-sec">)/i, function (m, 뒤) { return hero + 뒤; });
  html = 갈기(html, /<article class="gd">[\s\S]*?<\/article>/i, '<article class="gd">\n' + article + '\n      </article>');
  return html;
}

function 별빼기(s) { return String(s == null ? '' : s).replace(/\*\*/g, ''); }

function 다른글(list, 지금) {
  const 기존 = [
    ['guide-madrid-daytrip.html', '마드리드 근교 당일치기', '톨레도 · 세고비아 · 아빌라를 당일로 다녀오는 방법'],
    ['guide-barcelona-madrid.html', '바르셀로나 ↔ 마드리드 이동', '고속열차 · 비행기 · 차량 비교'],
    ['guide-airport.html', '공항에서 시내 가는 법', '바르셀로나 · 마드리드 공항 이동 방법'],
    ['guide-laliga.html', '라리가 직관 방법', '티켓 · 경기 시간 · 경기장 가는 법']
  ];
  const 새글 = list.filter(function (g) { return g.slug !== 지금; }).slice(-6).reverse()
    .map(function (g) { return ['/guide/' + g.slug, 별빼기(g.h1 || g.title), g.desc]; });
  return 새글.concat(기존).slice(0, 6).map(function (x) {
    return '<a href="' + esc(x[0]) + '"><b>' + esc(x[1]) + '</b><span>' + esc(x[2]) + '</span></a>';
  }).join('');
}

function 본문(g, list, 상품) {
  const out = [];
  /* 3줄 요약 (2026-12-14) — AI 검색이 그대로 옮겨 쓰기 좋게 맨 위에 핵심 답을 둡니다 */
  if (g.summary && g.summary.length) out.push('<div class="gd-sum" style="margin:0 0 24px;padding:16px 18px 6px;border:1px solid var(--line);border-radius:12px;background:#f6f8fb"><h3 style="margin:0 0 8px;font-size:15px;font-weight:800">3줄 요약</h3><ul>' + g.summary.map(function (x) { return '<li>' + 글(x) + '</li>'; }).join('') + '</ul></div>');
  if (g.image) out.push('<figure><img src="' + esc(사진(g.image)) + '" alt="' + esc(String(g.imageAlt || g.h1).replace(/\*\*/g, '')) + '" loading="lazy"></figure>');
  (g.sections || []).forEach(function (s) {
    if (s.h2) out.push('<h2>' + 글(s.h2) + '</h2>');
    if (s.img && 사진(s.img)) out.push('<figure><img src="' + esc(사진(s.img)) + '" alt="' + esc(s.imgAlt || s.h2 || '') + '" loading="lazy"></figure>');
    (s.p || []).forEach(function (p) { out.push('<p>' + 글(p) + '</p>'); });
    if (s.ul && s.ul.length) out.push('<ul>' + s.ul.map(function (x) { return '<li>' + 글(x) + '</li>'; }).join('') + '</ul>');
    if (s.table && s.table.head && s.table.rows) {
      out.push('<div class="tbl"><table><thead><tr>' + s.table.head.map(function (h) { return '<th>' + 글(h) + '</th>'; }).join('') +
        '</tr></thead><tbody>' + s.table.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + 글(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table></div>');
    }
    if (s.note) out.push('<p class="note">' + 글(s.note) + '</p>');
  });
  const 묶음 = (g.products || []).map(function (id) { return 상품[id]; }).filter(Boolean);
  if (묶음.length) {
    out.push('<h2>유포리아투어로 다녀오기</h2>');
    out.push('<div class="go">' + 묶음.map(function (p) {
      const 값 = p.price && p.price.fromPerPersonEUR ? ' · 1인 ' + p.price.fromPerPersonEUR + '유로부터' : '';
      return '<a href="/p/' + esc(p.id) + '">' + esc(String(p.title).replace(/^\[[^\]]*\]\s*/, '')) + esc(값) + '</a>';
    }).join('') + '</div>');
  }
  if (g.faq && g.faq.length) {
    out.push('<h2>자주 묻는 질문</h2>');
    g.faq.forEach(function (f) { out.push('<p><b>Q. ' + esc(f.q) + '</b><br>' + 글(f.a) + '</p>'); });
  }
  if (g.date) out.push('<p class="note">' + esc(g.date) + ' 기준으로 정리한 내용입니다. 운행 시간 · 요금 · 입장 규정은 현지 사정에 따라 바뀔 수 있으니 출발 전에 한 번 더 확인해 주세요.</p>');
  out.push('<div class="gd-more"><h3>여행 일정이 고민되신다면</h3><p>원하시는 지역과 날짜를 알려 주시면 마드리드 현지에서 일정에 맞춰 안내해 드립니다.</p><div class="go"><a href="contact.html">예약문의 하기</a><a href="ai.html">AI 상담원에게 물어보기</a><a href="tours.html">전체 여행상품 보기</a></div></div>');
  out.push('<div class="gd-more"><h3>다른 여행 안내</h3><div class="gd-list">' + 다른글(list, g.slug) + '</div></div>');
  return out.join('\n');
}

function ld(g, url, img) {
  const graph = [
    { '@type': 'Article', headline: 별빼기(g.h1 || g.title), description: g.desc, inLanguage: 'ko', url: url,
      image: img || SITE + '/og-image.png', datePublished: g.date, dateModified: g.updated || g.date,
      keywords: (g.keywords || []).join(', '),
      abstract: (g.summary || []).map(별빼기).join(' ') || undefined,
      author: { '@type': 'Organization', name: '유포리아투어 Euforia Tour', url: SITE + '/' },
      publisher: { '@id': SITE + '/#organization', '@type': 'TravelAgency', name: '유포리아투어 Euforia Tour', url: SITE + '/' } },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: '유포리아투어', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: '여행 가이드', item: SITE + '/guide/' },
      { '@type': 'ListItem', position: 3, name: 별빼기(g.h1 || g.title), item: url }] }
  ];
  if (g.faq && g.faq.length) graph.push({ '@type': 'FAQPage', mainEntity: g.faq.map(function (f) {
    return { '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a.replace(/\*\*/g, '') } }; }) });
  return { '@context': 'https://schema.org', '@graph': graph };
}

function 목록쪽(list) {
  const items = list.slice().reverse().map(function (g) {
    return '<a href="/guide/' + esc(g.slug) + '"><b>' + esc(별빼기(g.h1 || g.title)) + '</b><span>' + esc(g.desc) + '</span></a>';
  }).join('');
  return '<h2>새로 올라온 여행 가이드</h2><div class="gd-list">' + (items || '<span>곧 새 글이 올라옵니다.</span>') + '</div>' +
    '<div class="gd-more"><h3>기본 여행 안내</h3><div class="gd-list">' + 다른글([], '') + '</div></div>';
}

exports.handler = async function (event) {
  event = event || {};
  const q = event.queryStringParameters || {};
  let slug = String(q.slug || '').trim();
  if (!slug) {
    const m = String(event.rawUrl || event.path || '').match(/\/guide\/([^/?#]*)/);
    slug = m ? decodeURIComponent(m[1]) : '';
  }
  slug = slug.replace(/\.html$/, '').replace(/\/+$/, '');

  let html;
  try { html = await 틀(); } catch (e) {
    return { statusCode: 302, headers: { Location: SITE + '/guide.html' }, body: '' };
  }
  const list = await 가이드들();

  if (!slug) {
    const url = SITE + '/guide/';
    const o = { title: '스페인 여행 가이드 모음 | 유포리아투어', desc: '마드리드 현지 여행사 유포리아투어가 정리한 스페인 · 포르투갈 여행 가이드. 도시별 일정, 당일치기, 이동 방법.',
      url: url, h1: '스페인 여행 가이드',
      ld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: '스페인 여행 가이드', inLanguage: 'ko', url: url,
        hasPart: list.map(function (g) { return { '@type': 'Article', headline: 별빼기(g.h1 || g.title), url: SITE + '/guide/' + g.slug }; }) } };
    html = 머리바꾸기(html, o);
    html = 몸바꾸기(html, '<div class="page-hero gd-hero">\n    <div class="eyebrow">여행 가이드</div>\n    <h1>스페인 · 포르투갈 <span class="hl">여행 가이드</span></h1>\n    <p>마드리드 현지에서 직접 다니며 손님들께 가장 많이 받는 질문을 글로 정리했습니다.</p>\n  </div>', 목록쪽(list));
    return { statusCode: 200, headers: 쪽머리, body: html };
  }

  const g = list.find(function (x) { return x.slug === slug; });
  /* 없는 글 주소는 404 (2026-12-07) — 목록으로 이어 주되 검색엔진에는 「없는 쪽」이라고 알립니다 */
  if (!g) {
    let 없음 = 머리바꾸기(html, { title: '찾는 가이드 글이 없어요 | 유포리아투어', desc: '주소가 바뀌었거나 내려간 글입니다. 여행 가이드 목록에서 다른 글을 찾아보세요.', url: SITE + '/guide/', h1: '찾는 가이드 글이 없어요', ld: { '@context': 'https://schema.org', '@type': 'WebPage', name: '찾는 가이드 글이 없어요' } });
    없음 = 없음.replace('</head>', '<meta name="robots" content="noindex">\n</head>');
    없음 = 몸바꾸기(없음, '<div class="page-hero gd-hero">\n    <div class="eyebrow">여행 가이드</div>\n    <h1>찾는 가이드 글이 없어요</h1>\n    <p>주소가 바뀌었거나 내려간 글입니다. 아래 목록에서 다른 글을 찾아보세요.</p>\n  </div>', 목록쪽(list));
    return { statusCode: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=60' }, body: 없음 };
  }

  const 상품 = await 상품들();
  const url = SITE + '/guide/' + g.slug;
  const img = 사진(g.image);
  const hero = '<div class="page-hero gd-hero">\n    <div class="eyebrow">여행 가이드</div>\n    <h1>' + 글(g.h1 || g.title) + '</h1>\n    <p>' + 글(g.lead || g.desc) + '</p>\n  </div>';
  html = 머리바꾸기(html, { title: g.title, desc: g.desc, url: url, image: img, h1: g.h1 || g.title, keywords: (g.keywords || []).join(', '), ld: ld(g, url, img) });
  html = 몸바꾸기(html, hero, 본문(g, list, 상품));
  return { statusCode: 200, headers: 쪽머리, body: html };
};
