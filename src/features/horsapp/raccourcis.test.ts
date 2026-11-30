/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { idRaccourci, raccourcisProposes, RACCOURCIS_MAX } from './raccourcis.ts';

test('quatre raccourcis dans l’ordre de la planche quand une lecture a commencé', () => {
  assert.deepEqual(
    raccourcisProposes(true).map((r) => r.id),
    ['depense', 'priere', 'lecture', 'ecouter'],
  );
  assert.ok(raccourcisProposes(true).length <= RACCOURCIS_MAX);
});

test('sans lecture commencée, « Reprendre ma lecture » est laissé de côté', () => {
  assert.deepEqual(
    raccourcisProposes(false).map((r) => r.id),
    ['depense', 'priere', 'ecouter'],
  );
});

test('chaque raccourci a une icône de symbole système', () => {
  for (const r of raccourcisProposes(true)) assert.match(r.icone, /^symbol:/);
});

test('seuls les identifiants connus sont suivis', () => {
  assert.equal(idRaccourci('depense'), 'depense');
  assert.equal(idRaccourci('lecture'), 'lecture');
  assert.equal(idRaccourci('https://exemple.test'), null);
  assert.equal(idRaccourci(undefined), null);
  assert.equal(idRaccourci(3), null);
});
