/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fractionFrise, fractionMaintenant, pointsFrise, segmentMaintenant, xMaintenantFrise } from './positionsFrise.ts';

const minutes = (h: number, m: number) => h * 60 + m;

test('ordre normal : Fajr à 0, Isha à 1, Dhuhr entre les deux', () => {
  const fajr = minutes(5, 15);
  const isha = minutes(20, 30);
  assert.equal(fractionFrise(fajr, fajr, isha), 0);
  assert.equal(fractionFrise(isha, fajr, isha), 1);
  const dhuhr = fractionFrise(minutes(12, 50), fajr, isha);
  assert.ok(dhuhr > 0 && dhuhr < 1);
});

test('Isha après minuit : Maghrib et Isha restent après Dhuhr et Asr', () => {
  // Fajr 13:15, Dhuhr 19:55, Asr 22:40, Maghrib 01:02, Isha 02:27.
  const fajr = minutes(13, 15);
  const isha = minutes(2, 27);
  const positions = [
    fractionFrise(fajr, fajr, isha),
    fractionFrise(minutes(19, 55), fajr, isha),
    fractionFrise(minutes(22, 40), fajr, isha),
    fractionFrise(minutes(1, 2), fajr, isha),
    fractionFrise(isha, fajr, isha),
  ];
  for (let i = 1; i < positions.length; i++) {
    assert.ok((positions[i] ?? 0) > (positions[i - 1] ?? 1), `position ${i} après la précédente`);
  }
  assert.equal(positions[4], 1);
});

test('une valeur hors plage est ramenée entre 0 et 1', () => {
  assert.equal(fractionFrise(minutes(23, 0), minutes(5, 0), minutes(6, 0)), 1);
});

test('maintenant : entre Dhuhr et Asr, le cercle tombe entre les deux points', () => {
  const fajr = 6 * 60 + 5;
  const dhuhr = 13 * 60 + 20;
  const asr = 16 * 60 + 35;
  const isha = 20 * 60 + 25;
  const f = fractionMaintenant(15 * 60, fajr, isha);
  assert.ok(f !== null);
  assert.ok(f > fractionFrise(dhuhr, fajr, isha) && f < fractionFrise(asr, fajr, isha));
});

test('maintenant : avant Fajr ou après Isha, pas de cercle', () => {
  assert.equal(fractionMaintenant(4 * 60, 6 * 60 + 5, 20 * 60 + 25), null);
  assert.equal(fractionMaintenant(22 * 60, 6 * 60 + 5, 20 * 60 + 25), null);
});

test('segment : entre Dhuhr (indice 1) et Asr, à mi-chemin', () => {
  const m = [6 * 60 + 5, 13 * 60 + 20, 16 * 60 + 35, 19 * 60 + 10, 20 * 60 + 25];
  const milieu = (13 * 60 + 20 + 16 * 60 + 35) / 2;
  assert.deepEqual(segmentMaintenant(Math.round(milieu), m)?.indice, 1);
  assert.ok(Math.abs((segmentMaintenant(Math.round(milieu), m)?.fraction ?? 0) - 0.5) < 0.01);
  assert.equal(segmentMaintenant(5 * 60, m), null);
  assert.equal(segmentMaintenant(22 * 60, m), null);
});

test('frise de bord à bord : les points touchent les bords et sont régulièrement espacés', () => {
  for (const largeur of [272, 312, 360]) {
    const points = pointsFrise(largeur, false, 5, 72);
    assert.equal(points[0]?.x, 5);
    assert.equal(points[4]?.x, largeur - 5);
    const pas = (points[1]?.x ?? 0) - (points[0]?.x ?? 0);
    for (let i = 1; i < 5; i++) assert.ok(Math.abs((points[i]?.x ?? 0) - (points[i - 1]?.x ?? 0) - pas) < 1e-9);
  }
});

test('frise : texte aligné sur le bord aux extrémités, centré sous son point ailleurs', () => {
  const points = pointsFrise(302, false, 5, 72);
  assert.deepEqual(points[0], { x: 5, gauche: 0, alignement: 'left' });
  assert.deepEqual(points[4], { x: 297, gauche: 230, alignement: 'right' });
  assert.deepEqual(points[1], { x: 78, gauche: 42, alignement: 'center' });
  assert.equal(points[2]?.gauche, 115);
});

test('frise en interface de droite à gauche : Fajr à droite, les alignements suivent', () => {
  const points = pointsFrise(302, true, 5, 72);
  assert.equal(points[0]?.x, 297);
  assert.equal(points[0]?.alignement, 'right');
  assert.equal(points[4]?.x, 5);
  assert.equal(points[4]?.alignement, 'left');
});

test('maintenant sur la frise : entre Asr et Maghrib, selon la fraction, aussi en inversé', () => {
  const xs = pointsFrise(302, false, 5, 72).map((p) => p.x);
  const x = xMaintenantFrise(xs, { indice: 2, fraction: 8 / 143 });
  assert.ok(x !== null && x > 151 && x < 224);
  const inverses = pointsFrise(302, true, 5, 72).map((p) => p.x);
  const y = xMaintenantFrise(inverses, { indice: 2, fraction: 8 / 143 });
  assert.ok(y !== null && y < 151 && y > 78);
  assert.equal(xMaintenantFrise(xs, { indice: 4, fraction: 0.5 }), null);
});
