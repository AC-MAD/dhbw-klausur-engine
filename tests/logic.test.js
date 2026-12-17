// Ausführen: node tests/logic.test.js
const assert = require('assert');
const L = require('../logic.js');
const SAMPLE = require('../sample-set.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('✓', name); };

const [set] = L.parseImport(JSON.stringify(SAMPLE));
t('Beispielset ist gültig', () => { assert.deepStrictEqual(L.validateSet(set), []); assert.strictEqual(set.questions.length, 9); });
t('Ungültige Sets werden erkannt', () => {
  assert.throws(() => L.parseImport('{kaputt'), /kein gültiges JSON/);
  assert.throws(() => L.parseImport(JSON.stringify({ title: 'x', questions: [{ type: 'mc', prompt: 'a', points: 1, options: ['a'], correct: [0] }] })), /zwei Antwortoptionen/);
  assert.throws(() => L.parseImport(JSON.stringify({ title: 'x', questions: [{ type: 'mc', prompt: 'a', points: 1, options: ['a', 'b'], correct: [5] }] })), /Ungültige richtige Antwort/);
  assert.throws(() => L.parseImport(JSON.stringify({ title: '', questions: [] })), /Titel fehlt/);
});
t('Export → Import Roundtrip', () => {
  const again = L.parseImport(L.exportSets([set]));
  assert.strictEqual(again.length, 1);
  assert.deepStrictEqual(again[0].questions.map(q => q.prompt), set.questions.map(q => q.prompt));
});
t('scoreMC exakt', () => {
  const q = set.questions[2]; // Mehrfachauswahl, 2 Punkte
  assert.strictEqual(L.scoreMC(q, [3, 0, 1]), 2);
  assert.strictEqual(L.scoreMC(q, [0, 1]), 0);
  assert.strictEqual(L.scoreMC(q, [0, 1, 2, 3]), 0);
});
t('keywordHits ignoriert Groß/Klein & Umlaute', () => {
  assert.deepStrictEqual(L.keywordHits(set.questions[8], 'Man vermeidet REDUNDANZEN und Anomalien.'), ['Redundanz', 'Anomalie']);
});
t('grade', () => { assert.strictEqual(L.grade(100), '1,0'); assert.strictEqual(L.grade(50), '4,0'); assert.strictEqual(L.grade(49.9), '5,0'); assert.strictEqual(L.grade(72), '2,7'); });
t('evaluate: alles richtig', () => {
  const ans = {}, open = {};
  set.questions.forEach(q => { if (q.type === 'mc') ans[q.id] = q.correct; else { ans[q.id] = 'x'; open[q.id] = 1; } });
  const r = L.evaluate(set, ans, open);
  assert.strictEqual(r.max, 14); assert.strictEqual(r.points, 14); assert.strictEqual(r.percent, 100); assert.strictEqual(r.mistakes.length, 0); assert.strictEqual(r.pending, 0);
});
t('evaluate: gemischt + offene Fragen ausstehend', () => {
  const ans = {}; set.questions.forEach((q, i) => { if (q.type === 'mc') ans[q.id] = i < 3 ? q.correct : [0]; });
  let r = L.evaluate(set, ans, {});
  assert.strictEqual(r.pending, 2); assert.strictEqual(r.points, 4); // 1+1+2
  r = L.evaluate(set, ans, { [set.questions[7].id]: 0.5, [set.questions[8].id]: 0 });
  assert.strictEqual(r.points, 5.5); assert.strictEqual(r.percent, 39.3); assert.strictEqual(r.grade, '5,0'); assert.strictEqual(r.passed, false);
  assert.strictEqual(r.mistakes.length, 6); // 4 MC falsch (Frage 4–7 bei Index ≥3 und mc: 3,4,5,6) + teilweise + falsch
});
t('evaluate mit Teilmenge (Fehler wiederholen)', () => {
  const ids = [set.questions[0].id, set.questions[5].id];
  const r = L.evaluate(set, { [ids[0]]: [1], [ids[1]]: [2] }, {}, ids);
  assert.strictEqual(r.max, 3); assert.strictEqual(r.points, 3);
});
t('shuffle deterministisch & vollständig', () => {
  const a = L.shuffle([1, 2, 3, 4, 5], 42), b = L.shuffle([1, 2, 3, 4, 5], 42);
  assert.deepStrictEqual(a, b); assert.deepStrictEqual(a.slice().sort(), [1, 2, 3, 4, 5]);
});
t('formatTime', () => { assert.strictEqual(L.formatTime(905), '15:05'); assert.strictEqual(L.formatTime(-3), '00:00'); });
console.log(`\n${n} Tests bestanden.`);
