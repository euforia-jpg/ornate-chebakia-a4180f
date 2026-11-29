/* ============================================================
   홈페이지 복사 방지 (2026-11-30)
   - 글자 드래그 · 복사 · 오른쪽 클릭 · 사진 저장(끌기, 길게 누르기) ·
     소스 보기(Ctrl+U) · 페이지 저장(Ctrl+S) · 개발자 도구 단축키를 막습니다.
   - 손님이 꼭 복사해야 하는 곳은 열어 둡니다:
       입력칸 · AI 상담창 · 맨 아래 연락처(footer) · 메일/전화 링크 ·
       class="allow-copy" 를 붙인 곳
   - 검색엔진(구글 · 네이버)과 AI 에이전트가 읽는 데는 영향이 없습니다.
     (사람이 쓰는 브라우저 화면에서만 막습니다)
   ※ 웹페이지는 브라우저로 보내지는 순간 화면 캡처 · 소스 보기로 볼 수 있어서
     100% 막는 방법은 없습니다. 손으로 베끼기 어렵게 만드는 장치입니다.
============================================================ */
(function () {
  if (window.__euforiaProtect) return;
  window.__euforiaProtect = true;

  var 허용 = 'input, textarea, select, [contenteditable="true"], .evc-win, .evc-bub, footer, .allow-copy, a[href^="mailto:"], a[href^="tel:"]';

  function 허용된곳(el) {
    try { return !!(el && el.closest && el.closest(허용)); } catch (e) { return false; }
  }

  /* 1. 글자 선택 · 사진 끌기 · 길게 눌러 저장 막기 */
  var css = document.createElement('style');
  css.textContent =
    'html body{-webkit-user-select:none;-moz-user-select:none;-ms-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    'html body img, html body picture, html body video, html body svg{-webkit-user-drag:none;user-drag:none;-webkit-touch-callout:none}' +
    'input, textarea, select, [contenteditable="true"], .evc-win, .evc-win *, footer, footer *, .allow-copy, .allow-copy *, a[href^="mailto:"], a[href^="tel:"]' +
    '{-webkit-user-select:text;-moz-user-select:text;-ms-user-select:text;user-select:text;-webkit-touch-callout:default}';
  (document.head || document.documentElement).appendChild(css);

  /* 2. 오른쪽 클릭 메뉴 막기 (입력칸 · 상담창 · 연락처는 그대로) */
  document.addEventListener('contextmenu', function (e) {
    if (허용된곳(e.target)) return;
    e.preventDefault();
  }, true);

  /* 3. 복사 · 잘라내기 막기 — 허용된 곳 밖이면 출처 문구만 복사됩니다 */
  function 복사막기(e) {
    var sel = window.getSelection && window.getSelection();
    var 시작 = sel && sel.anchorNode && (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement);
    if (허용된곳(e.target) || 허용된곳(시작)) return;
    e.preventDefault();
    try {
      if (e.clipboardData) e.clipboardData.setData('text/plain', '© 유포리아투어 Euforia Tour · 무단 복제·전재 금지 · ' + location.href);
    } catch (x) {}
  }
  document.addEventListener('copy', 복사막기, true);
  document.addEventListener('cut', 복사막기, true);

  /* 4. 사진 · 글자 끌어서 빼가기 막기 */
  document.addEventListener('dragstart', function (e) {
    if (허용된곳(e.target)) return;
    e.preventDefault();
  }, true);

  /* 5. 단축키 막기: 소스 보기 · 저장 · 개발자 도구 · 전체 선택 */
  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase();
    var c = e.code || '';
    if (/^Key[A-Z]$/.test(c)) k = c.slice(3).toLowerCase();   /* 맥에서 Option 을 누르면 글자가 바뀌어서 자판 위치로 봅니다 */
    var 컨트롤 = e.ctrlKey || e.metaKey;
    if (허용된곳(e.target)) {
      if (!(컨트롤 && (k === 'u' || k === 's'))) return;
    }
    var 막기 =
      k === 'f12' ||
      (컨트롤 && (k === 'u' || k === 's' || k === 'a')) ||
      (컨트롤 && e.shiftKey && (k === 'i' || k === 'j' || k === 'c')) ||
      (e.metaKey && e.altKey && (k === 'i' || k === 'j' || k === 'c' || k === 'u'));
    if (막기) { e.preventDefault(); e.stopPropagation(); }
  }, true);
})();
