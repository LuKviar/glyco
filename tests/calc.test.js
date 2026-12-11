// Tests du calcul de dose : node --test
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../www/calc.js');

// Protocole d'exemple (fictif) utilisé par les tests.
const S = C.fix({
  v: 1,
  t: 1,
  rapide: 'Rapide',
  doses: { matin: 8, midi: 9, soir: 7 },
  horaires: { matin: '06:00', midi: '11:30', soir: '18:00' },
  low: -1,
  steps: [
    { min: 2.2, adj: 3 },
    { min: 0.9, adj: 0 },
    { min: 1.6, adj: 1 },
    { min: 1.9, adj: 2 }
  ],
  hypo: 0.7
});

test('les paliers sont triés par seuil', () => {
  assert.deepEqual(S.steps.map((x) => x.min), [0.9, 1.6, 1.9, 2.2]);
});

test('dose normale dans le palier de correction 0', () => {
  assert.equal(C.doseFor(S, 1.2, 'midi').dose, 9);
  assert.equal(C.doseFor(S, 1.2, 'midi').adj, 0);
});

test('un seuil est inclus dans son palier', () => {
  assert.equal(C.doseFor(S, 0.9, 'matin').dose, 8);
  assert.equal(C.doseFor(S, 1.6, 'matin').dose, 9);
  assert.equal(C.doseFor(S, 1.59, 'matin').dose, 8);
  assert.equal(C.doseFor(S, 1.9, 'soir').dose, 9);
});

test('correction sous le premier seuil', () => {
  assert.equal(C.doseFor(S, 0.6, 'soir').dose, 6);
  assert.equal(C.doseFor(S, 0.6, 'soir').adj, -1);
});

test('dernier palier ouvert vers le haut', () => {
  assert.equal(C.doseFor(S, 2.2, 'midi').dose, 12);
  assert.equal(C.doseFor(S, 4.5, 'midi').dose, 12);
});

test('la dose ne devient jamais négative', () => {
  const T = C.fix({ ...S, doses: { matin: 0, midi: 1, soir: 0 }, low: -2 });
  assert.equal(C.doseFor(T, 0.5, 'matin').dose, 0);
  assert.equal(C.doseFor(T, 0.5, 'midi').dose, 0);
});

test('sans palier, pas de correction', () => {
  const T = C.fix({ ...S, steps: [] });
  assert.equal(C.doseFor(T, 3, 'soir').dose, 7);
});

test('le moment suit les horaires, y compris après minuit', () => {
  const at = (h, m) => new Date(2026, 0, 1, h, m);
  assert.equal(C.autoMoment(S.horaires, at(6, 0)), 'matin');
  assert.equal(C.autoMoment(S.horaires, at(11, 29)), 'matin');
  assert.equal(C.autoMoment(S.horaires, at(11, 30)), 'midi');
  assert.equal(C.autoMoment(S.horaires, at(18, 0)), 'soir');
  assert.equal(C.autoMoment(S.horaires, at(23, 59)), 'soir');
  assert.equal(C.autoMoment(S.horaires, at(2, 0)), 'soir');
});

test('lecture de la saisie', () => {
  assert.equal(C.num('1,25'), 1.25);
  assert.equal(C.num(' 1.5 '), 1.5);
  assert.equal(C.num('2'), 2);
  assert.ok(Number.isNaN(C.num('1,2,3')));
  assert.ok(Number.isNaN(C.num('abc')));
  assert.ok(Number.isNaN(C.num('')));
  assert.ok(C.validG(1.2));
  assert.ok(!C.validG(0.1));
  assert.ok(!C.validG(12));
});

test('réglages corrompus ramenés à des valeurs sûres', () => {
  const T = C.fix({ v: 1, t: 5, doses: { matin: 'x', midi: -3, soir: 7.6 }, horaires: { matin: '25:00' }, steps: [{ min: -1, adj: 2 }, { min: 1, adj: 'a' }, { min: 1.5, adj: 1 }, { min: 1.5, adj: 4 }] });
  assert.equal(T.doses.matin, null);
  assert.equal(T.doses.midi, null);
  assert.equal(T.doses.soir, 8);
  assert.equal(T.horaires.matin, '05:00');
  assert.deepEqual(T.steps, [{ min: 1.5, adj: 1 }]);
  assert.equal(C.isReady(T), false);
  assert.deepEqual(C.fix(null), C.DEFAULTS);
  assert.deepEqual(C.fix({ v: 2 }), C.DEFAULTS);
});

test('sauvegarde et restauration', () => {
  const T = C.fix({ ...S, rapide: 'Insuline é', rappel: { on: true, heure: '21:30' } });
  const code = C.encodeBackup(T);
  assert.ok(code.startsWith('GLYCO1:'));
  assert.deepEqual(C.decodeBackup(code), T);
  assert.deepEqual(C.decodeBackup(code.slice(0, 20) + '\n ' + code.slice(20)), T);
});

test('un code de sauvegarde invalide est refusé', () => {
  assert.throws(() => C.decodeBackup('n importe quoi'), /format/);
  assert.throws(() => C.decodeBackup('GLYCO1:%%%'), /format/);
  assert.throws(() => C.decodeBackup(C.encodeBackup(C.DEFAULTS)), /incomplet/);
});
