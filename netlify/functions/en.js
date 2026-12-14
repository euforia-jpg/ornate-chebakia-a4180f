/* ============================================================
   영문 페이지 — https://toureplus.co.kr/en/  (2026-12-04)

   영어로 검색하는 손님(구글 · 빙 · ChatGPT 검색)을 받기 위한
   작은 영문 사이트입니다. "작게 시작해서 반응 보기" 단계라
   쪽 4개 + 차량 & 기사 상품 10개만 엽니다.

     /en/                        영문 첫 화면
     /en/private-driver-spain    차량 & 기사 (private driver)
     /en/ai-travel-agent         AI 상담 · AI 비서 예약
     /en/group-tours             단체 · 기업 · 여행사
     /en/tours/<상품id>          아래 EN 표에 있는 상품 10개

   ★ 요금 · 사진은 products.js 에서 그때그때 읽습니다.
     (대쉬보드에서 요금을 바꾸면 영문 쪽도 저절로 따라옵니다)
   ★ 영어 문장(제목 · 설명 · 볼거리)만 이 파일의 EN 표에 있습니다.
     상품을 더 열고 싶으면 EN 표에 한 덩어리를 더 넣으면 됩니다.
   ★ 문의는 기존 예약문의(send-inquiry)로 그대로 들어갑니다.
     문의함에 「영어 사이트 문의」라고 찍히니 영어로 답장해 주세요.
   ★ 한국어 쪽과 서로 hreflang 으로 묶여 있습니다.
============================================================ */

'use strict';

const 목록 = require('./catalog.js');

const SITE = 'https://toureplus.co.kr';

/* ---------------- 상품 영어 문장 ---------------- */
const COMMON_INC = ['Private vehicle for your group', 'Fuel', 'Tolls', 'Parking', 'Driver for the whole day'];
const COMMON_EXC = ['Entrance tickets', 'Meals', 'Personal expenses'];

const EN = {
  'madrid-toledo-day': {
    title: 'Toledo Day Trip from Madrid by Private Car',
    seo: 'Toledo Day Trip from Madrid, Private Car & Driver',
    route: 'Madrid > Toledo > Madrid',
    duration: 'Full day, about 8 hours (09:00 departure, back around 17:00)',
    summary: 'A private car and driver from Madrid to Toledo, a UNESCO World Heritage city, and back the same day, with about 6 hours in Toledo.',
    highlights: [
      'Depart Madrid (Atocha station) at 09:00, back in Madrid around 17:00',
      'Toledo Cathedral',
      'Santo Tomé church and its El Greco masterpiece',
      'Free time in the lanes of Toledo old town'
    ],
    keywords: 'toledo day trip from madrid, madrid to toledo private tour, private driver madrid'
  },
  'car-madrid-toledo-segovia-day': {
    title: 'Toledo and Segovia Day Trip from Madrid by Private Car',
    seo: 'Toledo & Segovia Day Trip from Madrid, Private Driver',
    route: 'Madrid > Toledo > Segovia > Madrid',
    duration: 'Full day, about 11 hours (08:30 hotel pickup in Madrid, back around 19:30)',
    summary: 'Two World Heritage cities in one day: medieval Toledo in the morning, Roman Segovia in the afternoon, back at your Madrid hotel in the evening.',
    highlights: [
      'Pickup at your Madrid hotel at 08:30, drop-off around 19:30',
      'Toledo Cathedral and Santo Tomé church (El Greco)',
      'Toledo old town lanes and the viewpoint over the city',
      'Segovia Roman aqueduct and Alcázar (UNESCO World Heritage)',
      'Segovia Cathedral and free time in Plaza Mayor'
    ],
    keywords: 'segovia and toledo day trip from madrid, private tour from madrid to toledo and segovia'
  },
  'car-madrid-segovia-avila-salamanca': {
    title: 'Madrid to Salamanca via Segovia and Ávila, Private Driver',
    seo: 'Madrid to Salamanca via Segovia & Ávila, Private Driver',
    route: 'Madrid > Segovia > Ávila > Salamanca',
    duration: 'Full day, about 11 hours (08:00 departure, arrival in Salamanca around 19:00)',
    summary: 'Travel from Madrid to the university city of Salamanca by private car, stopping at Segovia and the walled city of Ávila on the way.',
    highlights: [
      'Depart Madrid at 08:00, arrive in Salamanca around 19:00',
      'Segovia Roman aqueduct and Alcázar (UNESCO World Heritage)',
      'The medieval walls of Ávila (UNESCO World Heritage)',
      'Walk around Plaza Mayor and the cathedrals of Salamanca'
    ],
    keywords: 'madrid to salamanca private driver, segovia avila day trip'
  },
  'car-madrid-zaragoza-barcelona': {
    title: 'Madrid to Barcelona Private Driver via Zaragoza',
    seo: 'Madrid to Barcelona Private Driver via Zaragoza',
    route: 'Madrid > Zaragoza > Barcelona',
    duration: 'Full day, about 10 hours (09:00 departure, arrival in Barcelona around 19:00)',
    summary: 'A private transfer from Madrid to Barcelona with about two hours of sightseeing in historic Zaragoza on the way.',
    highlights: [
      'Depart Madrid Atocha at 09:00, arrive at Barcelona Sants around 19:00',
      'Basilica of Our Lady of the Pillar (Goya frescoes, viewing tower)',
      'La Seo Cathedral (UNESCO World Heritage)',
      'Aljafería Palace and Roman remains'
    ],
    keywords: 'private driver from madrid to barcelona, madrid to barcelona private transfer'
  },
  'car-barcelona-zaragoza-madrid': {
    title: 'Barcelona to Madrid Private Driver via Zaragoza',
    seo: 'Barcelona to Madrid Private Driver via Zaragoza',
    route: 'Barcelona > Zaragoza > Madrid',
    duration: 'Full day, about 10 hours (08:00 departure, arrival in Madrid around 18:00)',
    summary: 'A private transfer from Barcelona to Madrid with a stop in Zaragoza for the Pilar Basilica and free time in the old town.',
    highlights: [
      'Depart from a Barcelona train station at 08:00, arrive in Madrid around 18:00',
      'Basilica of Our Lady of the Pillar',
      'Free time in Zaragoza and a taste of local food'
    ],
    keywords: 'private driver from barcelona to madrid, barcelona to madrid private transfer'
  },
  'car-barcelona-montserrat-zaragoza-madrid': {
    title: 'Barcelona to Madrid via Montserrat and Zaragoza, Private Driver',
    seo: 'Barcelona to Madrid via Montserrat, Private Driver',
    route: 'Barcelona > Montserrat > Zaragoza > Madrid',
    duration: 'Full day, about 12 hours (07:30 departure, arrival in Madrid around 19:30)',
    summary: 'Travel from Barcelona to Madrid in one day by private car, visiting Montserrat monastery on its jagged mountain and the city of Zaragoza.',
    highlights: [
      'Depart Barcelona at 07:30, arrive in Madrid around 19:30',
      'Montserrat monastery, the Black Madonna and mountain views',
      'Zaragoza: Basilica of the Pillar and the Ebro bridges',
      'Free time and lunch in Zaragoza old town'
    ],
    keywords: 'barcelona to madrid via montserrat, montserrat private tour'
  },
  'car-madrid-merida-lisbon': {
    title: 'Madrid to Lisbon Private Driver via Mérida',
    seo: 'Madrid to Lisbon Private Driver via Mérida',
    route: 'Madrid > Mérida > Lisbon',
    duration: 'Full day, about 10 hours (08:00 departure, arrival in Lisbon around 18:00)',
    summary: 'Cross from Spain to Portugal by private car, with time to explore the Roman city of Mérida on the way to Lisbon.',
    highlights: [
      'Depart Madrid at 08:00, arrive in Lisbon around 18:00',
      'Archaeological Ensemble of Mérida (UNESCO World Heritage)',
      'Roman theatre, amphitheatre, Temple of Diana and Roman bridge',
      'One combined ticket covers the main sites'
    ],
    keywords: 'madrid to lisbon private driver, madrid to lisbon private transfer'
  },
  'car-lisbon-obidos-nazare-fatima-porto': {
    title: 'Lisbon to Porto Private Driver via Óbidos, Nazaré and Fátima',
    seo: 'Lisbon to Porto via Óbidos, Nazaré & Fátima, Private Driver',
    route: 'Lisbon > Óbidos > Nazaré > Fátima > Porto',
    duration: 'Full day, about 11 hours (08:00 departure, arrival in Porto around 19:00)',
    summary: 'Three stops in central Portugal between Lisbon and Porto: the walled village of Óbidos, the big-wave beach of Nazaré and the Sanctuary of Fátima.',
    highlights: [
      'Depart Lisbon at 08:00, arrive in Porto around 19:00',
      'Óbidos walled village and its ginjinha (cherry liqueur) lanes',
      'Nazaré: Sítio viewpoint and the Atlantic beach',
      'Sanctuary of Fátima (basilica and square)'
    ],
    keywords: 'portugal private driver, lisbon to porto private driver, fatima nazare obidos tour'
  },
  'car-lisbon-benagil-sevilla': {
    title: 'Lisbon to Seville Private Driver via Benagil (Algarve)',
    seo: 'Lisbon to Seville Private Driver via Benagil, Algarve',
    route: 'Lisbon > Benagil > Seville',
    duration: 'Full day, about 10 hours (08:00 departure, arrival in Seville around 18:00)',
    summary: 'A private transfer from Lisbon to Seville with a stop on the Algarve coast to see the sea caves of Benagil.',
    highlights: [
      'Depart Lisbon at 08:00, arrive in Seville around 18:00',
      'Benagil cave viewpoint',
      'Free time and photo stop in an Algarve coastal village',
      'Groups under 4 can also book it as a private tour'
    ],
    keywords: 'lisbon to seville private driver, benagil tour from lisbon'
  },
  'car-sevilla-ronda-mijas-malaga': {
    title: 'Seville to Málaga Private Driver via Ronda and Mijas',
    seo: 'Seville to Málaga via Ronda & Mijas, Private Driver',
    route: 'Seville > Ronda > Mijas > Málaga',
    duration: 'Full day, about 10 hours (08:00 departure, arrival in Málaga around 18:00)',
    summary: 'Travel across Andalusia by private car: the cliff-top town of Ronda, the white village of Mijas, then on to Málaga on the Mediterranean.',
    highlights: [
      'Depart Seville at 08:00, arrive in Málaga around 18:00',
      'Ronda: Puente Nuevo bridge and the gorge viewpoints',
      'Free time in Ronda old town',
      'A walk through the white village of Mijas with Mediterranean views'
    ],
    keywords: 'seville to malaga private driver, ronda day trip, private driver andalusia'
  }
};
const EN_IDS = Object.keys(EN);

