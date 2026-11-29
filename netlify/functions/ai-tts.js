/* ============================================================
   유포리아 AI 음성 상담 — 답변 읽어 주기(TTS)
   - 구글 클라우드 TTS (오디오 가이드와 같은 Chirp3-HD Aoede 목소리)
   - 손님 언어에 맞춰 한국어/영어/중국어/스페인어 목소리를 고릅니다.
   - 상담 답변만 읽도록 길이를 700자로 제한합니다.
============================================================ */

const 목소리 = {
  ko: { languageCode: 'ko-KR', name: 'ko-KR-Chirp3-HD-Aoede' },
  en: { languageCode: 'en-US', name: 'en-US-Chirp3-HD-Aoede' },
  zh: { languageCode: 'cmn-CN', name: 'cmn-CN-Chirp3-HD-Aoede' },
  es: { languageCode: 'es-ES', name: 'es-ES-Chirp3-HD-Aoede' }
};

const 응답 = (code, obj) => ({
  statusCode: code,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  body: JSON.stringify(obj)
});

async function 만들기(text, voice, rate) {
  const audioConfig = { audioEncoding: 'MP3' };
  if (rate) audioConfig.speakingRate = rate;
  const res = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${process.env.GOOGLE_TTS_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ input: { text }, voice, audioConfig })
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ? json.error.message : 'TTS 오류');
  return json.audioContent;
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return 응답(405, { success: false, error: 'Method Not Allowed' });
  try {
    const { text, lang } = JSON.parse(event.body || '{}');
    const 읽을글 = String(text || '')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/[*#`_>|]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 700);
    if (!읽을글) return 응답(400, { success: false, error: '읽을 글이 없어요.' });

    const voice = 목소리[lang] || 목소리.ko;
    let audioContent;
    try { audioContent = await 만들기(읽을글, voice, 1.05); }
    catch (e) { audioContent = await 만들기(읽을글, voice, 0); }

    return 응답(200, { success: true, audioContent, mime: 'audio/mpeg' });
  } catch (err) {
    console.error(err);
    return 응답(500, { success: false, error: err.message });
  }
};
