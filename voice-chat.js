/* ============================================================
   유포리아 AI 음성 상담 (홈페이지 오른쪽 아래 상담 버튼)
   - 마이크 버튼을 누르면 손을 쓰지 않고 말로 상담합니다.
     손님이 말을 멈추면 알아서 보내고, 답을 목소리로 읽어 준 뒤
     다시 듣기 시작합니다. 아무 말이 없으면 잠시 쉽니다.
   - 글자로 물어봐도 됩니다.
   - 상담 내용은 손님 브라우저에 30일 동안 기억해서, 다른 페이지로
     가거나 다음에 다시 와도 이어서 상담합니다.
   - 같은 내용이 관리자 「문의함 > AI 상담」에도 상담 한 건으로 쌓입니다.
   - 서버 함수: /.netlify/functions/ai-consult (상담), ai-tts (목소리)
============================================================ */
(function () {
  if (window.__euforiaVoiceChat) return;
  window.__euforiaVoiceChat = true;

  /* 복사 방지 장치도 같이 불러옵니다 (이 상담창이 들어간 모든 페이지에 적용) */
  if (!window.__euforiaProtect) {
    var 보호 = document.createElement('script');
    보호.src = '/protect.js';
    보호.defer = true;
    document.head.appendChild(보호);
  }

  var 저장키 = 'euforia-ai-consult-v1';
  var 보관일 = 30;
  var 첫인사 = '안녕하세요, 저는 유포리아투어 AI 음성 상담원 유포리아예요. 아래 빨간 마이크 버튼을 누르고 편하게 말씀하세요. 스페인·포르투갈 여행 상품, 요금, 예약 방법을 모두 알고 있어요. 글로 물어보셔도 돼요.';
  var 말풍선키 = 'euforia-ai-bubble-hide';

  // 예전 채팅창이 남아 있으면 치웁니다 (중복 방지)
  ['chatFab', 'chatWindow'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el && el.parentNode) el.parentNode.removeChild(el);
  });

  /* ---------------- 모양 ---------------- */
  var css = '' +
    '.evc-fab{position:fixed;right:20px;bottom:20px;z-index:310;width:60px;height:60px;border-radius:50%;border:0;cursor:pointer;' +
    'background:linear-gradient(135deg,var(--navy,#24303A),#4A6E86);box-shadow:0 8px 24px rgba(20,30,40,.28);display:flex;align-items:center;justify-content:center;padding:0}' +
    '.evc-fab svg{width:32px;height:32px}' +
    '.evc-fab .evc-dot{position:absolute;right:2px;top:2px;width:18px;height:18px;border-radius:50%;background:#E8505B;display:flex;align-items:center;justify-content:center;border:2px solid #fff}' +
    '.evc-fab .evc-dot svg{width:10px;height:10px}' +
    '.evc-win{position:fixed;right:20px;bottom:92px;z-index:310;width:370px;max-width:calc(100vw - 24px);height:560px;max-height:calc(100vh - 120px);' +
    'background:#fff;border-radius:18px;box-shadow:0 18px 48px rgba(20,30,40,.28);display:none;flex-direction:column;overflow:hidden;font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif}' +
    '.evc-win.open{display:flex}' +
    '.evc-head{background:var(--navy,#24303A);color:#fff;padding:12px 12px 12px 14px;display:flex;align-items:center;gap:10px}' +
    '.evc-av{position:relative;width:42px;height:42px;flex:none;border-radius:50%;background:linear-gradient(135deg,#4A6E86,#2f4556);display:flex;align-items:center;justify-content:center}' +
    '.evc-av svg{width:26px;height:26px}' +
    '.evc-av:after{content:"";position:absolute;right:-1px;bottom:-1px;width:12px;height:12px;border-radius:50%;background:#34C27A;border:2px solid var(--navy,#24303A)}' +
    '.evc-head .evc-t{flex:1;min-width:0;font-weight:800;font-size:14px;line-height:1.25}' +
    '.evc-head .evc-t small{display:flex;align-items:center;gap:5px;font-weight:500;font-size:11.5px;opacity:.85;margin-top:3px}' +
    '.evc-head .evc-t small i{width:7px;height:7px;border-radius:50%;background:#34C27A;display:block;flex:none}' +
    '.evc-head .evc-t small.busy i{background:#E8505B;animation:evcBlink 1s infinite}' +
    '@keyframes evcBlink{50%{opacity:.3}}' +
    '.evc-bub{position:fixed;right:20px;bottom:92px;z-index:309;max-width:calc(100vw - 40px);background:#fff;color:#24303A;border-radius:16px 16px 4px 16px;padding:10px 34px 10px 14px;' +
    'box-shadow:0 8px 24px rgba(20,30,40,.18);font-family:"Pretendard Variable",Pretendard,system-ui,sans-serif;cursor:pointer;opacity:0;transform:translateY(8px);transition:opacity .35s,transform .35s;pointer-events:none}' +
    '.evc-bub.show{opacity:1;transform:none;pointer-events:auto}' +
    '.evc-bub b{display:flex;align-items:center;gap:6px;font-size:13.5px;font-weight:800;white-space:nowrap}' +
    '.evc-bub span.s{display:block;font-size:12.5px;color:#5b6573;margin-top:2px;white-space:nowrap}' +
    '.evc-bub .x{position:absolute;right:6px;top:6px;width:22px;height:22px;border:0;background:none;color:#9aa1ad;font-size:14px;cursor:pointer;line-height:22px;padding:0}' +
    '.evc-wave{display:inline-flex;gap:2px;align-items:center;height:14px}' +
    '.evc-wave i{display:block;width:3px;border-radius:2px;background:#E8505B;animation:evcWave 1s ease-in-out infinite}' +
    '.evc-wave i:nth-child(1){height:7px}.evc-wave i:nth-child(2){height:13px;animation-delay:.15s}.evc-wave i:nth-child(3){height:9px;animation-delay:.3s}.evc-wave i:nth-child(4){height:5px;animation-delay:.45s}' +
    '@keyframes evcWave{50%{transform:scaleY(.4)}}' +
    '.evc-hb{background:rgba(255,255,255,.12);border:0;color:#fff;width:32px;height:32px;border-radius:8px;cursor:pointer;font-size:15px;display:flex;align-items:center;justify-content:center}' +
    '.evc-hb:hover{background:rgba(255,255,255,.22)}' +
    '.evc-body{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:#FAFAFC}' +
    '.evc-m{max-width:84%;padding:10px 13px;border-radius:14px;font-size:14px;line-height:1.55;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere}' +
    '.evc-m.bot{background:var(--wash-violet,#EEF0F8);color:var(--ink,#1d2530);align-self:flex-start;border-bottom-left-radius:4px}' +
    '.evc-m.user{background:var(--navy,#24303A);color:#fff;align-self:flex-end;border-bottom-right-radius:4px}' +
    '.evc-m.user .evc-v{display:block;font-size:10.5px;opacity:.7;margin-bottom:2px}' +
    '.evc-m.wait{color:var(--muted,#6b7280);font-style:italic}' +
    '.evc-links{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}' +
    '.evc-links a{font-size:12.5px;background:#fff;border:1px solid #d7dbe6;color:var(--navy,#24303A);padding:5px 9px;border-radius:999px;text-decoration:none;font-weight:600}' +
    '.evc-links a:hover{border-color:var(--navy,#24303A)}' +
    '.evc-say{border:0;background:none;color:var(--muted,#6b7280);font-size:12px;cursor:pointer;padding:4px 0 0;display:block}' +
    '.evc-status{display:none;align-items:center;gap:10px;padding:10px 14px;background:#F1F4FA;border-top:1px solid #e5e8f0;font-size:13px;color:var(--ink,#1d2530)}' +
    '.evc-status.on{display:flex}' +
    '.evc-status .evc-lv{display:flex;gap:3px;align-items:center;height:22px}' +
    '.evc-status .evc-lv i{display:block;width:4px;height:4px;border-radius:2px;background:#4A6E86;transition:height .08s}' +
    '.evc-status .evc-st{flex:1}' +
    '.evc-status button{border:0;background:#fff;border:1px solid #d7dbe6;border-radius:8px;padding:6px 10px;font-size:12px;cursor:pointer}' +
    '.evc-row{display:flex;gap:8px;padding:10px;border-top:1px solid #eceef3;background:#fff;align-items:center}' +
    '.evc-row input{flex:1;min-width:0;border:1px solid #d7dbe6;border-radius:10px;padding:10px 12px;font-size:14px;outline:none}' +
    '.evc-row input:focus{border-color:var(--navy,#24303A)}' +
    '.evc-mic{width:44px;height:44px;flex:none;border-radius:50%;border:0;cursor:pointer;background:#E8505B;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(232,80,91,.35)}' +
    '.evc-mic svg{width:22px;height:22px}' +
    '.evc-mic.live{animation:evcPulse 1.3s infinite}' +
    '@keyframes evcPulse{0%{box-shadow:0 0 0 0 rgba(232,80,91,.55)}70%{box-shadow:0 0 0 12px rgba(232,80,91,0)}100%{box-shadow:0 0 0 0 rgba(232,80,91,0)}}' +
    '.evc-send{border:0;background:var(--navy,#24303A);color:#fff;border-radius:10px;padding:0 14px;height:40px;font-size:14px;cursor:pointer;flex:none}' +
    '.evc-note{font-size:10.5px;color:#9aa1ad;text-align:center;padding:0 10px 8px;background:#fff}' +
    '@media (max-width:480px){.evc-win{right:12px;left:12px;width:auto;bottom:86px;height:calc(100vh - 110px)}.evc-fab{right:14px;bottom:14px}.evc-bub{right:14px;bottom:84px}}';
  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var 헤드셋 = '<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="24" cy="18" r="7" fill="#fff" stroke="none"/><path d="M11 43c0-6.5 5.4-11.8 12-11.8S35 36.5 35 43" fill="#fff" stroke="none"/><path d="M24 30.4 18.9 38.2 24 41.8l5.1-3.6z" fill="#4A6E86" stroke="none"/><path d="M34.5 15.5a10.5 10.5 0 0 0-21 0"/><rect x="33.5" y="14.5" width="5.6" height="9.5" rx="2.8" fill="#fff" stroke="none"/><rect x="8.9" y="14.5" width="5.6" height="9.5" rx="2.8" fill="#fff" stroke="none"/></svg>';
  var 마이크 = '<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z"/></svg>';
  var 정지 = '<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';

  var fab = document.createElement('button');
  fab.className = 'evc-fab';
  fab.setAttribute('aria-label', 'AI 음성 상담원과 상담하기');
  fab.title = 'AI 음성 상담원';
  fab.innerHTML = 헤드셋 + '<span class="evc-dot">' + 마이크 + '</span>';

  var win = document.createElement('div');
  win.className = 'evc-win';
  win.setAttribute('role', 'dialog');
  win.setAttribute('aria-label', '유포리아 AI 음성 상담');
  win.innerHTML =
    '<div class="evc-head"><span class="evc-av">' + 헤드셋 + '</span><div class="evc-t">AI 음성 상담원 유포리아<small class="evc-sub"><i></i><span>지금 음성 상담 가능</span></small></div>' +
    '<button class="evc-hb" data-a="mute" title="음성 답변 켜기/끄기" aria-label="음성 답변 켜기/끄기">🔊</button>' +
    '<button class="evc-hb" data-a="reset" title="새 상담 시작" aria-label="새 상담 시작">↺</button>' +
    '<button class="evc-hb" data-a="close" title="닫기" aria-label="닫기">✕</button></div>' +
    '<div class="evc-body"></div>' +
    '<div class="evc-status"><span class="evc-lv"><i></i><i></i><i></i><i></i><i></i></span><span class="evc-st"></span><button data-a="stop">음성 상담 끝내기</button></div>' +
    '<div class="evc-row"><button class="evc-mic" aria-label="음성으로 상담하기" title="음성으로 상담하기">' + 마이크 + '</button>' +
    '<input type="text" placeholder="글로 물어보셔도 돼요" aria-label="질문 입력"><button class="evc-send">전송</button></div>' +
    '<div class="evc-note">상담 내용은 더 정확한 안내를 위해 유포리아 담당자가 확인할 수 있어요. 예약 확정·정확한 요금은 담당자가 다시 안내해 드려요.</div>';

  /* 상담 버튼 옆 말풍선 — 들어오고 잠시 뒤 떴다가 10초 뒤 접힙니다. X 를 누르면 그날은 다시 안 뛹니다 */
  var bub = document.createElement('div');
  bub.className = 'evc-bub';
  bub.setAttribute('role', 'button');
  bub.setAttribute('aria-label', 'AI 음성 상담원과 상담하기');
  bub.innerHTML = '<b><span class="evc-wave"><i></i><i></i><i></i><i></i></span>AI 음성 상담원</b><span class="s">말로 물어보세요</span>' +
    '<button type="button" class="x" aria-label="닫기">✕</button>';

  document.body.appendChild(bub);
  document.body.appendChild(fab);
  document.body.appendChild(win);

  var body = win.querySelector('.evc-body');
  var input = win.querySelector('input');
  var micBtn = win.querySelector('.evc-mic');
  var status = win.querySelector('.evc-status');
  var statusText = win.querySelector('.evc-st');
  var bars = win.querySelectorAll('.evc-lv i');
  var muteBtn = win.querySelector('[data-a="mute"]');
  var sub = win.querySelector('.evc-sub');
  var subText = sub.querySelector('span');

  function 오늘() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function 말풍선숨김() { try { return localStorage.getItem(말풍선키) === 오늘(); } catch (e) { return false; } }
  function 말풍선닫기() { bub.classList.remove('show'); }
  if (!말풍선숨김()) {
    setTimeout(function () {
      if (win.classList.contains('open') || 말풍선숨김()) return;
      bub.classList.add('show');
      setTimeout(말풍선닫기, 10000);
    }, 2500);
  }
  bub.addEventListener('click', function (e) {
    if (e.target.classList.contains('x')) {
      e.stopPropagation();
      말풍선닫기();
      try { localStorage.setItem(말풍선키, 오늘()); } catch (e2) {}
      return;
    }
    말풍선닫기();
    if (!win.classList.contains('open')) fab.click();
  });

  function 머리상태(글, 바쁨) {
    subText.textContent = 글;
    sub.classList.toggle('busy', !!바쁨);
  }

  /* ---------------- 대화 기억 ---------------- */
  function 불러오기() {
    try {
      var d = JSON.parse(localStorage.getItem(저장키) || 'null');
      if (d && d.msgs && Date.now() - (d.updated || 0) < 보관일 * 864e5) return d;
    } catch (e) {}
    return { msgs: [], updated: Date.now(), muted: false };
  }
  function 새번호() {
    var s = '';
    var a = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (var i = 0; i < 20; i++) s += a.charAt(Math.floor(Math.random() * a.length));
    return s;
  }
  var 기억 = 불러오기();
  if (!기억.sid) 기억.sid = 새번호();
  function 저장() {
    기억.updated = Date.now();
    기억.msgs = 기억.msgs.slice(-60);
    try { localStorage.setItem(저장키, JSON.stringify(기억)); } catch (e) {}
  }

  function 말풍선(m) {
    var div = document.createElement('div');
    div.className = 'evc-m ' + (m.role === 'bot' ? 'bot' : 'user');
    if (m.role !== 'bot' && m.voice) {
      var v = document.createElement('span');
      v.className = 'evc-v';
      v.textContent = '음성으로 말씀하신 내용';
      div.appendChild(v);
    }
    div.appendChild(document.createTextNode(m.text));
    if (m.role === 'bot' && m.links && m.links.length) {
      var box = document.createElement('div');
      box.className = 'evc-links';
      m.links.forEach(function (l) {
        var a = document.createElement('a');
        a.href = l.url;
        a.textContent = l.title || '자세히 보기';
        if (l.url.indexOf(location.origin) !== 0) { a.target = '_blank'; a.rel = 'noopener'; }
        box.appendChild(a);
      });
      div.appendChild(box);
    }
    if (m.role === 'bot' && m.text !== 첫인사 && !m.notice) {
      var say = document.createElement('button');
      say.className = 'evc-say';
      say.textContent = '▶ 다시 듣기';
      say.onclick = function () { 읽어주기(m.text, m.lang || 'ko', null, true); };
      div.appendChild(say);
    }
    body.appendChild(div);
    body.scrollTop = body.scrollHeight;
    return div;
  }
  function 전부그리기() {
    body.innerHTML = '';
    말풍선({ role: 'bot', text: 첫인사 });
    기억.msgs.forEach(말풍선);
  }
  function 음소거표시() { muteBtn.textContent = 기억.muted ? '🔇' : '🔊'; }

  /* ---------------- 소리 (녹음 · 재생) ---------------- */
  var ctx = null, stream = null, proc = null, src = null, 재생중 = null;
  var 음성모드 = false, 상태 = 'idle';

  function 소리준비() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function 상태바꾸기(s, 글) {
    상태 = s;
    status.classList.toggle('on', 음성모드);
    statusText.textContent = 글 || '';
    micBtn.classList.toggle('live', 음성모드);
    micBtn.innerHTML = 음성모드 ? 정지 : 마이크;
    micBtn.setAttribute('aria-label', 음성모드 ? '음성 상담 끝내기' : '음성으로 상담하기');
    if (s !== 'listening') for (var i = 0; i < bars.length; i++) bars[i].style.height = '4px';
    if (s === 'listening') 머리상태('듣고 있어요', true);
    else if (s === 'thinking') 머리상태('답을 찾고 있어요', true);
    else if (s === 'speaking') 머리상태('말하는 중', true);
    else 머리상태('지금 음성 상담 가능', false);
  }

  function 재생멈추기() {
    if (재생중) { try { 재생중.onended = null; 재생중.stop(); } catch (e) {} 재생중 = null; }
  }

  function 녹음정리() {
    try { if (proc) { proc.disconnect(); proc.onaudioprocess = null; } } catch (e) {}
    try { if (src) src.disconnect(); } catch (e) {}
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    proc = null; src = null; stream = null;
  }

  function wav만들기(조각들, 원래속도) {
    var 길이 = 0;
    조각들.forEach(function (c) { 길이 += c.length; });
    var 전체 = new Float32Array(길이), o = 0;
    조각들.forEach(function (c) { 전체.set(c, o); o += c.length; });
    var 목표 = 16000, 비율 = 원래속도 / 목표;
    var n = Math.floor(전체.length / 비율);
    var pcm = new Int16Array(n);
    for (var i = 0; i < n; i++) {
      var s0 = Math.floor(i * 비율), s1 = Math.min(전체.length, Math.floor((i + 1) * 비율)), 합 = 0, k = 0;
      for (var j = s0; j < s1; j++) { 합 += 전체[j]; k++; }
      var v = k ? 합 / k : 0;
      v = Math.max(-1, Math.min(1, v));
      pcm[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
    }
    var buf = new ArrayBuffer(44 + pcm.length * 2), dv = new DataView(buf);
    function 글자(off, s) { for (var q = 0; q < s.length; q++) dv.setUint8(off + q, s.charCodeAt(q)); }
    글자(0, 'RIFF'); dv.setUint32(4, 36 + pcm.length * 2, true); 글자(8, 'WAVE'); 글자(12, 'fmt ');
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
    dv.setUint32(24, 목표, true); dv.setUint32(28, 목표 * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
    글자(36, 'data'); dv.setUint32(40, pcm.length * 2, true);
    for (var p = 0; p < pcm.length; p++) dv.setInt16(44 + p * 2, pcm[p], true);
    var bytes = new Uint8Array(buf), bin = '';
    for (var b = 0; b < bytes.length; b += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(b, b + 0x8000));
    return btoa(bin);
  }

  function 듣기() {
    var ac = 소리준비();
    if (!ac || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      음성모드끝('이 브라우저는 음성 상담을 지원하지 않아요. 글로 물어봐 주세요.');
      return;
    }
    상태바꾸기('listening', '말씀하세요. 듣고 있어요...');
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      .then(function (s) {
        if (!음성모드) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
        stream = s;
        src = ac.createMediaStreamSource(s);
        proc = ac.createScriptProcessor(4096, 1, 1);
        var 조각들 = [], 프레임 = 0, 바닥 = 0, 바닥수 = 0, 말시작 = false, 연속 = 0, 조용 = 0;
        var 프레임초 = 4096 / ac.sampleRate;
        proc.onaudioprocess = function (e) {
          if (상태 !== 'listening') return;
          var d = e.inputBuffer.getChannelData(0);
          조각들.push(new Float32Array(d));
          var 합 = 0;
          for (var i = 0; i < d.length; i++) 합 += d[i] * d[i];
          var rms = Math.sqrt(합 / d.length);
          프레임++;
          for (var b = 0; b < bars.length; b++) {
            var h = Math.min(22, 4 + rms * 400 * (0.6 + Math.random() * 0.8));
            bars[b].style.height = h + 'px';
          }
          if (프레임 <= 4) { 바닥 += rms; 바닥수++; return; }
          var 기준 = Math.max(0.012, (바닥 / Math.max(1, 바닥수)) * 2.5);
          if (rms > 기준) { 연속++; 조용 = 0; if (연속 >= 2 && !말시작) { 말시작 = true; statusText.textContent = '듣고 있어요... 말씀을 멈추시면 보낼게요'; } }
          else { 연속 = 0; if (말시작) 조용++; }
          var 지난초 = 프레임 * 프레임초;
          if (말시작 && 조용 * 프레임초 >= 1.2) { 보내기음성(조각들, ac.sampleRate); return; }
          if (말시작 && 지난초 >= 28) { 보내기음성(조각들, ac.sampleRate); return; }
          if (!말시작 && 지난초 >= 8) { 녹음정리(); 음성모드끝('말씀이 없으셔서 음성 상담을 잠시 멈췄어요. 마이크 버튼을 누르면 다시 시작해요.'); }
        };
        src.connect(proc);
        proc.connect(ac.destination);
      })
      .catch(function () {
        음성모드끝('마이크를 쓸 수 없어요. 브라우저 주소창의 마이크 권한을 허용하시거나 글로 물어봐 주세요.');
      });
  }

  function 보내기음성(조각들, 속도) {
    상태바꾸기('thinking', '생각하고 있어요...');
    녹음정리();
    var data = wav만들기(조각들, 속도);
    물어보기({ audio: { mime: 'audio/wav', data: data } }, true);
  }

  function 읽어주기(text, lang, 끝나면, 강제) {
    if ((기억.muted && !강제) || !text) { if (끝나면) 끝나면(); return; }
    var ac = 소리준비();
    if (!ac) { if (끝나면) 끝나면(); return; }
    재생멈추기();
    if (음성모드) 상태바꾸기('speaking', '답변을 읽고 있어요... (마이크 버튼을 누르면 바로 말씀하실 수 있어요)');
    fetch('/.netlify/functions/ai-tts', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text, lang: lang })
    })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j.success) throw new Error(j.error);
        var bin = atob(j.audioContent), arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        return new Promise(function (ok, no) { ac.decodeAudioData(arr.buffer, ok, no); });
      })
      .then(function (buf) {
        var node = ac.createBufferSource();
        node.buffer = buf;
        node.connect(ac.destination);
        node.onended = function () { if (재생중 === node) 재생중 = null; if (끝나면) 끝나면(); };
        재생중 = node;
        node.start(0);
      })
      .catch(function () { if (끝나면) 끝나면(); });
  }

  function 물어보기(내용, 음성) {
    var 대기 = document.createElement('div');
    대기.className = 'evc-m bot wait';
    대기.textContent = 음성 ? '말씀 듣고 답을 찾고 있어요...' : '답을 찾고 있어요...';
    body.appendChild(대기);
    body.scrollTop = body.scrollHeight;

    var history = 기억.msgs.slice(-16).map(function (m) { return { role: m.role, text: m.text }; });
    var 보낼것 = { history: history, page: location.pathname + location.search, sid: 기억.sid, recordKey: 기억.recordKey || '' };
    if (내용.audio) 보낼것.audio = 내용.audio; else 보낼것.message = 내용.text;

    fetch('/.netlify/functions/ai-consult', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(보낼것)
    })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        대기.remove();
        if (!j.success) throw new Error(j.error || '오류');
        if (j.recordKey) 기억.recordKey = j.recordKey;
        if (음성) {
          var u = { role: 'user', text: j.transcript || '(음성 질문)', voice: true, ts: Date.now() };
          기억.msgs.push(u); 말풍선(u);
        }
        var b = { role: 'bot', text: j.reply, links: j.links || [], lang: j.lang || 'ko', ts: Date.now() };
        기억.msgs.push(b); 저장(); 말풍선(b);
        if (음성 && 음성모드) {
          읽어주기(j.reply, j.lang, function () { if (음성모드) 듣기(); });
        }
      })
      .catch(function () {
        대기.remove();
        말풍선({ role: 'bot', text: '죄송해요, 잠시 연결이 원활하지 않아요. 다시 말씀해 주시거나 카카오톡(ID: losnuevos)으로 문의해 주세요.', notice: true });
        if (음성 && 음성모드) 듣기();
      });
  }

  function 글보내기() {
    var t = input.value.trim();
    if (!t) return;
    input.value = '';
    var u = { role: 'user', text: t, ts: Date.now() };
    기억.msgs.push(u); 저장(); 말풍선(u);
    물어보기({ text: t }, false);
  }

  function 음성모드시작() {
    소리준비();
    음성모드 = true;
    재생멈추기();
    듣기();
  }
  function 음성모드끝(알림) {
    음성모드 = false;
    녹음정리();
    재생멈추기();
    상태바꾸기('idle', '');
    if (알림) 말풍선({ role: 'bot', text: 알림, notice: true });
  }

  /* ---------------- 버튼 ---------------- */
  fab.addEventListener('click', function () {
    말풍선닫기();
    var 열림 = win.classList.toggle('open');
    if (열림) { body.scrollTop = body.scrollHeight; } else if (음성모드) { 음성모드끝(); }
  });
  micBtn.addEventListener('click', function () {
    if (!음성모드) { 음성모드시작(); return; }
    if (상태 === 'speaking') { 재생멈추기(); 듣기(); return; }
    음성모드끝();
  });
  win.querySelector('.evc-send').addEventListener('click', 글보내기);
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing) 글보내기(); });
  win.addEventListener('click', function (e) {
    var a = e.target && e.target.getAttribute && e.target.getAttribute('data-a');
    if (a === 'close') { win.classList.remove('open'); if (음성모드) 음성모드끝(); }
    if (a === 'stop') 음성모드끝();
    if (a === 'mute') { 기억.muted = !기억.muted; 저장(); 음소거표시(); if (기억.muted) 재생멈추기(); }
    if (a === 'reset') {
      if (음성모드) 음성모드끝();
      기억 = { msgs: [], updated: Date.now(), muted: 기억.muted, sid: 새번호(), recordKey: '' };
      저장(); 전부그리기();
    }
  });

  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) {
    micBtn.style.display = 'none';
  }

  전부그리기();
  음소거표시();
})();