/* ---------------- 공통 ---------------- */
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function jsonld(o) { return '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>'; }

let 캐시 = { at: 0, map: null };
async function 상품들() {
  if (캐시.map && Date.now() - 캐시.at < 10 * 60 * 1000) return 캐시.map;
  const map = {};
  try {
    const r = await 목록.handler({});
    const j = JSON.parse(r.body);
    (j.products || []).forEach(function (p) { map[p.id] = p; });
    캐시 = { at: Date.now(), map: map };
  } catch (e) {
    console.error('[en] 상품 읽기 실패:', e && e.message);
    if (캐시.map) return 캐시.map;
  }
  return map;
}

function priceOf(p) { return p && p.price && p.price.fromPerPersonEUR ? p.price.fromPerPersonEUR : null; }
function imgOf(p) { return (p && p.image) || SITE + '/og-image.png'; }

const ORG = {
  '@type': 'TravelAgency',
  '@id': SITE + '/#organization',
  name: 'Euforia Tour',
  alternateName: ['유포리아투어', 'EUFORIA DAS NUVENS, S.L.'],
  url: SITE + '/en/',
  logo: SITE + '/logo-euforia.png',
  telephone: '+34 611 209 095',
  email: 'euforia@euforiatour.com',
  address: { '@type': 'PostalAddress', streetAddress: 'Calle Gran Via 69, 8-10', postalCode: '28013', addressLocality: 'Madrid', addressCountry: 'ES' },
  areaServed: ['Spain', 'Portugal', 'Morocco'],
  openingHours: 'Mo-Fr 09:00-18:00'
};

const NAV = [
  ['/en/', 'Home'],
  ['/en/private-driver-spain', 'Private driver'],
  ['/en/ai-travel-agent', 'AI travel agent'],
  ['/en/group-tours', 'Groups & trade']
];

