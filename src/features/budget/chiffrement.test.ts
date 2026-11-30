/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ChiffrementIndisponible, sansChiffrementAutorise, verifierChiffrement } from './chiffrement.ts';

test('SQLCipher présent : la version répond, rien ne se passe', () => {
  assert.doesNotThrow(() => verifierChiffrement({ cipher_version: '4.6.1 community' }));
});

test('SQLCipher absent : pas de ligne, version vide ou autre type → refus', () => {
  for (const reponse of [null, undefined, {}, { cipher_version: '' }, { cipher_version: '  ' }, { cipher_version: 4 }]) {
    assert.throws(() => verifierChiffrement(reponse), ChiffrementIndisponible);
  }
});

test('sans chiffrement : seulement en développement et avec le drapeau « 1 »', () => {
  assert.equal(sansChiffrementAutorise(true, '1'), true);
  // Build de déploiement : jamais, même avec le drapeau.
  assert.equal(sansChiffrementAutorise(false, '1'), false);
  for (const drapeau of [undefined, '', '0', 'true']) assert.equal(sansChiffrementAutorise(true, drapeau), false);
});
