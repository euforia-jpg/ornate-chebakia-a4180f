/* ============================================================
   네이버 애널리틱스 (2026-12)
   - 사이트 ID: 8e07cb01fa9c38
   - 모든 쪽에서 바로 불러옵니다 (동의 띠 없음, 2026-12-04 결정).
   - 예약문의 · 입금확인 · 경기 예약이 실제로 접수되면 전환으로 셉니다.
     (send-inquiry · send-matchday-booking = 신청/예약 4, send-deposit = 구매완료 1)
     쪽마다 고칠 필요 없이, 이 파일이 접수 요청의 성공 응답을 보고 셉니다.
   - toureplus.co.kr 에서만 작동합니다 (미리보기 주소에서는 꺼짐).
   - 무슨 문제가 생겨도 손님 화면에는 영향이 없습니다.
============================================================ */
(function () {
  'use strict';
  if (window.__euNwa) return; window.__euNwa = true;
  if (!/(^|\.)toureplus\.co\.kr$/.test(location.hostname)) return;

  var 사이트ID = '8e07cb01fa9c38';
  var 켜짐 = false, 대기 = [];

  function 켜기() {
    if (켜짐) return; 켜짐 = true;
    window.wcs_add = window.wcs_add || {};
    window.wcs_add['wa'] = 사이트ID;
    var s = document.createElement('script');
    s.src = 'https://wcs.pstatic.net/wcslog.js';
    s.async = true;
    s.onload = function () {
      try { if (window.wcs) { window.wcs_do(); while (대기.length) 전환(대기.shift()); } } catch (e) {}
    };
    document.head.appendChild(s);
  }

  function 전환(종류) {
    if (!켜짐) return;
    try {
      if (window.wcs && window.wcs.cnv) {
        var _nasa = {}; _nasa['cnv'] = window.wcs.cnv(종류, '1'); window.wcs_do(_nasa);
      } else { 대기.push(종류); }
    } catch (e) {}
  }
  window.euConv = 전환;

  /* 접수 성공을 보고 전환으로 셉니다 */
  var 원래fetch = window.fetch;
  if (원래fetch) {
    window.fetch = function (입력, 설정) {
      var p = 원래fetch.apply(this, arguments);
      try {
        var 주소 = typeof 입력 === 'string' ? 입력 : (입력 && 입력.url) || '';
        var 방식 = ((설정 && 설정.method) || (입력 && 입력.method) || 'GET').toUpperCase();
        var m = 주소.match(/\/\.netlify\/functions\/(send-inquiry|send-deposit|send-matchday-booking)/);
        if (m && 방식 === 'POST') {
          p.then(function (res) {
            if (!res || !res.ok) return;
            res.clone().json().catch(function () { return null; }).then(function (d) {
              if (d && d.ok === false) return;
              전환(m[1] === 'send-deposit' ? '1' : '4');
            });
          }).catch(function () {});
        }
      } catch (e) {}
      return p;
    };
  }

  /* 모든 방문을 바로 집계합니다 (2026-12-04 대표님 결정: 동의 띠 없이 바로 켜기) */
  켜기();
})();