const CSS = `
:root{--navy:#24303A;--violet:#4A6E86;--teal:#52786C;--orange:#8E6139;--muted:#64707A;--line:#E4E6E8;--wash:#EEF1F3;}
*{box-sizing:border-box}html,body{margin:0;padding:0}
body{background:#F6F6F6;color:var(--navy);font-family:'Work Sans',system-ui,sans-serif;-webkit-font-smoothing:antialiased;line-height:1.6}
a{color:inherit}
.top{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:18px clamp(18px,4vw,56px);background:#fff;border-bottom:1.5px solid var(--line)}
.logo{display:flex;align-items:center;gap:12px;text-decoration:none}
.logo img{height:52px;width:auto}
.logo b{font-family:'Kanit',sans-serif;font-size:24px;line-height:1}
.logo small{display:block;font-size:11.5px;letter-spacing:1.4px;text-transform:uppercase;color:var(--muted);font-weight:700}
nav.main{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
nav.main a{text-decoration:none;font-size:13.5px;font-weight:700;color:var(--muted);padding:8px 13px;border-radius:999px}
nav.main a:hover{color:var(--violet);background:rgba(74,110,134,.08)}
nav.main a.on{background:var(--navy);color:#fff}
nav.main a.ko{border:1.5px solid var(--line)}
.hero{padding:42px clamp(18px,4vw,56px) 18px;max-width:1100px;margin:0 auto}
.eyebrow{display:inline-block;background:var(--navy);color:#fff;font-size:12px;font-weight:800;letter-spacing:1px;padding:6px 14px;border-radius:999px;margin-bottom:14px}
h1{font-family:'Kanit',sans-serif;font-weight:800;font-size:clamp(30px,4.4vw,48px);line-height:1.12;margin:0 0 14px}
.hero p.lead{font-size:16.5px;color:var(--muted);max-width:720px;margin:0 0 20px;font-weight:500}
.btns{display:flex;gap:10px;flex-wrap:wrap}
.btn{display:inline-block;text-decoration:none;font-weight:800;font-size:14.5px;padding:13px 22px;border-radius:12px;background:var(--navy);color:#fff;border:2px solid var(--navy)}
.btn.ghost{background:#fff;color:var(--navy)}
.sec{padding:14px clamp(18px,4vw,56px) 26px;max-width:1100px;margin:0 auto}
.card{background:#fff;border:1.5px solid var(--line);border-radius:22px;padding:30px clamp(18px,3vw,36px);box-shadow:0 16px 40px -26px rgba(36,48,58,.35)}
h2{font-family:'Kanit',sans-serif;font-weight:800;font-size:25px;margin:0 0 8px}
h3{font-size:17px;margin:0 0 6px}
.sub{color:var(--muted);margin:0 0 20px;font-size:14.5px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px}
.tour{display:flex;flex-direction:column;background:#fff;border:1.5px solid var(--line);border-radius:18px;overflow:hidden;text-decoration:none}
.tour img{width:100%;height:170px;object-fit:cover;display:block;background:var(--wash)}
.tour .b{padding:14px 16px 16px;display:flex;flex-direction:column;gap:6px;flex:1}
.tour .r{font-size:12px;font-weight:800;color:var(--violet);letter-spacing:.3px}
.tour .t{font-weight:800;font-size:15.5px;line-height:1.35}
.tour .p{margin-top:auto;font-weight:800;color:var(--teal);font-size:14px}
.feat{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:14px}
.feat div{background:var(--wash);border-radius:16px;padding:18px}
.feat p{margin:0;color:var(--muted);font-size:14px}
ol.steps{margin:0;padding-left:20px}ol.steps li{margin-bottom:8px}
ul.list{margin:0;padding-left:20px}ul.list li{margin-bottom:6px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:18px}
@media(max-width:760px){.two{grid-template-columns:1fr}}
.price{font-size:26px;font-weight:800;color:var(--teal)}
.note{font-size:13px;color:var(--muted)}
.facts{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;margin:16px 0}
.facts div{background:var(--wash);border-radius:12px;padding:12px 14px;font-size:14px}
.facts b{display:block;font-size:11.5px;letter-spacing:.8px;text-transform:uppercase;color:var(--muted)}
.photo{width:100%;max-height:420px;object-fit:cover;border-radius:20px;display:block}
details{border:1.5px solid var(--line);border-radius:14px;margin-bottom:10px;background:#fff}
details summary{cursor:pointer;padding:15px 18px;font-weight:800;list-style:none}
details summary::-webkit-details-marker{display:none}
details p{margin:0;padding:0 18px 16px;color:var(--muted)}
form.req{display:grid;grid-template-columns:1fr 1fr;gap:12px}
form.req label{display:flex;flex-direction:column;gap:5px;font-size:13px;font-weight:700}
form.req .full{grid-column:1/-1}
form.req input,form.req select,form.req textarea{font:inherit;font-size:15px;padding:11px 12px;border:1.5px solid var(--line);border-radius:10px;background:#fff;color:var(--navy)}
form.req textarea{min-height:96px}
form.req button{grid-column:1/-1;font:inherit;font-weight:800;font-size:15px;padding:14px;border:0;border-radius:12px;background:var(--navy);color:#fff;cursor:pointer}
@media(max-width:620px){form.req{grid-template-columns:1fr}}
.ok,.fail{display:none;border-radius:14px;padding:16px 18px;margin-bottom:14px;font-size:14.5px}
.ok{background:#EDF6F0;border:1.5px solid #9CC7AE}.fail{background:#FBEFEF;border:1.5px solid #E2A9A9}
.ok.show,.fail.show{display:block}
.copy{display:flex;gap:8px;align-items:center;background:var(--wash);border-radius:12px;padding:10px 12px;font-family:monospace;font-size:14px;word-break:break-all}
.copy button{font:inherit;font-family:'Work Sans',sans-serif;font-weight:800;font-size:12.5px;border:0;border-radius:8px;background:var(--navy);color:#fff;padding:7px 12px;cursor:pointer;flex:0 0 auto}
.prompt{background:var(--wash);border-radius:12px;padding:14px 16px;margin-bottom:10px;font-size:14.5px}
.chat{border:1.5px solid var(--line);border-radius:16px;padding:14px;background:#fff}
.chat .log{max-height:340px;overflow:auto;display:flex;flex-direction:column;gap:8px;margin-bottom:10px}
.chat .m{padding:10px 13px;border-radius:12px;font-size:14.5px;white-space:pre-wrap}
.chat .u{align-self:flex-end;background:var(--navy);color:#fff}
.chat .a{align-self:flex-start;background:var(--wash)}
.chat form{display:flex;gap:8px}
.chat input{flex:1;font:inherit;padding:11px 12px;border:1.5px solid var(--line);border-radius:10px}
.chat button{font:inherit;font-weight:800;border:0;border-radius:10px;background:var(--navy);color:#fff;padding:0 18px;cursor:pointer}
.crumb{font-size:13px;color:var(--muted);margin-bottom:10px}.crumb a{text-decoration:none}
footer{margin-top:30px;background:var(--navy);color:#DDE3E8;padding:34px clamp(18px,4vw,56px);font-size:13.5px}
footer .in{max-width:1100px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:22px}
footer h4{color:#fff;margin:0 0 8px;font-size:14px}
footer p{margin:0 0 6px}footer a{color:#fff}
footer .legal{max-width:1100px;margin:22px auto 0;border-top:1px solid rgba(255,255,255,.15);padding-top:14px;font-size:12.5px;color:#AEB8C1}
`;

