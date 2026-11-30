/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  etatEcheance,
  grouperEcheances,
  nombreProches,
  periodeEcheance,
  prochaineDate,
  repetitionOuDefaut,
} from './echeances.ts';

test('la répétition illisible devient « jamais »', () => {
  assert.equal(repetitionOuDefaut('mois'), 'mois');
  assert.equal(repetitionOuDefaut('tous les jours'), 'jamais');
  assert.equal(repetitionOuDefaut(null), 'jamais');
});

test('la prochaine date : sans répétition rien, chaque semaine +7 jours', () => {
  assert.equal(prochaineDate('2026-12-08', 'jamais'), null);
  assert.equal(prochaineDate('2026-12-28', 'semaine'), '2027-01-04');
});

test('la prochaine date chaque mois garde le jour, passe décembre et reprend le 31 après un mois court', () => {
  assert.equal(prochaineDate('2026-12-08', 'mois'), '2027-01-08');
  assert.equal(prochaineDate('2026-01-31', 'mois', 31), '2026-02-28');
  assert.equal(prochaineDate('2026-02-28', 'mois', 31), '2026-03-31');
  assert.equal(prochaineDate('2028-01-31', 'mois', 31), '2028-02-29');
});

test("l'état : en retard, aujourd'hui, à venir", () => {
  assert.deepEqual(etatEcheance('2026-12-02', '2026-12-05'), { type: 'enRetard', jours: 3 });
  assert.deepEqual(etatEcheance('2026-12-05', '2026-12-05'), { type: 'aujourdhui' });
  assert.deepEqual(etatEcheance('2026-12-08', '2026-12-05'), { type: 'aVenir', jours: 3 });
});

test('la semaine compte aujourd’hui et les 6 jours suivants', () => {
  assert.equal(periodeEcheance('2026-12-04', '2026-12-05'), 'enRetard');
  assert.equal(periodeEcheance('2026-12-05', '2026-12-05'), 'semaine');
  assert.equal(periodeEcheance('2026-12-11', '2026-12-05'), 'semaine');
  assert.equal(periodeEcheance('2026-12-12', '2026-12-05'), 'plusTard');
});

test('le regroupement donne les groupes non vides, triés, avec leur total en entiers', () => {
  const liste = [
    { id: 'c', jour: '2026-12-17', montant: 6_000 },
    { id: 'b', jour: '2026-12-08', montant: 25_000 },
    { id: 'a', jour: '2026-12-05', montant: 4_500 },
    { id: 'd', jour: '2026-12-05', montant: 9_000 },
  ];
  const groupes = grouperEcheances(liste, '2026-12-02');
  assert.deepEqual(
    groupes.map((g) => [g.periode, g.total, g.echeances.map((e) => e.id)]),
    [
      ['semaine', 38_500, ['d', 'a', 'b']],
      ['plusTard', 6_000, ['c']],
    ],
  );
  assert.deepEqual(grouperEcheances([], '2026-12-02'), []);
  assert.equal(nombreProches(liste, '2026-12-02'), 3);
});
