/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { abscisseDeLaPart, partEcoulee, tempsAuPoint, cibleAtteinte, tempsAvance } from './barreTemps.ts';

test('miroir (arabe) : le temps se lit depuis le bord droit', () => {
  // Toucher près du bord droit = début ; près du bord gauche = fin.
  assert.equal(tempsAuPoint(300, 300, 600, true), 0);
  assert.equal(tempsAuPoint(0, 300, 600, true), 600);
  assert.equal(tempsAuPoint(150, 300, 600, true), 300);
  assert.equal(tempsAuPoint(100, 300, 600, true), 400);
  // Hors de la barre : borné.
  assert.equal(tempsAuPoint(-20, 300, 600, true), 600);
  assert.equal(tempsAuPoint(400, 300, 600, true), 0);
  // Sans miroir : inchangé.
  assert.equal(tempsAuPoint(100, 300, 600, false), 200);
});

test('abscisse de la part : depuis la gauche, ou depuis la droite en miroir', () => {
  assert.equal(abscisseDeLaPart(0.25, 400), 100);
  assert.equal(abscisseDeLaPart(0.25, 400, true), 300);
  assert.equal(abscisseDeLaPart(0, 400, true), 400);
  assert.equal(abscisseDeLaPart(1, 400, true), 0);
  assert.equal(abscisseDeLaPart(Number.NaN, 400), 0);
  assert.equal(abscisseDeLaPart(2, 400), 400);
});

test('miroir : le pointeur se pose là où le toucher le lirait', () => {
  // Aller-retour : toucher au point d'une part, relire le temps, retrouver la même part.
  for (const miroir of [false, true]) {
    const x = abscisseDeLaPart(0.33, 830, miroir);
    assert.ok(Math.abs(tempsAuPoint(x, 830, 1000, miroir) - 330) < 1e-6);
  }
});

test('temps au point : proportionnel à la largeur, borné aux extrémités', () => {
  assert.equal(tempsAuPoint(150, 300, 600), 300);
  assert.equal(tempsAuPoint(-20, 300, 600), 0);
  assert.equal(tempsAuPoint(400, 300, 600), 600);
});

test('temps au point : 0 sans largeur ni durée connue', () => {
  assert.equal(tempsAuPoint(100, 0, 600), 0);
  assert.equal(tempsAuPoint(100, 300, 0), 0);
  assert.equal(tempsAuPoint(Number.NaN, 300, 600), 0);
});

test('part écoulée : de 0 à 1', () => {
  assert.equal(partEcoulee(30, 120), 0.25);
  assert.equal(partEcoulee(200, 120), 1);
  assert.equal(partEcoulee(10, 0), 0);
});

test('cible : atteinte quand la lecture est proche', () => {
  const c = { valeur: 100 };
  assert.equal(cibleAtteinte(c, 30), false);
  assert.equal(cibleAtteinte(c, 99), true);
  assert.equal(cibleAtteinte(c, 101.4), true);
  assert.equal(cibleAtteinte(c, 102), false);
});

test('avance continue : bornée à la durée, immobile en pause', () => {
  assert.equal(tempsAvance(10, 500, 60, true), 10.5);
  assert.equal(tempsAvance(59.8, 1000, 60, true), 60);
  assert.equal(tempsAvance(10, 500, 60, false), 10);
  assert.equal(tempsAvance(10, 0, 60, true), 10);
});