function page(o) {
  const alt = o.ko
    ? '<link rel="alternate" hreflang="ko" href="' + SITE + o.ko + '">' +
      '<link rel="alternate" hreflang="en" href="' + SITE + o.path + '">' +
      '<link rel="alternate" hreflang="x-default" href="' + SITE + o.ko + '">'
    : '';
  const nav = NAV.map(function (n) {
    return '<a href="' + n[0] + '"' + (n[0] === o.nav ? ' class="on"' : '') + '>' + n[1] + '</a>';
  }).join('') + '<a class="ko" href="' + (o.ko || '/') + '" hreflang="ko" lang="ko">한국어</a>';
  return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
    '<title>' + esc(o.title) + '</title>\n' +
    '<meta name="description" content="' + esc(o.desc) + '">\n' +
    '<link rel="canonical" href="' + SITE + o.path + '">\n' + alt + '\n' +
    '<meta property="og:type" content="website"><meta property="og:locale" content="en_US">' +
    '<meta property="og:site_name" content="Euforia Tour">' +
    '<meta property="og:title" content="' + esc(o.title) + '">' +
    '<meta property="og:description" content="' + esc(o.desc) + '">' +
    '<meta property="og:url" content="' + SITE + o.path + '">' +
    '<meta property="og:image" content="' + esc(o.image || SITE + '/og-image.png') + '">' +
    '<meta name="twitter:card" content="summary_large_image">\n' +
    '<link rel="icon" href="/favicon-32.png">\n' +
    '<link rel="preconnect" href="https://fonts.googleapis.com">' +
    '<link href="https://fonts.googleapis.com/css2?family=Kanit:wght@700;800&family=Work+Sans:wght@400;500;700;800&display=swap" rel="stylesheet">\n' +
    '<style>' + CSS + '</style>\n' +
    (o.ld || []).map(jsonld).join('\n') + '\n</head>\n<body>\n' +
    '<header class="top"><a class="logo" href="/en/"><img src="/logo-euforia.png" alt="Euforia Tour logo"><span><b>Euforia Tour</b><small>Madrid · Spain local travel agency</small></span></a>' +
    '<nav class="main" aria-label="Main">' + nav + '</nav></header>\n<main>\n' + o.body + '\n</main>\n' + FOOTER + '\n' + SCRIPT + NA + '\n</body>\n</html>';
}

const FOOTER = `<footer>
<div class="in">
<div><h4>Euforia Tour</h4><p>Spain local travel agency based in Madrid. Private drivers, day trips, transfers, packages and group travel in Spain, Portugal and Morocco.</p></div>
<div><h4>Madrid office</h4><p>Calle Gran Via 69, 8-10, 28013 Madrid, Spain</p><p>Mon to Fri 09:00 to 18:00 (Spain time)</p><p><a href="tel:+34611209095">+34 611 209 095</a></p><p><a href="mailto:euforia@euforiatour.com">euforia@euforiatour.com</a></p></div>
<div><h4>Pages</h4><p><a href="/en/private-driver-spain">Private driver in Spain & Portugal</a></p><p><a href="/en/ai-travel-agent">AI travel agent</a></p><p><a href="/en/group-tours">Group tours & travel trade</a></p><p><a href="/terms.html" lang="ko">Terms (Korean)</a> · <a href="/privacy.html" lang="ko">Privacy (Korean)</a></p></div>
</div>
<div class="legal">EUFORIA DAS NUVENS, S.L. · NIF B44605574 · Travel agency registered in the Community of Madrid, CICMA 4443 · Seoul office: Suite 811, 8F Seogyo Jeil Bldg., 64 Yanghwa-ro, Mapo-gu, Seoul, Korea · CEO Yihyun Kim · © 2026 Euforia Tour</div>
</footer>`;

/* 네이버 애널리틱스 (2026-12-04) */
const NA = '<script src="https://wcs.pstatic.net/wcslog.js"></script><script>if(!wcs_add) var wcs_add = {};wcs_add["wa"] = "8e07cb01fa9c38";if(window.wcs && /(^|\\.)toureplus\\.co\\.kr$/.test(location.hostname)){wcs_do();}</script>';

