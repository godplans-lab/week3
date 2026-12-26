/* Andaluz AI – voice conversation in the chat window (works with js/main.js).
   The agent's small picture in the message bar starts it with one tap. From then on it is hands-free:
     listen → hear the end of the sentence → understand → answer aloud → listen again
   The visitor can talk over the agent at any time (barge-in), mute the microphone, or end the conversation.
   Speech to text: api/transcribe.php. The agent's voice: api/speak.php (Microsoft Azure); when that is not
   available, the visitor's own device reads the answer. Sound is used only while the conversation is open. */
(function () {
  var TXT = {
    en: { tip: 'Voice conversation', tap: 'Tap to talk with the agent', start: 'Starting…', listen: 'Listening…', listenS: 'Just speak', hear: 'I hear you…', hearS: 'Pause when you finish', think: 'One moment…', thinkS: 'Preparing the answer', speak: 'Speaking…', speakS: 'Talk to interrupt', muted: 'Microphone off', mutedS: 'Tap the microphone to talk', mute: 'Turn microphone off', unmute: 'Turn microphone on', end: 'End voice conversation', denied: 'Please allow the microphone', deniedS: 'Then tap the picture again', none: 'Voice is not supported in this browser' },
    pt: { tip: 'Conversa por voz', tap: 'Toque para falar com o agente', start: 'A iniciar…', listen: 'A ouvir…', listenS: 'Pode falar', hear: 'Estou a ouvir…', hearS: 'Faça uma pausa quando terminar', think: 'Um momento…', thinkS: 'A preparar a resposta', speak: 'A falar…', speakS: 'Fale para interromper', muted: 'Microfone desligado', mutedS: 'Toque no microfone para falar', mute: 'Desligar o microfone', unmute: 'Ligar o microfone', end: 'Terminar a conversa por voz', denied: 'Permita o acesso ao microfone', deniedS: 'Depois toque de novo na imagem', none: 'Este navegador não suporta voz' },
    es: { tip: 'Conversación por voz', tap: 'Toca para hablar con el agente', start: 'Iniciando…', listen: 'Escuchando…', listenS: 'Puedes hablar', hear: 'Te escucho…', hearS: 'Haz una pausa al terminar', think: 'Un momento…', thinkS: 'Preparando la respuesta', speak: 'Hablando…', speakS: 'Habla para interrumpir', muted: 'Micrófono apagado', mutedS: 'Toca el micrófono para hablar', mute: 'Apagar el micrófono', unmute: 'Encender el micrófono', end: 'Terminar la conversación por voz', denied: 'Permite el acceso al micrófono', deniedS: 'Después toca otra vez la imagen', none: 'Este navegador no admite voz' },
    fr: { tip: 'Conversation vocale', tap: 'Touchez pour parler avec l’agent', start: 'Démarrage…', listen: 'J’écoute…', listenS: 'Vous pouvez parler', hear: 'Je vous entends…', hearS: 'Faites une pause à la fin', think: 'Un instant…', thinkS: 'Je prépare la réponse', speak: 'Je parle…', speakS: 'Parlez pour interrompre', muted: 'Micro coupé', mutedS: 'Touchez le micro pour parler', mute: 'Couper le micro', unmute: 'Activer le micro', end: 'Terminer la conversation vocale', denied: 'Autorisez l’accès au micro', deniedS: 'Puis touchez de nouveau l’image', none: 'Ce navigateur ne prend pas en charge la voix' },
    de: { tip: 'Sprachgespräch', tap: 'Tippen, um mit dem Agenten zu sprechen', start: 'Wird gestartet…', listen: 'Ich höre zu…', listenS: 'Sprechen Sie einfach', hear: 'Ich höre Sie…', hearS: 'Machen Sie am Ende eine Pause', think: 'Einen Moment…', thinkS: 'Antwort wird vorbereitet', speak: 'Ich spreche…', speakS: 'Sprechen Sie, um zu unterbrechen', muted: 'Mikrofon aus', mutedS: 'Zum Sprechen das Mikrofon antippen', mute: 'Mikrofon ausschalten', unmute: 'Mikrofon einschalten', end: 'Sprachgespräch beenden', denied: 'Bitte das Mikrofon erlauben', deniedS: 'Danach das Bild erneut antippen', none: 'Dieser Browser unterstützt keine Sprache' },
    it: { tip: 'Conversazione vocale', tap: 'Tocca per parlare con l’agente', start: 'Avvio…', listen: 'Ti ascolto…', listenS: 'Puoi parlare', hear: 'Ti sento…', hearS: 'Fai una pausa quando hai finito', think: 'Un momento…', thinkS: 'Preparo la risposta', speak: 'Sto parlando…', speakS: 'Parla per interrompere', muted: 'Microfono spento', mutedS: 'Tocca il microfono per parlare', mute: 'Spegni il microfono', unmute: 'Accendi il microfono', end: 'Termina la conversazione vocale', denied: 'Consenti l’accesso al microfono', deniedS: 'Poi tocca di nuovo l’immagine', none: 'Questo browser non supporta la voce' }
  };
  // Said first when an earlier conversation goes on.
  var AGAIN = { en: 'I am listening. Go ahead.', pt: 'Estou a ouvir. Pode falar.', es: 'Te escucho. Puedes hablar.', fr: 'Je vous écoute. Allez-y.', de: 'Ich höre zu. Sprechen Sie einfach.', it: 'Ti ascolto. Puoi parlare.' };
  var LOCALE = { en: 'en-US', pt: 'pt-PT', es: 'es-ES', fr: 'fr-FR', de: 'de-DE', it: 'it-IT' };
  var WORDS = {
    en: ['the', 'and', 'you', 'your', 'is', 'are', 'for', 'with', 'this', 'that', 'can', 'will', 'how', 'what'],
    pt: ['que', 'não', 'para', 'com', 'uma', 'você', 'seu', 'sua', 'está', 'são', 'também', 'mais', 'o', 'os', 'em', 'olá', 'posso'],
    es: ['que', 'para', 'con', 'una', 'tu', 'puedes', 'está', 'son', 'también', 'más', 'el', 'los', 'hola', 'puedo', 'en'],
    fr: ['le', 'les', 'des', 'est', 'vous', 'votre', 'pour', 'avec', 'une', 'pas', 'sont', 'aussi', 'bonjour'],
    de: ['der', 'die', 'und', 'ist', 'sie', 'ihr', 'für', 'mit', 'eine', 'nicht', 'sind', 'auch', 'ich'],
    it: ['che', 'per', 'con', 'una', 'il', 'sono', 'anche', 'più', 'tuo', 'tua', 'puoi', 'gli', 'ciao', 'posso']
  };
  var synth = window.speechSynthesis || null;

  // ---- timing and loudness of the speech detection ----
  var PRE_MS = 480;         // sound kept from before the first word, so it is never cut off
  var START_MS = 130;       // this much speech starts a sentence
  var BARGE_MS = 270;       // this much speech interrupts the agent
  var END_MS = 900;         // this much silence ends the sentence
  var MIN_VOICED_MS = 190;  // shorter sounds are noise (a click, a cough)
  var MAX_MS = 45000;       // longest sentence
  var IDLE_MS = 180000;     // nobody spoke for 3 minutes: switch the microphone off
  var NOISE_TEXT = /^([^\p{L}\p{N}]*|thank(s| you)( for watching| so much)?|you|bye|obrigad[oa]|gracias|merci|danke|grazie|(.*)(amara\.org|legendas pela|subt[íi]tulos|sous-titres|untertitel|sottotitoli)(.*))[.!?…\s]*$/iu;

  function lang() { var l = window.AZ_LANG || document.documentElement.getAttribute('lang') || 'en'; return TXT[l] ? l : 'en'; }
  function chatLang() { var l = window.AZ_chat && window.AZ_chat.lang ? window.AZ_chat.lang() : ''; return TXT[l] ? l : lang(); }

  var css = document.createElement('style');
  css.textContent =
    '.chat__bar .az-vsep{flex:none;width:1px;height:26px;background:rgba(11,26,69,.14)}' +
    '.az-voice{position:relative;flex:none;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:#E8FBF2;cursor:pointer;' +
      'box-shadow:0 0 0 3px #E8FBF2;transition:transform .15s ease}' +
    '.az-voice:hover{transform:scale(1.05)}.az-voice:focus-visible{outline:3px solid #26364A;outline-offset:3px}' +
    '.az-voice img{display:block;width:100%;height:100%;border-radius:50%;object-fit:cover;object-position:top}' +
    '.az-voice__badge{position:absolute;right:-3px;bottom:-3px;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;' +
      'background:#00C853;border:2px solid #fff;color:#fff}' +
    '.az-voice-tip{position:absolute;left:.95rem;bottom:calc(100% - .2rem);z-index:6;display:flex;align-items:center;gap:.7rem;' +
      'min-width:230px;max-width:calc(100% - 1.9rem);padding:.65rem .95rem .65rem .8rem;border:1px solid rgba(0,200,83,.22);border-radius:14px;' +
      'background:#F4FCF7;box-shadow:0 10px 26px rgba(11,26,69,.12);color:#0B1A45;opacity:0;transform:translateY(6px);pointer-events:none;' +
      'transition:opacity .2s ease,transform .2s ease}' +
    '.az-voice-tip.is-on{opacity:1;transform:none}' +
    '.az-voice-tip::after{content:"";position:absolute;left:var(--azv-x,58px);bottom:-8px;width:14px;height:14px;background:#F4FCF7;' +
      'border-right:1px solid rgba(0,200,83,.22);border-bottom:1px solid rgba(0,200,83,.22);transform:translateX(-50%) rotate(45deg)}' +
    '.az-voice-tip__ic{flex:none;display:grid;place-items:center;color:#00C853}' +
    '.az-voice-tip__t{display:block;font-size:.92rem;font-weight:700;line-height:1.25}' +
    '.az-voice-tip__s{display:block;font-size:.82rem;color:rgba(11,26,69,.68);line-height:1.3}' +
    '.az-call{flex:none;display:grid;place-items:center;width:38px;height:38px;margin-right:6px;padding:0;border:0;border-radius:50%;background:#00C853;color:#0B1A45;cursor:pointer}' +
    '.az-call:hover{background:#00B84C}.az-call:focus-visible{outline:3px solid #26364A;outline-offset:2px}' +
    '.az-call.is-on{background:#E53935;color:#fff}.az-call.is-on svg{transform:rotate(135deg)}' +
    // right-to-left languages (Urdu, Arabic, Hebrew) read in their own direction
    '#chatBody .az-answer,#chatBody .az-answer p,#chatBody .az-answer li,#chatBody .bubble--user>div{unicode-bidi:plaintext;text-align:start}' +
    // the conversation panel takes the place of the message bar
    '.az-talk-on > #chatForm,.az-talk-on > .az-voice-tip,.az-talk-on > .chat-attach{display:none !important}' +
    '.az-talk{display:flex;align-items:center;gap:.8rem;margin:.5rem .8rem .8rem;padding:.75rem .8rem;border-radius:22px;background:#26364A;color:#fff}' +
    '.az-talk[hidden]{display:none}' +
    '.az-talk__orb{position:relative;flex:none;width:58px;height:58px;border-radius:50%}' +
    '.az-talk__orb::before{content:"";position:absolute;inset:0;border-radius:50%;background:#00C853;opacity:.45;transform:scale(var(--azl,1));transition:transform .09s linear}' +
    '.az-talk__orb img{position:relative;display:block;width:100%;height:100%;border-radius:50%;object-fit:cover;object-position:top;border:3px solid #00C853}' +
    '.az-talk[data-s="thinking"] .az-talk__orb::before,.az-talk[data-s="starting"] .az-talk__orb::before{animation:azVcWait 1.3s ease-in-out infinite}' +
    '.az-talk[data-s="muted"] .az-talk__orb img{border-color:#9AA3B5}.az-talk[data-s="muted"] .az-talk__orb::before{opacity:0}' +
    '@keyframes azVcWait{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}' +
    '.az-talk__txt{flex:1;min-width:0}' +
    '.az-talk__t{display:block;font-size:1rem;font-weight:700;line-height:1.25}' +
    '.az-talk__s{display:block;font-size:.85rem;line-height:1.3;color:rgba(255,255,255,.82)}' +
    '.az-talk__b{flex:none;display:grid;place-items:center;width:48px;height:48px;padding:0;border:0;border-radius:50%;cursor:pointer;background:rgba(255,255,255,.16);color:#fff}' +
    '.az-talk__b:hover{background:rgba(255,255,255,.26)}.az-talk__b:focus-visible{outline:3px solid #fff;outline-offset:2px}' +
    '.az-talk__b[aria-pressed="true"]{background:#fff;color:#26364A}' +
    '.az-talk__b--end{background:#E53935}.az-talk__b--end:hover{background:#C62828}' +
    '@media (max-width:420px){.az-talk{gap:.6rem;padding:.65rem;margin:.4rem .55rem .6rem}.az-talk__orb{width:50px;height:50px}.az-talk__b{width:44px;height:44px}}' +
    '@media (prefers-reduced-motion:reduce){.az-talk__orb::before{animation:none !important;transform:none}}';
  document.head.appendChild(css);

  function svg(size, w, d) { return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
  var WAVE = '<path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4"/>';
  var PHONE = '<path d="M6.6 3.5h2.7l1.6 4.2-2.1 1.5a11.5 11.5 0 0 0 5.9 5.9l1.6-2.1 4.2 1.6v2.8a2.1 2.1 0 0 1-2.3 2.1A16.4 16.4 0 0 1 4.5 5.8 2.1 2.1 0 0 1 6.6 3.5z"/>';
  var MIC = '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>';

  var btn, img, badge, tip, tipTimer, form, panel, orb, orbImg, muteBtn, endBtn, call;

  function build() {
    form = document.getElementById('chatForm');
    var add = document.getElementById('chatAttachToggle'), input = document.getElementById('chatMessage'), mic = document.getElementById('chatMic');
    if (!form || !add || !input || document.querySelector('.az-voice')) return false;
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'az-voice';
    img = document.createElement('img'); img.alt = '';
    badge = document.createElement('span'); badge.className = 'az-voice__badge'; badge.innerHTML = svg(12, 2.6, WAVE);
    btn.appendChild(img); btn.appendChild(badge);
    var sep1 = document.createElement('span'); sep1.className = 'az-vsep'; sep1.setAttribute('aria-hidden', 'true');
    form.insertBefore(btn, input);
    form.insertBefore(sep1, input);
    if (mic) { var sep2 = document.createElement('span'); sep2.className = 'az-vsep'; sep2.setAttribute('aria-hidden', 'true'); form.insertBefore(sep2, mic); }
    tip = document.createElement('div'); tip.className = 'az-voice-tip'; tip.setAttribute('role', 'status');
    tip.innerHTML = '<span class="az-voice-tip__ic">' + svg(28, 2, WAVE) + '</span><div><strong class="az-voice-tip__t"></strong><span class="az-voice-tip__s"></span></div>';
    form.parentNode.appendChild(tip);
    // The phone button at the top of the chat starts (and ends) the same conversation.
    var close = document.getElementById('chatShare') || document.getElementById('chatClose');
    if (close) {
      call = document.createElement('button'); call.type = 'button'; call.className = 'az-call'; call.id = 'chatCall';
      close.parentNode.insertBefore(call, close);
      call.addEventListener('click', function () { if (on()) leave(); else enter(); });
    }

    panel = document.createElement('div'); panel.className = 'az-talk'; panel.hidden = true;
    panel.setAttribute('role', 'group');
    panel.innerHTML = '<span class="az-talk__orb"><img alt=""></span>' +
      '<div class="az-talk__txt" role="status" aria-live="polite"><strong class="az-talk__t"></strong><span class="az-talk__s"></span></div>' +
      '<button type="button" class="az-talk__b az-talk__b--mute" aria-pressed="false"></button>' +
      '<button type="button" class="az-talk__b az-talk__b--end">' + svg(22, 2.4, '<path d="M6 6l12 12M18 6L6 18"/>') + '</button>';
    form.parentNode.insertBefore(panel, form.nextSibling);
    orb = panel.querySelector('.az-talk__orb'); orbImg = orb.querySelector('img');
    muteBtn = panel.querySelector('.az-talk__b--mute'); endBtn = panel.querySelector('.az-talk__b--end');

    btn.addEventListener('click', enter);
    endBtn.addEventListener('click', function () { leave(); btn.focus(); });
    muteBtn.addEventListener('click', function () { setMuted(!muted); });
    syncAvatar();
    var head = document.querySelector('#chat .chat__avatar');
    if (head && window.MutationObserver) new MutationObserver(syncAvatar).observe(head, { attributes: true, attributeFilter: ['src'] });
    paint();
    return true;
  }
  // The same small picture as the agent's picture in the chat header.
  function syncAvatar() {
    var head = document.querySelector('#chat .chat__avatar'), src = head && head.getAttribute('src');
    if (img && src && img.getAttribute('src') !== src) { img.src = src; orbImg.src = src; }
  }
  function paint() {
    if (!btn) return;
    var t = TXT[lang()];
    btn.setAttribute('aria-label', t.tip + ': ' + t.tap); btn.title = t.tip;
    tip.querySelector('.az-voice-tip__t').textContent = t.tip;
    tip.querySelector('.az-voice-tip__s').textContent = t.tap;
    panel.setAttribute('aria-label', t.tip);
    if (call) {
      call.classList.toggle('is-on', on()); call.innerHTML = svg(19, 2, PHONE);
      call.title = on() ? t.end : t.tip; call.setAttribute('aria-label', on() ? t.end : t.tip + ': ' + t.tap);
    }
    endBtn.setAttribute('aria-label', t.end); endBtn.title = t.end;
    muteBtn.setAttribute('aria-label', muted ? t.unmute : t.mute); muteBtn.title = muted ? t.unmute : t.mute;
    muteBtn.setAttribute('aria-pressed', muted ? 'true' : 'false');
    muteBtn.innerHTML = svg(22, 2, MIC + (muted ? '<path d="M4 4l16 16"/>' : ''));
    if (state !== 'off') show();
  }
  function showTip() {
    if (!tip || !btn || on()) return;
    var fr = form.parentNode.getBoundingClientRect(), br = btn.getBoundingClientRect(), tr = tip.getBoundingClientRect();
    tip.style.setProperty('--azv-x', Math.max(18, Math.round(br.left + br.width / 2 - (tr.left || fr.left + 15))) + 'px');
    tip.classList.add('is-on');
    clearTimeout(tipTimer);
    tipTimer = setTimeout(function () { tip.classList.remove('is-on'); }, 3500);
  }

  // ---------------------------------------------------------------- the conversation
  // state: off | starting | listening | hearing | thinking | speaking   (muted is separate)
  var state = 'off', muted = false, session = 0, errors = 0, idleAt = 0, notice = null;
  var ctx = null, stream = null, src = null, node = null, sink = null, wake = null;
  function on() { return state !== 'off'; }
  function set(s) { state = s; if (s === 'listening') idleAt = Date.now(); show(); }
  function show() {
    var t = TXT[lang()], k = { starting: 'start', listening: 'listen', hearing: 'hear', thinking: 'think', speaking: 'speak' }[state];
    if (!k) return;
    if (muted && state === 'listening') k = 'muted';
    panel.setAttribute('data-s', muted && state === 'listening' ? 'muted' : state);
    var a = notice ? notice[0] : t[k], b = notice ? notice[1] : (t[k + 'S'] || '');
    var T = panel.querySelector('.az-talk__t'), S = panel.querySelector('.az-talk__s');
    if (T.textContent !== a) T.textContent = a;
    if (S.textContent !== b) S.textContent = b;
  }

  function enter() {
    if (on()) return;
    var t = TXT[lang()], AC = window.AudioContext || window.webkitAudioContext;
    tip.classList.remove('is-on');
    notice = null; muted = false; errors = 0; deviceVoice = false; userLang = '';
    var me = ++session;
    panel.hidden = false; form.parentNode.classList.add('az-talk-on');
    window.AZ_voiceOn = true;
    set('starting'); paint();
    if (!AC || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return failStart(t.none, '');
    // Inside the tap: browsers only allow sound that a tap has started.
    try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch (e) {}
    ctx = new AC();
    if (ctx.resume) ctx.resume();
    if (synth && window.SpeechSynthesisUtterance) { try { synth.cancel(); var u0 = new SpeechSynthesisUtterance(' '); u0.volume = 0; synth.speak(u0); } catch (e) {} }
    ctx.onstatechange = function () { if (ctx && on() && ctx.state !== 'running' && ctx.state !== 'closed' && !document.hidden) ctx.resume(); };
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }).then(function (s) {
      if (me !== session || !on()) { s.getTracks().forEach(function (x) { x.stop(); }); return; }
      stream = s;
      s.getAudioTracks().forEach(function (x) { x.onended = function () { if (me === session) leave(); }; });
      return capture(s).then(function () {
        if (me !== session || !on()) return;
        try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { if (me === session && on()) wake = w; else w.release(); }).catch(function () {}); } catch (e) {}
        // The agent speaks first, unless the conversation has already begun.
        var hello = document.getElementById('chatBotMsg');
        if (!window.AZ_ADMIN && window.AZ_chat && !window.AZ_chat.started() && hello && hello.textContent.trim()) { newAnswer(); say(ownText(hello)); answerDone = true; drain(); }
        else { newAnswer(); say(AGAIN[spokenLang]); answerDone = true; drain(); }
        var body = document.getElementById('chatBody'); if (body) body.scrollTop = body.scrollHeight;
      });
    }).catch(function () { if (me === session && on()) failStart(TXT[lang()].denied, TXT[lang()].deniedS); });
  }
  // The greeting itself, without the suggestion buttons under it.
  function ownText(el) {
    var t = ''; for (var n = el.firstChild; n && n.nodeType === 3; n = n.nextSibling) t += n.nodeValue;
    return t.trim() || el.textContent;
  }
  function failStart(a, b) {
    notice = [a, b]; show();
    var me = session;
    setTimeout(function () { if (me === session) leave(); }, 4500);
  }
  function leave() {
    if (!on()) return;
    session++;
    state = 'off'; notice = null; muted = false; window.AZ_voiceOn = false;
    dropSpeech();
    rec = null; held = '';
    if (node) { try { if (node.port) node.port.onmessage = null; node.onaudioprocess = null; node.disconnect(); } catch (e) {} }
    if (src) { try { src.disconnect(); } catch (e) {} }
    if (stream) stream.getTracks().forEach(function (x) { x.onended = null; x.stop(); });
    if (ctx) { ctx.onstatechange = null; try { ctx.close(); } catch (e) {} }
    if (wake) { try { wake.release(); } catch (e) {} }
    ctx = stream = src = node = sink = wake = null;
    try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch (e) {}
    panel.hidden = true; form.parentNode.classList.remove('az-talk-on');
    paint();
  }
  function setMuted(m) {
    muted = m;
    if (stream) stream.getAudioTracks().forEach(function (x) { x.enabled = !m; });
    if (m) { rec = null; run = 0; ring = []; if (state === 'hearing') { if (held) flush(); else backFromNoise(); } }
    idleAt = Date.now();
    paint();
  }

  // ---- microphone samples ----
  function capture(s) {
    src = ctx.createMediaStreamSource(s);
    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 110;   // removes hum and handling noise
    sink = ctx.createGain(); sink.gain.value = 0; sink.connect(ctx.destination);
    src.connect(hp);
    ring = []; run = 0; floor = 0.004; echo = 0.004; rec = null; held = '';
    function old() {
      node = ctx.createScriptProcessor(1024, 1, 1);
      node.onaudioprocess = function (e) { frame(new Float32Array(e.inputBuffer.getChannelData(0))); };
      hp.connect(node); node.connect(sink);
    }
    if (!ctx.audioWorklet || !window.AudioWorkletNode) { old(); return Promise.resolve(); }
    var c = ctx;
    return ctx.audioWorklet.addModule('js/voice-capture.js?v=1').then(function () {
      if (c !== ctx) return;
      node = new AudioWorkletNode(ctx, 'az-capture');
      node.port.onmessage = function (e) { frame(e.data); };
      hp.connect(node); node.connect(sink);
    }).catch(function () { if (c === ctx) old(); });
  }

  // ---- speech detection: when a sentence starts, when it ends, when the visitor interrupts ----
  var ring = [], run = 0, floor = 0.004, echo = 0.004, rec = null;
  function frame(f) {
    if (!on() || !ctx || state === 'starting') return;
    var ms = f.length / ctx.sampleRate * 1000, sum = 0;
    for (var i = 0; i < f.length; i++) sum += f[i] * f[i];
    var level = Math.sqrt(sum / f.length);
    var agent = playing();                       // the agent's own voice may leak into the microphone
    if (state !== 'speaking') orb.style.setProperty('--azl', (1 + Math.min(.42, level * 3.2)).toFixed(3));
    if (muted) return;

    var need = Math.max(0.009, floor * 3.2);
    if (agent) need = Math.max(0.02, need, echo * 3);
    if (!rec) {
      ring.push(f); while (ring.length * ms > PRE_MS) ring.shift();
      var voiced = level > need;
      run = voiced ? run + ms : Math.max(0, run - ms * .7);
      if (!voiced) {
        if (agent) echo = echo * .93 + level * .07;
        else floor = level < floor ? floor * .85 + level * .15 : floor * .992 + level * .008;
        floor = Math.min(.05, Math.max(.0008, floor));
      }
      if (run >= (agent ? BARGE_MS : START_MS)) {
        rec = { parts: ring.slice(), ms: ring.length * ms, voiced: run, quiet: 0, need: need, peak: level };
        ring = []; run = 0;
        hold();                                  // the agent stops talking at once
        set('hearing');
      } else if (state === 'listening' && Date.now() - idleAt > IDLE_MS) leave();
      return;
    }
    rec.parts.push(f); rec.ms += ms;
    rec.peak = Math.max(level, rec.peak * .9985);          // how loud this person speaks: a noisy room still ends the sentence
    var keep = Math.max(0.007, Math.min(rec.need, floor * 3.2) * .62, rec.peak * .13);
    if (level > keep) { rec.voiced += ms; rec.quiet = 0; } else rec.quiet += ms;
    if (rec.quiet >= END_MS || rec.ms >= MAX_MS) {
      var r = rec; rec = null; floor = Math.min(.05, Math.max(.0008, floor));
      // A steady loud noise is not a sentence: learn it as background.
      if (r.ms >= MAX_MS && r.quiet === 0) floor = Math.min(.05, level / 2);
      if (r.voiced < MIN_VOICED_MS) backFromNoise(); else understand(r);
    }
  }
  // It was only a noise: the agent goes on where it stopped.
  function backFromNoise() {
    if (held) return flush();
    release();
  }

  // ---- speech to text ----
  var held = '', hearing = 0;   // held: understood words still waiting for the rest of the sentence
  function understand(r) {
    var me = session, wav = toWav(r.parts, ctx.sampleRate), fd = new FormData();
    set('thinking'); hearing++;
    fd.append('audio', wav, 'voice.wav');
    fd.append('lang', r.voiced < 700 ? userLang : '');   // any language; only a very short reply needs a hint
    fetch('api/transcribe.php', { method: 'POST', body: fd }).then(function (x) { return x.json(); }).then(function (j) {
      hearing--;
      if (me !== session) return;
      var text = String((j && j.text) || '').trim();
      if (!text || (NOISE_TEXT.test(text) && (r.voiced < 450 || !window.AZ_chat.started())) || /amara\.org/i.test(text)) text = '';
      if (j && j.error && !text) return trouble(j.error);
      if (text) { held = (held ? held + ' ' : '') + text; if (/^[a-z]{2}$/.test(j.lang || '')) userLang = j.lang; }
      if (rec || hearing) return;              // the visitor went on talking: wait for the rest
      if (held) flush(); else backFromNoise();
    }).catch(function () { hearing--; if (me === session) trouble(''); });
  }
  function flush() {
    var text = held, input = document.getElementById('chatMessage'), me = session, tries = 0;
    held = '';
    dropSpeech();
    if (window.AZ_chat) window.AZ_chat.cancel();
    set('thinking');
    (function go() {
      if (me !== session) return;
      if (window.AZ_chat && window.AZ_chat.busy() && tries++ < 40) return setTimeout(go, 250);
      newAnswer();
      input.value = text;
      var send = document.getElementById('chatSend');
      if (form.requestSubmit) form.requestSubmit(); else if (send) send.click();   // exactly as if the visitor pressed Send
    })();
  }
  function trouble(msg) {
    dropSpeech();
    if (++errors >= 3) { leave(); return; }
    if (msg) { newAnswer(); say(msg); answerDone = true; drain(); } else set('listening');
  }
  function toWav(parts, rate) {
    var n = 0, i, j; parts.forEach(function (p) { n += p.length; });
    var all = new Float32Array(n), o = 0; parts.forEach(function (p) { all.set(p, o); o += p.length; });
    var out = 16000, step = rate / out, len = Math.floor(n / step), v = new DataView(new ArrayBuffer(44 + len * 2));
    function s(at, t) { for (var q = 0; q < t.length; q++) v.setUint8(at + q, t.charCodeAt(q)); }
    s(0, 'RIFF'); v.setUint32(4, 36 + len * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, out, true); v.setUint32(28, out * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, len * 2, true);
    for (i = 0; i < len; i++) {
      var a = Math.floor(i * step), b = Math.max(a + 1, Math.floor((i + 1) * step)), sum = 0;
      for (j = a; j < b && j < n; j++) sum += all[j];
      v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sum / (b - a))) * 32767, true);
    }
    return new Blob([v.buffer], { type: 'audio/wav' });
  }

  // ---- the agent's voice: sentence by sentence, while the answer is still being written ----
  var queue = [], cur = null, holding = false, answerDone = true, pos = 0, deviceVoice = false, spokenLang = '', userLang = '', gen = 0;
  function waiting() { return !answerDone || hearing > 0; }
  function playing() { return !!cur && !holding; }
  function newAnswer() { dropSpeech(); pos = 0; answerDone = false; spokenLang = userLang || chatLang(); }
  // Which language to speak: the visitor's, unless the sentence is clearly in another one.
  // Other alphabets show the language directly.
  var SCRIPT = [[/[\u3040-\u30ff]/, 'ja'], [/[\uac00-\ud7af]/, 'ko'], [/[\u4e00-\u9fff]/, 'zh ja'], [/[ٹڈڑںےہ]/, 'ur pa'], [/[\u0600-\u06ff]/, 'ar ur fa ps'],
    [/[\u0900-\u097f]/, 'hi mr ne'], [/[\u0980-\u09ff]/, 'bn'], [/[\u0b80-\u0bff]/, 'ta'], [/[іїєґ]/i, 'uk'], [/[\u0400-\u04ff]/, 'ru uk bg sr mk kk mn'],
    [/[\u0370-\u03ff]/, 'el'], [/[\u0590-\u05ff]/, 'he'], [/[\u0e00-\u0e7f]/, 'th']];
  function detect(text) {
    for (var k = 0; k < SCRIPT.length; k++) {
      var hit = text.match(new RegExp(SCRIPT[k][0].source, 'gi'));
      if (hit && hit.length >= 4) { var ls = SCRIPT[k][1].split(' '); return ls.indexOf(spokenLang) > -1 ? spokenLang : ls[0]; }
    }
    var words = String(text).toLowerCase().match(/[a-zà-öø-ÿ]+/g) || [], best = spokenLang, bestN = 0, now = 0;
    Object.keys(WORDS).forEach(function (l) {
      var n = 0; for (var i = 0; i < words.length && i < 300; i++) if (WORDS[l].indexOf(words[i]) > -1) n++;
      if (l === spokenLang) now = n;
      if (n > bestN) { bestN = n; best = l; }
    });
    if (!WORDS[spokenLang]) return bestN >= 6 && bestN >= words.length * .3 ? best : spokenLang;   // e.g. Turkish or Dutch: keep it
    return bestN >= 3 && bestN >= now + 2 ? best : spokenLang;
  }
  function clean(text) {
    return String(text).replace(/```[\s\S]*?(```|$)/g, ' ').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, ' ')
      .replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{25A0}-\u{27BF}\u{FE0F}\u{200D}]/gu, ' ').replace(/^\s*([-*•]|\d+[.)])\s+/gm, '')
      .replace(/[*_#`>|~]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  // Takes the finished sentences out of the text written so far. all: the answer is complete.
  function take(text, all) {
    while (pos < text.length) {
      var rest = text.slice(pos), min = pos ? 50 : 12, cut = 0, m, re = /[.!?…]+["”»)*]*(?=\s)|[。！？؟۔।]+|\n+/g;
      while ((m = re.exec(rest))) { cut = m.index + m[0].length; if (cut >= min) break; }
      if (cut < min) cut = 0;
      if (!cut && rest.length > 260) cut = rest.lastIndexOf(' ', 240) > 60 ? rest.lastIndexOf(' ', 240) : 240;
      if (!cut) { if (!all) return; cut = rest.length; }
      pos += cut;
      say(rest.slice(0, cut));
    }
  }
  function say(text) {
    text = clean(text);
    if (!/[\p{L}\p{N}]/u.test(text)) return;
    spokenLang = detect(text);
    var job = { text: text, lang: spokenLang, at: 0, buf: null };
    queue.push(job);
    ahead();
    drain();
  }
  // Only the next two sentences are prepared, so an interrupted answer does not use up the voice allowance.
  function ahead() { for (var i = 0; i < queue.length && i < 2; i++) if (!deviceVoice && !queue[i].ready) load(queue[i]); }
  function load(job) {
    var me = session, c = ctx;
    job.ready = fetch('api/speak.php', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: job.text, lang: job.lang }) })
      .then(function (r) { if (!r.ok) throw new Error('no voice'); return r.arrayBuffer(); })
      .then(function (b) { return new Promise(function (ok, no) { var p = c.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); }); })
      .then(function (b) { job.buf = b; })
      .catch(function () { if (me === session) deviceVoice = true; });   // the device's own voice from here on
  }
  function drain() {
    if (!on() || holding || cur) return;
    if (!queue.length) {
      if (rec) return;
      if (answerDone) set(hearing ? 'thinking' : 'listening');
      else if (state === 'speaking') set('thinking');
      return;
    }
    var job = cur = queue.shift(), g = gen;
    if (!deviceVoice && !job.ready) load(job);
    ahead();
    (job.ready || Promise.resolve()).then(function () {
      if (g !== gen || cur !== job || holding) return;
      play(job);
    });
  }
  function play(job) {
    var g = gen;
    function next() { if (g !== gen || cur !== job || holding) return; cur = null; drain(); }
    if (state !== 'hearing') set('speaking');
    echo = Math.max(echo, .004);
    if (job.buf) {
      var s = ctx.createBufferSource(), an = ctx.createAnalyser(); an.fftSize = 512;
      s.buffer = job.buf; s.connect(an); an.connect(ctx.destination);
      job.node = s; job.t0 = ctx.currentTime - job.at;
      s.onended = next;
      s.start(0, Math.min(job.at, job.buf.duration));
      var d = new Uint8Array(an.fftSize);
      (function beat() {
        if (cur !== job || holding || !on()) return;
        an.getByteTimeDomainData(d); var m = 0; for (var i = 0; i < d.length; i += 4) m = Math.max(m, Math.abs(d[i] - 128));
        orb.style.setProperty('--azl', (1 + Math.min(.42, m / 128 * .6)).toFixed(3));
        requestAnimationFrame(beat);
      })();
      return;
    }
    if (!synth || !window.SpeechSynthesisUtterance) return setTimeout(next, 50);
    var u = new SpeechSynthesisUtterance(job.text), v = deviceVoiceFor(job.lang), over = false;
    u.lang = LOCALE[job.lang] || job.lang; if (v) u.voice = v;
    function end() { if (over) return; over = true; next(); }
    u.onend = end; u.onerror = end;
    job.utter = u;
    synth.speak(u);
    setTimeout(end, 4000 + job.text.length * 130);   // some browsers never report the end
  }
  // The most natural voice the device has for the language.
  function deviceVoiceFor(l) {
    var best = null, top = -1, loc = (LOCALE[l] || l).toLowerCase();
    (synth ? synth.getVoices() : []).forEach(function (v) {
      var vl = String(v.lang || '').toLowerCase().replace('_', '-');
      if (vl.slice(0, 2) !== l) return;
      var n = (vl === loc ? 4 : 0) + (/natural|neural|premium|enhanced|siri/i.test(v.name) ? 3 : 0) + (/google/i.test(v.name) ? 1 : 0);
      if (n > top) { top = n; best = v; }
    });
    return best;
  }
  // The visitor starts talking: silence at once, but remember the place in case it was only a noise.
  function hold() {
    if (holding) return;
    holding = true; gen++;
    if (cur && cur.node) { cur.at = Math.max(0, ctx.currentTime - cur.t0 - .25); try { cur.node.onended = null; cur.node.stop(); } catch (e) {} cur.node = null; }
    if (synth) { try { synth.cancel(); } catch (e) {} }
  }
  function release() {
    holding = false;
    if (cur) { queue.unshift(cur); cur = null; }
    set(queue.length ? 'speaking' : waiting() ? 'thinking' : 'listening');
    drain();
  }
  function dropSpeech() {
    gen++; queue = []; holding = false;
    if (cur && cur.node) { try { cur.node.onended = null; cur.node.stop(); } catch (e) {} }
    cur = null;
    if (synth) { try { synth.cancel(); } catch (e) {} }
  }

  document.addEventListener('az:partial', function (e) { if (on() && !answerDone) take(e.detail.text, false); });
  document.addEventListener('az:partial-reset', function () { if (on() && !answerDone) { dropSpeech(); pos = 0; } });
  document.addEventListener('az:answer', function (e) {
    if (!on() || answerDone) return;
    errors = 0;
    take(String(e.detail.text || '').replace(/【[^】]*】/g, ''), true);
    answerDone = true; drain();
  });
  document.addEventListener('az:error', function (e) { if (on() && !answerDone) { answerDone = true; trouble(e.detail.text || ''); } });

  function start() {
    if (!build()) return;
    // The tip shows once each time the chat window opens; the conversation ends when the chat closes.
    var chat = document.getElementById('chat');
    if (chat && window.MutationObserver) {
      new MutationObserver(function () {
        if (chat.hidden) { leave(); tip.classList.remove('is-on'); }
        else { syncAvatar(); setTimeout(showTip, 450); }
      }).observe(chat, { attributes: true, attributeFilter: ['hidden'] });
    }
    document.addEventListener('az:lang', paint);
    document.addEventListener('az:reset', leave);   // another agent was opened, or a new conversation started
    // Music, prayers or a video started on the page: the microphone must not listen to them.
    document.addEventListener('play', function (e) { if (on() && e.target && /^(AUDIO|VIDEO)$/.test(e.target.tagName) && !e.target.muted) leave(); }, true);
    window.addEventListener('pagehide', leave);
    var hiddenTimer = null;
    document.addEventListener('visibilitychange', function () {
      clearTimeout(hiddenTimer);
      if (document.hidden) hiddenTimer = setTimeout(leave, 20000);
      else if (on() && ctx && ctx.state !== 'running') ctx.resume();
    });
  }
  if (synth) { try { synth.getVoices(); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
