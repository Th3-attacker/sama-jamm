/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { alertesAAfficher, cleAlerte, niveauAtteint, seuilOuDefaut, seuilValide } from './alertes.ts';

test('seuil : seuls 70, 85 et 90 sont acceptés, le reste donne 85', () => {
  assert.equal(seuilValide(70) && seuilValide(85) && seuilValide(90), true);
  assert.equal(seuilValide(80), false);
  assert.equal(seuilOuDefaut(undefined), 85);
  assert.equal(seuilOuDefaut('90'), 85);
  assert.equal(seuilOuDefaut(70), 70);
});

test('niveau : sous le seuil rien, au seuil « seuil », au-delà du plafond « depasse »', () => {
  assert.equal(niveauAtteint(8_400, 10_000, 85), null);
  assert.equal(niveauAtteint(8_500, 10_000, 85), 'seuil');
  assert.equal(niveauAtteint(10_000, 10_000, 85), 'seuil');
  assert.equal(niveauAtteint(10_001, 10_000, 85), 'depasse');
  assert.equal(niveauAtteint(7_000, 10_000, 70), 'seuil');
  assert.equal(niveauAtteint(6_999, 10_000, 70), null);
});

test('niveau : pas de plafond, rien à surveiller ; valeurs invalides ignorées', () => {
  assert.equal(niveauAtteint(5_000, 0, 85), null);
  assert.equal(niveauAtteint(-1, 10_000, 85), null);
  assert.equal(niveauAtteint(1.5, 10_000, 85), null);
  assert.equal(niveauAtteint(Number.NaN, 10_000, 85), null);
});

test('niveau : exact en entiers, sans arrondi flottant (plafond impair)', () => {
  // 85 % de 3 333 = 2 833,05 : 2 833 ne l'atteint pas, 2 834 oui.
  assert.equal(niveauAtteint(2_833, 3_333, 85), null);
  assert.equal(niveauAtteint(2_834, 3_333, 85), 'seuil');
});

const e = (id: string, nom: string, depense: number, plafond: number) => ({ id, nom, depense, plafond });

test('à afficher : le dépassement d’abord, puis les plus remplies, au plus deux', () => {
  const liste = alertesAAfficher(
    [e('a', 'Courses', 9_000, 10_000), e('b', 'Transport', 12_000, 10_000), e('c', 'Loisirs', 9_500, 10_000), e('d', 'Santé', 1, 100)],
    85,
    new Set(),
  );
  assert.deepEqual(liste.map((x) => [x.nom, x.niveau]), [['Transport', 'depasse'], ['Loisirs', 'seuil']]);
  assert.equal(liste[0]?.ecart, 2_000);
  assert.equal(liste[0]?.reste, 0);
  assert.equal(liste[1]?.pourcent, 95);
  assert.equal(liste[1]?.reste, 500);
});

test('à afficher : un message déjà vu ne revient pas, un dépassement vu couvre le seuil', () => {
  const vues = new Set([cleAlerte('a', 'seuil'), cleAlerte('b', 'depasse')]);
  const liste = alertesAAfficher([e('a', 'Courses', 9_000, 10_000), e('b', 'Transport', 9_000, 10_000)], 85, vues);
  assert.deepEqual(liste, []);
});

test('à afficher : le seuil vu ne cache pas un dépassement venu ensuite', () => {
  const vues = new Set([cleAlerte('a', 'seuil')]);
  const liste = alertesAAfficher([e('a', 'Courses', 10_500, 10_000)], 85, vues);
  assert.deepEqual(liste.map((x) => x.niveau), ['depasse']);
});

test('à afficher : max 0 ne montre rien', () => {
  assert.deepEqual(alertesAAfficher([e('a', 'Courses', 10_500, 10_000)], 85, new Set(), 0), []);
});