/* 문의 보내기 · 복사 · AI 질문 — 모든 영문 쪽 공통 */
const SCRIPT = `<script>
(function(){
  function ref(){var d=new Date(),s=String(d.getFullYear()).slice(2)+('0'+(d.getMonth()+1)).slice(-2)+('0'+d.getDate()).slice(-2),c='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',e='';for(var i=0;i<4;i++)e+=c.charAt(Math.floor(Math.random()*c.length));return 'EU-'+s+'-'+e;}
  function safe(s){return String(s||'').replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  document.querySelectorAll('form.req').forEach(function(f){
    f.addEventListener('submit',function(e){
      e.preventDefault();
      var b=f.querySelector('button'),t=b.textContent;b.disabled=true;b.textContent='Sending...';
      var n=ref(),g=function(k){var x=f.querySelector('[name='+k+']');return x?x.value:'';};
      var extra=g('org')?('Organisation: '+g('org')+'\\n'):'';
      var v={name:g('name'),phone:g('phone'),email:g('email'),interest:g('interest')||'English site inquiry',people:g('people'),date:g('date'),
        message:'[영어 사이트 문의 · 영어로 답장 · 참조번호 '+n+'] ('+location.pathname+')\\n'+extra+g('message')};
      var ok=f.parentNode.querySelector('.ok'),fail=f.parentNode.querySelector('.fail');ok.classList.remove('show');fail.classList.remove('show');
      fetch('/.netlify/functions/send-inquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(v)})
      .then(function(r){return r.json().catch(function(){return null;}).then(function(d){return r.ok&&(!d||d.ok!==false);});})
      .catch(function(){return false;})
      .then(function(good){
        if(good){ok.innerHTML='<b>Request received.</b> Your reference is <b>'+n+'</b>.<br>This is not a confirmed booking yet. We will email you an itinerary and quote within 1 to 2 business days. Your booking is confirmed once the 30% deposit is paid.'+(v.interest?'<br>Tour: '+safe(v.interest):'');ok.classList.add('show');f.reset();}
        else fail.classList.add('show');
        b.disabled=false;b.textContent=t;(good?ok:fail).scrollIntoView({behavior:'smooth',block:'center'});
      });
    });
  });
  document.querySelectorAll('[data-copy]').forEach(function(btn){
    btn.addEventListener('click',function(){var s=btn.getAttribute('data-copy');(navigator.clipboard?navigator.clipboard.writeText(s):Promise.reject()).then(function(){btn.textContent='Copied';setTimeout(function(){btn.textContent='Copy';},1600);}).catch(function(){window.prompt('Copy this:',s);});});
  });
  var chat=document.getElementById('askForm');
  if(chat){
    var log=document.getElementById('askLog'),cid=null;
    chat.addEventListener('submit',function(e){
      e.preventDefault();var inp=chat.querySelector('input'),q=inp.value.trim();if(!q)return;inp.value='';
      var u=document.createElement('div');u.className='m u';u.textContent=q;log.appendChild(u);
      var a=document.createElement('div');a.className='m a';a.textContent='Thinking...';log.appendChild(a);log.scrollTop=log.scrollHeight;
      fetch('/api/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:'(Please answer in English) '+q,conversationId:cid,agentName:'English website'})})
      .then(function(r){return r.json();}).then(function(j){cid=j.conversationId||cid;a.textContent=j.answer||j.error||'Sorry, please try again or email euforia@euforiatour.com.';})
      .catch(function(){a.textContent='Sorry, please try again or email euforia@euforiatour.com.';})
      .then(function(){log.scrollTop=log.scrollHeight;});
    });
  }
})();
</script>`;

function form(o) {
  o = o || {};
  const opts = ['<option value="">Not decided yet</option>'].concat(EN_IDS.map(function (id) {
    const v = EN[id].title + ' (' + id + ')';
    return '<option value="' + esc(v) + '"' + (o.id === id ? ' selected' : '') + '>' + esc(EN[id].title) + '</option>';
  })).concat(['<option value="Multi-day package (English)">Multi-day package in Spain / Portugal</option>',
    '<option value="Group / travel trade quote (English)"' + (o.group ? ' selected' : '') + '>Group, company or travel trade quote</option>',
    '<option value="Cruise (English)">Cruise from Barcelona or Lisbon</option>']).join('');
  return '<div class="ok" role="status"></div><div class="fail" role="alert">Sorry, the request could not be sent. Please email <a href="mailto:euforia@euforiatour.com">euforia@euforiatour.com</a>.</div>' +
    '<form class="req">' +
    '<label>Your name<input name="name" required autocomplete="name"></label>' +
    '<label>Email<input name="email" type="email" required autocomplete="email"></label>' +
    '<label>Phone / WhatsApp (optional)<input name="phone" autocomplete="tel"></label>' +
    (o.group ? '<label>Organisation (optional)<input name="org" autocomplete="organization"></label>' : '') +
    '<label>Travel date<input name="date" type="date" required></label>' +
    '<label>Number of travellers<input name="people" type="number" min="1" max="500" required></label>' +
    '<label class="full">Tour<select name="interest">' + opts + '</select></label>' +
    '<label class="full">Message (hotel, flights, language you need, questions)<textarea name="message"></textarea></label>' +
    '<button type="submit">Send booking request</button>' +
    '<p class="note full" style="margin:0">Sending this form is a request, not a booking. No payment is taken here. See our <a href="/privacy.html">privacy policy</a> (Korean).</p>' +
    '</form>';
}

function tourCard(id, p) {
  const e = EN[id], pr = priceOf(p);
  return '<a class="tour" href="/en/tours/' + id + '"><img loading="lazy" src="' + esc(imgOf(p)) + '" alt="' + esc(e.route) + '">' +
    '<span class="b"><span class="r">' + esc(e.route) + '</span><span class="t">' + esc(e.title) + '</span>' +
    '<span class="p">' + (pr ? 'From €' + pr + ' per person' : 'Price on request') + '</span></span></a>';
}

const HOW = '<ol class="steps"><li><b>Send a request</b> with your date, group size and the tour you like.</li>' +
  '<li><b>Get your quote</b> by email within 1 to 2 business days, with the itinerary and final price.</li>' +
  '<li><b>Pay a 30% deposit</b> to confirm. The remaining 70% is due 2 weeks before your trip.</li></ol>';

