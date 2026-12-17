/* Klausur-Engine – reine Logik (Browser + Node). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KELogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var FORMAT = 'klausur-engine/v1';

  function uid() { return Math.random().toString(36).slice(2, 10); }

  /** Prüft ein Fragenset; liefert Liste von Fehlermeldungen (leer = ok). */
  function validateSet(set) {
    var errs = [];
    if (!set || typeof set !== 'object') return ['Kein gültiges Objekt.'];
    if (!set.title || !String(set.title).trim()) errs.push('Titel fehlt.');
    if (set.timeLimit != null && !(Number.isInteger(set.timeLimit) && set.timeLimit >= 0 && set.timeLimit <= 600)) errs.push('Zeitlimit muss 0–600 Minuten sein.');
    if (!Array.isArray(set.questions) || !set.questions.length) { errs.push('Mindestens eine Frage nötig.'); return errs; }
    set.questions.forEach(function (q, i) {
      var p = 'Frage ' + (i + 1) + ': ';
      if (!q.prompt || !String(q.prompt).trim()) errs.push(p + 'Fragetext fehlt.');
      if (!(typeof q.points === 'number' && q.points > 0 && q.points <= 100)) errs.push(p + 'Punkte müssen zwischen 0 und 100 liegen.');
      if (q.type === 'mc') {
        if (!Array.isArray(q.options) || q.options.length < 2) errs.push(p + 'Mindestens zwei Antwortoptionen nötig.');
        else if (q.options.some(function (o) { return !String(o).trim(); })) errs.push(p + 'Leere Antwortoption.');
        if (!Array.isArray(q.correct) || !q.correct.length) errs.push(p + 'Mindestens eine richtige Antwort markieren.');
        else if (q.correct.some(function (c) { return !Number.isInteger(c) || c < 0 || c >= (q.options || []).length; })) errs.push(p + 'Ungültige richtige Antwort.');
      } else if (q.type === 'open') {
        if (q.keywords != null && !Array.isArray(q.keywords)) errs.push(p + 'Schlüsselwörter müssen eine Liste sein.');
      } else errs.push(p + 'Unbekannter Fragetyp (erlaubt: mc, open).');
    });
    return errs;
  }

  /** Bringt importiertes JSON in Form; wirft Error mit verständlicher Meldung. */
  function parseImport(text) {
    var data;
    try { data = JSON.parse(text); } catch (e) { throw new Error('Die Datei ist kein gültiges JSON.'); }
    var sets = data && data.format === FORMAT && Array.isArray(data.sets) ? data.sets : Array.isArray(data) ? data : [data];
    return sets.map(function (s, i) {
      var clean = { id: uid(), title: String(s.title || '').trim(), description: String(s.description || ''), timeLimit: s.timeLimit == null ? 30 : s.timeLimit,
        questions: (s.questions || []).map(function (q) {
          var o = { id: uid(), type: q.type, prompt: String(q.prompt || ''), points: Number(q.points) || 0, explanation: String(q.explanation || '') };
          if (q.type === 'mc') { o.options = (q.options || []).map(String); o.correct = (q.correct || []).slice(); }
          else { o.solution = String(q.solution || ''); o.keywords = Array.isArray(q.keywords) ? q.keywords.map(String) : []; }
          return o;
        }) };
      var errs = validateSet(clean);
      if (errs.length) throw new Error('Set ' + (i + 1) + ' („' + (clean.title || 'ohne Titel') + '“): ' + errs.join(' '));
      return clean;
    });
  }

  function exportSets(sets) {
    return JSON.stringify({ format: FORMAT, exportedAt: new Date().toISOString(), sets: sets.map(function (s) {
      return { title: s.title, description: s.description || '', timeLimit: s.timeLimit, questions: s.questions.map(function (q) {
        var o = { type: q.type, prompt: q.prompt, points: q.points };
        if (q.explanation) o.explanation = q.explanation;
        if (q.type === 'mc') { o.options = q.options; o.correct = q.correct; } else { o.solution = q.solution || ''; o.keywords = q.keywords || []; }
        return o;
      }) };
    }) }, null, 2);
  }

  /** MC: volle Punkte nur bei exakt richtiger Auswahl. */
  function scoreMC(q, selected) {
    var a = (selected || []).slice().sort(), b = q.correct.slice().sort();
    return a.length === b.length && a.every(function (v, i) { return v === b[i]; }) ? q.points : 0;
  }

  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss'); }
  /** Welche Schlüsselwörter kommen in der Antwort vor? (Hilfe für Selbstbewertung) */
  function keywordHits(q, text) {
    var t = norm(text || '');
    return (q.keywords || []).filter(function (k) { return k && t.indexOf(norm(k)) !== -1; });
  }

  /** Orientierungsnote (eigene, nicht offizielle Skala; 50 % = 4,0). */
  function grade(percent) {
    var steps = [[95, '1,0'], [90, '1,3'], [85, '1,7'], [80, '2,0'], [75, '2,3'], [70, '2,7'], [65, '3,0'], [60, '3,3'], [55, '3,7'], [50, '4,0']];
    for (var i = 0; i < steps.length; i++) if (percent >= steps[i][0]) return steps[i][1];
    return '5,0';
  }

  /**
   * Bewertet einen Versuch.
   * answers: {questionId: [indices] | "text"}; openScores: {questionId: 0 | 0.5 | 1} (Selbstbewertung)
   */
  function evaluate(set, answers, openScores, questionIds) {
    var ids = questionIds || set.questions.map(function (q) { return q.id; });
    var qs = ids.map(function (id) { return set.questions.find(function (q) { return q.id === id; }); }).filter(Boolean);
    var points = 0, max = 0, pending = 0;
    var per = qs.map(function (q) {
      var a = answers[q.id], got = null, status;
      max += q.points;
      if (q.type === 'mc') { got = scoreMC(q, a); status = got === q.points ? 'richtig' : 'falsch'; }
      else {
        var f = openScores && openScores[q.id];
        if (f == null) { pending++; status = 'offen'; }
        else { got = Math.round(q.points * f * 100) / 100; status = f >= 1 ? 'richtig' : f > 0 ? 'teilweise' : 'falsch'; }
      }
      if (got != null) points += got;
      return { id: q.id, points: got, max: q.points, status: status };
    });
    var percent = max ? Math.round(points / max * 1000) / 10 : 0;
    return { points: Math.round(points * 100) / 100, max: max, percent: percent, grade: grade(percent), passed: percent >= 50, pending: pending, perQuestion: per,
      mistakes: per.filter(function (p) { return p.status === 'falsch' || p.status === 'teilweise'; }).map(function (p) { return p.id; }) };
  }

  /** Deterministisches Mischen (für Tests) oder zufällig */
  function shuffle(arr, seed) {
    var a = arr.slice(), s = seed == null ? Math.floor(Math.random() * 2147483646) + 1 : seed;
    function rnd() { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  function formatTime(sec) { sec = Math.max(0, Math.floor(sec)); var m = Math.floor(sec / 60), s = sec % 60; return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0'); }

  return { FORMAT: FORMAT, uid: uid, validateSet: validateSet, parseImport: parseImport, exportSets: exportSets, scoreMC: scoreMC,
    keywordHits: keywordHits, grade: grade, evaluate: evaluate, shuffle: shuffle, formatTime: formatTime };
});
