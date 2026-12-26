/* Andaluz AI – administrator window, "Fine-tune" tab: teach an agent by writing or with a document, see and edit what it
   learned, and test it as a visitor. Talks to api/admin-api.php (train_*, agent_document) and api/train-test.php. */
$(function () {
  var A = window.AZ_ADMIN || {}, key = '', chat = [], test = [], turn = 0;
  if (!$('#trAgent').length) return;

  function post(url, body) {
    return fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-AZ-CSRF': A.csrf || '' }, body: JSON.stringify(body) })
      .then(function (r) {
        return r.json().catch(function () { return { error: 'The server did not answer correctly (' + r.status + '). Please try again.' }; }).then(function (j) {
          if (r.status === 401 && window.AZ_onAuthLost) window.AZ_onAuthLost();
          if (!r.ok || j.error) throw new Error(j.error || 'Error ' + r.status);
          return j;
        });
      });
  }
  function call(action, data) { return post('api/admin-api.php', $.extend({ action: action, agent: key }, data || {})); }
  function agent() { return (A.agents || []).filter(function (a) { return a.key === key; })[0]; }
  function name() { var a = agent(); return a ? a.label : 'The agent'; }
  function bubble($l, cls, text) {
    var $b = $('<div class="tr-b">').addClass(cls).text(text).appendTo($l);
    $l.scrollTop($l[0].scrollHeight);
    return $b;
  }
  // chat answers use a little markdown and [[...]] blocks; the test shows them as plain text
  function plain(t) { return String(t || '').replace(/\[\[\/?[A-Z]+[^\]]*\]\]/g, '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/^#{1,6}\s*/gm, '').replace(/\n{3,}/g, '\n\n').trim(); }

  // ---- agent choice ----
  function fill() {
    var $s = $('#trAgent'), list = A.agents || [];
    if (!list.length) return;
    if (!agent()) key = (list.filter(function (a) { return a.key !== 'assistant'; })[0] || list[0]).key;
    $s.empty();
    list.forEach(function (a) { $s.append($('<option>').val(a.key).text(a.label)); });
    $s.val(key);
    state();
  }
  function state() {
    var a = agent(); if (!a) return;
    $('#trState').text(a.enabled ? 'On for visitors' : 'Paused for visitors').toggleClass('adm-pill--ok', a.enabled).toggleClass('adm-pill--warn', !a.enabled);
  }
  function choose(k) {
    key = k; chat = []; test = []; turn++;
    $('#trAgent').val(k); $('#trLog,#trTestLog').empty(); docMsg('');
    state(); load();
  }
  function load() {
    var k = key;
    $('#trRules').text('Loading…'); $('#trDocs').empty(); $('#trUsed').text('');
    call('train_get').then(function (j) { if (k === key) show(j); }).catch(function (x) { if (k === key) $('#trRules').text(x.message); });
  }
  $('#trAgent').on('change', function () { choose(this.value); });
  $(document).on('az:agents', fill);
  $('.adm-tabs').on('click', '[data-tab="train"]', function () { fill(); load(); });
  window.AZ_openTrain = function (k) { fill(); choose(k); };

  // ---- what the agent learned ----
  function show(j) {
    if (j.agent !== key) return;
    var docs = {};
    j.docs.forEach(function (d) { docs[d.id] = d.name; });
    $('#trUsed').text(j.used.toLocaleString() + ' of ' + j.max.toLocaleString() + ' characters used');
    var $r = $('#trRules').empty();
    if (!j.rules.length) $r.append($('<p class="adm-muted">').text(name() + ' has no fine-tuning rules yet. Teach it by writing or with a document.'));
    j.rules.forEach(function (x) { $r.append(rule(x, docs)); });
    var $d = $('#trDocs').empty();
    j.docs.forEach(function (d) {
      var $x = $('<button type="button" class="adm-btn adm-btn--ghost adm-btn--danger">Forget</button>').on('click', function () {
        if (!confirm('Forget "' + d.name + '"? Its information and the rules that came from it are removed from ' + name() + '.')) return;
        $x.prop('disabled', true);
        call('train_doc_delete', { id: d.id }).then(function (s) { show(s); docMsg(name() + ' forgot "' + d.name + '".'); }).catch(function (e) { $x.prop('disabled', false); docMsg(e.message, true); });
      });
      $d.append($('<div class="adm-item">').append($('<div>').append($('<b>').text(d.name), $('<small>').text(new Date(d.t * 1000).toLocaleDateString() + ' · ' + d.chars.toLocaleString() + ' characters · ' + d.parts + (d.parts === 1 ? ' topic' : ' topics'))), $('<div class="adm-row">').append($x)));
    });
  }
  function rule(x, docs) {
    var $t = $('<div>').append($('<div>').text(x.text), $('<small>').text((x.doc ? 'From "' + (docs[x.doc] || 'a document') + '"' : 'From your messages') + (x.t ? ' · ' + new Date(x.t * 1000).toLocaleString() : '')));
    var $e = $('<button type="button" class="adm-btn adm-btn--ghost">Edit</button>'), $x = $('<button type="button" class="adm-btn adm-btn--ghost adm-btn--danger">Remove</button>');
    var $i = $('<div class="adm-item">').append($t, $('<div class="adm-row">').append($e, $x));
    $x.on('click', function () { $x.prop('disabled', true); call('train_rule_delete', { id: x.id }).then(show).catch(function (e) { alert(e.message); load(); }); });
    $e.on('click', function () {
      var $a = $('<textarea class="adm-text" maxlength="1500" aria-label="Rule">').val(x.text);
      var $s = $('<button type="button" class="adm-btn">Save</button>'), $c = $('<button type="button" class="adm-btn adm-btn--ghost">Cancel</button>');
      $i.empty().append($('<div>').append($a), $('<div class="adm-row">').append($s, $c)); $a.trigger('focus');
      $c.on('click', function () { $i.replaceWith(rule(x, docs)); });
      $s.on('click', function () { $s.prop('disabled', true); call('train_rule_save', { id: x.id, text: $a.val() }).then(show).catch(function (e) { $s.prop('disabled', false); alert(e.message); }); });
    });
    return $i;
  }

  // ---- 1. teach by writing ----
  $('#trMsg').on('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('#trForm').trigger('submit'); } });
  $('#trForm').on('submit', function (e) {
    e.preventDefault();
    var m = $.trim($('#trMsg').val()), $b = $('#trSend'), my = turn;
    if (!m || $b.prop('disabled')) return;
    $b.prop('disabled', true).text('Learning…');
    bubble($('#trLog'), 'tr-b--me', m); $('#trMsg').val('');
    var $w = bubble($('#trLog'), 'tr-b--it', name() + ' is learning…');
    call('train_chat', { message: m, history: chat }).then(function (j) {
      if (my !== turn) return;
      chat.push({ role: 'user', content: m }, { role: 'assistant', content: j.reply });
      $w.text(j.reply);
      var L = { added: '✓ Added: ', changed: '✓ Changed to: ', removed: '✕ Removed: ' };
      j.changes.forEach(function (c) { $w.append($('<span class="tr-ch">').addClass('tr-ch--' + c.type).text(L[c.type] + c.text)); });
      $('#trLog').scrollTop($('#trLog')[0].scrollHeight);
      show(j);
    }).catch(function (x) { if (my !== turn) return; $w.removeClass('tr-b--it').addClass('tr-b--bad').text(x.message); $('#trMsg').val(m); })
      .then(function () { $b.prop('disabled', false).text('Teach the agent'); });
  });

  // ---- 2. teach with a document ----
  function docMsg(t, bad) { $('#trDocMsg').text(t || '').toggleClass('is-bad', !!bad); }
  $('#trPick').on('click', function () { $('#trFile').val('').trigger('click'); });
  $('#trFile').on('change', function () {
    var f = this.files && this.files[0], my = turn, $b = $('#trPick'), mode = $('input[name="trMode"]:checked').val();
    if (!f) return;
    if (mode === 'replace' && !confirm('Replace the instructions of ' + name() + ' with "' + f.name + '"? The current instructions are kept as a backup.')) return;
    $b.prop('disabled', true).text('Learning…'); docMsg('Reading "' + f.name + '"…');
    (window.AZ_readDoc ? window.AZ_readDoc(f) : Promise.reject(new Error('Please reload this page and try again.'))).then(function (t) {
      t = String(t || '');
      if (t.trim().length < 50) throw new Error('No text was found in this document (a scanned PDF has no text). Please use a text PDF, Word (.docx) or TXT file.');
      docMsg(name() + ' is learning "' + f.name + '". This can take up to a minute.');
      if (mode === 'replace') return call('agent_document', { document: t }).then(function () {
        return name() + ' now follows "' + f.name + '" as its complete guideline.'
          + (t.length > 12000 ? '\nThis document is long: with the current AI plan only its beginning fits in every answer. "Add to what the agent knows" uses all of it.' : '');
      });
      return call('train_doc_add', { name: f.name, document: t }).then(function (j) {
        if (my === turn) show(j);
        return name() + ' learned "' + f.name + '": ' + j.new_rules.length + (j.new_rules.length === 1 ? ' behaviour rule' : ' behaviour rules') + ' and ' + j.parts + (j.parts === 1 ? ' topic' : ' topics') + ' of information.' + (j.summary ? '\n' + j.summary : '');
      });
    }).then(function (t) { if (my === turn) docMsg(t); }).catch(function (x) { if (my === turn) docMsg(x.message, true); })
      .then(function () { $b.prop('disabled', false).text('Choose a document'); });
  });

  // ---- 3. test as a visitor ----
  $('#trClear').on('click', function () { test = []; turn++; $('#trTestLog').empty(); });
  $('#trTestForm').on('submit', function (e) {
    e.preventDefault();
    var m = $.trim($('#trTestMsg').val()), $b = $('#trTestSend'), my = turn;
    if (!m || $b.prop('disabled')) return;
    $b.prop('disabled', true); $('#trTestMsg').val('');
    bubble($('#trTestLog'), 'tr-b--me', m);
    var $w = bubble($('#trTestLog'), 'tr-b--it', 'Answering…');
    test.push({ role: 'user', content: m });
    post('api/train-test.php?agent=' + encodeURIComponent(key), { messages: test }).then(function (j) {
      if (my !== turn) return;
      test.push({ role: 'assistant', content: j.reply });
      $w.text(plain(j.reply)); $('#trTestLog').scrollTop($('#trTestLog')[0].scrollHeight);
    }).catch(function (x) { if (my !== turn) return; test.pop(); $w.removeClass('tr-b--it').addClass('tr-b--bad').text(x.message); $('#trTestMsg').val(m); })
      .then(function () { $b.prop('disabled', false); });
  });
});
