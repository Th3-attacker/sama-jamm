/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { erreurPourJournal, nomErreur } from './nomErreur.ts';

test("le nom d'une erreur ne contient jamais son message", () => {
  const erreur = new Error('INSERT INTO operations VALUES (350000)');
  assert.equal(nomErreur(erreur), 'Error');
  assert.equal(nomErreur(new TypeError('x')), 'TypeError');
  assert.doesNotMatch(nomErreur(erreur), /INSERT|350000/);
});

test('une valeur qui n’est pas une erreur donne son type', () => {
  assert.equal(nomErreur('texte secret'), 'string');
  assert.equal(nomErreur(undefined), 'undefined');
  assert.equal(nomErreur({ montant: 5 }), 'object');
});

test('hors développement (`__DEV__` absent ou faux), seul le nom est journalisé', () => {
  assert.equal(erreurPourJournal(new Error('secret')), 'Error');
  assert.equal(erreurPourJournal('secret'), 'string');
});