/* ---------------- 쪽 ---------------- */
function home(m) {
  const cards = EN_IDS.map(function (id) { return tourCard(id, m[id]); }).join('');
  const body = `
<section class="hero"><span class="eyebrow">SPAIN LOCAL TRAVEL AGENCY · MADRID</span>
<h1>Your local travel agency in Spain, based in Madrid</h1>
<p class="lead">Euforia Tour runs private car and driver day trips, city-to-city transfers, multi-day packages, cruises and group travel across Spain, Portugal and Morocco. We are a Spanish company with our own office on Gran Vía, Madrid.</p>
<div class="btns"><a class="btn" href="#tours">See private tours</a><a class="btn ghost" href="#request">Request a quote</a><a class="btn ghost" href="/en/ai-travel-agent">Ask our AI travel agent</a></div></section>
<section class="sec"><div class="card"><h2>What we do</h2><p class="sub">Planned and operated from Madrid, not resold from overseas.</p>
<div class="feat">
<div><h3>Private driver & day trips</h3><p>Your own car and driver from Madrid to Toledo and Segovia, or between cities like Barcelona, Madrid, Lisbon, Seville and Porto. <a href="/en/private-driver-spain">Details</a></p></div>
<div><h3>Multi-day packages</h3><p>Spain, Portugal and Iberia tours from 6 to 17 days, with hotels and transport arranged locally. Ask us for an English quote.</p></div>
<div><h3>Cruises</h3><p>Mediterranean and Atlantic cruises from Barcelona and Lisbon, plus pre- and post-cruise days on land.</p></div>
<div><h3>Groups & travel trade</h3><p>Companies, schools, associations and travel agencies: hotels, vehicles, guides and tickets in one quote. <a href="/en/group-tours">Details</a></p></div>
</div></div></section>
<section class="sec" id="tours"><div class="card"><h2>Popular private tours and transfers</h2><p class="sub">Prices are per person for groups of 4 or more. Your final price is confirmed in the quote.</p>
<div class="grid">${cards}</div></div></section>
<section class="sec"><div class="card two"><div><h2>How booking works</h2>${HOW}</div>
<div><h2>Why book a local agency</h2><ul class="list"><li>Registered travel agency in the Community of Madrid (CICMA 4443), company EUFORIA DAS NUVENS, S.L.</li><li>We plan, drive and support your trip from Madrid, with offices in Madrid and Seoul.</li><li>If a tour does not reach its minimum group size, your deposit is refunded in full.</li><li>We reply to English requests in English. Tell us the language you need for drivers and guides.</li></ul></div></div></section>
<section class="sec"><div class="card"><h2>AI travel agent</h2><p class="sub">Ask our AI about tours, prices and routes at any hour, or let your own AI assistant (ChatGPT, Claude and others) search our tours and send a booking request for you.</p><a class="btn" href="/en/ai-travel-agent">Open the AI travel agent</a></div></section>
<section class="sec" id="request"><div class="card"><h2>Request a quote</h2><p class="sub">Tell us when and how many. We reply in English by email.</p>${form()}</div></section>`;
  return page({
    path: '/en/', ko: '/', nav: '/en/',
    title: 'Spain Local Travel Agency in Madrid | Euforia Tour',
    desc: 'Spain local travel agency in Madrid. Private driver day trips, transfers between Spanish and Portuguese cities, packages, cruises and group tours.',
    body: body,
    ld: [Object.assign({ '@context': 'https://schema.org' }, ORG, {
      description: 'Spain local travel agency based in Madrid: private car and driver tours, transfers, packages, cruises and group travel in Spain, Portugal and Morocco.',
      knowsLanguage: ['ko', 'en'],
      keywords: 'spain travel agency, spain local travel agency, private driver spain, madrid private tours, toledo day trip from madrid, ai travel agent'
    }), { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Euforia Tour', url: SITE + '/en/', inLanguage: 'en' }]
  });
}

function driver(m) {
  const cards = EN_IDS.map(function (id) { return tourCard(id, m[id]); }).join('');
  const body = `
<section class="hero"><span class="eyebrow">PRIVATE DRIVER · SPAIN & PORTUGAL</span>
<h1>Private driver in Spain and Portugal</h1>
<p class="lead">A car and driver just for your group. Use it for a day trip from Madrid, or to travel between cities with sightseeing stops on the way, instead of trains and luggage transfers.</p>
<div class="btns"><a class="btn" href="#request">Request a driver</a><a class="btn ghost" href="#tours">See routes</a></div></section>
<section class="sec"><div class="card two"><div><h2>What is included</h2><ul class="list">${COMMON_INC.map(function (x) { return '<li>' + x + '</li>'; }).join('')}<li>Hotel or station pickup as agreed in your quote</li></ul></div>
<div><h2>Good to know</h2><ul class="list"><li>Listed prices are per person for 4 or more travellers. Groups up to 30 are possible.</li><li>Entrance tickets, meals and personal expenses are not included.</li><li>Vehicles under 9 seats come with a driver from our Korean team. Larger vehicles have a local driver. Tell us if you need an English-speaking driver or guide and we will confirm it in your quote.</li><li>Times are estimates and can change with traffic and the season.</li></ul></div></div></section>
<section class="sec" id="tours"><div class="card"><h2>Routes and day trips</h2><p class="sub">Day trips from Madrid and one-way transfers with sightseeing stops. Other routes on request.</p><div class="grid">${cards}</div></div></section>
<section class="sec"><div class="card"><h2>Frequently asked questions</h2>
<details><summary>Can I book a private driver for fewer than 4 people?</summary><p>Yes, in most cases. The listed per-person price is based on 4 or more travellers, so smaller groups get a separate private quote.</p></details>
<details><summary>Can you pick us up from the airport or our hotel?</summary><p>Yes. Write your hotel, train or flight details in the request and we include the pickup in your quote.</p></details>
<details><summary>Is the driver also a guide?</summary><p>The driver takes you between places and gives you free time at each stop. Guiding is only included if it is written in your quote.</p></details>
<details><summary>When is my booking confirmed?</summary><p>After you receive the quote and pay the 30% deposit. If the minimum group size is not reached, the deposit is refunded in full.</p></details>
</div></section>
<section class="sec" id="request"><div class="card"><h2>Request a private driver</h2><p class="sub">Tell us your route, date and group size.</p>${form()}</div></section>`;
  const faq = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [
    ['Can I book a private driver for fewer than 4 people?', 'Yes, in most cases. The listed per-person price is based on 4 or more travellers, so smaller groups get a separate private quote.'],
    ['Can you pick us up from the airport or our hotel?', 'Yes. Write your hotel, train or flight details in the request and we include the pickup in your quote.'],
    ['Is the driver also a guide?', 'The driver takes you between places and gives you free time at each stop. Guiding is only included if it is written in your quote.'],
    ['When is my booking confirmed?', 'After you receive the quote and pay the 30% deposit. If the minimum group size is not reached, the deposit is refunded in full.']
  ].map(function (q) { return { '@type': 'Question', name: q[0], acceptedAnswer: { '@type': 'Answer', text: q[1] } }; }) };
  const items = { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Private driver routes in Spain and Portugal',
    itemListElement: EN_IDS.map(function (id, k) { return { '@type': 'ListItem', position: k + 1, url: SITE + '/en/tours/' + id, name: EN[id].title }; }) };
  return page({
    path: '/en/private-driver-spain', ko: '/move.html', nav: '/en/private-driver-spain',
    title: 'Private Driver in Spain & Portugal | Euforia Tour',
    desc: 'Private driver in Spain and Portugal from a Madrid agency. Toledo and Segovia day trips, Madrid to Barcelona or Lisbon transfers with stops.',
    body: body, ld: [faq, items]
  });
}

function aiPage() {
  const prompts = [
    'Find me a private day trip from Madrid to Toledo and Segovia for 4 adults on a date next month, and tell me the price per person.',
    'Plan a 7-day Spain and Portugal trip by private car from Madrid to Lisbon, and send a booking request to Euforia Tour.',
    'Which private transfer from Barcelona to Madrid stops at Montserrat, and what is included?'
  ];
  const body = `
<section class="hero"><span class="eyebrow">AI TRAVEL AGENT · SPAIN</span>
<h1>AI travel agent for Spain and Portugal</h1>
<p class="lead">Ask our AI about tours, prices and routes at any hour. Or connect your own AI assistant, let it search our tours and send a booking request for you. A person on our team then checks it and emails you a quote.</p>
<div class="btns"><a class="btn" href="#ask">Ask the AI now</a><a class="btn ghost" href="#connect">Use your own AI</a></div></section>
<section class="sec" id="ask"><div class="card"><h2>1. Ask our AI travel agent</h2><p class="sub">Type in English. It knows our tours, prices, inclusions and booking rules.</p>
<div class="chat"><div class="log" id="askLog"><div class="m a">Hi, I am the Euforia Tour AI. Where in Spain or Portugal would you like to go, when, and how many of you are travelling?</div></div>
<form id="askForm"><input placeholder="e.g. Day trip from Madrid to Toledo for 5 people" aria-label="Your question"><button type="submit">Ask</button></form></div>
<p class="note">AI answers are for planning. Prices are reference prices; your final price comes in the quote from our team.</p></div></section>
<section class="sec" id="connect"><div class="card"><h2>2. Let your own AI assistant book for you</h2><p class="sub">ChatGPT, Claude and other assistants that support MCP connectors can use our tour server directly.</p>
<h3>MCP server address</h3><div class="copy"><span>${SITE}/mcp</span><button type="button" data-copy="${SITE}/mcp">Copy</button></div>
<p class="note">Add it as a custom connector (no sign-in needed). Tools: search_tours, get_tour, ask_euforia, request_booking.</p>
<h3 style="margin-top:18px">For assistants that only browse the web</h3><p>Ask them to read <a href="/llms.txt">toureplus.co.kr/llms.txt</a> or the tour list at <a href="/products.json">toureplus.co.kr/products.json</a>. Developers can use the <a href="/openapi.json">OpenAPI description</a>.</p>
<h3 style="margin-top:18px">Example prompts</h3>${prompts.map(function (p) { return '<div class="prompt">' + esc(p) + '</div>'; }).join('')}</div></section>
<section class="sec"><div class="card"><h2>3. What happens after an AI booking request</h2>${HOW}<p class="note">An AI can only send a booking request. It cannot confirm a booking or take payment.</p></div></section>
<section class="sec"><div class="card"><h2>Frequently asked questions</h2>
<details><summary>What is an AI travel agent?</summary><p>An assistant that answers travel questions and handles simple tasks like finding a tour and sending a request. Ours is connected to our real tour list and booking process in Madrid.</p></details>
<details><summary>Is my booking confirmed when the AI sends it?</summary><p>No. The AI sends a request. Our team emails you a quote within 1 to 2 business days, and the booking is confirmed after the 30% deposit.</p></details>
<details><summary>Can ChatGPT or Claude book Euforia Tour for me?</summary><p>Yes, if your assistant supports custom MCP connectors. Add ${SITE}/mcp and ask it to find a tour and send a booking request.</p></details>
<details><summary>When does a person reply?</summary><p>The AI answers at any hour. Our team works Monday to Friday, 09:00 to 18:00 Spain time.</p></details>
</div></section>
<section class="sec" id="request"><div class="card"><h2>Prefer a person? Send a request</h2>${form()}</div></section>`;
  const faq = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [
    ['What is an AI travel agent?', 'An assistant that answers travel questions and handles simple tasks like finding a tour and sending a request. Ours is connected to our real tour list and booking process in Madrid.'],
    ['Is my booking confirmed when the AI sends it?', 'No. The AI sends a request. Our team emails you a quote within 1 to 2 business days, and the booking is confirmed after the 30% deposit.'],
    ['Can ChatGPT or Claude book Euforia Tour for me?', 'Yes, if your assistant supports custom MCP connectors. Add ' + SITE + '/mcp and ask it to find a tour and send a booking request.'],
    ['When does a person reply?', 'The AI answers at any hour. Our team works Monday to Friday, 09:00 to 18:00 Spain time.']
  ].map(function (q) { return { '@type': 'Question', name: q[0], acceptedAnswer: { '@type': 'Answer', text: q[1] } }; }) };
  return page({
    path: '/en/ai-travel-agent', ko: '/ai.html', nav: '/en/ai-travel-agent',
    title: 'AI Travel Agent for Spain & Portugal | Euforia Tour',
    desc: 'Ask our AI travel agent about Spain and Portugal tours, or let ChatGPT or Claude send a booking request through our MCP server. Quotes from our Madrid team.',
    body: body, ld: [faq]
  });
}

