/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  copieDue,
  copiesASupprimer,
  cycleDeLaCopie,
  lireNomCopie,
  manqueDePlace,
  nomCopie,
  tailleLisible,
  trierCopies,
  type Copie,
} from './copiesAuto.ts';

const instant = (iso: string) => new Date(iso);
const copie = (genre: Copie['genre'], iso: string): Copie => ({
  nom: nomCopie(genre, instant(iso)),
  genre,
  date: instant(iso),
  taille: 200_000,
});

test('le nom d’une copie se relit : genre et instant', () => {
  const nom = nomCopie('auto', instant('2026-11-30T08:12:05Z'));
  assert.equal(nom, 'auto-20261130T081205Z.db');
  assert.deepEqual(lireNomCopie(nom), { genre: 'auto', date: instant('2026-11-30T08:12:05Z') });
  assert.equal(lireNomCopie('avant-20261130T081205Z.db')?.genre, 'avant');
});

test('tout autre fichier du dossier est ignoré', () => {
  for (const nom of ['budget.db', 'auto-2026.db', 'auto-20261301T000000Z.db.tmp', 'x-20261130T081205Z.db', '']) {
    assert.equal(lireNomCopie(nom), null);
  }
});

test('une copie est due sans copie, ou après 7 jours', () => {
  const maintenant = instant('2026-12-07T08:00:00Z');
  assert.equal(copieDue([], maintenant), true);
  assert.equal(copieDue([copie('auto', '2026-11-30T08:00:00Z')], maintenant), true);
  assert.equal(copieDue([copie('auto', '2026-11-30T08:00:01Z')], maintenant), false);
  // La copie « avant restauration » ne compte pas comme la copie de la semaine.
  assert.equal(copieDue([copie('avant', '2026-12-07T07:00:00Z')], maintenant), true);
});

test('on garde les 3 plus récentes copies automatiques et la dernière « avant restauration »', () => {
  const copies = [
    copie('auto', '2026-11-03T08:00:00Z'),
    copie('auto', '2026-11-10T08:00:00Z'),
    copie('auto', '2026-11-17T08:00:00Z'),
    copie('auto', '2026-11-24T08:00:00Z'),
    copie('avant', '2026-11-20T08:00:00Z'),
    copie('avant', '2026-11-25T08:00:00Z'),
  ];
  assert.deepEqual(copiesASupprimer(copies).sort(), [copies[0]!.nom, copies[4]!.nom].sort());
  assert.deepEqual(copiesASupprimer(copies.slice(1, 4)), []);
});

test('les copies se trient de la plus récente à la plus ancienne', () => {
  const triees = trierCopies([copie('auto', '2026-11-03T08:00:00Z'), copie('auto', '2026-11-24T08:00:00Z')]);
  assert.deepEqual(
    triees.map((c) => c.date.toISOString()),
    ['2026-11-24T08:00:00.000Z', '2026-11-03T08:00:00.000Z'],
  );
});

test('cycle en cours ou précédent selon le début du cycle', () => {
  assert.equal(cycleDeLaCopie('2026-11-24', '2026-11-01'), 'enCours');
  assert.equal(cycleDeLaCopie('2026-11-01', '2026-11-01'), 'enCours');
  assert.equal(cycleDeLaCopie('2026-10-31', '2026-11-01'), 'precedent');
});

test('la taille se lit en Ko, puis en Mo', () => {
  assert.deepEqual(tailleLisible(0), { valeur: 1, unite: 'ko' });
  assert.deepEqual(tailleLisible(212 * 1024), { valeur: 212, unite: 'ko' });
  assert.deepEqual(tailleLisible(1536 * 1024), { valeur: 1.5, unite: 'mo' });
});

test('le manque de place se reconnaît, pas les autres erreurs', () => {
  assert.equal(manqueDePlace(new Error('database or disk is full')), true);
  assert.equal(manqueDePlace(new Error('write failed: ENOSPC')), true);
  assert.equal(manqueDePlace(new Error('file is not a database')), false);
  assert.equal(manqueDePlace('texte'), false);
});
