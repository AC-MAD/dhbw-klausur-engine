(function () {
  'use strict';
  var L = window.KELogic, KEY = 'klausurengine.v1', CUR = 'klausurengine.current';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(m) { var t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 2800); }
  function announce(m) { $('#sr-status').textContent = m; }
  function download(name, text) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

  var state = (function () { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.sets)) { s.attempts = s.attempts || []; return s; } } catch (e) {} return null; })();
  if (!state) { state = { sets: L.parseImport(JSON.stringify(window.KE_SAMPLE)), attempts: [] }; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { toast('Speichern nicht möglich.'); } }
  save();
  try { var p = JSON.parse(localStorage.getItem('klausurengine.plan')); if (p && p.name) $('#plan-pill').textContent = 'Vorschau: ' + p.name + ' (nicht gebucht)'; } catch (e) {}

  var exam = null, lastResult = null, tick = null, startCfg = null;
  function setById(id) { return state.sets.find(function (s) { return s.id === id; }); }

  function show(view, focusSel) {
    $$('[data-view]').forEach(function (v) { v.hidden = v.id !== 'view-' + view; });
    window.scrollTo(0, 0);
    if (view === 'library') renderLibrary();
    var f = focusSel && $(focusSel); if (f) f.focus();
  }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (b) { if (b.dataset.go === 'library') stopTimer(); show(b.dataset.go); } });

  /* ---------- Bibliothek ---------- */
  function renderLibrary() {
    $('#set-list').innerHTML = state.sets.length ? '<div class="grid">' + state.sets.map(function (s) {
      var pts = s.questions.reduce(function (a, q) { return a + q.points; }, 0);
      return '<article class="card"><h3>' + esc(s.title) + '</h3><p>' + esc(s.description || '') + '</p><p class="muted" style="font-size:.88rem;margin:.5rem 0">' + s.questions.length + ' Fragen · ' + pts + ' Punkte · ' + (s.timeLimit ? s.timeLimit + ' Min.' : 'ohne Zeitlimit') + '</p>' +
        '<div class="row"><button class="btn small" type="button" data-start="' + s.id + '">Starten</button><button class="btn small secondary" type="button" data-edit="' + s.id + '">Bearbeiten</button><button class="btn small secondary" type="button" data-export="' + s.id + '">Export</button><button class="btn small danger" type="button" data-del="' + s.id + '" aria-label="Set ' + esc(s.title) + ' löschen">Löschen</button></div></article>';
    }).join('') + '</div>' : '<p class="empty">Keine Sets. Lege ein neues an oder importiere eine JSON-Datei. <button class="btn small secondary" type="button" id="restore-sample">Beispielset wiederherstellen</button></p>';
    var at = state.attempts.slice(-20).reverse();
    $('#history').innerHTML = at.length ? '<table><thead><tr><th scope="col">Datum</th><th scope="col">Set</th><th scope="col" class="num">Punkte</th><th scope="col" class="num">%</th><th scope="col" class="num">Note*</th></tr></thead><tbody>' + at.map(function (a) {
      return '<tr><td>' + new Date(a.date).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) + '</td><td>' + esc(a.setTitle) + (a.practice ? ' <span class="muted">(Fehlertraining)</span>' : '') + '</td><td class="num">' + String(a.points).replace('.', ',') + '/' + a.max + '</td><td class="num">' + String(a.percent).replace('.', ',') + '</td><td class="num">' + a.grade + (a.pending ? ' (vorl.)' : '') + '</td></tr>';
    }).join('') + '</tbody></table><p class="muted" style="font-size:.82rem">* Orientierungsnote nach eigener Skala (50 % = 4,0), nicht offiziell.</p>' : '<p class="empty">Noch keine Versuche.</p>';
  }
  $('#set-list').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.id === 'restore-sample') { state.sets.push(L.parseImport(JSON.stringify(window.KE_SAMPLE))[0]); save(); renderLibrary(); return; }
    var s = setById(b.dataset.start || b.dataset.edit || b.dataset.export || b.dataset.del); if (!s) return;
    if (b.dataset.start) openStart(s.id);
    else if (b.dataset.edit) openEditor(s);
    else if (b.dataset.export) download(s.title.replace(/[^\wäöüÄÖÜß-]+/g, '_') + '.json', L.exportSets([s]));
    else if (b.dataset.del && confirm('Set „' + s.title + '“ löschen?')) { state.sets = state.sets.filter(function (x) { return x !== s; }); save(); renderLibrary(); }
  });
  $('#btn-export-all').addEventListener('click', function () { if (!state.sets.length) return toast('Keine Sets vorhanden.'); download('klausur-engine-sets.json', L.exportSets(state.sets)); });
  $('#import-file').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return; var r = new FileReader();
    r.onload = function () { try { var sets = L.parseImport(r.result); state.sets = state.sets.concat(sets); save(); renderLibrary(); toast(sets.length + ' Set(s) importiert.'); } catch (e) { toast('Import fehlgeschlagen: ' + e.message); } };
    r.readAsText(f); this.value = '';
  });
  $('#btn-new').addEventListener('click', function () { openEditor(null); });

  /* ---------- Start ---------- */
  function openStart(setId, ids, practice) {
    var s = setById(setId); startCfg = { setId: setId, ids: ids || null, practice: !!practice };
    var n = ids ? ids.length : s.questions.length;
    $('#start-title').textContent = (practice ? 'Fehlertraining: ' : 'Klausur: ') + s.title;
    $('#start-info').textContent = n + ' Fragen. Antworten werden erst nach der Abgabe ausgewertet.';
    $('#opt-timed').checked = !practice && !!s.timeLimit;
    $('#opt-minutes').value = s.timeLimit || Math.max(5, n * 2);
    show('start', '#start-title');
  }
  $('#start-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var s = setById(startCfg.setId), ids = startCfg.ids || s.questions.map(function (q) { return q.id; });
    if ($('#opt-shuffle').checked) ids = L.shuffle(ids);
    var min = parseInt($('#opt-minutes').value, 10);
    exam = { setId: s.id, ids: ids, idx: 0, answers: {}, practice: startCfg.practice, endAt: $('#opt-timed').checked && min > 0 ? Date.now() + min * 60000 : null };
    persistExam(); beginExam();
  });
  function persistExam() { try { if (exam) localStorage.setItem(CUR, JSON.stringify(exam)); else localStorage.removeItem(CUR); } catch (e) {} }

  /* ---------- Prüfung ---------- */
  function beginExam() {
    var s = setById(exam.setId); $('#exam-title').textContent = s.title;
    show('exam'); renderQuestion(); startTimer();
  }
  function stopTimer() { clearInterval(tick); tick = null; }
  function startTimer() {
    stopTimer(); var el = $('#timer');
    if (!exam.endAt) { el.textContent = 'ohne Zeitlimit'; el.classList.remove('low'); return; }
    var warned = {};
    function upd() {
      var left = (exam.endAt - Date.now()) / 1000;
      el.textContent = '⏱ ' + L.formatTime(left); el.classList.toggle('low', left < 60);
      [300, 60].forEach(function (w) { if (left <= w && !warned[w]) { warned[w] = 1; announce('Noch ' + (w / 60) + ' Minute' + (w > 60 ? 'n' : '') + '.'); } });
      if (left <= 0) { stopTimer(); toast('Zeit abgelaufen – Klausur wurde abgegeben.'); submit(); }
    }
    upd(); tick = setInterval(upd, 1000);
  }
  function answered(id) { var a = exam.answers[id]; return Array.isArray(a) ? a.length > 0 : !!(a && String(a).trim()); }
  function renderQuestion() {
    var s = setById(exam.setId), q = s.questions.find(function (x) { return x.id === exam.ids[exam.idx]; });
    $('#qnav').innerHTML = exam.ids.map(function (id, i) { return '<button type="button" data-q="' + i + '" class="' + (answered(id) ? 'done' : '') + '" aria-current="' + (i === exam.idx) + '" aria-label="Frage ' + (i + 1) + (answered(id) ? ', beantwortet' : ', offen') + '">' + (i + 1) + '</button>'; }).join('');
    var html = '<p class="muted" style="margin:0">Frage ' + (exam.idx + 1) + ' von ' + exam.ids.length + ' · ' + q.points + ' Punkt' + (q.points === 1 ? '' : 'e') + '</p><h3 id="q-prompt" tabindex="-1" style="font-size:1.15rem;margin:.4rem 0 1rem">' + esc(q.prompt) + '</h3>';
    if (q.type === 'mc') {
      var sel = exam.answers[q.id] || [];
      html += '<fieldset style="border:0;padding:0;margin:0"><legend class="muted" style="font-size:.88rem;margin-bottom:.5rem">Eine oder mehrere Antworten können richtig sein.</legend>' + q.options.map(function (o, i) {
        return '<label class="opt"><input type="checkbox" name="mc" value="' + i + '"' + (sel.indexOf(i) !== -1 ? ' checked' : '') + '> <span>' + esc(o) + '</span></label>';
      }).join('') + '</fieldset>';
    } else html += '<label for="open-answer">Deine Antwort</label><textarea id="open-answer" rows="6">' + esc(exam.answers[q.id] || '') + '</textarea>';
    $('#question').innerHTML = html;
    $('#btn-prev').disabled = exam.idx === 0; $('#btn-next').disabled = exam.idx === exam.ids.length - 1;
  }
  $('#question').addEventListener('change', function (e) {
    var id = exam.ids[exam.idx];
    if (e.target.name === 'mc') exam.answers[id] = $$('input[name=mc]:checked').map(function (c) { return +c.value; });
    persistExam(); var b = $('#qnav button[data-q="' + exam.idx + '"]'); if (b) b.classList.toggle('done', answered(id));
  });
  $('#question').addEventListener('input', function (e) { if (e.target.id === 'open-answer') { exam.answers[exam.ids[exam.idx]] = e.target.value; persistExam(); } });
  function go(i) { exam.idx = i; persistExam(); renderQuestion(); $('#q-prompt').focus(); }
  $('#btn-prev').addEventListener('click', function () { if (exam.idx > 0) go(exam.idx - 1); });
  $('#btn-next').addEventListener('click', function () { if (exam.idx < exam.ids.length - 1) go(exam.idx + 1); });
  $('#qnav').addEventListener('click', function (e) { var b = e.target.closest('button[data-q]'); if (b) go(+b.dataset.q); });
  $('#btn-submit').addEventListener('click', function () {
    var open = exam.ids.filter(function (id) { return !answered(id); }).length;
    if (!confirm(open ? open + ' Frage(n) unbeantwortet. Trotzdem abgeben?' : 'Klausur jetzt abgeben?')) return;
    submit();
  });

  function submit() {
    stopTimer();
    var s = setById(exam.setId);
    lastResult = { setId: s.id, ids: exam.ids, answers: exam.answers, open: {}, practice: exam.practice, attemptId: L.uid() };
    exam = null; persistExam();
    var r = L.evaluate(s, lastResult.answers, lastResult.open, lastResult.ids);
    state.attempts.push({ id: lastResult.attemptId, setId: s.id, setTitle: s.title, date: new Date().toISOString(), points: r.points, max: r.max, percent: r.percent, grade: r.grade, pending: r.pending, practice: lastResult.practice });
    save(); renderResult(); show('result', '#result-heading');
  }

  /* ---------- Auswertung ---------- */
  function renderResult() {
    var s = setById(lastResult.setId), r = L.evaluate(s, lastResult.answers, lastResult.open, lastResult.ids);
    var at = state.attempts.find(function (a) { return a.id === lastResult.attemptId; });
    if (at) { at.points = r.points; at.percent = r.percent; at.grade = r.grade; at.pending = r.pending; save(); }
    lastResult.mistakes = r.mistakes;
    $('#result-summary').innerHTML = '<h2 id="result-heading" tabindex="-1">Auswertung: ' + esc(s.title) + '</h2><p class="score">' + String(r.points).replace('.', ',') + ' / ' + r.max + ' Punkte <span class="muted" style="font-size:1.2rem">(' + String(r.percent).replace('.', ',') + ' %)</span></p>' +
      '<p>Orientierungsnote: <strong>' + r.grade + '</strong> ' + (r.passed ? '<span class="status richtig">bestanden (≥ 50 %)</span>' : '<span class="status falsch">nicht bestanden (&lt; 50 %)</span>') + '</p>' +
      (r.pending ? '<p class="note">' + r.pending + ' offene Frage(n) noch nicht bewertet – vergleiche unten deine Antwort mit der Musterlösung und bewerte dich selbst. Das Ergebnis ist bis dahin vorläufig.</p>' : '') +
      '<p class="muted" style="font-size:.85rem">Orientierungsnote nach eigener Skala, keine offizielle Bewertung.</p>';
    $('#result-list').innerHTML = lastResult.ids.map(function (id, n) {
      var q = s.questions.find(function (x) { return x.id === id; }), pq = r.perQuestion[n], a = lastResult.answers[id];
      var body = '';
      if (q.type === 'mc') {
        var sel = a || [];
        body = q.options.map(function (o, i) {
          var isC = q.correct.indexOf(i) !== -1, isS = sel.indexOf(i) !== -1;
          return '<div class="opt ' + (isC ? 'correct' : isS ? 'wrong' : '') + '" style="cursor:default"><span aria-hidden="true">' + (isS ? '☑' : '☐') + '</span><span>' + esc(o) + (isC ? ' <strong>(richtig)</strong>' : '') + (isS && !isC ? ' <strong>(deine Wahl, falsch)</strong>' : isS ? ' <span class="sr-only">(deine Wahl)</span>' : '') + '</span></div>';
        }).join('');
      } else {
        var hits = L.keywordHits(q, a);
        body = '<p style="margin:.2rem 0"><strong>Deine Antwort:</strong></p><blockquote style="margin:0 0 .6rem;padding:.6rem .8rem;background:var(--bg);border-radius:8px;white-space:pre-wrap">' + (a ? esc(a) : '<em class="muted">keine Antwort</em>') + '</blockquote>' +
          '<p style="margin:.2rem 0"><strong>Musterlösung:</strong> ' + esc(q.solution || '–') + '</p>' +
          (q.keywords && q.keywords.length ? '<p class="muted" style="font-size:.88rem">Schlüsselbegriffe gefunden: ' + hits.length + '/' + q.keywords.length + (hits.length ? ' (' + hits.map(esc).join(', ') + ')' : '') + '</p>' : '') +
          '<fieldset class="no-print" style="border:0;padding:0;margin:.4rem 0 0"><legend style="font-weight:600;font-size:.92rem">Selbstbewertung</legend>' +
          [[0, 'Falsch (0)'], [0.5, 'Teilweise (½)'], [1, 'Richtig (voll)']].map(function (o) {
            return '<label style="display:inline-flex;gap:.35rem;margin-right:1rem;font-weight:500"><input type="radio" name="self-' + id + '" data-self="' + id + '" value="' + o[0] + '"' + (lastResult.open[id] === o[0] ? ' checked' : '') + '> ' + o[1] + '</label>';
          }).join('') + '</fieldset>';
      }
      return '<article class="panel"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="margin:0;font-size:1.02rem">' + (n + 1) + '. ' + esc(q.prompt) + '</h3><span class="status ' + pq.status + '">' + pq.status + ' · ' + (pq.points == null ? '?' : String(pq.points).replace('.', ',')) + '/' + pq.max + '</span></div><div style="margin-top:.7rem">' + body + '</div>' +
        (q.explanation ? '<p class="muted" style="margin:.6rem 0 0"><strong>Erklärung:</strong> ' + esc(q.explanation) + '</p>' : '') + '</article>';
    }).join('');
    $('#btn-retry-mistakes').disabled = !r.mistakes.length;
    $('#btn-retry-mistakes').textContent = r.mistakes.length ? 'Fehler wiederholen (' + r.mistakes.length + ')' : 'Keine Fehler 🎉';
  }
  $('#result-list').addEventListener('change', function (e) {
    var id = e.target.dataset.self; if (!id) return;
    lastResult.open[id] = parseFloat(e.target.value); var y = window.scrollY; renderResult(); window.scrollTo(0, y);
    var el = document.querySelector('input[data-self="' + id + '"][value="' + e.target.value + '"]'); if (el) el.focus();
  });
  $('#btn-retry-mistakes').addEventListener('click', function () { if (lastResult.mistakes.length) openStart(lastResult.setId, lastResult.mistakes.slice(), true); });
  $('#btn-retry').addEventListener('click', function () { openStart(lastResult.setId); });
  $('#btn-print').addEventListener('click', function () { window.print(); });

  /* ---------- Editor ---------- */
  var draft = null;
  function openEditor(s) {
    draft = s ? JSON.parse(JSON.stringify(s)) : { id: null, title: '', description: '', timeLimit: 30, questions: [] };
    if (!draft.questions.length) draft.questions.push(blankQ('mc'));
    $('#editor-title').textContent = s ? 'Set bearbeiten' : 'Neues Set';
    $('#e-title').value = draft.title; $('#e-desc').value = draft.description || ''; $('#e-time').value = draft.timeLimit;
    $('#e-errors').textContent = ''; renderEditor(); show('editor', '#editor-title');
  }
  function blankQ(type) { return type === 'mc' ? { id: L.uid(), type: 'mc', prompt: '', points: 1, options: ['', ''], correct: [], explanation: '' } : { id: L.uid(), type: 'open', prompt: '', points: 2, solution: '', keywords: [], explanation: '' }; }
  function renderEditor() {
    $('#e-questions').innerHTML = draft.questions.map(function (q, i) {
      var h = '<fieldset class="qedit" data-qi="' + i + '"><legend style="font-weight:800">Frage ' + (i + 1) + ' · ' + (q.type === 'mc' ? 'Multiple Choice' : 'Offen') + '</legend>' +
        '<div class="field"><label for="qp-' + i + '">Fragetext</label><textarea id="qp-' + i + '" data-k="prompt" rows="2">' + esc(q.prompt) + '</textarea></div>' +
        '<div class="field" style="max-width:140px"><label for="qpt-' + i + '">Punkte</label><input id="qpt-' + i + '" data-k="points" type="number" min="0.5" step="0.5" value="' + q.points + '"></div>';
      if (q.type === 'mc') {
        h += '<p style="font-weight:600;font-size:.92rem;margin:.2rem 0 .4rem">Antwortoptionen (richtige ankreuzen)</p>' + q.options.map(function (o, j) {
          return '<div class="row" style="align-items:center;margin-bottom:.4rem"><input type="checkbox" data-correct="' + j + '" aria-label="Option ' + (j + 1) + ' ist richtig"' + (q.correct.indexOf(j) !== -1 ? ' checked' : '') + '><input style="flex:1 1 200px;width:auto" data-opt="' + j + '" value="' + esc(o) + '" aria-label="Option ' + (j + 1) + '"><button class="btn small ghost" type="button" data-rm-opt="' + j + '" aria-label="Option ' + (j + 1) + ' entfernen"' + (q.options.length <= 2 ? ' disabled' : '') + '>×</button></div>';
        }).join('') + '<button class="btn small secondary" type="button" data-add-opt>+ Option</button>';
      } else {
        h += '<div class="field"><label for="qs-' + i + '">Musterlösung</label><textarea id="qs-' + i + '" data-k="solution" rows="3">' + esc(q.solution) + '</textarea></div>' +
          '<div class="field"><label for="qk-' + i + '">Schlüsselbegriffe (kommagetrennt, optional)</label><input id="qk-' + i + '" data-k="keywords" value="' + esc((q.keywords || []).join(', ')) + '"></div>';
      }
      h += '<div class="field" style="margin-top:.6rem"><label for="qe-' + i + '">Erklärung (optional)</label><input id="qe-' + i + '" data-k="explanation" value="' + esc(q.explanation || '') + '"></div>' +
        '<div class="row"><button class="btn small secondary" type="button" data-move="-1"' + (i === 0 ? ' disabled' : '') + '>↑ Nach oben</button><button class="btn small secondary" type="button" data-move="1"' + (i === draft.questions.length - 1 ? ' disabled' : '') + '>↓ Nach unten</button><button class="btn small danger" type="button" data-rm-q>Frage löschen</button></div></fieldset>';
      return h;
    }).join('');
  }
  $('#e-questions').addEventListener('input', function (e) {
    var fs = e.target.closest('[data-qi]'); if (!fs) return; var q = draft.questions[+fs.dataset.qi], t = e.target;
    if (t.dataset.k === 'points') q.points = parseFloat(t.value) || 0;
    else if (t.dataset.k === 'keywords') q.keywords = t.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    else if (t.dataset.k) q[t.dataset.k] = t.value;
    else if (t.dataset.opt != null) q.options[+t.dataset.opt] = t.value;
  });
  $('#e-questions').addEventListener('change', function (e) {
    var fs = e.target.closest('[data-qi]'); if (!fs || e.target.dataset.correct == null) return; var q = draft.questions[+fs.dataset.qi];
    q.correct = $$('[data-qi="' + fs.dataset.qi + '"] [data-correct]').filter(function (c) { return c.checked; }).map(function (c) { return +c.dataset.correct; });
  });
  $('#e-questions').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var fs = b.closest('[data-qi]'), i = +fs.dataset.qi, q = draft.questions[i];
    if (b.hasAttribute('data-add-opt')) q.options.push('');
    else if (b.dataset.rmOpt != null) { var j = +b.dataset.rmOpt; q.options.splice(j, 1); q.correct = q.correct.filter(function (c) { return c !== j; }).map(function (c) { return c > j ? c - 1 : c; }); }
    else if (b.hasAttribute('data-rm-q')) { if (draft.questions.length === 1) return toast('Ein Set braucht mindestens eine Frage.'); draft.questions.splice(i, 1); }
    else if (b.dataset.move) { var k = i + +b.dataset.move; var tmp = draft.questions[k]; draft.questions[k] = q; draft.questions[i] = tmp; }
    renderEditor();
  });
  $('#add-mc').addEventListener('click', function () { draft.questions.push(blankQ('mc')); renderEditor(); $('#qp-' + (draft.questions.length - 1)).focus(); });
  $('#add-open').addEventListener('click', function () { draft.questions.push(blankQ('open')); renderEditor(); $('#qp-' + (draft.questions.length - 1)).focus(); });
  $('#editor-form').addEventListener('submit', function (e) {
    e.preventDefault();
    draft.title = $('#e-title').value.trim(); draft.description = $('#e-desc').value.trim(); draft.timeLimit = parseInt($('#e-time').value, 10) || 0;
    var errs = L.validateSet(draft);
    if (errs.length) { $('#e-errors').innerHTML = '<ul>' + errs.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; return; }
    if (draft.id) { var i = state.sets.findIndex(function (s) { return s.id === draft.id; }); state.sets[i] = draft; } else { draft.id = L.uid(); state.sets.push(draft); }
    save(); toast('Set gespeichert.'); show('library');
  });

  /* Laufende Klausur nach Neuladen fortsetzen */
  try { var cur = JSON.parse(localStorage.getItem(CUR)); if (cur && setById(cur.setId) && confirm('Es gibt eine nicht abgegebene Klausur. Fortsetzen?')) { exam = cur; if (exam.endAt && exam.endAt <= Date.now()) submit(); else beginExam(); } else { localStorage.removeItem(CUR); show('library'); } } catch (e) { show('library'); }
  window.addEventListener('beforeunload', function (e) { if (exam) { e.preventDefault(); e.returnValue = ''; } });
})();