function group() {
  const body = `
<section class="hero"><span class="eyebrow">GROUPS · COMPANIES · TRAVEL TRADE</span>
<h1>Group tour operator in Spain and Portugal</h1>
<p class="lead">From our Madrid office we arrange hotels, vehicles, guides, restaurants and tickets for groups in Spain, Portugal and Morocco, and run the trip on the ground.</p>
<div class="btns"><a class="btn" href="#request">Request a group quote</a><a class="btn ghost" href="mailto:euforia@euforiatour.com">Email us</a></div></section>
<section class="sec"><div class="card"><h2>Who we work with</h2><div class="feat">
<div><h3>Travel agencies</h3><p>Ground handling in Spain, Portugal and Morocco: hotels, vehicles, guides and tour leaders, restaurants and entrance tickets.</p></div>
<div><h3>Companies and institutions</h3><p>Incentive trips, business travel, study visits and VIP arrangements.</p></div>
<div><h3>Associations, schools, clubs</h3><p>Theme trips such as pilgrimages, the Camino de Santiago, golf and football matches.</p></div>
<div><h3>Cruise groups</h3><p>Days before and after embarkation in Barcelona or Lisbon, and shore excursions.</p></div>
</div></div></section>
<section class="sec"><div class="card two"><div><h2>What we arrange locally</h2><ul class="list">
<li><b>Vehicles:</b> our own and partner vehicles, matched to group size and distance.</li>
<li><b>Guides:</b> guides and museum docents (Prado, Reina Sofía and more). Tell us the language you need.</li>
<li><b>Hotels, restaurants, tickets:</b> booked to your itinerary and budget, including timed entries such as the Alhambra and Sagrada Família.</li>
<li><b>Extras:</b> La Liga matches, flamenco and other shows.</li>
<li><b>Cruises:</b> Royal Caribbean Club Royal partner and MSC Cruises partner agency.</li></ul></div>
<div><h2>How to get a quote</h2><ol class="steps"><li>Send your dates, group size, cities or itinerary, hotel category and budget.</li><li>Within 1 to 2 business days we send an itinerary and itemised quote.</li><li>We adjust it together, then confirm with a deposit.</li></ol>
<p class="note">Travel agencies can email an itinerary directly to <a href="mailto:euforia@euforiatour.com">euforia@euforiatour.com</a>.</p></div></div></section>
<section class="sec" id="request"><div class="card"><h2>Request a group quote</h2>${form({ group: true })}</div></section>`;
  return page({
    path: '/en/group-tours', ko: '/group.html', nav: '/en/group-tours',
    title: 'Group Tour Operator in Spain & Portugal | Euforia Tour',
    desc: 'Group tours, incentives and ground handling in Spain, Portugal and Morocco, run from Madrid. Hotels, vehicles, guides and tickets in one quote.',
    body: body,
    ld: [{ '@context': 'https://schema.org', '@type': 'Service', name: 'Group travel and ground handling in Spain and Portugal', serviceType: 'Group tour operator', areaServed: ['Spain', 'Portugal', 'Morocco'], provider: { '@id': SITE + '/#organization', '@type': 'TravelAgency', name: 'Euforia Tour' }, url: SITE + '/en/group-tours' }]
  });
}

