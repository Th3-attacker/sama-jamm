/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { recouvrementClavier } from './clavierFeuille.ts';

test('clavier fermé : rien à compenser', () => {
  assert.equal(recouvrementClavier(0, 800, 800), 0);
  assert.equal(recouvrementClavier(-5, 800, 800), 0);
});

test("fenêtre qui ne bouge pas (iPhone) : tout le clavier est compensé", () => {
  assert.equal(recouvrementClavier(300, 800, 800), 300);
});

test('sans mesure : tout le clavier est compensé', () => {
  assert.equal(recouvrementClavier(300, null, null), 300);
  assert.equal(recouvrementClavier(300, 800, null), 300);
  assert.equal(recouvrementClavier(300, null, 800), 300);
});

test('fenêtre déjà rétrécie du clavier (Android) : plus rien à compenser, pas de vide', () => {
  assert.equal(recouvrementClavier(300, 800, 500), 0);
});

test('fenêtre rétrécie en partie : seulement le reste', () => {
  assert.equal(recouvrementClavier(300, 800, 650), 150);
});

test('fenêtre plus haute qu’au repos : jamais de valeur négative', () => {
  assert.equal(recouvrementClavier(300, 800, 900), 300);
  assert.equal(recouvrementClavier(100, 800, 400), 0);
});
