/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { creerDedoublonneur, ecranDeLIntention, intentionSiri } from './intentionsSiri.ts';

test('seul un nom connu est reconnu', () => {
  assert.equal(intentionSiri('ajouterDepense'), 'ajouterDepense');
  for (const inconnu of ['', 'ouvrirUrl', 'https://exemple.test', undefined, 3, null]) {
    assert.equal(intentionSiri(inconnu), null);
  }
});

test('« ajouter une dépense » ouvre la feuille de dépense', () => {
  assert.equal(ecranDeLIntention('ajouterDepense'), '/budget-ajout');
});

test('une action déjà traitée ne l’est pas deux fois', () => {
  const nouveau = creerDedoublonneur();
  assert.equal(nouveau('a'), true);
  assert.equal(nouveau('a'), false);
  assert.equal(nouveau('b'), true);
});

test('la mémoire est bornée : les plus anciens identifiants sont oubliés', () => {
  const nouveau = creerDedoublonneur(2);
  nouveau('a');
  nouveau('b');
  nouveau('c');
  assert.equal(nouveau('c'), false);
  assert.equal(nouveau('a'), true);
});