function tour(id, p) {
  const e = EN[id], pr = priceOf(p), img = imgOf(p);
  const min = (p && p.groupSize && p.groupSize.min) || 4, max = (p && p.groupSize && p.groupSize.max) || 30;
  const others = EN_IDS.filter(function (x) { return x !== id; }).slice(0, 3);
  const body = `
<section class="hero"><div class="crumb"><a href="/en/">Home</a> › <a href="/en/private-driver-spain">Private driver</a> › ${esc(e.route)}</div>
<span class="eyebrow">PRIVATE CAR & DRIVER</span><h1>${esc(e.title)}</h1><p class="lead">${esc(e.summary)}</p>
<div class="btns"><a class="btn" href="#request">Request this tour</a><a class="btn ghost" href="/en/ai-travel-agent#ask">Ask the AI</a></div></section>
<section class="sec"><img class="photo" src="${esc(img)}" alt="${esc(e.route)}"></section>
<section class="sec"><div class="card"><div class="price">${pr ? 'From €' + pr + ' per person' : 'Price on request'}</div>
<p class="note">${pr ? 'Based on ' + min + ' or more travellers. ' : ''}Your final price depends on group size, date and season and is confirmed in your quote.</p>
<div class="facts"><div><b>Route</b>${esc(e.route)}</div><div><b>Duration</b>${esc(e.duration)}</div><div><b>Group size</b>${min} to ${max} travellers (smaller groups on request)</div></div>
<div class="two"><div><h2>Highlights</h2><ul class="list">${e.highlights.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('')}<li>Deposit refunded in full if the minimum group size is not reached</li></ul></div>
<div><h2>Included</h2><ul class="list">${COMMON_INC.map(function (h) { return '<li>' + h + '</li>'; }).join('')}</ul><h2 style="margin-top:16px">Not included</h2><ul class="list">${COMMON_EXC.map(function (h) { return '<li>' + h + '</li>'; }).join('')}</ul></div></div>
<p class="note">Drivers for small vehicles come from our Korean team. If you need an English-speaking driver or guide, say so in your request and we will confirm it in the quote.</p></div></section>
<section class="sec"><div class="card"><h2>How booking works</h2>${HOW}</div></section>
<section class="sec" id="request"><div class="card"><h2>Request this tour</h2>${form({ id: id })}</div></section>
<section class="sec"><div class="card"><h2>Other private routes</h2><div class="grid">${others.map(function (x) { return tourCard(x, 캐시.map && 캐시.map[x]); }).join('')}</div></div></section>`;
  const trip = {
    '@context': 'https://schema.org', '@type': 'TouristTrip', name: e.title, description: e.summary,
    url: SITE + '/en/tours/' + id, image: img, inLanguage: 'en', keywords: e.keywords,
    provider: { '@id': SITE + '/#organization', '@type': 'TravelAgency', name: 'Euforia Tour', url: SITE + '/en/' },
    itinerary: { '@type': 'ItemList', itemListElement: e.route.split(' > ').map(function (n, k) { return { '@type': 'ListItem', position: k + 1, item: { '@type': 'Place', name: n } }; }) },
    potentialAction: { '@type': 'ReserveAction', name: 'Booking request (confirmed after quote and deposit)',
      target: { '@type': 'EntryPoint', urlTemplate: SITE + '/en/tours/' + id + '#request', inLanguage: 'en' } }
  };
  if (pr) trip.offers = { '@type': 'Offer', price: String(pr), priceCurrency: 'EUR', availability: 'https://schema.org/InStock', url: SITE + '/en/tours/' + id };
  const crumb = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Euforia Tour', item: SITE + '/en/' },
    { '@type': 'ListItem', position: 2, name: 'Private driver', item: SITE + '/en/private-driver-spain' },
    { '@type': 'ListItem', position: 3, name: e.title, item: SITE + '/en/tours/' + id }] };
  return page({
    path: '/en/tours/' + id, ko: '/p/' + id, nav: '',
    title: e.seo + ' | Euforia Tour',
    desc: (e.summary.length > 150 ? e.summary.slice(0, 147) + '...' : e.summary) + (pr ? ' From €' + pr + '.' : ''),
    image: img, body: body, ld: [trip, crumb]
  });
}

function notFound() {
  return page({ path: '/en/', ko: '', nav: '', title: 'Page not found | Euforia Tour', desc: 'Page not found.',
    body: '<section class="hero"><h1>Page not found</h1><p class="lead">This page does not exist. <a href="/en/">Go to the English home page</a>.</p></section>' });
}

/* ---------------- 입구 ---------------- */
exports.EN_IDS = EN_IDS;
exports.handler = async function (event) {
  event = event || {};
  const q = event.queryStringParameters || {};
  let path = String(q.path || '').trim();
  if (!path) {
    const raw = String(event.rawUrl || event.path || '');
    const m = raw.match(/\/en\/?([^?#]*)/);
    path = m ? m[1] : '';
  }
  path = path.replace(/^\/+|\/+$/g, '').replace(/\.html$/, '');

  const m = await 상품들();
  let html, code = 200;
  if (path === '' || path === 'index') html = home(m);
  else if (path === 'private-driver-spain') html = driver(m);
  else if (path === 'ai-travel-agent') html = aiPage();
  else if (path === 'group-tours') html = group();
  else if (path.indexOf('tours/') === 0 && EN[path.slice(6)]) html = tour(path.slice(6), m[path.slice(6)]);
  else { html = notFound(); code = 404; }

  return {
    statusCode: code,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600', 'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=86400, stale-while-revalidate=604800', 'Content-Language': 'en' },
    body: html
  };
};
