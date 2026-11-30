import assert from 'node:assert/strict';
import { test } from 'node:test';

import { hauteurBarre, moyenne, rapportsDisponibles, variation } from './rapports.ts';

test('variation : hausse, baisse et stable, en pourcentage entier', () => {
  assert.deepEqual(variation(52_000, 48_000), { sens: 'hausse', pourcent: 8, ecart: 4_000 });
  assert.deepEqual(variation(12_500, 14_000), { sens: 'baisse', pourcent: 11, ecart: -1_500 });
  assert.deepEqual(variation(4_500, 4_500), { sens: 'stable', pourcent: 0, ecart: 0 });
});

test('variation : un écart de moins de 0,5 % est stable', () => {
  assert.equal(variation(100_001, 100_000)?.sens, 'stable');
});

test('variation : sans cycle précédent dépensé, pas de pourcentage', () => {
  assert.equal(variation(5_000, 0), null);
  assert.equal(variation(0, 0), null);
  assert.equal(variation(1, Number.NaN), null);
});

test('moyenne arrondie, 0 sans valeur', () => {
  assert.equal(moyenne([41_000, 47_000, 52_500, 44_000, 48_000, 52_000]), 47_417);
  assert.equal(moyenne([]), 0);
});

test('hauteur des barres : proportionnelle au maximum, jamais invisible si non nulle', () => {
  assert.equal(hauteurBarre(52_500, 52_500, 100), 100);
  assert.equal(hauteurBarre(26_250, 52_500, 100), 50);
  assert.equal(hauteurBarre(1, 52_500, 100), 2);
  assert.equal(hauteurBarre(0, 52_500, 100), 0);
  assert.equal(hauteurBarre(10, 0, 100), 0);
});

test('les rapports demandent au moins un cycle de comparaison', () => {
  assert.equal(rapportsDisponibles(1), false);
  assert.equal(rapportsDisponibles(2), true);
});
